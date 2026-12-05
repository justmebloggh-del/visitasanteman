"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import * as maplibregl from "maplibre-gl";
import type { GeoJSONSource, Map as MlMap } from "maplibre-gl";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ASHANTI_VIEW, categoryById, mapCategories, type MapPlace } from "@/config/map";
import { PlaceCard } from "@/components/explore-map/PlaceCard";

// The default worker URL is mangled by the bundler; load it from our own origin (see scripts/copy-maplibre-worker.mjs).
maplibregl.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");

const STYLE_URL = "https://tiles.openfreemap.org/styles/positron"; // muted base map; attribution comes from the tile source
type Sheet = "peek" | "half" | "full";
const FRACTION: Record<Sheet, number> = { peek: 0.27, half: 0.5, full: 0.88 };
const key = (p: MapPlace) => `${p.source}:${p.slug}`;

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const km = (a: [number, number], b: MapPlace) => {
  const r = (d: number) => (d * Math.PI) / 180, dLat = r(b.latitude - a[1]), dLng = r(b.longitude - a[0]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a[1])) * Math.cos(r(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
};

export function ExploreMap({ available }: { available: string[] }) {
  const wrap = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MlMap | null>(null);
  const ready = useRef(false);
  const abort = useRef<AbortController | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const drag = useRef<{ y: number; h: number } | null>(null);
  const placesRef = useRef<MapPlace[]>([]);
  const boundsStarted = useRef(false);

  const initial = useMemo(() => {
    const sp = typeof window === "undefined" ? new URLSearchParams() : new URLSearchParams(window.location.search);
    return {
      cats: (sp.get("cat") ?? "").split(",").filter((c) => categoryById[c]), q: sp.get("q") ?? "", near: sp.get("near") === "1",
      verified: sp.get("verified") === "1", place: sp.get("place") ?? "", view: sp.get("view") === "list" ? "list" as const : "map" as const,
    };
  }, []);

  const [cats, setCats] = useState<string[]>(initial.cats);
  const [q, setQ] = useState(initial.q);
  const [near, setNear] = useState(false);
  const [verified, setVerified] = useState(initial.verified);
  const [view, setView] = useState<"map" | "list">(initial.view);
  const [places, setPlaces] = useState<MapPlace[]>([]);
  const [truncated, setTruncated] = useState(false);
  const [status, setStatus] = useState<"loading" | "ok" | "error">("loading");
  const [selected, setSelected] = useState<MapPlace | null>(null);
  const [sheet, setSheet] = useState<Sheet>("peek");
  const [boxH, setBoxH] = useState(560);
  const [dragH, setDragH] = useState<number | null>(null);
  const [drawer, setDrawer] = useState(false);
  const [user, setUser] = useState<[number, number] | null>(null);
  const [geoMsg, setGeoMsg] = useState("");
  const [locating, setLocating] = useState(false);

  // ── Height: fill what is left of the screen below the site header (dvh, no horizontal scroll) ──
  useLayoutEffect(() => {
    const fit = () => { const top = wrap.current?.getBoundingClientRect().top ?? 0; setBoxH(Math.max(420, Math.round((window.visualViewport?.height ?? window.innerHeight) - top - window.scrollY * 0))); };
    fit();
    window.addEventListener("resize", fit);
    window.visualViewport?.addEventListener("resize", fit);
    return () => { window.removeEventListener("resize", fit); window.visualViewport?.removeEventListener("resize", fit); };
  }, []);
  useEffect(() => { map.current?.resize(); }, [boxH, view]);

  // ── URL state: shareable, survives a refresh ──
  useEffect(() => {
    const sp = new URLSearchParams();
    if (cats.length) sp.set("cat", cats.join(","));
    if (q.trim()) sp.set("q", q.trim());
    if (near) sp.set("near", "1");
    if (verified) sp.set("verified", "1");
    if (view === "list") sp.set("view", "list");
    if (selected) sp.set("place", selected.slug);
    const s = sp.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${s ? `?${s}` : ""}`);
  }, [cats, q, near, verified, view, selected]);

  // ── Data ──
  const load = useCallback(async (opts?: { fit?: boolean }) => {
    const m = map.current;
    if (!m || !ready.current) return;
    boundsStarted.current = true;
    abort.current?.abort();
    const ctl = (abort.current = new AbortController());
    const p = new URLSearchParams();
    if (cats.length) p.set("cats", cats.join(","));
    if (verified) p.set("verified", "1");
    if (near && user) { p.set("lat", String(user[1])); p.set("lng", String(user[0])); p.set("km", "50"); }
    else if (q.trim()) p.set("q", q.trim()); // a search covers the whole region, not just the window
    else { const b = m.getBounds(); p.set("west", String(b.getWest())); p.set("south", String(b.getSouth())); p.set("east", String(b.getEast())); p.set("north", String(b.getNorth())); }
    setStatus("loading");
    try {
      const res = await fetch(`/api/map/places?${p}`, { signal: ctl.signal });
      if (!res.ok) throw new Error(String(res.status));
      const json = (await res.json()) as { places: MapPlace[]; truncated?: boolean };
      placesRef.current = json.places;
      setPlaces(json.places);
      setTruncated(Boolean(json.truncated));
      setStatus("ok");
      if (opts?.fit && json.places.length) {
        const bounds = new maplibregl.LngLatBounds();
        json.places.forEach((pl) => bounds.extend([pl.longitude, pl.latitude]));
        if (near && user) bounds.extend(user);
        m.fitBounds(bounds, { padding: { top: 120, left: 40, right: 40, bottom: window.innerWidth < 768 ? 260 : 60 }, maxZoom: 14, duration: reducedMotion() ? 0 : 600 });
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") setStatus("error");
    }
  }, [cats, verified, near, user, q]);

  const loadRef = useRef(load);
  useEffect(() => { loadRef.current = load; }, [load]);

  // Filters, search and near-me changed: reload (search and near-me also re-frame the map).
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => loadRef.current({ fit: Boolean(q.trim()) || near }), q.trim() ? 400 : 0);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [cats, verified, near, user, q]);

  // ── Map ──
  useEffect(() => {
    if (!box.current || map.current) return;
    const m = new maplibregl.Map({ container: box.current, style: STYLE_URL, center: ASHANTI_VIEW.center, zoom: ASHANTI_VIEW.zoom, attributionControl: { compact: true }, cooperativeGestures: false });
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    map.current = m;
    // Start fetching places at once, without waiting for the map style to download (slow connections): the list can show
    // the whole region while the map is still loading. Ignored if the map has already asked for its own window.
    if (!initial.place) {
      const p = new URLSearchParams();
      if (initial.cats.length) p.set("cats", initial.cats.join(","));
      if (initial.verified) p.set("verified", "1");
      if (initial.q.trim()) p.set("q", initial.q.trim());
      fetch(`/api/map/places?${p}`).then((r) => (r.ok ? r.json() : Promise.reject())).then((j: { places: MapPlace[]; truncated?: boolean }) => {
        if (boundsStarted.current) return;
        placesRef.current = j.places; setPlaces(j.places); setTruncated(Boolean(j.truncated)); setStatus("ok");
      }).catch(() => {});
    }
    m.on("load", () => {
      m.addSource("places", { type: "geojson", data: { type: "FeatureCollection", features: [] }, cluster: true, clusterRadius: 48, clusterMaxZoom: 13 });
      m.addSource("me", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      const colour = ["match", ["get", "category"], ...mapCategories.flatMap((c) => [c.id, c.color]), "#174b35"] as unknown as maplibregl.ExpressionSpecification;
      m.addLayer({ id: "clusters", type: "circle", source: "places", filter: ["has", "point_count"], paint: { "circle-color": "#174b35", "circle-opacity": 0.92, "circle-stroke-color": "#d5a642", "circle-stroke-width": 3, "circle-radius": ["step", ["get", "point_count"], 18, 10, 23, 50, 29] } });
      m.addLayer({ id: "cluster-count", type: "symbol", source: "places", filter: ["has", "point_count"], layout: { "text-field": ["get", "point_count_abbreviated"], "text-font": ["Noto Sans Bold"], "text-size": 13 }, paint: { "text-color": "#ffffff" } });
      m.addLayer({ id: "points", type: "circle", source: "places", filter: ["!", ["has", "point_count"]], paint: { "circle-color": colour, "circle-radius": 8, "circle-stroke-color": "#ffffff", "circle-stroke-width": 2.5 } });
      m.addLayer({ id: "selected", type: "circle", source: "places", filter: ["==", ["get", "key"], ""], paint: { "circle-color": "#d5a642", "circle-radius": 13, "circle-stroke-color": "#174b35", "circle-stroke-width": 3 } });
      m.addLayer({ id: "me", type: "circle", source: "me", paint: { "circle-color": "#287d9b", "circle-radius": 7, "circle-stroke-color": "#ffffff", "circle-stroke-width": 3 } });
      ready.current = true;
      (m.getSource("places") as GeoJSONSource).setData({ type: "FeatureCollection", features: placesRef.current.map((p) => ({ type: "Feature", geometry: { type: "Point", coordinates: [p.longitude, p.latitude] }, properties: { key: key(p), category: p.category } })) });

      m.on("click", "clusters", async (e) => {
        const f = e.features?.[0]; if (!f) return;
        const z = await (m.getSource("places") as GeoJSONSource).getClusterExpansionZoom(f.properties.cluster_id as number);
        m.easeTo({ center: (f.geometry as GeoJSON.Point).coordinates as [number, number], zoom: z, duration: reducedMotion() ? 0 : 400 });
      });
      m.on("click", "points", (e) => {
        const k = e.features?.[0]?.properties?.key as string | undefined;
        const pl = placesRef.current.find((x) => key(x) === k);
        if (pl) choose(pl, false);
      });
      for (const l of ["clusters", "points"]) {
        m.on("mouseenter", l, () => { m.getCanvas().style.cursor = "pointer"; });
        m.on("mouseleave", l, () => { m.getCanvas().style.cursor = ""; });
      }
      m.on("moveend", () => {
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => loadRef.current(), 350);
      });

      // A shared link may name one place: show it first.
      if (initial.place) {
        fetch(`/api/map/places?slug=${encodeURIComponent(initial.place)}`).then((r) => r.json()).then((j: { places?: MapPlace[] }) => {
          const pl = j.places?.[0];
          if (pl) { choose(pl, true); } else loadRef.current({ fit: Boolean(initial.q) });
        }).catch(() => loadRef.current());
      } else loadRef.current({ fit: Boolean(initial.q) });
    });
    return () => { abort.current?.abort(); m.remove(); map.current = null; ready.current = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the map's pins, the highlighted pin and the "you are here" dot in step with the state.
  useEffect(() => {
    const m = map.current; if (!m || !ready.current) return;
    const fc: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: places.map((p) => ({ type: "Feature", geometry: { type: "Point", coordinates: [p.longitude, p.latitude] }, properties: { key: key(p), category: p.category } })) };
    (m.getSource("places") as GeoJSONSource | undefined)?.setData(fc);
  }, [places]);
  useEffect(() => {
    const m = map.current; if (!m || !ready.current) return;
    if (m.getLayer("selected")) m.setFilter("selected", ["==", ["get", "key"], selected ? key(selected) : ""]);
  }, [selected, places]);
  useEffect(() => {
    const m = map.current; if (!m || !ready.current) return;
    (m.getSource("me") as GeoJSONSource | undefined)?.setData({ type: "FeatureCollection", features: user ? [{ type: "Feature", geometry: { type: "Point", coordinates: user }, properties: {} }] : [] });
  }, [user]);

  // ── Actions ──
  function choose(pl: MapPlace, loadAround: boolean) {
    setSelected(pl);
    setSheet((s) => (s === "peek" ? "half" : s));
    setView("map");
    const m = map.current;
    if (m) {
      const mobile = window.innerWidth < 768;
      m.easeTo({ center: [pl.longitude, pl.latitude], zoom: Math.max(m.getZoom(), 13), padding: { top: 90, bottom: mobile ? Math.round(boxH * FRACTION.half) : 0, left: 0, right: 0 }, duration: reducedMotion() ? 0 : 500 });
      if (loadAround) m.once("moveend", () => loadRef.current());
    }
  }
  function clearAll() { setCats([]); setQ(""); setVerified(false); setNear(false); setSelected(null); setGeoMsg(""); }
  function toggleCat(id: string) { setSelected(null); setCats((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id])); }
  function useMyLocation() {
    if (!("geolocation" in navigator)) { setGeoMsg("Your browser cannot share its location. You can still browse the map."); return; }
    setLocating(true); setGeoMsg("");
    navigator.geolocation.getCurrentPosition(
      (pos) => { setLocating(false); setUser([pos.coords.longitude, pos.coords.latitude]); setNear(true); setSelected(null); setDrawer(false); },
      (err) => {
        setLocating(false);
        setGeoMsg(err.code === 1 ? "Location is switched off for this site, so we cannot sort by distance. You can still search and browse the map." : err.code === 3 ? "Finding your location took too long. Please try again, or browse the map." : "We could not find your location. Please try again, or browse the map.");
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  }

  // ── Bottom sheet drag (phones) ──
  const sheetPx = dragH ?? Math.round(boxH * FRACTION[sheet]);
  function onDown(e: React.PointerEvent) { drag.current = { y: e.clientY, h: Math.round(boxH * FRACTION[sheet]) }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); }
  function onMove(e: React.PointerEvent) { if (!drag.current) return; setDragH(Math.min(boxH * 0.92, Math.max(96, drag.current.h + (drag.current.y - e.clientY)))); }
  function onUp() {
    if (!drag.current) return;
    const h = dragH ?? drag.current.h;
    const tapped = dragH == null || Math.abs(h - drag.current.h) < 6;
    drag.current = null; setDragH(null);
    if (tapped) { cycle(); return; }
    const order: Sheet[] = ["peek", "half", "full"];
    setSheet(order.reduce((best, s) => (Math.abs(boxH * FRACTION[s] - h) < Math.abs(boxH * FRACTION[best] - h) ? s : best), "peek" as Sheet));
  }
  function cycle() { setSheet((s) => (s === "peek" ? "half" : s === "half" ? "full" : "peek")); }

  const shown = useMemo(() => {
    const list = near && user ? places : user ? places.map((p) => ({ ...p, distance_km: km(user, p) })) : places;
    return list;
  }, [places, near, user]);
  const filtersOn = cats.length > 0 || q.trim() !== "" || verified || near;
  const chips = mapCategories.filter((c) => available.length === 0 || available.includes(c.id));
  const countText = status === "loading" && !places.length ? "Loading places" : `${shown.length}${truncated ? "+" : ""} ${shown.length === 1 ? "place" : "places"}`;

  const results = (
    <div className="space-y-3 px-3 pb-6 md:px-4">
      {selected && (
        <div>
          <button type="button" onClick={() => setSelected(null)} className="mb-2 inline-flex min-h-11 items-center text-sm font-medium text-lake-dark underline">Back to results</button>
          <PlaceCard place={user ? { ...selected, distance_km: selected.distance_km ?? km(user, selected) } : selected} selected />
        </div>
      )}
      {status === "error" && (
        <div className="rounded-2xl border border-line bg-white p-4 text-sm" role="alert">
          <p className="font-medium text-forest">We could not load the places.</p>
          <p className="mt-1 text-muted">Check your connection and try again.</p>
          <button type="button" onClick={() => load()} className="mt-3 inline-flex min-h-11 items-center rounded-full bg-forest px-5 text-sm font-medium text-white">Try again</button>
        </div>
      )}
      {status === "loading" && !places.length && [0, 1, 2].map((i) => <div key={i} className="h-28 animate-pulse rounded-2xl bg-forest-soft" aria-hidden />)}
      {status === "ok" && !shown.length && available.length === 0 && !filtersOn && (
        <div className="rounded-2xl border border-line bg-white p-5 text-center">
          <p className="font-medium text-forest">Places are being added to the map.</p>
          <p className="mt-1 text-sm text-muted">Locations appear here once they have been confirmed. In the meantime, browse Asanteman by section.</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {[["/attractions", "Attractions"], ["/accommodation", "Where to Stay"], ["/restaurants", "Food & Dining"], ["/events", "Events"]].map(([href, label]) => (
              <Link key={href} href={href} className="inline-flex min-h-11 items-center rounded-full border border-forest px-4 text-sm font-medium text-forest">{label}</Link>
            ))}
          </div>
        </div>
      )}
      {status === "ok" && !shown.length && !(available.length === 0 && !filtersOn) && (
        <div className="rounded-2xl border border-line bg-white p-5 text-center">
          <p className="font-medium text-forest">No places match here.</p>
          <p className="mt-1 text-sm text-muted">Move or zoom out the map, or change the filters. Only places with confirmed locations appear.</p>
          {filtersOn && <button type="button" onClick={clearAll} className="mt-3 inline-flex min-h-11 items-center rounded-full border border-forest px-5 text-sm font-medium text-forest">Clear filters</button>}
        </div>
      )}
      {shown.filter((p) => !selected || key(p) !== key(selected)).map((p) => (
        <PlaceCard key={key(p)} place={p} onSelect={() => choose(p, false)} compact />
      ))}
      {truncated && <p className="text-center text-xs text-muted">Showing the first places in this area. Zoom in or use a filter to see more.</p>}
    </div>
  );

  return (
    <div ref={wrap} className="relative flex w-full overflow-hidden bg-forest-soft" style={{ height: boxH }}>
      {/* Map */}
      <div className={`relative h-full min-w-0 flex-1 ${view === "list" ? "invisible max-md:absolute max-md:inset-0 md:hidden" : ""}`}>
        <div ref={box} className="size-full [&_.maplibregl-ctrl-top-right]:mt-[7.5rem]" role="application" aria-label="Map of places in Asanteman. A list of the same places is available with the List button." />
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 space-y-2 p-2">
          <div className="pointer-events-auto flex gap-2">
            <label className="relative flex-1">
              <span className="sr-only">Search places in Asanteman</span>
              <input type="search" value={q} onChange={(e) => { setQ(e.target.value); setSelected(null); }} placeholder="Search places in Asanteman" autoComplete="off" enterKeyHint="search"
                className="h-11 w-full rounded-full border border-line bg-white px-4 text-base shadow-md focus-visible:outline-2 focus-visible:outline-forest" />
            </label>
            <button type="button" onClick={() => setDrawer(true)} aria-haspopup="dialog" className="inline-flex h-11 min-w-11 items-center gap-1.5 rounded-full border border-line bg-white px-4 text-sm font-medium text-forest shadow-md">
              Filters{(near ? 1 : 0) + (verified ? 1 : 0) > 0 && <span className="rounded-full bg-gold px-1.5 text-xs font-semibold text-forest-dark">{(near ? 1 : 0) + (verified ? 1 : 0)}</span>}
            </button>
          </div>
          <div className="pointer-events-auto -mx-2 flex gap-2 overflow-x-auto px-2 pb-1 [scrollbar-width:none]" role="group" aria-label="Categories">
            <button type="button" onClick={() => { setCats([]); setSelected(null); }} aria-pressed={cats.length === 0} className={`min-h-11 shrink-0 rounded-full border px-4 text-sm font-medium shadow ${cats.length === 0 ? "border-forest bg-forest text-white" : "border-line bg-white text-forest"}`}>All</button>
            {chips.map((c) => (
              <button key={c.id} type="button" onClick={() => toggleCat(c.id)} aria-pressed={cats.includes(c.id)} className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-medium shadow ${cats.includes(c.id) ? "border-forest bg-forest text-white" : "border-line bg-white text-forest"}`}>
                <span className="size-2.5 rounded-full ring-1 ring-white/70" style={{ background: c.color }} aria-hidden />{c.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Results: bottom sheet on phones, side panel from 768px */}
      <section aria-label="Results" style={{ ["--sheet-h" as string]: `${sheetPx}px` }}
        className={`z-20 flex flex-col bg-mist shadow-[0_-8px_24px_rgba(0,0,0,0.18)] max-md:absolute max-md:inset-x-0 max-md:bottom-0 max-md:h-[var(--sheet-h)] max-md:rounded-t-3xl md:order-first md:shadow-none ${dragH == null ? "max-md:transition-[height] max-md:duration-200 motion-reduce:transition-none" : ""} ${view === "list" ? "md:w-full" : "md:w-[26rem] md:border-r md:border-line"}`}>
        <div className="touch-none select-none md:hidden" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          <button type="button" onClick={(e) => { if (e.detail === 0) cycle(); }} aria-label={sheet === "full" ? "Shrink the list of places" : "Expand the list of places"} className="mx-auto flex h-8 w-full items-center justify-center">
            <span className="h-1.5 w-12 rounded-full bg-ink/25" aria-hidden />
          </button>
        </div>
        <div className="flex items-center justify-between gap-2 px-3 pb-2 pt-1 md:px-4 md:pt-3">
          <p role="status" aria-live="polite" className="text-sm font-semibold text-forest">{countText}{near && user ? " near you" : ""}</p>
          <div className="flex rounded-full border border-line bg-white p-0.5" role="group" aria-label="Show as">
            {(["map", "list"] as const).map((v) => (
              <button key={v} type="button" onClick={() => { setView(v); if (v === "list") setSheet("full"); }} aria-pressed={view === v} className={`min-h-11 min-w-14 rounded-full px-3 text-sm font-medium capitalize ${view === v ? "bg-forest text-white" : "text-forest"}`}>{v}</button>
            ))}
          </div>
        </div>
        {geoMsg && <p className="mx-3 mb-2 rounded-xl bg-white p-3 text-sm text-ink md:mx-4" role="status">{geoMsg}</p>}
        <div className={`min-h-0 flex-1 overflow-y-auto overscroll-contain ${view === "list" ? "md:mx-auto md:w-full md:max-w-3xl" : ""}`} tabIndex={-1}>{results}</div>
      </section>

      {/* Filters drawer */}
      {drawer && (
        <div className="absolute inset-0 z-30 flex items-end bg-black/40 md:items-center md:justify-center" onClick={() => setDrawer(false)} onKeyDown={(e) => e.key === "Escape" && setDrawer(false)}>
          <div role="dialog" aria-modal="true" aria-label="Filters" className="w-full rounded-t-3xl bg-white p-5 shadow-xl md:max-w-md md:rounded-3xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between"><h2 className="font-serif text-xl font-semibold text-forest">Filters</h2>
              <button type="button" onClick={() => setDrawer(false)} autoFocus className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-forest underline">Close</button></div>
            <div className="mt-3 space-y-4">
              <div>
                <button type="button" onClick={near ? () => { setNear(false); setGeoMsg(""); } : useMyLocation} disabled={locating} aria-pressed={near} className={`inline-flex min-h-11 items-center rounded-full border px-5 text-sm font-medium ${near ? "border-forest bg-forest text-white" : "border-forest text-forest"}`}>
                  {locating ? "Finding you…" : near ? "Near me: on" : "Near me"}
                </button>
                <p className="mt-2 text-sm text-muted">Near me sorts places by distance from where you are. Your phone will ask for permission when you tap the button. Your location is used only on this screen and is never saved.</p>
                {geoMsg && <p className="mt-2 text-sm text-ink" role="status">{geoMsg}</p>}
              </div>
              <label className="flex min-h-11 items-center gap-3 text-base">
                <input type="checkbox" checked={verified} onChange={(e) => setVerified(e.target.checked)} className="size-6 accent-forest" />
                <span>Verified places only</span>
              </label>
            </div>
            <div className="mt-5 flex gap-3">
              <button type="button" onClick={() => { clearAll(); setDrawer(false); }} className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full border border-line text-sm font-medium text-forest">Clear filters</button>
              <button type="button" onClick={() => setDrawer(false)} className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full bg-forest text-sm font-medium text-white">Show places</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
