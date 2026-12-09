export const ELEMENTOR_WIDGETS = [
  {
    type: "hero-split",
    label: "Hero / Feature Split",
    category: "Layout",
    description: "Text, 2 CTAs & desktop/mobile visual split.",
  },
  {
    type: "columns-richtext",
    label: "Multi-Column Rich Content",
    category: "Content",
    description: "1, 2, or 3 Jodit rich-text columns.",
  },
  {
    type: "bento-grid",
    label: "Bento Icon Feature Grid",
    category: "Cards",
    description: "Icon cards in 2, 3, or 4 responsive columns.",
  },
  {
    type: "pricing",
    label: "Pricing / Package Tiers",
    category: "Conversion",
    description: "Plan cards with features, highlight & CTA.",
  },
  {
    type: "faq-accordion",
    label: "Interactive FAQ Accordion",
    category: "Conversion",
    description: "Expandable Q&A with optional FAQ JSON-LD.",
  },
  {
    type: "testimonials",
    label: "Testimonials Carousel / Grid",
    category: "Social Proof",
    description: "Client quotes, ratings & avatars.",
  },
  {
    type: "logo-marquee",
    label: "Client / Partner Logos",
    category: "Social Proof",
    description: "Auto-scrolling marquee or logo grid.",
  },
  {
    type: "process-steps",
    label: "Process Steps Roadmap",
    category: "Content",
    description: "Numbered 01 → 02 → 03 step cards.",
  },
  {
    type: "stats-grid",
    label: "Stats & Metrics Bento",
    category: "Social Proof",
    description: "High-contrast metrics & narrative.",
  },
  {
    type: "banner-cta",
    label: "Media Banner & CTA",
    category: "Conversion",
    description: "Full-width image/video banner with overlay.",
  },
];

export const SURFACE_OPTIONS = [
  { value: "transparent", label: "Transparent (Default)" },
  { value: "low", label: "Soft Surface Tint" },
  { value: "card", label: "Elevated Surface Band" },
  { value: "primary-tint", label: "Primary Brand Tint" },
  { value: "dark", label: "High-Contrast Dark" },
  { value: "mesh", label: "Accent Gradient Mesh" },
];

export const PADDING_OPTIONS = [
  { value: "compact", label: "Compact" },
  { value: "normal", label: "Normal" },
  { value: "spacious", label: "Spacious" },
];

export const WIDTH_OPTIONS = [
  { value: "boxed", label: "Boxed Container" },
  { value: "wide", label: "Wide (1440px)" },
  { value: "full", label: "Full Bleed Edge-to-Edge" },
];

export const VISIBILITY_OPTIONS = [
  { value: "all", label: "All Devices" },
  { value: "desktop", label: "Desktop Only (>= 768px)" },
  { value: "mobile", label: "Mobile / Tablet Only (< 768px)" },
];

export const PLACEMENT_OPTIONS = [
  { value: "default", label: "Default Dynamic Zone (Before CTA)" },
  { value: "after-hero", label: "Right After Top Hero" },
  { value: "top", label: "Top of Page" },
];

export const WIDGET_ICONS = [
  "Sparkles",
  "Shield",
  "Zap",
  "Rocket",
  "Layers",
  "Code2",
  "Globe",
  "CheckCircle2",
  "Award",
  "TrendingUp",
  "Clock",
  "Cpu",
  "Users",
  "Star",
  "Lock",
  "Compass",
];

export function resolveWidgetType(sec = {}) {
  const layout = sec?.layout || "hero-split";
  if (layout === "split-left" || layout === "split-right" || layout === "centered") {
    return "hero-split";
  }
  if (layout === "cards") return "bento-grid";
  return layout;
}

