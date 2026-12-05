"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Reports one page view per page the visitor opens. Sends only the path. No
 * cookies are included, nothing is stored in the browser, and visitors whose
 * browser asks not to be tracked are skipped. It does nothing in development.
 */
export function PageViewBeacon() {
  const pathname = usePathname();

  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
    if (nav.doNotTrack === "1" || nav.globalPrivacyControl) return;
    fetch("/api/analytics/collect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: pathname }),
      keepalive: true,
      credentials: "omit",
    }).catch(() => undefined);
  }, [pathname]);

  return null;
}
