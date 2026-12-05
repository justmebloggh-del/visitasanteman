"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

/** Same height the map screen will take (the screen minus the header and title strip), so nothing jumps when it appears. */
const Skeleton = () => <div className="h-[calc(100dvh-11rem)] min-h-[420px] w-full animate-pulse bg-forest-soft" role="img" aria-label="Loading map" />;

/** The map library (about 200 KB) and the map screen are fetched in the browser only, never in the page's first bundle. */
const ExploreMap = dynamic(() => import("@/components/explore-map/ExploreMap").then((m) => m.ExploreMap), { ssr: false, loading: Skeleton });

/**
 * The map is started once the page itself has finished loading and the browser is idle, so the text and menu appear first
 * on a slow phone. A visitor who taps or scrolls sooner gets the map immediately.
 */
export function ExploreMapLoader({ available }: { available: string[] }) {
  const [go, setGo] = useState(false);
  useEffect(() => {
    let done = false;
    const start = () => { if (!done) { done = true; setGo(true); } };
    const idle = () => { if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(start, { timeout: 2500 }); else setTimeout(start, 1200); };
    if (document.readyState === "complete") idle(); else window.addEventListener("load", idle, { once: true });
    window.addEventListener("pointerdown", start, { once: true, passive: true });
    window.addEventListener("keydown", start, { once: true });
    return () => { window.removeEventListener("load", idle); window.removeEventListener("pointerdown", start); window.removeEventListener("keydown", start); };
  }, []);
  return go ? <ExploreMap available={available} /> : <Skeleton />;
}
