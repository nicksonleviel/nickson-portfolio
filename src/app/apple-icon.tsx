import { siteIcon } from "@/lib/seo/site-icon";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** The icon on an iPhone or iPad home screen. To use your own picture, delete this file and put an apple-icon.png here. */
export default function AppleIcon() {
  return siteIcon(size.width, false);
}
