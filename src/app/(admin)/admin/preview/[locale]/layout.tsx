import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Eye } from "lucide-react";
import { loadPreview } from "@/lib/auth/preview";
import { themeAttributes } from "@/lib/theme/attributes";
import { getT } from "@/i18n/messages";
import { PublicShell } from "@/components/public/public-shell";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata = { title: "Draft preview", robots: { index: false, follow: false } };

// Preview is authenticated and per-request: navigations are allowed to wait on the server.
export const instant = false;

async function PreviewFrame({ params, children }: { params: Promise<{ locale: string }>; children: ReactNode }) {
  const { locale: localeParam } = await params;
  const { locale, content } = await loadPreview(localeParam);
  const t = getT(locale, "preview");
  const attrs = themeAttributes(content.siteConfig.appearance);

  return (
    <div {...attrs} className="bg-background text-foreground">
      <div role="status" className="flex flex-wrap items-center justify-between gap-3 border-b border-accent bg-accent-soft px-4 py-2.5 text-[0.8125rem] sm:px-6">
        <p className="flex items-center gap-2 text-foreground">
          <Eye className="size-4 text-accent-text" aria-hidden />
          {t("banner")}
        </p>
        <Link href="/admin/publishing" className="inline-flex min-h-9 items-center gap-1.5 text-muted transition-colors hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden />
          {t("exit")}
        </Link>
      </div>
      <PublicShell content={content} locale={locale} base="preview" year={new Date().getFullYear()}>
        {children}
      </PublicShell>
    </div>
  );
}

export default function PreviewLayout({ children, params }: LayoutProps<"/admin/preview/[locale]">) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-background p-8" aria-busy="true"><Skeleton className="h-10 w-72" /></div>}>
      <PreviewFrame params={params}>{children}</PreviewFrame>
    </Suspense>
  );
}
