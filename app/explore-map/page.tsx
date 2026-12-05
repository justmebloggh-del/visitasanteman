import type { Metadata } from "next";
import Link from "next/link";
import { ExploreMapLoader } from "@/components/explore-map/ExploreMapLoader";
import { buildMetadata } from "@/components/layout/seo";
import { mapCategories } from "@/config/map";
import { supabaseConfigured } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/server";

export const revalidate = 300;
export const metadata: Metadata = buildMetadata({
  title: "Explore Asanteman map",
  description: "Search and filter places across Asanteman on a map: attractions, heritage, places to stay, food, events and more. Find what is near you.",
  path: "/explore-map",
});

/** Where each category lives on the site: the crawlable, canonical pages. The map is an exploration tool on top of these. */
const sections = [
  { href: "/attractions", label: "Attractions" }, { href: "/culture", label: "Culture & Heritage" }, { href: "/accommodation", label: "Where to Stay" },
  { href: "/restaurants", label: "Food & Dining" }, { href: "/events", label: "Events" }, { href: "/experiences", label: "Experiences" },
  { href: "/business-directory", label: "Business Directory" }, { href: "/transport", label: "Transport" }, { href: "/destinations", label: "Destinations" },
];

async function availableCategories(): Promise<string[]> {
  if (!supabaseConfigured) return [];
  try {
    const { data, error } = await createPublicClient().from("map_places").select("category").limit(2000);
    if (error) return [];
    return Array.from(new Set((data ?? []).map((r: { category: string }) => r.category))).filter((c) => mapCategories.some((m) => m.id === c));
  } catch { return []; }
}

export default async function ExploreMapPage() {
  const available = await availableCategories();
  return (
    <>
      <div className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-baseline gap-x-4 px-4 py-2 sm:px-6">
          <h1 className="font-serif text-xl font-semibold text-forest sm:text-2xl">Explore Asanteman</h1>
          <p className="text-sm text-muted">Find places on the map. Only places with confirmed locations appear.</p>
        </div>
      </div>
      <ExploreMapLoader available={available} />
      <nav aria-label="Browse without the map" className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <h2 className="font-serif text-xl font-semibold text-forest">Browse Asanteman by section</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {sections.map((s) => <li key={s.href}><Link href={s.href} className="inline-flex min-h-11 items-center rounded-full border border-line bg-white px-4 text-sm font-medium text-forest hover:bg-mist">{s.label}</Link></li>)}
        </ul>
        <noscript><p className="mt-3 text-sm text-muted">The map needs JavaScript. Use the links above to browse every place without it.</p></noscript>
      </nav>
    </>
  );
}
