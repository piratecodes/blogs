"use server";

import { prisma } from "@/lib/prisma";
import { verifyAdminSession, verifyAdminWriteSession } from "@/actions/auth";
import { PERMISSIONS } from "@/lib/rbac";
import { logAdminActivity } from "@/lib/activity";
import { headers } from "next/headers";
import {
  getClientIp,
  getClientCountry,
  detectMaliciousPayload,
  isIpBlocked,
  isIpWhitelisted,
  recordRateLimitHit,
} from "@/lib/security";
import { consumeProfileRateLimit, RATE_LIMIT_PROFILES } from "@/lib/rate-limit";
import { revalidatePath } from "next/cache";

const VALID_LEAD_STATUSES = new Set([
  "NEW",
  "CONTACTED",
  "IN_PROGRESS",
  "DEAL_CLOSED",
  "CANCELLED",
]);
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function getLeadsAdmin() {
  const auth = await verifyAdminSession(PERMISSIONS.LEADS_VIEW_UPDATE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const leads = await prisma.lead.findMany({
      orderBy: { createdAt: "desc" },
      take: 300,
    });
    return { success: true, leads };
  } catch (error) {
    console.error("Failed to fetch leads:", error);
    return { success: false, error: "Failed to fetch leads." };
  }
}

export async function createLead(formData) {
  try {
    const headerList = await headers();
    const ip = getClientIp(headerList);

    const blockStatus = await isIpBlocked(ip);
    if (blockStatus.isBlocked) {
      return {
        success: false,
        error: "Access denied. Network restrictions in place.",
      };
    }

    const honeypot = formData.get("company_fax")?.toString();
    if (honeypot && honeypot.trim() !== "") {
      return { success: true };
    }

    if (!isIpWhitelisted(ip)) {
      const rate = consumeProfileRateLimit(RATE_LIMIT_PROFILES.LEAD_SUBMIT, ip, "/contact");
      if (!rate.allowed) {
        await recordRateLimitHit({
          ip,
          path: "/contact",
          profile: RATE_LIMIT_PROFILES.LEAD_SUBMIT.prefix,
          userAgent: headerList.get("user-agent") || null,
          country: getClientCountry(headerList),
        });
        return {
          success: false,
          error: `Too many inquiries submitted recently. Please retry in ${Math.ceil(rate.retryAfterSeconds / 60)} minute(s).`,
        };
      }
    }

    const firstName = formData.get("firstName")?.toString().trim() || "";
    const lastName = formData.get("lastName")?.toString().trim() || "";
    const email = formData.get("email")?.toString().trim() || "";
    const phone = formData.get("phone")?.toString().trim() || null;
    const rawTimeline = formData.get("timeline")?.toString();
    const scope = formData.get("scope")?.toString().trim() || "";
    const rawComments = formData.get("comments")?.toString() || "";
    const rawNda = formData.get("requiresNda");
    const requiresNda = rawNda === "on" || rawNda === "true";

    if (!firstName || !email) {
      return { success: false, error: "Name and email are required." };
    }
    if (!EMAIL_REGEX.test(email) || email.length > 160) {
      return { success: false, error: "Please provide a valid email address." };
    }
    if (
      firstName.length > 80 ||
      lastName.length > 80 ||
      (phone && phone.length > 40) ||
      scope.length > 160 ||
      rawComments.length > 5000
    ) {
      return {
        success: false,
        error: "One or more fields exceed the allowed character limit.",
      };
    }

    if (
      detectMaliciousPayload(firstName).isMalicious ||
      detectMaliciousPayload(lastName).isMalicious ||
      detectMaliciousPayload(email).isMalicious ||
      detectMaliciousPayload(scope).isMalicious ||
      detectMaliciousPayload(rawComments).isMalicious
    ) {
      return {
        success: false,
        error: "Submission rejected: Prohibited script or traversal sequence detected.",
      };
    }

    let timeline = "JUST_EXPLORING";
    if (rawTimeline === "immediate") timeline = "IMMEDIATE";
    else if (rawTimeline === "quarterly") timeline = "ONE_TO_THREE_MONTHS";

    const comments = scope ? `[Scope: ${scope}]\n\n${rawComments}` : rawComments;

    await prisma.lead.create({
      data: {
        firstName,
        lastName,
        email,
        phone,
        timeline,
        comments,
        requiresNda,
        status: "NEW",
      },
    });

    revalidatePath("/desk/leads");
    revalidatePath("/desk");
    return { success: true };
  } catch (error) {
    console.error("Failed to create lead:", error);
    return { success: false, error: "Failed to submit inquiry." };
  }
}

export async function updateLeadStatus(id, { status, adminNotes, reminderDate }) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.LEADS_VIEW_UPDATE);
  if (!auth) return { success: false, error: "Unauthorized" };

  if (status && !VALID_LEAD_STATUSES.has(status)) {
    return { success: false, error: "Invalid lead status." };
  }

  let safeNotes = undefined;
  if (adminNotes !== undefined) {
    const noteStr = String(adminNotes || "").trim();
    if (noteStr.length > 3000) {
      return { success: false, error: "Admin notes cannot exceed 3000 characters." };
    }
    if (noteStr && detectMaliciousPayload(noteStr).isMalicious) {
      return { success: false, error: "Prohibited content detected in notes." };
    }
    safeNotes = noteStr || null;
  }

  let parsedReminder = undefined;
  if (reminderDate !== undefined) {
    if (!reminderDate) {
      parsedReminder = null;
    } else {
      const dt = new Date(reminderDate);
      if (Number.isNaN(dt.getTime())) {
        return { success: false, error: "Invalid reminder date." };
      }
      parsedReminder = dt;
    }
  }

  try {
    const lead = await prisma.lead.update({
      where: { id },
      data: {
        ...(status ? { status } : {}),
        ...(safeNotes !== undefined ? { adminNotes: safeNotes } : {}),
        ...(parsedReminder !== undefined ? { reminderDate: parsedReminder } : {}),
      },
    });

    await logAdminActivity({
      adminId: auth.userId,
      action: "LEAD_UPDATE",
      entityType: "Lead",
      entityId: id,
      summary: `Updated lead "${lead.firstName} ${lead.lastName || ""}" (${lead.status})`,
    });

    revalidatePath("/desk/leads");
    revalidatePath("/desk");
    return { success: true, lead };
  } catch (error) {
    console.error("Failed to update lead:", error);
    return { success: false, error: "Failed to update lead." };
  }
}

export async function deleteLead(id) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.LEADS_DELETE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const lead = await prisma.lead.delete({ where: { id } });
    await logAdminActivity({
      adminId: auth.userId,
      action: "LEAD_DELETE",
      entityType: "Lead",
      entityId: id,
      summary: `Deleted lead from ${lead.email}`,
    });
    revalidatePath("/desk/leads");
    revalidatePath("/desk");
    return { success: true };
  } catch (error) {
    console.error("Failed to delete lead:", error);
    return { success: false, error: "Failed to delete lead." };
  }
}
