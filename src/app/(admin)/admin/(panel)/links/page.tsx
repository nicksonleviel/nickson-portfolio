import { loadAdminData } from "@/lib/auth/admin-data";
import { pageUrl } from "@/lib/seo/site";
import { PageHeading } from "@/components/admin/ui";
import { LinkManager, type LinkRow } from "@/features/links/link-manager";

export const metadata = { title: "Application links" };

export default async function LinksPage() {
  const { repo, draft, published } = await loadAdminData();
  const links = await repo.listLinks();
  // Only a published focus works for visitors, so only those are offered.
  const focuses = [...(published?.siteConfig.focuses ?? [])].sort((a, b) => a.order - b.order).map((f) => ({ id: f.id, name: f.name.en || f.id }));
  const titles = new Map([...(published?.projects ?? []), ...draft.projects].map((p) => [p.slug, p.title.en || p.slug]));

  const rows = links.map((l): LinkRow => {
    const focus = focuses.find((f) => f.id === l.focus);
    const query = new URLSearchParams({ ...(l.focus && { focus: l.focus }), ref: l.code });
    return {
      code: l.code,
      label: l.label,
      url: `${pageUrl(l.locale, "/").replace(/\/?$/, l.locale === "en" ? "/" : "")}?${query}`,
      focusName: l.focus ? (focus?.name ?? l.focus) : null,
      focusMissing: !!l.focus && !focus,
      created: l.createdAt.slice(0, 10),
      visits: l.visits,
      lastVisit: l.lastVisit,
      projects: Object.entries(l.projects)
        .map(([slug, views]) => ({ slug, title: titles.get(slug) ?? slug, views }))
        .sort((a, b) => b.views - a.views),
    };
  });

  return (
    <>
      <PageHeading
        title="Application links"
        description="A link for each application shows you whether it was opened and which projects were viewed. Links work immediately, without publishing."
      />
      {published && !published.siteConfig.analyticsEnabled && (
        <p role="status" className="mb-6 rounded-md border border-border-strong bg-surface p-3.5 text-[0.8125rem] text-muted">
          Counting is switched off in Settings, so visits through these links are not recorded.
        </p>
      )}
      <LinkManager links={rows} focuses={focuses} />
      <p className="mt-6 text-[0.8125rem] leading-relaxed text-muted">
        A visit is counted each time someone opens the link, so the same person can count twice, and so do you when you test it. Visitors whose browser asks not
        to be tracked are not counted. Days are in UTC.
      </p>
    </>
  );
}
