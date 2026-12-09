const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");

const prisma = new PrismaClient();

function md5(str) {
  return crypto.createHash("md5").update(str || "", "utf8").digest("hex");
}

async function main() {
  const seedUsername = (process.env.SEED_ADMIN_USERNAME || "admin").trim();
  const seedEmail = (process.env.SEED_ADMIN_EMAIL || "admin@serviceblog.local")
    .trim()
    .toLowerCase();
  const seedPassword = process.env.SEED_ADMIN_PASSWORD || "SecurePassword123!";
  const passwordHash = await bcrypt.hash(seedPassword, 12);

  const forceAdminReset = process.env.SEED_FORCE_RESET === "true";
  const existingAdminCount = await prisma.adminUser.count();
  let admin = await prisma.adminUser.findFirst({
    where: { OR: [{ username: seedUsername }, { email: seedEmail }] },
  });

  const baseAdminData = {
    firstName: "Subham",
    lastName: "Admin",
    username: seedUsername,
    email: seedEmail,
    role: "SUPER_ADMIN",
    designation: "Chief Architect",
    bio: "Platform administrator and lead technical author.",
    passwordHash,
    isActive: true,
  };

  if (existingAdminCount === 0) {
    admin = await prisma.adminUser.create({ data: baseAdminData });
    console.log(`Created initial SUPER_ADMIN (${admin.username}).`);
  } else if (forceAdminReset) {
    admin = admin
      ? await prisma.adminUser.update({
          where: { id: admin.id },
          data: { passwordHash, email: seedEmail, role: "SUPER_ADMIN", isActive: true },
        })
      : await prisma.adminUser.create({ data: baseAdminData });
    console.log(`Force-reset SUPER_ADMIN (${admin.username}).`);
  } else {
    if (!admin) {
      admin = await prisma.adminUser.findFirst({
        where: { isActive: true },
        orderBy: { createdAt: "asc" },
      });
    }
    console.log("Admin accounts already exist — skipping admin seed.");
  }

  await prisma.brandSettings.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      brandName: "Studio Brand",
      brandTagline: "Curated Services & Stories",
      siteTitle: "Home | Services & Blogs",
      siteDescription:
        "Explore our signature services, stories, and latest brand updates.",
      logoWidth: 44,
      logoHeight: 44,
      showBrandText: true,
      colorPrimary: "#953918",
      colorPrimaryContainer: "#b5502e",
      colorSecondary: "#516169",
      colorBackground: "#fcf9f2",
      colorOnSurface: "#1c1c18",
    },
  });

  await prisma.companySettings.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      email: "hello@serviceblog.dev",
      address: "Kolkata, India",
      businessHours: "Mon - Fri // 09:30 - 18:30 IST",
      browserUpdateEnabled: true,
    },
  });

  const initialLlms = `# Studio Brand\n\n> Explore our signature services, stories, and latest brand updates.\n`;
  await prisma.seoSettings.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      rssEnabled: true,
      rssTitle: "Blog | RSS Feed",
      rssDescription: "Latest blogs, guides, and stories.",
      rssItemLimit: 50,
      llmsTxt: initialLlms,
      llmsTxtMd5: md5(initialLlms),
      llmsFullTxt: initialLlms,
      llmsFullTxtMd5: md5(initialLlms),
      llmsUpdatedAt: new Date(),
    },
  });

  const cat = await prisma.category.upsert({
    where: { slug: "engineering" },
    update: {},
    create: {
      name: "Engineering",
      slug: "engineering",
      description:
        "Deep architectural dives into Next.js, PostgreSQL, caching, and resilient systems.",
      sortOrder: 0,
      isActive: true,
    },
  });

  const namecard = await prisma.namecard.findFirst();
  let card = namecard;
  if (!card) {
    card = await prisma.namecard.create({
      data: {
        name: "Subham Sarkar",
        designation: "Software Architect & Publisher",
        badgeText: "Editorial Author",
        description:
          "Architecting resilient full-stack applications, custom CMS platforms, and high-throughput web systems.",
        socialLinks: [
          { platform: "github", url: "https://github.com", label: "GitHub" },
          { platform: "linkedin", url: "https://linkedin.com", label: "LinkedIn" },
        ],
        isActive: true,
      },
    });
  }

  const svcCount = await prisma.service.count();
  if (svcCount === 0) {
    await prisma.service.create({
      data: {
        eyebrow: "CORE DISCIPLINE // 01",
        title: "Full-Stack Web Platforms",
        slug: "full-stack-web-platforms",
        description:
          "High-performance Next.js & PostgreSQL web platforms engineered for SEO, security, and complete content ownership.",
        imageUrl:
          "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1000&q=80",
        imageAlt: "Full-stack web platform engineering",
        buttonText: "Explore Specification",
        buttonLink: "/services/full-stack-web-platforms",
        hasDetailPage: true,
        detailContent:
          "<h2>Architecture Built for Growth</h2><p>We design unified platforms with zero per-seat vendor lock-in, sub-second edge caching, and comprehensive security firewalls.</p>",
        sortOrder: 0,
        isPublished: true,
      },
    });
  }

  const postCount = await prisma.blogPost.count();
  if (postCount === 0) {
    await prisma.blogPost.create({
      data: {
        title: "Welcome to ServiceBlog: Designing a Modern CMS Alternative",
        slug: "welcome-to-serviceblog-modern-cms",
        excerpt:
          "How Next.js 16, PostgreSQL, Jodit, and MD5-verified AI feeds come together in a clean publishing engine.",
        content:
          "<h2>Why Build Beyond Traditional CMS?</h2><p>Modern teams need instant page loads, clean category routing, flexible landing sections, and native AI/RSS syndication without plugin bloat.</p><h3>Key Capabilities</h3><ul><li>Dynamic 5-color brand customizer</li><li>WordPress-style Pages Studio with alignment control</li><li>MD5-hashed llms.txt &amp; llms-full.txt feeds</li></ul>",
        coverImage:
          "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80",
        coverImageAlt: "Welcome to ServiceBlog",
        readTime: "4 Min",
        isFeatured: true,
        isPublished: true,
        categoryId: cat.id,
        authorId: admin?.id || null,
        showNamecard: true,
        namecardId: card.id,
        faqs: [
          {
            question: "Can all sections be edited from the admin panel?",
            answer:
              "<p>Yes, every landing section, hero slide, CTA, navigation link, and alignment is managed in Pages Studio.</p>",
          },
        ],
      },
    });
  }

  console.log("Seed completed successfully.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
