/**
 * Delivery URL helpers. Pure string functions, safe on the server and in the browser.
 * Transformations are inserted after "/upload/" so Cloudinary resizes, compresses
 * and converts on its CDN. Non-Cloudinary URLs are returned unchanged.
 */
const MARK = "/upload/";

export function isCloudinaryUrl(url: string): boolean {
  return /^https:\/\/res\.cloudinary\.com\//.test(url) && url.includes(MARK);
}

export function withTransform(url: string, transform: string): string {
  return isCloudinaryUrl(url) ? url.replace(MARK, `${MARK}${transform}/`) : url;
}

const WIDTHS = [400, 800, 1200, 1600];

/** Responsive candidates for <img srcset>. f_auto picks AVIF/WebP, q_auto picks the compression. */
export function imageSrcSet(url: string): string | undefined {
  if (!isCloudinaryUrl(url)) return undefined;
  return WIDTHS.map((w) => `${withTransform(url, `f_auto,q_auto,w_${w},c_limit`)} ${w}w`).join(", ");
}

export function imageSrc(url: string, width = 1200): string {
  return withTransform(url, `f_auto,q_auto,w_${width},c_limit`);
}

/** Small cropped thumbnail for admin grids. Works for images and, via a poster frame, for videos. */
export function thumbUrl(url: string, type: "image" | "video", width = 320): string {
  if (!isCloudinaryUrl(url)) return url;
  if (type === "video") return videoPoster(url, width);
  return withTransform(url, `f_auto,q_auto,w_${width},h_${Math.round((width * 3) / 4)},c_fill`);
}

/** First frame of a video as a JPEG. */
export function videoPoster(url: string, width = 1280): string {
  if (!isCloudinaryUrl(url)) return "";
  return withTransform(url, `so_0,f_jpg,q_auto,w_${width},c_limit`).replace(/\.[a-z0-9]+$/i, ".jpg");
}

/** Compressed video delivery, always as MP4. iPhone screen recordings (MOV) do not play in every browser. */
export function videoSrc(url: string, width = 1280): string {
  if (!isCloudinaryUrl(url)) return url;
  return withTransform(url, `q_auto,w_${width},c_limit`).replace(/\.[a-z0-9]+$/i, ".mp4");
}

/**
 * Forces a download. The HTML download attribute is ignored for cross-origin
 * links, so Cloudinary is asked to send Content-Disposition: attachment.
 */
export function downloadUrl(url: string): string {
  return withTransform(url, "fl_attachment");
}
