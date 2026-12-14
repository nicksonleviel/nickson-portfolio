"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useSyncExternalStore, type ComponentProps } from "react";

/*
 * The focus in the address bar, kept while the visitor moves around the site.
 * It lives in the page's memory and the URL only. Nothing is stored in the browser.
 */
let current = "";
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

/** Reads the focus from the URL for every SiteLink. Rendered once, inside Suspense. */
export function FocusTracker() {
  const focus = useSearchParams().get("focus") ?? "";
  useEffect(() => {
    current = focus;
    listeners.forEach((fn) => fn());
  }, [focus]);
  return null;
}

/** An internal link that keeps the current focus. Use it for every link between public pages. */
export function SiteLink({ href, ...props }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const focus = useSyncExternalStore(subscribe, () => current, () => "");
  return <Link href={focus ? `${href}?focus=${encodeURIComponent(focus)}` : href} {...props} />;
}
