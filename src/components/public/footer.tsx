import type { ContentSnapshot, Locale } from "@/lib/validation/content";
import { hasText, loc } from "@/lib/i18n/localize";
import { socialName } from "@/lib/i18n/labels";
import type { RouteBase } from "@/lib/i18n/routes";
import { getT } from "@/i18n/messages";
import { NewTab } from "@/components/shared/new-tab";
import { PrivacyDialog } from "./privacy-dialog";

export function Footer({ content, locale, year }: { content: ContentSnapshot; locale: Locale; base: RouteBase; year: number }) {
  const t = getT(locale);
  const { profile, siteConfig } = content;
  const notice = siteConfig.privacy.noticeEnabled && hasText(siteConfig.privacy.notice) ? loc(siteConfig.privacy.notice, locale) : null;
  const name = profile.fullName.trim() || siteConfig.siteName;

  return (
    <footer>
      <div className="container-page flex flex-col gap-3 py-6 font-mono text-[0.8125rem] font-medium text-muted sm:flex-row sm:items-center sm:justify-between">
        <p>
          &copy; {year} {name}
        </p>
        {profile.social.length > 0 && (
          <ul className="flex flex-wrap gap-x-5 gap-y-1">
            {profile.social.map((s) => (
              <li key={s.id}>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="link-underline inline-block py-1 hover:text-foreground">
                  {socialName(s)}
                  <NewTab locale={locale} />
                </a>
              </li>
            ))}
          </ul>
        )}
        {notice && <PrivacyDialog trigger={t("footer.privacy")} title={t("footer.privacyTitle")} body={notice} />}
      </div>
    </footer>
  );
}
