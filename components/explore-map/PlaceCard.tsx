import Image from "next/image";
import Link from "next/link";
import { categoryById, placeHref, type MapPlace } from "@/config/map";
import { directionsLink, mediaUrl } from "@/lib/utils";

export function formatDistance(km: number | undefined) {
  if (km == null) return null;
  return km < 1 ? `${Math.max(Math.round(km * 10) * 100, 100)} m` : `${km < 10 ? km.toFixed(1) : Math.round(km)} km`;
}

/** One place: photo, name, category, town, distance, badges and actions. Used in the results list and for the selected pin. */
export function PlaceCard({ place, selected, onSelect, compact }: { place: MapPlace; selected?: boolean; onSelect?: () => void; compact?: boolean }) {
  const cat = categoryById[place.category];
  const img = mediaUrl(place.image_path);
  const dist = formatDistance(place.distance_km);
  const dir = directionsLink(place.latitude, place.longitude);
  const wa = place.whatsapp ? `https://wa.me/${place.whatsapp.replace(/\D/g, "")}` : null;
  const tel = place.phone ? `tel:${place.phone.replace(/[^\d+]/g, "")}` : null;
  const btn = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-line px-4 text-sm font-medium text-forest hover:bg-mist";
  return (
    <article className={`rounded-2xl border bg-white p-3 ${selected ? "border-forest shadow-md" : "border-line"}`} aria-label={place.name}>
      <div className="flex gap-3">
        <button type="button" onClick={onSelect} className="flex min-w-0 flex-1 gap-3 rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest" aria-label={`Show ${place.name} on the map`}>
          <span className="relative block aspect-square w-20 shrink-0 overflow-hidden rounded-xl bg-forest-soft sm:w-24">
            {img && <Image src={img} alt={`${place.name}${place.town ? `, ${place.town}` : ""}`} fill sizes="96px" quality={60} loading="lazy" className="object-cover" />}
          </span>
          <span className="min-w-0">
            <span className="block text-base font-semibold leading-snug text-forest">{place.name}</span>
            <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted">
              {cat && <span className="inline-flex items-center gap-1"><span className="size-2 rounded-full" style={{ background: cat.color }} aria-hidden />{cat.label}</span>}
              {place.town && <span>{place.town}</span>}
              {dist && <span className="font-medium text-ink">{dist} away</span>}
            </span>
            {place.verified && <span className="mt-1 inline-block rounded-full bg-forest-soft px-2 py-0.5 text-xs font-semibold text-forest">Verified</span>}
            {!compact && place.summary && <span className="mt-1 line-clamp-2 block text-sm text-ink/80">{place.summary}</span>}
          </span>
        </button>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <Link href={placeHref(place)} className={`${btn} bg-forest text-white hover:bg-forest-dark`}>View details</Link>
        {dir && <a href={dir} target="_blank" rel="noopener noreferrer" className={btn}>Directions</a>}
        {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className={btn}>WhatsApp</a>}
        {tel && <a href={tel} className={btn}>Call</a>}
      </div>
    </article>
  );
}
