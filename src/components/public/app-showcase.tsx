import type { CSSProperties, ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import type { AppDevice, AppShowcase, Locale, MediaRef } from "@/lib/validation/content";
import { loc } from "@/lib/i18n/localize";
import { getT } from "@/i18n/messages";
import { videoPoster, videoSrc } from "@/lib/cloudinary/urls";
import { Button } from "@/components/ui/button";
import { MediaImage } from "@/components/shared/media-image";
import { Carousel, type Slide } from "./carousel";
import { PreviewGrid } from "./preview-grid";
import { DEVICES, deviceShape, isLandscape, shapeFor } from "./device-shape";
import { screenFit } from "./screen-fit";
import { ScrollingScreen } from "./scrolling-screen";

/**
 * The width of one device, written for CSS. Landscape screens are as wide as a portrait one is tall,
 * within the width of the page.
 */
const deviceWidth = (shape: number, landscape: boolean) =>
  landscape ? "min(var(--device-h), 80vw)" : `min(calc(var(--device-h) * ${shape.toFixed(4)}), 72vw)`;

/**
 * A plain device around one screen, with the same border on all four sides.
 * The sizes are all worked out from the width, so the corners stay round and concentric.
 */
function DeviceFrame({ device, shape, landscape, children }: { device: AppDevice; shape: number; landscape: boolean; children: ReactNode }) {
  const { radius, bezel } = DEVICES[device];
  // The short side of the whole device, as a share of the slide's width (--w).
  const short = landscape ? `calc(var(--w) * ${shape.toFixed(4)})` : "var(--w)";
  const border = `max(5px, calc(${short} * ${bezel}))`;
  const corner = `calc(${short} * ${radius})`;
  const style = { padding: border, borderRadius: `calc(${corner} + ${border})` } satisfies CSSProperties;

  if (device === "website") {
    return (
      <div className="overflow-hidden bg-[var(--device-body)] shadow-[inset_0_0_0_1px_var(--device-edge),0_24px_48px_-28px_var(--shadow-color)]" style={{ borderRadius: corner, padding: border }}>
        {/* The window bar. Decoration only. */}
        <div aria-hidden className="flex h-7 items-center gap-1.5 px-2">
          <span className="size-2 rounded-full bg-[var(--device-edge)]" />
          <span className="size-2 rounded-full bg-[var(--device-edge)]" />
          <span className="size-2 rounded-full bg-[var(--device-edge)]" />
          <span className="mx-auto h-3.5 w-2/5 rounded-full bg-[var(--device-edge)] opacity-50" />
        </div>
        <div className="relative overflow-hidden bg-black" style={{ aspectRatio: 1 / shape }}>
          {children}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[var(--device-body)] shadow-[inset_0_0_0_1px_var(--device-edge),0_24px_48px_-28px_var(--shadow-color)]" style={style}>
      <div className="relative overflow-hidden bg-black" style={{ aspectRatio: landscape ? 1 / shape : shape, borderRadius: corner }}>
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
        <Button key={l.url} asChild variant={i === 0 ? "primary" : "secondary"} className="group rounded-full">
          <a href={l.url} target="_blank" rel="noopener noreferrer" aria-label={`${l.label} ${getT(locale, "common")("newTab")}`}>
            <span className="sm:hidden">{l.short}</span>
            <span className="max-sm:hidden">{l.label}</span>
            <ArrowUpRight aria-hidden className="transition-transform duration-[var(--duration-base)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </a>
        </Button>
      ))}
    </div>
  );
}

export function hasShowcaseMedia(app: AppShowcase): boolean {
  return app.screenshots.length > 0 || !!app.demoVideo;
}

