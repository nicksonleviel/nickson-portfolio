"use client";

import type { CSSProperties } from "react";

/** Set once per browser tab, so the intro plays on the first visit and never again on that tab. */
const INTRO_KEY = "portfolio-intro";
/** The intro ends when its own animation does. This is only a backstop, in case that event never comes. */
const INTRO_MAX_MS = 6000;
/** How long the intro waits for the phone to be in the page. After that it starts with a default window. */
const MEASURE_MS = 700;

/**
 * Runs in `<head>`, before the first paint. Decides whether the intro plays: only on the home page,
 * once per tab, and never for visitors who ask for reduced motion.
 *
 * It also finds the hero phone (`data-intro-target`) and tells the CSS its size, corner radius and
 * how far the page has to move to bring it to the middle of the screen. Without a phone the window
 * keeps a default shape. A click, key, wheel or touch plays the rest four times as fast, so the page
 * never jumps under the pointer.
 */
function introScript(key: string, maxMs: number, measureMs: number) {
  try {
    const d = document.documentElement;
    if (!/^\/(id\/?)?$/.test(location.pathname) || d.getAttribute("data-motion") === "off" || sessionStorage.getItem(key) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    sessionStorage.setItem(key, "1");
    d.setAttribute("data-intro", "play");
    const vars = ["--intro-pw", "--intro-ph", "--intro-r", "--intro-dx", "--intro-dy"];
    const start = performance.now();
    // The animations only start at data-intro-ready (globals.css). A running animation keeps the values
    // it started with, so the phone is measured first. Usually it is already there on the first frame.
    const ready = () => d.setAttribute("data-intro-ready", "");
    const measure = () => {
      if (!d.hasAttribute("data-intro")) return;
      const phone = document.querySelector("[data-intro-target]");
      const stage = document.querySelector(".intro-stage");
      if (phone && stage) {
        // Both carry the same intro offset, so their difference is the phone's place on the page.
        const p = phone.getBoundingClientRect();
        const s = stage.getBoundingClientRect();
        const x = p.left - s.left - scrollX + p.width / 2;
        const y = p.top - s.top - scrollY + p.height / 2;
        d.style.setProperty("--intro-pw", `${p.width}px`);
        d.style.setProperty("--intro-ph", `${p.height}px`);
        d.style.setProperty("--intro-r", getComputedStyle(phone).borderTopLeftRadius);
        d.style.setProperty("--intro-dx", `${innerWidth / 2 - x}px`);
        d.style.setProperty("--intro-dy", `${innerHeight / 2 - y}px`);
        return ready();
      }
      if (performance.now() - start < measureMs) requestAnimationFrame(measure);
      else ready();
    };
    requestAnimationFrame(measure);

    const events = ["click", "keydown", "wheel", "touchmove"];
    const done = () => {
      clearTimeout(backstop);
      d.removeAttribute("data-intro");
      d.removeAttribute("data-intro-ready");
      vars.forEach((v) => d.style.removeProperty(v));
      removeEventListener("animationend", end);
      events.forEach((e) => removeEventListener(e, skip));
    };
    const end = (e: AnimationEvent) => {
      if (e.animationName === "intro-panel") done();
    };
    const skip = () => {
      if (d.getAttribute("data-intro") !== "play") return;
      // Not started yet: only the cover is showing, so it can simply go.
      if (!d.hasAttribute("data-intro-ready")) return done();
      d.setAttribute("data-intro", "skip");
      document.getAnimations?.().forEach((a) => {
        if (/^intro-/.test((a as CSSAnimation).animationName ?? "")) a.updatePlaybackRate(4);
      });
    };
    const backstop = setTimeout(done, maxMs);
    addEventListener("animationend", end);
    events.forEach((e) => addEventListener(e, skip, { passive: true }));
  } catch {
    /* storage or matchMedia unavailable: no intro */
  }
}

const INTRO_SCRIPT = `(${introScript.toString()})(${JSON.stringify(INTRO_KEY)},${INTRO_MAX_MS},${MEASURE_MS})`;

/** Put it in `<head>`. Rendered like SavedMode, so React does not warn about a script it creates in the browser. */
export function IntroScript() {
  return <script type={typeof window === "undefined" ? "text/javascript" : "text/plain"} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />;
}

/**
 * The opening animation. The monogram appears as an app icon. The icon dissolves into a window the
 * exact shape of the hero phone, with the page moved so the real phone sits in it. Then the window
 * widens to the whole screen while the page glides back into place. Only transform and opacity
 * move, so the browser animates it off the main thread while the page is still loading.
 * Hidden unless IntroScript turned it on, so without JavaScript nothing is in the way.
 */
export function SiteIntro({ monogram }: { monogram: string }) {
  // Each panel reaches well past its edge of the screen, so no seam can open there while it moves.
  const sides = [
    { className: "intro-panel -left-4 -right-4 top-[-50cqh] h-[calc(100cqh+1px)]", px: 0, py: -1 },
    { className: "intro-panel -left-4 -right-4 bottom-[-50cqh] h-[calc(100cqh+1px)]", px: 0, py: 1 },
    { className: "intro-panel -bottom-4 -top-4 left-[-50cqw] w-[calc(100cqw+1px)]", px: -1, py: 0 },
    { className: "intro-panel -bottom-4 -top-4 right-[-50cqw] w-[calc(100cqw+1px)]", px: 1, py: 0 },
  ];
  const corners = [
    { className: "left-0 top-0", at: "100% 100%", sx: 1, sy: 1 },
    { className: "right-0 top-0", at: "0% 100%", sx: -1, sy: 1 },
    { className: "bottom-0 left-0", at: "100% 0%", sx: 1, sy: -1 },
    { className: "bottom-0 right-0", at: "0% 0%", sx: -1, sy: -1 },
  ];
  return (
    <div aria-hidden className="intro">
      {sides.map((s, i) => (
        <span key={i} className={`absolute ${s.className}`} style={{ "--px": s.px, "--py": s.py } as CSSProperties} />
      ))}
      {corners.map((c, i) => (
        <span key={i} className={`intro-corner absolute ${c.className}`} style={{ "--sx": c.sx, "--sy": c.sy, "--at": c.at } as CSSProperties} />
      ))}
      <span className="intro-glow" />
      <span className="intro-tile">
        {monogram.split("").map((letter, i) => (
          <span key={i} className="intro-letter" style={{ animationDelay: `${0.18 + i * 0.1}s` }}>
            {letter}
          </span>
        ))}
      </span>
    </div>
  );
}
