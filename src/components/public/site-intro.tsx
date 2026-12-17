"use client";

import type { CSSProperties } from "react";

/** Set once per browser tab, so the intro plays on the first visit and never again on that tab. */
const INTRO_KEY = "portfolio-intro";
/** The intro ends when its own animation does. This is only a backstop, in case that event never comes. */
const INTRO_MAX_MS = 4000;

/**
 * Decides before the first paint whether the intro plays: only on the home page, once per tab,
 * and never for visitors who ask for reduced motion. Any click or key plays the rest four times as fast,
 * so the page never jumps under the pointer.
 */
const INTRO_SCRIPT = `(function(){try{var d=document.documentElement;if(!/^\\/(id\\/?)?$/.test(location.pathname)||d.getAttribute("data-motion")==="off"||sessionStorage.getItem("${INTRO_KEY}")||matchMedia("(prefers-reduced-motion: reduce)").matches)return;sessionStorage.setItem("${INTRO_KEY}","1");d.setAttribute("data-intro","play");var t=setTimeout(done,${INTRO_MAX_MS});function end(e){if(e.animationName==="intro-panel")done()}function done(){clearTimeout(t);d.removeAttribute("data-intro");removeEventListener("animationend",end);removeEventListener("click",skip);removeEventListener("keydown",skip)}addEventListener("animationend",end);function skip(){if(d.getAttribute("data-intro")!=="play")return;d.setAttribute("data-intro","skip");if(document.getAnimations)document.getAnimations().forEach(function(a){if(/^intro-/.test(a.animationName||""))a.updatePlaybackRate(4)})}addEventListener("click",skip);addEventListener("keydown",skip)}catch(e){}})()`;

/** Put it in `<head>`. Rendered like SavedMode, so React does not warn about a script it creates in the browser. */
export function IntroScript() {
  return <script type={typeof window === "undefined" ? "text/javascript" : "text/plain"} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />;
}

/**
 * The opening animation: the monogram appears as an app icon, the icon turns into a small
 * window onto the page, and the window grows until it is the page. Only transform and opacity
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
          <span key={i} className="intro-letter" style={{ animationDelay: `${0.12 + i * 0.08}s` }}>
            {letter}
          </span>
        ))}
      </span>
    </div>
  );
}
