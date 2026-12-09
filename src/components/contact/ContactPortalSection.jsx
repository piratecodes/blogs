"use client";

import { useState, useEffect } from "react";
import PhoneInput from "react-phone-number-input";
import "react-phone-number-input/style.css";
import Confetti from "react-confetti";
import toast from "react-hot-toast";
import { Mail, MapPin, Phone, Copy, Check, ArrowRight, Loader2, Shield, CheckCircle2 } from "lucide-react";
import { FaGithub, FaLinkedin, FaXTwitter, FaInstagram } from "react-icons/fa6";
import ToggleSwitch from "@/components/shared/ToggleSwitch";
import StyledSelect from "@/components/shared/StyledSelect";
import { createLead } from "@/actions/leads";
import { sanitizePublicUrl } from "@/lib/url-validation";

export default function ContactPortalSection({ formConfig = {}, company = {} }) {
  const scopeOptions = formConfig.scopeOptions || [
    { value: "general", label: "New Service / Order Inquiry" },
    { value: "consulting", label: "General Question / Collaboration" },
  ];

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [phone, setPhone] = useState("");
  const [scope, setScope] = useState(scopeOptions[0]?.label || "");
  const [timeline, setTimeline] = useState("immediate");
  const [requiresNda, setRequiresNda] = useState(false);
  const [dims, setDims] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const updateDims = () => {
      setDims({ width: window.innerWidth, height: window.innerHeight });
    };
    updateDims();
    window.addEventListener("resize", updateDims, { passive: true });
    return () => window.removeEventListener("resize", updateDims);
  }, []);

  if (formConfig.enabled === false) return null;

  const handleCopyEmail = async () => {
    if (!company?.email) return;
    try {
      await navigator.clipboard.writeText(company.email);
      setCopied(true);
      toast.success("Email copied!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy email.");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData(e.currentTarget);
      if (phone) fd.set("phone", phone);
      fd.set("timeline", timeline);

      const res = await createLead(fd);
      if (res?.success) {
        setSubmitted(true);
        toast.success("Message sent!");
      } else {
        toast.error(res?.error || "Submission failed");
      }
    } catch {
      toast.error("Network error submitting inquiry. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const socials = [
    { href: company?.linkedin, icon: FaLinkedin, label: "LinkedIn" },
    { href: company?.github, icon: FaGithub, label: "GitHub" },
    { href: company?.twitter, icon: FaXTwitter, label: "Twitter" },
    { href: company?.instagram, icon: FaInstagram, label: "Instagram" },
  ]
    .map((s) => ({ ...s, href: sanitizePublicUrl(s.href, "") }))
    .filter((s) => Boolean(s.href));

  return (
    <section className="w-full py-8 lg:py-11 bg-surface-container-low/50">
      {submitted && dims.width > 0 && (
        <Confetti
          width={dims.width}
          height={dims.height}
          recycle={false}
          numberOfPieces={220}
        />
      )}

      <div className="container px-4 sm:px-6 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Direct Channels */}
        <div className="lg:col-span-5 space-y-6">
          <div className="p-7 rounded-3xl bg-surface-container-lowest border border-surface-container-highest shadow-sm space-y-5">
            <h2 className="font-display text-xl font-extrabold text-on-surface">
              Contact Information
            </h2>

            {company?.email && (
              <div className="p-4 rounded-2xl bg-surface-container flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Mail className="w-5 h-5 text-primary shrink-0" />
                  <span className="text-sm font-mono text-on-surface truncate">
                    {company.email}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="p-2 rounded-xl bg-surface-container-lowest text-primary hover:bg-primary hover:text-on-primary transition-colors"
                  aria-label="Copy email"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            )}

            {company?.phone && (
              <div className="flex items-center gap-3 text-sm text-on-surface-variant">
                <Phone className="w-4 h-4 text-primary shrink-0" />
                <span>{company.phone}</span>
              </div>
            )}

            {company?.address && (
              <div className="flex items-center gap-3 text-sm text-on-surface-variant">
                <MapPin className="w-4 h-4 text-primary shrink-0" />
                <span>{company.address}</span>
              </div>
            )}

            {socials.length > 0 && (
              <div className="flex gap-2.5 pt-3 border-t border-surface-container-highest">
                {socials.map((s) => {
                  const Icon = s.icon;
                  return (
                    <a
                      key={s.label}
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-10 h-10 rounded-xl bg-surface-container flex items-center justify-center text-secondary hover:bg-primary hover:text-on-primary transition-colors"
                    >
                      <Icon className="w-4 h-4" />
                    </a>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right: Portal Form */}
        <div className="lg:col-span-7">
          {submitted ? (
            <div className="p-10 rounded-3xl bg-surface-container-lowest border border-primary/30 shadow-xl text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-full bg-primary/15 text-primary flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="font-display text-2xl font-black text-on-surface">
                {formConfig.successHeading || "Message Received"}
              </h3>
              <p className="text-sm text-secondary max-w-md mx-auto">
                {formConfig.successMessage ||
                  "Thank you for reaching out. We will review your inquiry and reply shortly."}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setPhone("");
                  setScope(scopeOptions[0]?.label || "");
                  setTimeline("immediate");
                  setRequiresNda(false);
                }}
                className="px-6 py-2.5 rounded-full bg-primary text-on-primary text-xs font-display font-bold uppercase tracking-widest"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="p-7 sm:p-9 rounded-3xl bg-surface-container-lowest border border-surface-container-highest shadow-xl space-y-5"
            >
              <div>
                <h2 className="font-display text-2xl font-extrabold text-on-surface">
                  {formConfig.formTitle || "Send Us a Message"}
                </h2>
                {formConfig.formSubtitle && (
                  <p className="text-xs text-secondary mt-1">
                    {formConfig.formSubtitle}
                  </p>
                )}
              </div>

              {/* Honeypot Trap */}
              <input
                type="text"
                name="company_fax"
                tabIndex={-1}
                autoComplete="off"
                className="hidden"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="contact-firstName"
                    className="block text-xs font-semibold uppercase tracking-wider text-secondary mb-1"
                  >
                    First Name *
                  </label>
                  <input
                    id="contact-firstName"
                    type="text"
                    name="firstName"
                    required
                    className="w-full px-4 py-3 rounded-xl bg-surface-container border border-surface-container-highest text-sm text-on-surface focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="contact-lastName"
                    className="block text-xs font-semibold uppercase tracking-wider text-secondary mb-1"
                  >
                    Last Name
                  </label>
                  <input
                    id="contact-lastName"
                    type="text"
                    name="lastName"
                    className="w-full px-4 py-3 rounded-xl bg-surface-container border border-surface-container-highest text-sm text-on-surface focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-xs font-semibold uppercase tracking-wider text-secondary mb-1"
                  >
                    Email *
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    name="email"
                    required
                    className="w-full px-4 py-3 rounded-xl bg-surface-container border border-surface-container-highest text-sm text-on-surface focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="contact-phone"
                    className="block text-xs font-semibold uppercase tracking-wider text-secondary mb-1"
                  >
                    Phone / WhatsApp
                  </label>
                  <PhoneInput
                    id="contact-phone"
                    international
                    defaultCountry="IN"
                    value={phone}
                    onChange={setPhone}
                    className="w-full px-3 py-2.5 rounded-xl bg-surface-container border border-surface-container-highest text-sm text-on-surface"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-secondary mb-1">
                    Scope
                  </label>
                  <StyledSelect
                    name="scope"
                    value={scope}
                    onChange={setScope}
                    options={scopeOptions.map((opt) => ({
                      value: opt.label,
                      label: opt.label,
                    }))}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-secondary mb-1">
                    Timeline
                  </label>
                  <StyledSelect
                    value={timeline}
                    onChange={setTimeline}
                    options={[
                      { value: "immediate", label: "Immediate" },
                      { value: "quarterly", label: "1 - 3 Months" },
                      { value: "exploring", label: "Just Exploring" },
                    ]}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="contact-comments"
                  className="block text-xs font-semibold uppercase tracking-wider text-secondary mb-1"
                >
                  Message / Details
                </label>
                <textarea
                  id="contact-comments"
                  name="comments"
                  rows={4}
                  className="w-full px-4 py-3 rounded-xl bg-surface-container border border-surface-container-highest text-sm text-on-surface focus:border-primary focus:outline-none"
                />
              </div>

              <div className="p-3.5 rounded-2xl bg-surface-container border border-surface-container-highest flex items-center gap-3">
                <Shield className="w-4 h-4 text-primary shrink-0" />
                <div className="flex-1 min-w-0">
                  <ToggleSwitch
                    name="requiresNda"
                    checked={requiresNda}
                    onChange={setRequiresNda}
                    label={
                      formConfig.ndaLabel ||
                      "Keep details strictly confidential"
                    }
                    size="sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-full bg-primary text-on-primary hover:bg-primary-container font-display text-xs font-bold uppercase tracking-widest transition-all shadow-md"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <span>{formConfig.submitButtonText || "Send Message"}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