/** The demo video and screenshots in device frames, one at a time in the middle. Renders nothing when both are empty. */
export function AppShowcaseSection({ app, locale }: { app: AppShowcase; locale: Locale }) {
  if (!hasShowcaseMedia(app)) return null;
  const t = getT(locale, "app");
  const { device, demoVideo, screenshots } = app;
  const shape = deviceShape(device, screenshots.length > 0 ? screenshots : demoVideo ? [demoVideo] : []);
  const web = device === "website";
  const title = web ? t("websitePreview") : t("preview");
  // A browser window stays wide whatever is shown in it.
  const wide = (media: MediaRef) => web || isLandscape(media);
  // Each iPad screenshot gets a frame of its own shape. Other devices share one.
  const shapeOf = (media: MediaRef) => shapeFor(device, media, shape);
  const widthOf = (media: MediaRef) => (web ? "min(calc(var(--device-h) * 1.4), 84vw)" : deviceWidth(shapeOf(media), isLandscape(media)));

  const frame = (media: MediaRef, children: ReactNode) => (
    <DeviceFrame device={device} shape={shapeOf(media)} landscape={wide(media)}>
      {children}
    </DeviceFrame>
  );

  const slides: Slide[] = screenshots.map((shot, i) => {
    // A screenshot without alt text is still announced as one.
    const alt = loc(shot.alt, locale) || t("screenshot", { number: i + 1, total: screenshots.length });
    const media = { ...shot, alt: { en: alt, id: alt } };
    const landscape = wide(shot);
    const own = shapeOf(shot);
    const screen = landscape ? 1 / own : own;
    // Taller than the screen, such as a page captured from top to bottom: it scrolls inside the screen.
    const long = !!shot.width && !!shot.height && shot.width / shot.height < screen / 1.05;
    const sizes = web ? "(min-width: 640px) 48rem, 84vw" : landscape ? "(min-width: 640px) 34rem, 80vw" : device === "ipad" ? "(min-width: 640px) 26rem, 72vw" : "(min-width: 640px) 16rem, 72vw";
    return {
      id: shot.id,
      width: widthOf(shot),
      zoom: media,
      scrolls: long,
      // Only a caption with text is shown. An empty one leaves nothing under the screenshot.
      caption: loc(shot.caption, locale).trim() || undefined,
      content: frame(
        shot,
        long ? (
          <ScrollingScreen label={t("scrollScreen", { name: alt })}>
            <MediaImage media={media} locale={locale} sizes={sizes} className="block h-auto w-full object-top" />
          </ScrollingScreen>
        ) : (
          <MediaImage media={media} locale={locale} sizes={sizes} className={`absolute inset-0 ${screenFit(shot, screen, 0.025)}`} />
        ),
      ),
    };
  });

  if (demoVideo) {
    slides.unshift({
      id: demoVideo.id,
      width: widthOf(demoVideo),
      content: frame(
        demoVideo,
        <video
          controls
          playsInline
          preload="none"
          poster={videoPoster(demoVideo.url, 800) || undefined}
          aria-label={loc(demoVideo.alt, locale) || t("demo")}
          className="absolute inset-0 size-full object-contain"
        >
          <source src={videoSrc(demoVideo.url, 1080)} />
        </video>,
      ),
    });
  }

  // Phone screens are narrow enough to show several side by side on a laptop. Others need the room.
  const row = device === "iphone" && slides.length > 1 && [...screenshots, ...(demoVideo ? [demoVideo] : [])].every((m) => !isLandscape(m));

  return (
    <section aria-labelledby="app-preview-heading" data-row={row} className="py-10 [--device-h:28rem] sm:py-12 sm:[--device-h:min(34rem,max(26rem,100svh-17rem))] lg:data-[row=true]:[--device-h:min(34rem,max(24rem,100svh-20rem))]">
      {/* iPad and website screens are wide: all of them side by side, sharp, at once. Phone screens scroll one by one. */}
      {device === "ipad" || web ? (
        <PreviewGrid
          columns={web ? "wide" : "tablet"}
          label={title}
          locale={locale}
          slides={slides}
          labels={{
            previous: t("previous"),
            next: t("next"),
            // The numbers are filled in per slide, on the client.
            goTo: t("goTo", { number: "{number}", total: "{total}" }),
            enlarge: t("enlarge", { number: "{number}", total: "{total}" }),
            close: t("close"),
            zoom: { zoomIn: t("zoomIn"), zoomOut: t("zoomOut"), zoomInStep: t("zoomInStep"), zoomOutStep: t("zoomOutStep"), amount: t("zoomAmount"), fit: t("zoomFit") },
            hint: t("hint"),
            position: t("position", { from: "{from}", total: "{total}" }),
            range: t("range", { from: "{from}", to: "{to}", total: "{total}" }),
          }}
          heading={
            <h2 id="app-preview-heading" className="heading-lg">
              {title}
            </h2>
          }
        />
      ) : (
        <Carousel
          label={title}
          locale={locale}
          slides={slides}
          labels={{
            previous: t("previous"),
            next: t("next"),
            // The numbers are filled in per slide, on the client.
            goTo: t("goTo", { number: "{number}", total: "{total}" }),
            enlarge: t("enlarge", { number: "{number}", total: "{total}" }),
            close: t("close"),
            zoom: { zoomIn: t("zoomIn"), zoomOut: t("zoomOut"), zoomInStep: t("zoomInStep"), zoomOutStep: t("zoomOutStep"), amount: t("zoomAmount"), fit: t("zoomFit") },
            hint: t("hint"),
            position: t("position", { from: "{from}", total: "{total}" }),
            range: t("range", { from: "{from}", to: "{to}", total: "{total}" }),
          }}
          row={row}
          heading={
            <h2 id="app-preview-heading" className="heading-lg">
              {title}
            </h2>
          }
        />
      )}
    </section>
  );
}
