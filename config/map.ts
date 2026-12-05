import { listingSection } from "@/config/site";

/** Chip groups on the Explore map. `id` matches the `category` column of the map_places view (migration 20261122000028). */
export const mapCategories = [
  { id: "attractions", label: "Attractions", color: "#174b35" },
  { id: "heritage", label: "Heritage & Culture", color: "#8b6845" },
  { id: "nature", label: "Nature & Adventure", color: "#2f7d32" },
  { id: "communities", label: "Towns & Villages", color: "#5d6b64" },
  { id: "stay", label: "Hotels & Stays", color: "#287d9b" },
  { id: "food", label: "Restaurants & Food", color: "#b8862b" },
  { id: "events", label: "Events & Festivals", color: "#b4552d" },
  { id: "experiences", label: "Experiences", color: "#1d6580" },
  { id: "crafts", label: "Arts & Crafts", color: "#9a4a6b" },
  { id: "shopping", label: "Shopping", color: "#7a5c2e" },
  { id: "transport", label: "Transport", color: "#3d5a80" },
  { id: "services", label: "Services", color: "#4a5a52" },
  { id: "education", label: "Education", color: "#6a4c93" },
  { id: "sports", label: "Sports", color: "#3a7d44" },
] as const;

export type MapCategoryId = (typeof mapCategories)[number]["id"];
export const categoryById = Object.fromEntries(mapCategories.map((c) => [c.id, c])) as Record<string, (typeof mapCategories)[number]>;

/** Whole Ashanti Region, centred on Kumasi, with Lake Bosomtwe in view. */
export const ASHANTI_VIEW = { center: [-1.62, 6.72] as [number, number], zoom: 8.2 };
/** Used when a search covers the whole region, not just the map window. */
export const ASHANTI_BOUNDS = { west: -3.5, south: 5.0, east: 0.0, north: 8.5 };
/** Generous box around the region: coordinates outside it are almost certainly a typing mistake (for example swapped digits). */
export const COORD_LIMITS = { latMin: 5.0, latMax: 8.5, lngMin: -3.5, lngMax: 0.0 };

/** The public page of a map place. One place, so the map, search and detail links never disagree. */
export function placeHref(p: { source: string; slug: string; subtype: string | null }): string {
  switch (p.source) {
    case "attraction": return `/attractions/${p.slug}`;
    case "community": return `/communities/${p.slug}`;
    case "experience": return `/experiences/${p.slug}`;
    case "event": return `/events/${p.slug}`;
    case "institution": return `/education/${p.slug}`;
    case "sports": return `/sports/${p.slug}`;
    case "transport": return `/transport/${p.slug}`;
    default: return `/${listingSection(p.subtype ?? "")}/${p.slug}`;
  }
}

/** A row of the map_places view as the browser receives it. */
export interface MapPlace {
  source: string; id: string; slug: string; subtype: string | null; category: string; name: string; summary: string | null;
  latitude: number; longitude: number; town: string | null; image_path: string | null; verified: boolean;
  phone: string | null; whatsapp: string | null; hours: string | null; starts_at: string | null; distance_km?: number;
}
