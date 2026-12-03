import Link from "next/link";
import type { ContentSnapshot, Locale } from "@/lib/validation/content";
import { hasText, loc } from "@/lib/i18n/localize";
import { buildHref, type RouteBase } from "@/lib/i18n/routes";
import { getT } from "@/i18n/messages";
import { PrivacyDialog } from "./privacy-dialog";
import { visibleNav } from "./nav-items";

export function Footer({ content, locale, base, year }: { content: ContentSnapshot; locale: Locale; base: RouteBase; year: number }) {
  const t = getT(locale);
  const { profile, siteConfig } = content;
  const items = visibleNav(content, locale);
  const notice = siteConfig.privacy.noticeEnabled && hasText(siteConfig.privacy.notice) ? loc(siteConfig.privacy.notice, locale) : null;
  const name = profile.fullName.trim() || siteConfig.siteName;

  return (
    <footer className="border-t border-border-subtle">
      <div className="container-page grid gap-10 py-12 md:grid-cols-12">
        <div className="md:col-span-5">
          <p className="text-base font-semibold tracking-tight">{name}</p>
          {hasText(profile.title) && <p className="mt-1 text-sm text-muted">{loc(profile.title, locale)}</p>}
        </div>

        <nav aria-label={t("footer.navigation")} className="md:col-span-3">
          <ul className="space-y-1">
            {items.map((i) => (
              <li key={i.key}>
                <Link href={buildHref(base, locale, i.path)} className="link-underline inline-block py-1.5 text-sm text-muted transition-colors hover:text-foreground">
                  {i.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {profile.social.length > 0 && (
          <ul className="space-y-1 md:col-span-4">
            {profile.social.map((s) => (
              <li key={s.id}>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="link-underline inline-block py-1.5 text-sm text-muted transition-colors hover:text-foreground">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="border-t border-border-subtle">
        <div className="container-page flex flex-col gap-2 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; {year} {name}. {t("footer.rights")}
          </p>
          {notice && <PrivacyDialog trigger={t("footer.privacy")} title={t("footer.privacyTitle")} body={notice} />}
        </div>
      </div>
    </footer>
  );
}
