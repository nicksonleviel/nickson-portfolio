import Link from "next/link";
import { Info } from "lucide-react";
import { loadAdminData } from "@/lib/auth/admin-data";
import { cn } from "@/lib/utils";
import { EmptyAdminState, PageHeading, Panel, StatCard } from "@/components/admin/ui";
import { DailyChart } from "@/features/analytics/daily-chart";

export const metadata = { title: "Analytics" };

function Bar({ value, max }: { value: number; max: number }) {
  return (
    <span aria-hidden className="block h-1.5 overflow-hidden rounded-full bg-elevated">
      <span className="block h-full rounded-full bg-accent" style={{ width: `${max ? (value / max) * 100 : 0}%` }} />
    </span>
  );
}

export default async function AnalyticsPage({ searchParams }: PageProps<"/admin/analytics">) {
  const sp = await searchParams;
  const range = sp.range === "7" ? 7 : 30;
  const { repo, draft } = await loadAdminData();
  const report = await repo.getReport(range);
  const titles = new Map(draft.projects.map((p) => [p.slug, p.title.en || p.slug]));
  const topPageMax = Math.max(1, ...report.topPages.map((p) => p.views));
  const topProjMax = Math.max(1, ...report.topProjects.map((p) => p.views));
  const avg = Math.round(report.totalViews / report.daily.length);

  return (
    <>
      <PageHeading
        title="Analytics"
        description="Aggregate page-view counts. Visible only to you."
        actions={
          <div role="group" aria-label="Date range" className="inline-flex rounded-md border border-border p-1">
            {[7, 30].map((d) => (
              <Link
                key={d}
                href={`/admin/analytics?range=${d}`}
                aria-current={range === d ? "true" : undefined}
                className={cn("rounded-sm px-4 py-1.5 text-[0.8125rem] transition-colors", range === d ? "bg-elevated text-foreground" : "text-muted hover:text-foreground")}
              >
                {d} days
              </Link>
            ))}
          </div>
        }
      />

      {report.synthetic && (
        <p className="mb-6 flex items-start gap-2.5 rounded-md border border-border-strong bg-surface p-3.5 text-[0.8125rem] leading-relaxed text-muted">
          <Info className="mt-0.5 size-4 shrink-0 text-cool" aria-hidden />
          Prototype data. These numbers are generated for layout review and are not measurements. Real aggregate counts are collected in Phase 5.
        </p>
      )}

      {!report.synthetic && (
        <p className="mb-6 text-[0.8125rem] leading-relaxed text-muted">
          These are page views, not visitors. English and Indonesian views are added together. Search-engine crawlers, scripts, visitors whose browser sends
          Do Not Track, the admin area and draft previews are not counted. Days are in UTC.
        </p>
      )}
      <section aria-label="Totals" className="grid gap-4 sm:grid-cols-3">
        <StatCard label={`Page views, ${range} days`} value={report.totalViews.toLocaleString("en")} hint="Not unique visitors" />
        <StatCard label="Average per day" value={avg} />
        <StatCard label="Most viewed page" value={<span className="text-xl">{report.topPages[0]?.path ?? "-"}</span>} />
      </section>

      <Panel title="Daily page views" className="mt-6">
        <DailyChart data={report.daily} />
      </Panel>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Top pages">
          {report.topPages.length === 0 ? (
            <EmptyAdminState title="No data yet" body="Views appear once the site receives traffic." />
          ) : (
            <ol className="space-y-4">
              {report.topPages.map((p) => (
                <li key={p.path}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
                    <span className="truncate font-mono text-[0.8125rem]">{p.path}</span>
                    <span className="font-mono text-xs text-muted">{p.views}</span>
                  </div>
                  <Bar value={p.views} max={topPageMax} />
                </li>
              ))}
            </ol>
          )}
        </Panel>
        <Panel title="Popular projects" description="Top 5 by project page views.">
          {report.topProjects.length === 0 ? (
            <EmptyAdminState title="No project views yet" body="Project views are counted per case-study page." />
          ) : (
            <ol className="space-y-4">
              {report.topProjects.map((p) => (
                <li key={p.slug}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
                    <span className="truncate">{titles.get(p.slug) ?? p.slug}</span>
                    <span className="font-mono text-xs text-muted">{p.views}</span>
                  </div>
                  <Bar value={p.views} max={topProjMax} />
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </div>
    </>
  );
}
