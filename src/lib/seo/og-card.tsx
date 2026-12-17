import "server-only";
import { ImageResponse } from "next/og";
import type { ContentSnapshot } from "@/lib/validation/content";
import { resolveTokens } from "@/lib/theme/derive";
import { monogram } from "@/components/public/nav-items";
import { getSiteUrl } from "./site";

/** The size every network expects for a large link preview. */
export const OG_SIZE = { width: 1200, height: 630 };

/**
 * The link preview drawn from the published content: the site's own colors, the monogram,
 * a heading and one line of detail. Used when no share image is uploaded.
 */
export function ogCard(content: ContentSnapshot | null, text: { eyebrow?: string; heading: string; detail?: string }) {
  const appearance = content?.siteConfig.appearance;
  const t = appearance ? resolveTokens({ ...appearance, mode: "dark" }) : null;
  const bg = t?.background ?? "#070a09";
  const fg = t?.foreground ?? "#f2f4f2";
  const muted = t?.muted ?? "#a3aca6";
  const accent = t?.accent ?? "#55c99a";
  const onAccent = t?.accentForeground ?? "#003826";
  const name = content?.profile.fullName.trim() || content?.siteConfig.siteName || "";
  const host = getSiteUrl().replace(/^https?:\/\//, "");
  const clip = (s: string, max: number) => (s.length > max ? `${s.slice(0, max - 1).trimEnd()}\u2026` : s);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: bg,
          backgroundImage: `radial-gradient(circle at 88% 8%, ${accent}40, transparent 45%), radial-gradient(circle at 0% 100%, ${accent}26, transparent 50%)`,
          color: fg,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: 22,
              background: accent,
              color: onAccent,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 28,
              fontWeight: 700,
              letterSpacing: 2,
            }}
          >
            {monogram(name)}
          </div>
          <div style={{ display: "flex", fontSize: 26, color: muted }}>{name}</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18, maxWidth: 1000 }}>
          {text.eyebrow && (
            <div style={{ display: "flex", fontSize: 22, letterSpacing: 4, textTransform: "uppercase", color: accent }}>{clip(text.eyebrow, 60)}</div>
          )}
          <div style={{ display: "flex", fontSize: 76, fontWeight: 600, lineHeight: 1.05, letterSpacing: -2 }}>{clip(text.heading, 60)}</div>
          {text.detail && <div style={{ display: "flex", fontSize: 30, lineHeight: 1.4, color: muted }}>{clip(text.detail, 140)}</div>}
        </div>

        <div style={{ display: "flex", fontSize: 22, color: muted }}>{host}</div>
      </div>
    ),
    OG_SIZE,
  );
}
