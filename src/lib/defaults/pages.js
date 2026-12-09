export const DEFAULT_PAGE_CONFIGS = {
  landing: {
    pageKey: "landing",
    seoMetaTitle: "Home | Services & Blogs",
    seoMetaDescription:
      "Explore our featured services, stories, and latest updates.",
    sections: {
      hero: {
        enabled: true,
        heroMode: "single", // 'single' | 'carousel'
        alignment: "left",
        mediaType: "image", // 'image' | 'video'
        mediaUrl:
          "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1600&q=80",
        mediaAlt: "Brand workspace and curated offerings",
        eyebrow: "WELCOME TO OUR STUDIO",
        heading: "Quality Services Built Around Your Brand",
        description:
          "Explore signature offerings, stories, and fresh updates crafted to serve your audience.",
        primaryCtaText: "Explore Services",
        primaryCtaUrl: "/services",
        secondaryCtaText: "Get in Touch",
        secondaryCtaUrl: "/contact",
        slides: [
          {
            id: "slide-1",
            mediaType: "image",
            mediaUrl:
              "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1600&q=80",
            mediaAlt: "Brand workspace and curated offerings",
            eyebrow: "WELCOME TO OUR STUDIO",
            heading: "Quality Services Built Around Your Brand",
            description:
              "Explore signature offerings, stories, and fresh updates crafted to serve your audience.",
            primaryCtaText: "Explore Services",
            primaryCtaUrl: "/services",
            secondaryCtaText: "Get in Touch",
            secondaryCtaUrl: "/contact",
          },
        ],
      },
      valueMetrics: {
        enabled: true,
        alignment: "left",
        eyebrow: "WHY WORK WITH US",
        heading: "Crafted with Care & Built Around Quality",
        description:
          "Every service and story is shaped to give our clients clarity, reliability, and an exceptional experience.",
        items: [
          {
            label: "QUALITY STANDARD",
            value: "100%",
            subtext: "Attention to every detail",
          },
          {
            label: "RESPONSE TIME",
            value: "< 12 HRS",
            subtext: "Friendly, direct support",
          },
          {
            label: "CLIENT FOCUS",
            value: "Tailored",
            subtext: "Made for your goals",
          },
        ],
      },
      serviceShowcase: {
        enabled: true,
        alignment: "left",
        eyebrow: "OUR OFFERINGS",
        heading: "Signature Services Tailored to You",
        description:
          "Discover our curated services designed around craftsmanship, quality, and dependable results.",
        ctaText: "View All Services",
        ctaUrl: "/services",
        maxItems: 6,
        layoutVariant: "carousel", // 'carousel' | 'grid'
      },
      recentBlogs: {
        enabled: true,
        alignment: "left",
        eyebrow: "OUR JOURNAL",
        heading: "Recent Blogs & Stories",
        description:
          "Guides, behind-the-scenes stories, and fresh updates organized by topic.",
        ctaText: "Browse All Blogs",
        ctaUrl: "/blog",
        maxItems: 6,
      },
      promoCarousel: {
        enabled: false,
        placement: "after-services", // 'after-hero' | 'after-metrics' | 'after-services' | 'after-blogs' | 'before-cta'
        alignment: "left",
        eyebrow: "SPOTLIGHT",
        heading: "Featured Highlights",
        description: "",
        slides: [
          {
            id: "promo-1",
            mediaType: "image",
            mediaUrl: "",
            mobileMediaType: "image",
            mobileMediaUrl: "",
            mediaAlt: "Featured showcase highlight",
            eyebrow: "HIGHLIGHT",
            heading: "Crafted Solutions Built Around Quality",
            description:
              "Showcase a campaign, milestone, or signature offering in a responsive carousel.",
            ctaText: "Explore Services",
            ctaUrl: "/services",
          },
        ],
      },
      dynamicSections: [],
      closingCta: {
        enabled: true,
        alignment: "center",
        eyebrow: "GET STARTED",
        heading: "Ready to Work Together?",
        description:
          "Have a question, custom request, or project in mind? Reach out and let’s start a conversation.",
        primaryCtaText: "Contact Us",
        primaryCtaUrl: "/contact",
        secondaryCtaText: "Explore Services",
        secondaryCtaUrl: "/services",
      },
    },
  },

  services: {
    pageKey: "services",
    seoMetaTitle: "Services | What We Offer",
    seoMetaDescription:
      "Discover our full range of tailored services and offerings.",
    sections: {
      hero: {
        enabled: true,
        alignment: "left",
        eyebrow: "OUR SERVICES",
        badgeText: "TAILORED QUALITY",
        heading: "Services Crafted for Modern Brands & Clients",
        description:
          "Every offering is thoughtfully designed around reliability, clear communication, and lasting value.",
        ctaText: "",
        ctaUrl: "/contact",
        heroImages: [
          {
            url: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1200&q=80",
            alt: "Collaborative service planning and showcase",
          },
        ],
      },
      cards: {
        enabled: true,
        alignment: "left",
        eyebrow: "SERVICE DIRECTORY",
        heading: "What We Offer",
        description:
          "Explore our services below or open any dedicated page for complete details.",
        columns: 3,
      },
      promoCarousel: {
        enabled: false,
        placement: "after-hero", // 'top' | 'after-hero' | 'after-cards' | 'before-cta'
        alignment: "left",
        eyebrow: "FEATURED SHOWCASE",
        heading: "Signature Offerings & Visual Highlights",
        description: "",
        slides: [
          {
            id: "service-promo-1",
            mediaType: "image",
            mediaUrl: "",
            mobileMediaType: "image",
            mobileMediaUrl: "",
            mediaAlt: "Service visual highlight",
            eyebrow: "FEATURED",
            heading: "Tailored Packages & Dedicated Support",
            description:
              "Highlight featured service bundles, visual showcases, or client workflows here.",
            ctaText: "Request Quote",
            ctaUrl: "/contact",
          },
        ],
      },
      dynamicSections: [],
      cta: {
        enabled: true,
        alignment: "center",
        eyebrow: "CUSTOM REQUESTS",
        heading: "Looking for Something Tailored?",
        description:
          "Tell us what you need and our team will get back to you promptly with options.",
        primaryCtaText: "Get in Touch",
        primaryCtaUrl: "/contact",
        secondaryCtaText: "Read Our Blogs",
        secondaryCtaUrl: "/blog",
      },
    },
  },

  blog: {
    pageKey: "blog",
    seoMetaTitle: "Blogs | Stories, Guides & Updates",
    seoMetaDescription:
      "Read our latest blogs, guides, and stories across categories.",
    sections: {
      hero: {
        enabled: true,
        alignment: "left",
        eyebrow: "OUR BLOG",
        badgeText: "CURATED STORIES & GUIDES",
        heading: "Stories, Guides & Fresh Updates",
        description:
          "Explore helpful guides, seasonal spotlights, and updates organized cleanly across our blog categories.",
        ctaText: "",
        ctaUrl: "/contact",
      },
      listing: {
        enabled: true,
        layoutMode: "cards", // 'cards' | 'list'
        showFeaturedSpotlight: true,
        showSearch: true,
        featuredLabel: "Latest Update",
        recentHeading: "Latest Blogs",
        relatedHeading: "Continue Reading",
        tocHeading: "On This Page",
        faqHeading: "Frequently Asked Questions",
      },
      cta: {
        enabled: true,
        alignment: "center",
        eyebrow: "WORK WITH US",
        heading: "Have a Question About What You Read?",
        description:
          "Explore our services or send us a message to discuss how we can help.",
        primaryCtaText: "Get in Touch",
        primaryCtaUrl: "/contact",
        secondaryCtaText: "View Services",
        secondaryCtaUrl: "/services",
      },
    },
  },

  contact: {
    pageKey: "contact",
    seoMetaTitle: "Contact | Reach Out to Us",
    seoMetaDescription:
      "Get in touch with us for service inquiries, custom requests, or collaborations.",
    sections: {
      hero: {
        enabled: true,
        alignment: "left",
        eyebrow: "CONTACT US",
        heading: "Let’s Start a Conversation",
        description:
          "Have a question, custom order, or service request? Send us a note and we will reply directly.",
      },
      form: {
        enabled: true,
        formTitle: "Send Us a Message",
        formSubtitle: "Typical response time: under 12 hours.",
        submitButtonText: "Send Message",
        ndaLabel: "Keep details strictly confidential",
        successHeading: "Message Received",
        successMessage:
          "Thank you for reaching out. We will review your message and reply shortly.",
        scopeOptions: [
          { value: "general", label: "New Service / Order Inquiry" },
          { value: "custom", label: "Custom Request / Consultation" },
          { value: "support", label: "Support / Follow-up" },
          { value: "other", label: "Collaboration / Other" },
        ],
      },
      faq: {
        enabled: true,
        alignment: "left",
        eyebrow: "COMMON QUESTIONS",
        heading: "Frequently Asked Questions",
        items: [
          {
            question: "How quickly do you respond to new inquiries?",
            answer:
              "Most inquiries receive a direct personal response within 12 business hours.",
          },
          {
            question: "Can we request a custom package or consultation?",
            answer:
              "Yes. Share your preferences in the message box and we will tailor a recommendation for you.",
          },
        ],
      },
    },
  },

  about: {
    pageKey: "about",
    seoMetaTitle: "About Us | Our Story & Values",
    seoMetaDescription:
      "Learn who we are, what drives our craftsmanship, and how we serve our clients.",
    sections: {
      hero: {
        enabled: true,
        alignment: "left",
        eyebrow: "ABOUT US",
        badgeText: "OUR STORY & MISSION",
        heading: "Craftsmanship, Care & Lasting Trust",
        description:
          "We pair dedicated expertise with thoughtful service so every client experience feels effortless, transparent, and dependable.",
        ctaText: "Get in Touch",
        ctaUrl: "/contact",
        imageUrl:
          "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=80",
        imageAlt: "Our team collaborating",
      },
      dynamicSections: [
        {
          id: "about-story",
          layout: "split-left",
          badge: "WHO WE ARE",
          heading: "Built Around Quality & Personal Attention",
          description:
            "Every detail matters. From initial consultation to final delivery, our team focuses on consistency, clear communication, and reliable results.",
          imageUrl:
            "https://images.unsplash.com/photo-1497215728101-856f4ea42174?auto=format&fit=crop&w=1200&q=80",
          imageAlt: "Studio workspace",
          bullets: [
            "Dedicated quality checks at every step",
            "Transparent timelines and clear communication",
            "Tailored solutions built around real client needs",
            "Long-term support after delivery",
          ],
        },
        {
          id: "about-values",
          layout: "cards",
          badge: "CORE PRINCIPLES",
          heading: "How We Work With Clients",
          description:
            "Simple values that guide every project, order, and conversation.",
          imageUrl: "",
          imageAlt: "",
          bullets: [
            "Honest guidance & zero hidden surprises",
            "Careful attention to detail & craft",
            "Responsive support whenever you reach out",
          ],
        },
      ],
      cta: {
        enabled: true,
        alignment: "left",
        eyebrow: "WORK WITH US",
        heading: "Ready to Start Together?",
        description:
          "Explore our services or send us a message to discuss how we can help.",
        primaryCtaText: "Contact Us",
        primaryCtaUrl: "/contact",
        secondaryCtaText: "Explore Services",
        secondaryCtaUrl: "/services",
      },
    },
  },

  privacy: {
    pageKey: "privacy",
    seoMetaTitle: "Privacy Policy",
    seoMetaDescription:
      "Learn how we collect, use, protect, and respect your personal information.",
    sections: {
      hero: {
        enabled: true,
        eyebrow: "LEGAL",
        heading: "Privacy Policy",
        description:
          "How we collect, protect, and handle your information across our website and services.",
        effectiveDate: "Effective Date: December 2026",
      },
      legalSections: [
        {
          id: "introduction",
          title: "Introduction",
          content:
            "<p>We respect your privacy and are committed to safeguarding personal information you share when browsing our website, reading our blog, or submitting service inquiries.</p>",
        },
        {
          id: "information-collected",
          title: "Information We Collect",
          content:
            "<p>When you submit our contact form or communicate with us, we may collect your name, email address, phone number, and inquiry details solely to respond to your request.</p>",
        },
        {
          id: "how-we-use-data",
          title: "How We Use Data",
          content:
            "<p>Your information is used to answer inquiries, deliver requested services, improve site reliability, and maintain security against automated abuse.</p>",
        },
        {
          id: "data-security",
          title: "Data Retention & Security",
          content:
            "<p>We keep inquiry records only as long as necessary to serve you and apply strict server-side access controls to protect stored records.</p>",
        },
        {
          id: "contact-privacy",
          title: "Contact Us",
          content:
            "<p>If you have any questions about this Privacy Policy or wish to update or delete your inquiry details, please reach out through our Contact page.</p>",
        },
      ],
    },
  },

  terms: {
    pageKey: "terms",
    seoMetaTitle: "Terms & Conditions",
    seoMetaDescription:
      "Review our terms of service, guidelines, and general policies.",
    sections: {
      hero: {
        enabled: true,
        eyebrow: "LEGAL",
        heading: "Terms & Conditions",
        description:
          "General service guidelines, client responsibilities, and website terms of use.",
        effectiveDate: "Effective Date: December 2026",
      },
      legalSections: [
        {
          id: "service-scope",
          title: "Service Scope & Engagement",
          content:
            "<p>All services, timelines, and deliverables are confirmed in writing prior to work starting. Any custom requests outside the agreed scope will be quoted separately.</p>",
        },
        {
          id: "turnaround-delivery",
          title: "Turnaround & Delivery",
          content:
            "<p>Estimated delivery schedules depend on timely client feedback and required materials. We notify clients promptly if any external factor affects timelines.</p>",
        },
        {
          id: "payments",
          title: "Payments & Billing",
          content:
            "<p>Payment milestones and accepted methods are shared on your service proposal or invoice. Work commences upon mutual confirmation.</p>",
        },
        {
          id: "general-terms",
          title: "General Provisions",
          content:
            "<p>We reserve the right to update these terms periodically to reflect operational improvements. Continued use of this website constitutes acceptance of current terms.</p>",
        },
      ],
    },
  },

  navigation: {
    pageKey: "navigation",
    sections: {
      header: {
        sticky: true,
        showSearchTrigger: true,
        ctaEnabled: true,
        ctaText: "Contact Us",
        ctaUrl: "/contact",
        links: [
          { label: "Home", href: "/", enabled: true },
          { label: "Services", href: "/services", enabled: true },
          { label: "Blog", href: "/blog", enabled: true },
          { label: "Contact", href: "/contact", enabled: true },
        ],
      },
      footer: {
        headline: "Crafted with care. Built for people who value quality.",
        description:
          "A modern brand publication and service platform focused on clarity, style, and lasting quality.",
        watermarkText: "STUDIO",
        copyrightText: "All rights reserved.",
        showRssLink: true,
        showLlmsLink: true,
        showContactLink: true,
        showAboutLink: true,
        showPrivacyLink: true,
        showTermsLink: true,
        columns: [
          {
            title: "Explore",
            links: [
              { label: "Home", href: "/" },
              { label: "Services", href: "/services" },
              { label: "Blog", href: "/blog" },
              { label: "Contact", href: "/contact" },
            ],
          },
        ],
      },
      floatingContact: {
        enabled: true,
        label: "Quick Contact",
        showPhone: true,
        showWhatsapp: true,
        showEmail: true,
      },
    },
  },
};
