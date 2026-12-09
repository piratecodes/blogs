import { cache } from "react";
import { notFound } from "next/navigation";
import ServiceDetailHeroSection from "@/components/services/ServiceDetailHeroSection";
import ServiceDetailContentSection from "@/components/services/ServiceDetailContentSection";
import ServiceDetailCTASection from "@/components/services/ServiceDetailCTASection";
import JsonLd from "@/components/seo/JsonLd";
import {
  getCachedBrandSettings,
  getCachedPageConfig,
  getCachedServiceBySlug,
  getCachedPublishedServices,
} from "@/lib/data/public";
import { getServicePreviewAdmin } from "@/actions/services";
import { buildMetadata } from "@/lib/seo/metadata";
import { resolvePageJsonLd } from "@/lib/seo/schema";

const loadServicePreview = cache((slug) => getServicePreviewAdmin(slug));

export const instant = false;

export async function generateStaticParams() {
  const services = await getCachedPublishedServices();
  return services
    .filter((svc) => svc.hasDetailPage)
    .map((svc) => ({ slug: svc.slug }));
}

export async function generateMetadata({ params, searchParams }) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const isPreview = sp?.preview === "1";
  const [brand, service] = await Promise.all([
    getCachedBrandSettings(),
    isPreview ? loadServicePreview(slug) : getCachedServiceBySlug(slug),
  ]);
  if (!service) notFound();

  return buildMetadata({
    title: service.seoMetaTitle || service.title,
    description: service.seoMetaDescription || service.description,
    canonical: service.seoCanonicalUrl || `/services/${service.slug}`,
    keywords: service.seoMetaKeywords,
    image: service.seoOgImage || service.imageUrl,
    imageAlt: service.seoOgImageAlt || service.imageAlt || service.title,
    noIndex: Boolean(service.seoIsNoIndex) || isPreview,
    brand,
  });
}

export default async function ServiceDetailPage({ params, searchParams }) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const isPreview = sp?.preview === "1";
  const [service, pageCfg] = await Promise.all([
    isPreview ? loadServicePreview(slug) : getCachedServiceBySlug(slug),
    getCachedPageConfig("services"),
  ]);

  if (!service) notFound();
  const showDraftBanner =
    isPreview && (!service.isPublished || !service.hasDetailPage);

  const schema = resolvePageJsonLd(service, {
    pageType: "Service",
    serviceName: service.title,
    title: service.title,
    description: service.description,
    url: service.seoCanonicalUrl || `/services/${service.slug}`,
    image: service.imageUrl || "",
    breadcrumbs: [
      { name: "Home", url: "/" },
      { name: "Services", url: "/services" },
      { name: service.title, url: `/services/${service.slug}` },
    ],
  });

  return (
    <>
      {showDraftBanner && (
        <div className="w-full bg-amber-500/15 border-b border-amber-500/30 py-2.5 px-4 text-center text-xs font-mono font-bold text-amber-500">
          ADMIN PREVIEW MODE — Service draft / detail page preview (not publicly indexed)
        </div>
      )}
      <JsonLd data={schema} />
      <ServiceDetailHeroSection service={service} />
      <ServiceDetailContentSection service={service} />
      <ServiceDetailCTASection config={pageCfg?.sections?.cta} />
    </>
  );
}
