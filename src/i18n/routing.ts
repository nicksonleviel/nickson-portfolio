import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["en", "id"],
  defaultLocale: "en",
  // English at the root, Indonesian under /id
  localePrefix: "as-needed",
  // English is the default: never auto-redirect based on Accept-Language
  localeDetection: false,
  // No locale cookie: the site sets no cookies for visitors
  localeCookie: false,
});
