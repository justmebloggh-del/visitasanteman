import { NextResponse, type NextRequest } from "next/server";
import { ASHANTI_BOUNDS, mapCategories } from "@/config/map";
import { supabaseConfigured } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/server";

/**
 * Public, read-only map data. Uses the anonymous key and the map_places view, so only published places with coordinates can
 * ever be returned. Modes: ?slug=… (one place), ?lat=&lng=&km= (nearest first), otherwise ?west=&south=&east=&north= (map window;
 * the whole region when absent). Optional: cats (comma list), verified=1, q, limit.
 */
const num = (v: string | null) => (v == null || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));
const validCats = new Set<string>(mapCategories.map((c) => c.id));
const HEADERS = { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" };

export async function GET(req: NextRequest) {
  if (!supabaseConfigured) return NextResponse.json({ places: [], truncated: false });
  const sp = req.nextUrl.searchParams;
  const sb = createPublicClient();
  const slice = (rows: Record<string, unknown>[] | null) =>
    (rows ?? []).map((r) => ({ ...r, summary: typeof r.summary === "string" ? r.summary.slice(0, 160) : null }));

  const slug = sp.get("slug");
  if (slug) {
    if (!/^[a-z0-9-]{1,120}$/.test(slug)) return NextResponse.json({ places: [] }, { status: 400 });
    const { data, error } = await sb.from("map_places").select("*").eq("slug", slug).limit(1);
    if (error) return NextResponse.json({ error: "unavailable" }, { status: 502 });
    return NextResponse.json({ places: slice(data) }, { headers: HEADERS });
  }

  const cats = (sp.get("cats") ?? "").split(",").filter((c) => validCats.has(c));
  const categories = cats.length ? cats : null;
  const verified = sp.get("verified") === "1";
  const q = (sp.get("q") ?? "").replace(/[%_,()\\]/g, " ").trim().slice(0, 60) || null;
  const limit = Math.min(Math.max(num(sp.get("limit")) ?? 500, 1), 800);

  const lat = num(sp.get("lat")), lng = num(sp.get("lng"));
  if (lat != null && lng != null) {
    const km = Math.min(Math.max(num(sp.get("km")) ?? 25, 1), 200);
    const { data, error } = await sb.rpc("map_places_near", { p_lat: lat, p_lng: lng, p_km: km, p_categories: categories, p_verified: verified, p_limit: Math.min(limit, 200) });
    if (error) return NextResponse.json({ error: "unavailable" }, { status: 502 });
    // Location is never stored; the response must not be shared between visitors.
    return NextResponse.json({ places: slice(data as Record<string, unknown>[]), truncated: false }, { headers: { "Cache-Control": "private, no-store" } });
  }

  const b = {
    west: num(sp.get("west")) ?? ASHANTI_BOUNDS.west, south: num(sp.get("south")) ?? ASHANTI_BOUNDS.south,
    east: num(sp.get("east")) ?? ASHANTI_BOUNDS.east, north: num(sp.get("north")) ?? ASHANTI_BOUNDS.north,
  };
  const { data, error } = await sb.rpc("map_places_in_bounds", { p_west: b.west, p_south: b.south, p_east: b.east, p_north: b.north, p_categories: categories, p_verified: verified, p_q: q, p_limit: limit });
  if (error) return NextResponse.json({ error: "unavailable" }, { status: 502 });
  const rows = data as Record<string, unknown>[];
  return NextResponse.json({ places: slice(rows), truncated: rows.length >= limit }, { headers: HEADERS });
}
