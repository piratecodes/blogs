import { Suspense } from "react";
import NotFoundView from "@/components/shared/NotFoundView";
import { getCachedBrandSettings } from "@/lib/data/public";

async function PublicNotFoundContent() {
  let brand = null;
  try {
    brand = await getCachedBrandSettings();
  } catch {
    brand = null;
  }

  return <NotFoundView brand={brand} />;
}

export default function PublicNotFound() {
  return (
    <Suspense fallback={<NotFoundView />}>
      <PublicNotFoundContent />
    </Suspense>
  );
}