export function normalizeAnchorId(raw = "") {
  return String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

export function createBlockFromType(type = "hero-split", preset = null) {
  const id = `sec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const baseStyle = {
    surface: "transparent",
    padding: "normal",
    width: "boxed",
    visibility: "all",
    animation: "fade-up",
    placement: "default",
    anchorId: "",
  };

  if (preset === "saas-pricing") {
    return {
      id,
      enabled: true,
      layout: "pricing",
      alignment: "center",
      badge: "TRANSPARENT PLANS",
      heading: "Flexible Engagement Packages",
      description: "Pick a plan scaled around your roadmap, velocity, and support needs.",
      style: { ...baseStyle, surface: "low" },
      items: [
        {
          name: "Starter Sprint",
          price: "$1,490",
          period: "/ sprint",
          badge: "",
          description: "Focused architecture, prototype, or audit package.",
          features: ["Dedicated specialist", "Weekly demo check-ins", "Full source ownership"],
          ctaText: "Start Sprint",
          ctaUrl: "/contact",
          highlighted: false,
        },
        {
          name: "Growth Partner",
          price: "$3,900",
          period: "/ month",
          badge: "Most Popular",
          description: "Full-cycle design, engineering, SEO & continuous delivery.",
          features: ["Priority turnaround", "UI + Full-stack engineering", "Performance & SEO monitoring"],
          ctaText: "Book Discovery",
          ctaUrl: "/contact",
          highlighted: true,
        },
        {
          name: "Enterprise Custom",
          price: "Custom",
          period: "tailored scope",
          badge: "",
          description: "Multi-workstream systems with SLA and NDA.",
          features: ["Custom SLA & NDA", "Dedicated pod", "Architecture governance"],
          ctaText: "Request Proposal",
          ctaUrl: "/contact",
          highlighted: false,
        },
      ],
    };
  }

  switch (type) {
    case "hero-split":
      return {
        id,
        enabled: true,
        layout: "hero-split",
        alignment: "left",
        imagePosition: "right",
        mediaType: "image",
        mediaUrl: "",
        mobileMediaType: "image",
        mobileMediaUrl: "",
        imageAlt: "",
        badge: "FEATURED CAPABILITY",
        heading: "Crafted Solutions Built for Longevity",
        description:
          "Pair clear storytelling with visual proof and direct conversion buttons.",
        primaryCtaText: "Get Started",
        primaryCtaUrl: "/contact",
        secondaryCtaText: "",
        secondaryCtaUrl: "/services",
        bullets: ["Tailored Strategy & Design", "Fast Reliable Delivery"],
        style: baseStyle,
      };
    case "columns-richtext":
      return {
        id,
        enabled: true,
        layout: "columns-richtext",
        alignment: "left",
        columns: 2,
        badge: "IN DEPTH",
        heading: "Structured Editorial & Insights",
        description: "",
        richColumns: [
          {
            title: "Our Approach",
            html: "<p>Write rich formatted articles, case details, lists, or embedded media here.</p>",
          },
          {
            title: "Client Outcomes",
            html: "<p>Combine clean typography with structured highlights across columns.</p>",
          },
        ],
        style: baseStyle,
      };
    case "bento-grid":
      return {
        id,
        enabled: true,
        layout: "bento-grid",
        alignment: "center",
        columns: 3,
        badge: "CORE PILLARS",
        heading: "Why Teams Choose Working With Us",
        description: "Everything structured for clarity, speed, and measurable quality.",
        items: [
          {
            icon: "Zap",
            eyebrow: "VELOCITY",
            title: "Fast Execution",
            description: "Clean iterative milestones with zero unnecessary friction.",
            linkText: "",
            href: "",
          },
          {
            icon: "Shield",
            eyebrow: "RELIABILITY",
            title: "Production Standards",
            description: "Hardened architecture built to perform seamlessly under load.",
            linkText: "",
            href: "",
          },
          {
            icon: "Sparkles",
            eyebrow: "CRAFT",
            title: "Thoughtful Design",
            description: "Responsive interfaces tuned down to typography and contrast.",
            linkText: "",
            href: "",
          },
        ],
        style: baseStyle,
      };
    case "pricing":
      return createBlockFromType("pricing", "saas-pricing");
    case "faq-accordion":
      return {
        id,
        enabled: true,
        layout: "faq-accordion",
        alignment: "center",
        badge: "ANSWERS",
        heading: "Frequently Asked Questions",
        description: "Everything clients commonly ask before getting started.",
        emitJsonLd: true,
        items: [
          {
            question: "How quickly do you respond to new inquiries?",
            answer: "We review and reply to every brief within 12 business hours.",
          },
          {
            question: "Can packages be tailored around existing teams?",
            answer: "Yes — we collaborate smoothly alongside in-house stakeholders and engineers.",
          },
        ],
        style: baseStyle,
      };
    case "testimonials":
      return {
        id,
        enabled: true,
        layout: "testimonials",
        alignment: "center",
        displayMode: "carousel",
        badge: "CLIENT TRUST",
        heading: "What Clients Say",
        description: "Verified feedback from recent engagements.",
        items: [
          {
            quote:
              "Clean execution from day one — the design quality and speed transformed how our brand presents online.",
            name: "Aarav Mehta",
            role: "Founder",
            company: "Northstar Labs",
            rating: 5,
            avatarUrl: "",
          },
          {
            quote:
              "Thoughtful communication, strong technical depth, and zero surprises at launch.",
            name: "Riya Sen",
            role: "Head of Digital",
            company: "Meridian Works",
            rating: 5,
            avatarUrl: "",
          },
        ],
        style: { ...baseStyle, surface: "low" },
      };
    case "logo-marquee":
      return {
        id,
        enabled: true,
        layout: "logo-marquee",
        alignment: "center",
        marquee: true,
        badge: "TRUSTED BY TEAMS",
        heading: "Partners & Collaborators",
        description: "",
        items: [
          { name: "Studio Partner", imageUrl: "", href: "" },
          { name: "Tech Partner", imageUrl: "", href: "" },
          { name: "Creative Co.", imageUrl: "", href: "" },
          { name: "Systems Inc.", imageUrl: "", href: "" },
        ],
        style: { ...baseStyle, padding: "compact" },
      };
    case "process-steps":
      return {
        id,
        enabled: true,
        layout: "process-steps",
        alignment: "left",
        badge: "HOW IT WORKS",
        heading: "From Initial Brief to Launch",
        description: "A transparent 3-step cadence built around predictable milestones.",
        items: [
          {
            stepNumber: "01",
            badge: "DISCOVERY",
            title: "Align on Scope & Goals",
            description: "Clarify audiences, priorities, timelines, and success metrics.",
          },
          {
            stepNumber: "02",
            badge: "BUILD",
            title: "Design & Implementation",
            description: "Iterative builds with continuous preview links and feedback.",
          },
          {
            stepNumber: "03",
            badge: "LAUNCH",
            title: "QA, SEO & Go-Live",
            description: "Performance validation, indexing readiness, and smooth handover.",
          },
        ],
        style: baseStyle,
      };
    case "stats-grid":
      return {
        id,
        enabled: true,
        layout: "stats-grid",
        alignment: "left",
        badge: "BY THE NUMBERS",
        heading: "Proven Delivery & Impact",
        description: "Consistent execution backed by measurable benchmarks.",
        items: [
          { value: "99.9%", label: "UPTIME SLA", subtext: "Hardened infrastructure" },
          { value: "< 12h", label: "RESPONSE TIME", subtext: "Direct team access" },
          { value: "100%", label: "CUSTOM FIT", subtext: "No bloated cookie-cutter templates" },
          { value: "24/7", label: "MONITORING", subtext: "Automated WAF & health checks" },
        ],
        style: { ...baseStyle, surface: "low" },
      };
    case "banner-cta":
    default:
      return {
        id,
        enabled: true,
        layout: "banner-cta",
        alignment: "center",
        mediaType: "image",
        mediaUrl: "",
        mobileMediaType: "image",
        mobileMediaUrl: "",
        imageAlt: "",
        badge: "READY TO START?",
        heading: "Let's Build Something Remarkable Together",
        description:
          "Share your goals or timeline and receive a tailored roadmap within one business day.",
        primaryCtaText: "Book Consultation",
        primaryCtaUrl: "/contact",
        secondaryCtaText: "Explore Services",
        secondaryCtaUrl: "/services",
        style: { ...baseStyle, surface: "dark" },
      };
  }
}
