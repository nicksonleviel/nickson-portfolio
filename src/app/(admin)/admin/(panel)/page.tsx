import Link from "next/link";
import { ArrowRight, Eye, FolderPlus, ImageUp, Rocket, UserPen } from "lucide-react";
import { loadAdminData } from "@/lib/auth/admin-data";
import { validateForPublish } from "@/services/publishing";
import { PageHeading, Panel, StatCard } from "@/components/admin/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Dashboard" };

function when(iso: string) {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(new Date(iso)) + " UTC";
}

export default async function OverviewPage() {
  const { draft, published, version, versions, changes } = await loadAdminData();
  const issues = validateForPublish(draft);
  const errors = issues.filter((i) => i.level === "error").length;
  const publishedCount = published?.projects.filter((p) => p.visibility === "visible").length ?? 0;
  const unpublishedProjects = Object.values(changes.projects).filter((s) => s !== "unchanged").length;
  const hiddenCount = draft.projects.filter((p) => p.visibility === "hidden").length;

  return (
    <>
      <PageHeading title="Dashboard" description="Content status and shortcuts. Edits stay in draft until you publish." />

      <section aria-label="Summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Published projects" value={publishedCount} hint="Visible on the live site" />
        <StatCard label="Projects with changes" value={unpublishedProjects} hint={`${hiddenCount} hidden from visitors`} />
        <StatCard label="Experience entries" value={draft.experience.length} />
        <StatCard label="Education entries" value={draft.education.length} />
        <StatCard label="Certifications and awards" value={draft.certifications.length} />
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Panel title="Publishing status" className="lg:col-span-2">
          <div className="flex flex-wrap items-center gap-3">
            {changes.total === 0 ? (
              <Badge tone="cool">Draft matches live</Badge>
            ) : (
              <Badge tone="accent">{changes.total} unpublished change(s)</Badge>
            )}
            {version ? (
              <span className="text-sm text-muted">
                Live: version {version.number}, published {when(version.createdAt)}
              </span>
            ) : (
              <span className="text-sm text-muted">Nothing is published yet.</span>
            )}
          </div>
          {errors > 0 && (
            <p className="mt-4 text-sm text-accent-text">
              {errors} issue(s) block publishing.{" "}
              <Link href="/admin/publishing" className="underline underline-offset-4">
                Review
              </Link>
            </p>
          )}
          <div className="mt-6 flex flex-wrap gap-2">
            <Button asChild size="sm">
              <Link href="/admin/publishing">
                <Rocket />
                Open publishing
              </Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link href="/admin/preview/en" target="_blank">
                <Eye />
                Preview draft
              </Link>
            </Button>
          </div>
        </Panel>

        <Panel title="Quick actions">
          <ul className="-my-1 divide-y divide-border">
            {[
              { href: "/admin/projects/new", label: "New project", icon: FolderPlus },
              { href: "/admin/profile", label: "Edit profile", icon: UserPen },
              { href: "/admin/media", label: "Upload media", icon: ImageUp },
            ].map(({ href, label, icon: Icon }) => (
              <li key={href}>
                <Link href={href} className="group flex min-h-12 items-center justify-between gap-3 text-sm transition-colors hover:text-accent-text">
                  <span className="flex items-center gap-3">
                    <Icon className="size-4 text-muted" aria-hidden />
                    {label}
                  </span>
                  <ArrowRight className="size-4 text-muted transition-transform group-hover:translate-x-0.5" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel title="Recent publications" className="mt-6">
        {versions.length === 0 ? (
          <p className="text-sm text-muted">No versions yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {versions.slice(0, 5).map((v) => (
              <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="text-sm font-medium">
                    Version {v.number} {v.active && <Badge tone="cool" className="ml-2">Live</Badge>}
                  </p>
                  <p className="mt-0.5 truncate text-[0.8125rem] text-muted">{v.note || "No note"}</p>
                </div>
                <p className="font-mono text-xs text-muted">{when(v.createdAt)}</p>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
