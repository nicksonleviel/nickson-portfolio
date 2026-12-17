import { Download, FileText } from "lucide-react";
import type { ContentSnapshot, Locale } from "@/lib/validation/content";
import { buildHref, type RouteBase } from "@/lib/i18n/routes";
import { hasText, loc } from "@/lib/i18n/localize";
import { resumeFor } from "@/lib/content/resume";
import { downloadUrl } from "@/lib/cloudinary/urls";
import { formatBytes } from "@/lib/utils";
import { getT } from "@/i18n/messages";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/shared/reveal";
import { AvailabilityNote, ContactMethods, hasContactMethods } from "../contact-methods";
import { PageTransition } from "../page-transition";
import { EmptyState, PageHeader } from "../section";
import { SiteLink } from "../site-link";

export function ResumeView({ content, locale }: { content: ContentSnapshot; locale: Locale; base: RouteBase }) {
  const t = getT(locale, "resume");
  const resume = resumeFor(content.siteConfig, locale);
  const date = resume
    ? new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(resume.uploadedAt))
    : "";

  return (
    <PageTransition>
      <PageHeader eyebrow={t("eyebrow")} title={t("title")} lead={resume ? t("lead") : undefined} />
      <div className="container-narrow py-12 sm:py-16">
        {resume ? (
          <Reveal>
            <div className="flex flex-col gap-6 rounded-lg border border-border bg-surface p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
              <div className="flex items-start gap-4">
                <span className="grid size-12 shrink-0 place-items-center rounded-md border border-border-strong text-muted">
                  <FileText className="size-5" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="break-words text-base font-medium">{resume.fileName}</p>
                  <p className="mt-1 font-mono text-xs text-muted">
                    PDF / {formatBytes(resume.sizeBytes)} / {t("updated", { date })}
                  </p>
                </div>
              </div>
              <Button asChild size="lg">
                <a href={downloadUrl(resume.url)} download={resume.fileName}>
                  <Download />
                  {t("download")}
                </a>
              </Button>
            </div>
          </Reveal>
        ) : (
          <EmptyState title={t("empty")} />
        )}
      </div>
    </PageTransition>
  );
}

export function ContactView({ content, locale, base }: { content: ContentSnapshot; locale: Locale; base: RouteBase }) {
  const t = getT(locale, "contact");
  return (
    <PageTransition>
      <PageHeader
        eyebrow={t("eyebrow")}
        title={loc(content.profile.contactCta.heading, locale).trim() || t("title")}
        lead={hasText(content.profile.contactCta.body) ? loc(content.profile.contactCta.body, locale) : undefined}
      />
      <div className="container-page py-12 sm:py-16">
        {hasContactMethods(content.profile) ? (
          <Reveal>
            <AvailabilityNote profile={content.profile} locale={locale} />
            <ContactMethods profile={content.profile} locale={locale} />
          </Reveal>
        ) : (
          <EmptyState title={t("empty")}>
            <Button asChild variant="secondary">
              <SiteLink href={buildHref(base, locale, "/")}>{getT(locale, "notFound")("home")}</SiteLink>
            </Button>
          </EmptyState>
        )}
      </div>
    </PageTransition>
  );
}

export function NotPublished({ locale }: { locale: Locale }) {
  const t = getT(locale, "notPublished");
  return (
    <PageTransition>
      <div className="container-narrow grid min-h-[70dvh] place-items-center py-20">
        <EmptyState title={t("title")} body={t("body")} />
      </div>
    </PageTransition>
  );
}

export function NotFoundView({ locale, base }: { locale: Locale; base: RouteBase }) {
  const t = getT(locale, "notFound");
  return (
    <PageTransition>
      <div className="container-narrow grid min-h-[60dvh] place-items-center py-20">
        <EmptyState title={t("title")} body={t("body")}>
          <Button asChild variant="secondary">
            <SiteLink href={buildHref(base, locale, "/")}>{t("home")}</SiteLink>
          </Button>
        </EmptyState>
      </div>
    </PageTransition>
  );
}
