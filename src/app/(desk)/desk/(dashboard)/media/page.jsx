import { Suspense } from "react";
import { connection } from "next/server";
import { getMediaAssetsAdmin } from "@/actions/media";
import { requireDeskPermission } from "@/actions/auth";
import { PERMISSIONS } from "@/lib/rbac";
import MediaLibraryClient from "@/components/admin/media/MediaLibraryClient";

export const metadata = { title: "Media Library" };

async function MediaData() {
  await connection();
  await requireDeskPermission(PERMISSIONS.MEDIA_LIBRARY_VIEW);
  const data = await getMediaAssetsAdmin({ limit: 300 });
  return (
    <MediaLibraryClient
      initialAssets={data.assets || []}
      initialFolders={data.folders || []}
    />
  );
}

export default function MediaLibraryPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-xs font-mono text-on-surface-variant">
          Loading media library...
        </div>
      }
    >
      <MediaData />
    </Suspense>
  );
}
