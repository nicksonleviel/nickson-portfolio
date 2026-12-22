import { appStoreId, type Project } from "@/lib/validation/content";

const bare = (url: string) => url.trim().replace(/\/+$/, "").toLowerCase();

/**
 * The project's links, without the ones that repeat its App Store or TestFlight button.
 * The same App Store app counts as the same link, whatever the country or name in the address.
 */
export function extraLinks(project: Pick<Project, "links" | "app">): Project["links"] {
  const { appStoreUrl, testFlightUrl } = project.app;
  const buttons = [appStoreUrl, testFlightUrl].filter(Boolean).map(bare);
  const storeId = appStoreId(appStoreUrl);
  return project.links.filter((link) => {
    if (buttons.includes(bare(link.url))) return false;
    return !(storeId && /^https:\/\/apps\.apple\.com\//i.test(link.url) && appStoreId(link.url) === storeId);
  });
}
