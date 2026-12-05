"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/** Sends one anonymous visit per page view to /api/visit (no cookie, nothing stored in the browser). Fails silently. */
export function VisitCounter() {
  const pathname = usePathname();
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (!pathname || last.current === pathname || /^\/(admin|api)(\/|$)/.test(pathname)) return;
    const first = last.current === null;
    last.current = pathname;
    try {
      const body = JSON.stringify({ path: pathname, ref: first ? document.referrer : "" });
      if (!(navigator.sendBeacon && navigator.sendBeacon("/api/visit", new Blob([body], { type: "application/json" })))) {
        fetch("/api/visit", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {});
      }
    } catch { /* counting must never break the page */ }
  }, [pathname]);
  return null;
}
