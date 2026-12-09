import { createBlockFromType } from "@/lib/elementor-schema";

export const STARTER_PAGE_TEMPLATES = [
  {
    key: "blank",
    label: "Blank Canvas",
    badge: "Clean Start",
    description: "Start with zero blocks and build section-by-section using all 10 widgets.",
  },
  {
    key: "campaign-landing",
    label: "Service Campaign Landing",
    badge: "High Converting",
    description:
      "Hero Split + Stats Strip + Bento Benefits + Pricing Tiers + FAQ + Closing CTA.",
  },
  {
    key: "case-study",
    label: "Case Study & Portfolio",
    badge: "Storytelling",
    description:
      "Hero Split + Challenge/Solution Columns + Execution Steps + Client Testimonial + CTA.",
  },
  {
    key: "lead-offer",
    label: "Promo / Offer Microsite",
    badge: "Fast Launch",
    description:
      "Full Banner Offer Hero + Bento Feature Grid + Interactive FAQ Accordion.",
  },
];

export function buildStarterSections(templateKey = "blank") {
  if (templateKey === "campaign-landing") {
    return [
      {
        ...createBlockFromType("hero-split"),
        badge: "FEATURED LAUNCH",
        heading: "Launch Faster with Production-Ready Systems",
        description:
          "Tailored architecture, conversion-focused design, and transparent delivery engineered around your growth roadmap.",
        primaryCtaText: "Book Strategy Call",
        primaryCtaUrl: "/contact",
        secondaryCtaText: "View All Services",
        secondaryCtaUrl: "/services",
      },
      {
        ...createBlockFromType("stats-grid"),
        style: {
          surface: "dark",
          padding: "compact",
          width: "boxed",
          visibility: "all",
          animation: "fade-up",
          placement: "default",
          anchorId: "metrics",
        },
      },
      {
        ...createBlockFromType("bento-grid"),
        badge: "WHY WORK WITH US",
        heading: "Built for Measurable Speed & Reliability",
        description: "Clean code, responsive polish, and SEO built in from day one.",
        style: {
          surface: "transparent",
          padding: "normal",
          width: "boxed",
          visibility: "all",
          animation: "fade-up",
          placement: "default",
          anchorId: "features",
        },
      },
      {
        ...createBlockFromType("pricing", "saas-pricing"),
        style: {
          surface: "low",
          padding: "normal",
          width: "boxed",
          visibility: "all",
          animation: "fade-up",
          placement: "default",
          anchorId: "pricing",
        },
      },
      {
        ...createBlockFromType("faq-accordion"),
        style: {
          surface: "transparent",
          padding: "normal",
          width: "boxed",
          visibility: "all",
          animation: "fade-up",
          placement: "default",
          anchorId: "faq",
        },
      },
      {
        ...createBlockFromType("banner-cta"),
        style: {
          surface: "primary-tint",
          padding: "compact",
          width: "boxed",
          visibility: "all",
          animation: "fade-up",
          placement: "default",
          anchorId: "get-started",
        },
      },
    ];
  }

  if (templateKey === "case-study") {
    return [
      {
        ...createBlockFromType("hero-split"),
        badge: "CLIENT CASE STUDY",
        heading: "Rebuilding Core Speed, UX & Organic Visibility",
        description:
          "How a modern full-stack overhaul lifted qualified inbound leads while simplifying day-to-day content publishing.",
        primaryCtaText: "Request Similar Build",
        primaryCtaUrl: "/contact",
      },
      {
        ...createBlockFromType("columns-richtext"),
        badge: "THE BRIEF",
        heading: "Challenge & Architectural Approach",
      },
      {
        ...createBlockFromType("process-steps"),
        badge: "EXECUTION",
        heading: "How We Delivered in Sprints",
      },
      {
        ...createBlockFromType("testimonials"),
        badge: "CLIENT FEEDBACK",
        heading: "What Stakeholders Experienced",
      },
      {
        ...createBlockFromType("banner-cta"),
        heading: "Planning a Similar Upgrade?",
        description: "Share your timeline and receive a tailored roadmap.",
      },
    ];
  }

  if (templateKey === "lead-offer") {
    return [
      {
        ...createBlockFromType("banner-cta"),
        badge: "LIMITED AUDIT OFFER",
        heading: "Get a Complete Technical & UX Audit",
        description:
          "Actionable performance, SEO, and conversion priorities prepared by our senior team.",
        primaryCtaText: "Claim Your Audit",
        primaryCtaUrl: "/contact",
      },
      {
        ...createBlockFromType("bento-grid"),
        badge: "WHAT IS INCLUDED",
        heading: "Everything Reviewed Inside Your Brief",
      },
      {
        ...createBlockFromType("faq-accordion"),
        badge: "COMMON QUESTIONS",
        heading: "Frequently Asked Questions",
      },
    ];
  }

  return [];
}

