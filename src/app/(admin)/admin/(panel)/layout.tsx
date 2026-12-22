import { Suspense, type ReactNode } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { UploadModeProvider } from "@/features/media/upload-mode";
import { requireAdmin } from "@/lib/auth/admin";
import { getUploadMode } from "@/lib/cloudinary/config";
import { isPrototypeMode } from "@/lib/env";
import { getRepositories } from "@/repositories";
import { summarizeChanges, validateForPublish } from "@/services/publishing";

// Authenticated, per-request screens: navigations are allowed to wait on the server.
export const instant = false;

function FrameSkeleton() {
  return (
    <div className="min-h-dvh bg-background p-8" aria-busy="true" aria-label="Loading admin">
      <Skeleton className="mb-6 h-8 w-64" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

async function Frame({ children }: { children: ReactNode }) {
  await requireAdmin();
  const repo = await getRepositories();
  const [draft, published] = await Promise.all([repo.getDraft(), repo.getPublished()]);
  const changes = summarizeChanges(draft, published?.content ?? null);

  return (
    <AdminShell
      prototype={isPrototypeMode()}
      status={{
        changes: changes.total,
        issues: validateForPublish(draft),
        activeVersion: published?.version.number ?? null,
      }}
    >
      <UploadModeProvider mode={getUploadMode()}>{children}</UploadModeProvider>
    </AdminShell>
  );
}

export default function PanelLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<FrameSkeleton />}>
      <Frame>{children}</Frame>
    </Suspense>
  );
}
