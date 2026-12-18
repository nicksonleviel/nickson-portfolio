import { siteIcon } from "@/lib/seo/site-icon";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

/** The browser tab icon. To use your own picture instead, delete this file and put an icon.png here. */
export default function Icon() {
  return siteIcon(size.width, true);
}
