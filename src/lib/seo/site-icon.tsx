import "server-only";
import { ImageResponse } from "next/og";
import { resolveTokens } from "@/lib/theme/derive";
import { monogram } from "@/components/public/nav-items";
import { getPublishedContent } from "@/services/published";

/**
 * The browser tab and home screen icon: the monogram on the accent color, like the badge in
 * the navigation. Made from the published content, so a new name or accent updates it on publish.
 * `rounded` is off for Apple, which rounds the corners itself.
 */
export async function siteIcon(size: number, rounded: boolean) {
  const content = (await getPublishedContent())?.content ?? null;
  const appearance = content?.siteConfig.appearance;
  const t = appearance ? resolveTokens({ ...appearance, mode: "dark" }) : null;
  const name = content?.profile.fullName.trim() || content?.siteConfig.siteName || "";
  const letters = monogram(name) || "•";
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: t?.accent ?? "#55c99a",
          color: t?.accentForeground ?? "#003826",
          borderRadius: rounded ? size * 0.28 : 0,
          fontSize: size * (letters.length > 1 ? 0.44 : 0.56),
          fontWeight: 700,
          letterSpacing: size * 0.01,
        }}
      >
        {letters}
      </div>
    ),
    { width: size, height: size },
  );
}
