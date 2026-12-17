import type { CSSProperties, ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import type { AppDevice, AppShowcase, Locale, MediaRef } from "@/lib/validation/content";
import { loc } from "@/lib/i18n/localize";
import { getT } from "@/i18n/messages";
import { videoPoster, videoSrc } from "@/lib/cloudinary/urls";
import { Button } from "@/components/ui/button";
import { MediaImage } from "@/components/shared/media-image";
import { screenFit } from "./screen-fit";
import { ScrollStrip } from "./scroll-strip";

/** Portrait screen shape (width / height), and the corner radius as a share of the short side. */
const DEVICES: Record<AppDevice, { ratio: number; radius: number }> = {
  iphone: { ratio: 1179 / 2556, radius: 12 },
  ipad: { ratio: 3 / 4, radius: 4.5 },
};

/** The device is turned on its side for files that are wider than tall. */
const isLandscape = (media: MediaRef) => !!media.width && !!media.height && media.width > media.height;

const screenRatio = (device: AppDevice, media: MediaRef) => (isLandscape(media) ? 1 / DEVICES[device].ratio : DEVICES[device].ratio);

/** A plain device around one screen. It always keeps the shape of a real iPhone or iPad, whatever the shape of the file. */
function DeviceFrame({ device, media, children }: { device: AppDevice; media: MediaRef; children: ReactNode }) {
  const { radius } = DEVICES[device];
  const ratio = screenRatio(device, media);
  // Percentages of border-radius are relative to each side, so the corners stay round in both directions.
  const corners = (r: number) => (ratio < 1 ? `${r}% / ${r * ratio}%` : `${r / ratio}% / ${r}%`);
  // Landscape screens are as wide as a portrait one is tall, within the width of the page.
  const style = {
    width: ratio < 1 ? `min(calc(var(--device-h) * ${ratio.toFixed(4)}), 78vw)` : "min(var(--device-h), 78vw)",
    borderRadius: corners(radius + 1.5),
  } satisfies CSSProperties;

  return (
    <div className="bg-[var(--device-body)] p-[0.4rem] shadow-[inset_0_0_0_1px_var(--device-edge),0_24px_48px_-28px_var(--shadow-color)]" style={style}>
      <div className="relative overflow-hidden bg-black" style={{ aspectRatio: ratio, borderRadius: corners(radius) }}>
        {children}
      </div>
    </div>
  );
}

/** App Store and TestFlight buttons. Renders nothing when neither link is set. */
export function StoreLinks({ app, locale }: { app: AppShowcase; locale: Locale }) {
  const t = getT(locale, "app");
  // Small screens show only the store's name, so both buttons stay on one line.
  const links = [
    { url: app.appStoreUrl, label: t("appStore"), short: "App Store" },
    { url: app.testFlightUrl, label: t("testFlight"), short: "TestFlight" },
  ].filter((l) => l.url);
  if (links.length === 0) return null;
  return (
    <div className="mt-7 flex gap-3">
      {links.map((l, i) => (
        <Button key={l.url} asChild variant={i === 0 ? "primary" : "secondary"} className="rounded-full">
          <a href={l.url} target="_blank" rel="noopener noreferrer" aria-label={l.label}>
            <span className="sm:hidden">{l.short}</span>
            <span className="max-sm:hidden">{l.label}</span>
            <ArrowUpRight aria-hidden />
          </a>
        </Button>
      ))}
    </div>
  );
}

export function hasShowcaseMedia(app: AppShowcase): boolean {
  return app.screenshots.length > 0 || !!app.demoVideo;
}

/** The demo video and screenshots in device frames. Renders nothing when both are empty. */
export function AppShowcaseSection({ app, locale }: { app: AppShowcase; locale: Locale }) {
  if (!hasShowcaseMedia(app)) return null;
  const t = getT(locale, "app");
  const { device, demoVideo, screenshots } = app;

  return (
    <section
      aria-labelledby="app-preview-heading"
      className="py-12 sm:py-14 [--device-h:27rem] sm:[--device-h:34rem]"
    >
      <ScrollStrip
        label={t("preview")}
        labels={{ previous: t("previous"), next: t("next") }}
        heading={
          <h2 id="app-preview-heading" className="heading-lg">
            {t("preview")}
          </h2>
        }
      >
        {demoVideo && (
          <li className="shrink-0 snap-start">
            <DeviceFrame device={device} media={demoVideo}>
              <video
                controls
                playsInline
                preload="none"
                poster={videoPoster(demoVideo.url, 800) || undefined}
                aria-label={loc(demoVideo.alt, locale) || t("demo")}
                className="absolute inset-0 size-full object-contain"
              >
                <source src={videoSrc(demoVideo.url, 1080)} />
              </video>
            </DeviceFrame>
          </li>
        )}
        {screenshots.map((shot, i) => {
          // A screenshot without alt text is still announced as one.
          const alt = loc(shot.alt, locale) || t("screenshot", { number: i + 1, total: screenshots.length });
          return (
            <li key={shot.id} className="shrink-0 snap-start">
              <DeviceFrame device={device} media={shot}>
                <MediaImage media={{ ...shot, alt: { en: alt, id: alt } }} locale={locale} sizes={isLandscape(shot) ? "(min-width: 640px) 34rem, 78vw" : device === "ipad" ? "(min-width: 640px) 26rem, 78vw" : "(min-width: 640px) 16rem, 60vw"} className={`absolute inset-0 ${screenFit(shot, screenRatio(device, shot))}`} />
              </DeviceFrame>
            </li>
          );
        })}
      </ScrollStrip>
    </section>
  );
}
