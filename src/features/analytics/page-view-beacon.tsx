"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { createViewReporter } from "@/lib/analytics/ref";

const describeView = createViewReporter();

/**
 * Reports one page view per page the visitor opens. Sends only the path
 * and, when the visitor arrived through an application link, its code. No cookies are included, nothing is stored in the browser, and visitors whose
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
      body: JSON.stringify(describeView(pathname, window.location.search)),
      keepalive: true,
      credentials: "omit",
    }).catch(() => undefined);
  }, [pathname]);

  return null;
}
