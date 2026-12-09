"use server";

import { prisma } from "@/lib/prisma";
import { verifyAdminSession, verifyAdminWriteSession } from "@/actions/auth";
import { PERMISSIONS } from "@/lib/rbac";
import { logAdminActivity } from "@/lib/activity";
import { sanitizeAdminStoredUrl, sanitizeGtmId } from "@/lib/url-validation";
import { updateTag, revalidatePath } from "next/cache";

export async function getCompanySettingsAdmin() {
  const auth = await verifyAdminSession(PERMISSIONS.SETTINGS_MANAGE);
  if (!auth) throw new Error("Unauthorized");

  return prisma.companySettings.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
  });
}

export async function updateCompanySettings(formData) {
  const auth = await verifyAdminWriteSession(PERMISSIONS.SETTINGS_MANAGE);
  if (!auth) return { success: false, error: "Unauthorized" };

  try {
    const getStr = (k) => {
      const val = formData.get(k);
      return val ? val.toString().trim() : null;
    };

    const rawGtm = getStr("gtmId");
    let cleanGtm = null;
    if (rawGtm) {
      cleanGtm = sanitizeGtmId(rawGtm);
      if (!cleanGtm) {
        return {
          success: false,
          error: "Invalid GTM Container ID format (must match GTM-XXXXXXX).",
        };
      }
    }

    const socialFields = ["facebook", "instagram", "linkedin", "github", "twitter", "youtube"];
    const sanitizedSocials = {};
    for (const key of socialFields) {
      const rawUrl = getStr(key);
      if (rawUrl) {
        const cleanUrl = sanitizeAdminStoredUrl(rawUrl, { allowHttp: true });
        if (!cleanUrl) {
          return { success: false, error: `Invalid ${key} URL.` };
        }
        sanitizedSocials[key] = cleanUrl;
      } else {
        sanitizedSocials[key] = null;
      }
    }

    const rawEmail = getStr("email");
    if (rawEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(rawEmail)) {
      return { success: false, error: "Invalid contact email format." };
    }

    const data = {
      email: rawEmail,
      phone: getStr("phone"),
      whatsapp: getStr("whatsapp"),
      address: getStr("address"),
      businessHours: getStr("businessHours"),
      ...sanitizedSocials,
      gtmId: cleanGtm,
      browserUpdateEnabled: formData.get("browserUpdateEnabled") === "true",
    };

    const settings = await prisma.companySettings.upsert({
      where: { id: 1 },
      update: data,
      create: { id: 1, ...data },
    });

    await logAdminActivity({
      adminId: auth.userId,
      action: "COMPANY_SETTINGS_UPDATE",
      entityType: "CompanySettings",
      entityId: "1",
      summary: "Updated company contact, socials, GTM & browser-update settings",
    });

    updateTag("settings");
    revalidatePath("/", "layout");
    revalidatePath("/desk/settings");
    return { success: true, settings };
  } catch (error) {
    console.error("Failed to update company settings:", error);
    return { success: false, error: "Failed to update company settings." };
  }
}
