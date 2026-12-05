-- Explore Asanteman map: one read-only view over the existing content tables, plus two search functions.
-- No new table, no copy of any content, no PostGIS (a few hundred points need only an index on latitude and longitude).
-- Everything runs with the caller's permissions (security_invoker), so the published-only row rules of each underlying
-- table still apply, and the view repeats the same condition (published, not deleted) so staff browsing the public map
-- never see drafts. Only rows that have BOTH coordinates appear. Nothing here is written to by the public.
--
-- `category` is the map's chip group. It mirrors the type lists in config/site.ts (accommodationTypes, restaurantTypes,
-- marketTypes ...); if a listing type is added there, add it to the CASE below.

create or replace view map_places with (security_invoker = true) as
  -- Attractions
  select 'attraction'::text as source, a.id, a.slug, c.slug as subtype,
         case when c.slug in ('museums-galleries', 'cultural-historical', 'religious-heritage') then 'heritage'
              when c.slug in ('waterfalls-forests', 'natural', 'lakeside', 'parks-gardens') then 'nature'
              else 'attractions' end as category,
         a.name, a.summary, a.latitude::float8 as latitude, a.longitude::float8 as longitude,
         coalesce(co.name, ar.name) as town, m.path as image_path, a.content_verified as verified,
         null::text as phone, null::text as whatsapp, a.opening_hours as hours, null::timestamptz as starts_at
  from attractions a
  left join attraction_categories c on c.id = a.category_id
  left join communities co on co.id = a.community_id
  left join administrative_areas ar on ar.id = a.administrative_area_id
  left join media m on m.id = a.cover_media_id
  where a.status = 'published' and a.deleted_at is null and a.latitude is not null and a.longitude is not null
  union all
  -- Towns and villages
  select 'community', co.id, co.slug, null, 'communities', co.name, co.summary, co.latitude::float8, co.longitude::float8,
         ar.name, m.path, co.content_verified, null, null, null, null
  from communities co
  left join administrative_areas ar on ar.id = co.administrative_area_id
  left join media m on m.id = co.cover_media_id
  where co.status = 'published' and co.deleted_at is null and co.latitude is not null and co.longitude is not null
  union all
  -- Listings: stays, food, shops, crafts, transport and services
  select 'listing', l.id, l.slug, l.type::text,
         case when l.type::text in ('hotel', 'resort', 'guesthouse', 'lodge', 'eco_lodge', 'boutique_hotel', 'homestay', 'holiday_home', 'apartment') then 'stay'
              when l.type::text in ('restaurant', 'cafe', 'bakery', 'food_vendor', 'caterer') then 'food'
              when l.type::text in ('market', 'shopping_centre') then 'shopping'
              when l.type::text in ('artisan', 'souvenir_shop', 'craft_producer', 'jeweller') then 'crafts'
              when l.type::text in ('transport', 'boat_operator') then 'transport'
              else 'services' end,
         l.name, l.summary, l.latitude::float8, l.longitude::float8, coalesce(co.name, ar.name), m.path, l.is_verified,
         l.phone, l.whatsapp, l.opening_hours, null
  from listings l
  left join communities co on co.id = l.community_id
  left join administrative_areas ar on ar.id = l.administrative_area_id
  left join media m on m.id = l.cover_media_id
  where l.status = 'published' and l.deleted_at is null and l.latitude is not null and l.longitude is not null
  union all
  -- Experiences
  select 'experience', e.id, e.slug, e.category::text, 'experiences', e.title, e.summary, e.latitude::float8, e.longitude::float8,
         coalesce(co.name, ar.name), m.path, e.provider_verified, null, null, null, null
  from experiences e
  left join communities co on co.id = e.community_id
  left join administrative_areas ar on ar.id = e.administrative_area_id
  left join media m on m.id = e.cover_media_id
  where e.status = 'published' and e.deleted_at is null and e.latitude is not null and e.longitude is not null
  union all
  -- Upcoming events only
  select 'event', ev.id, ev.slug, null, 'events', ev.title, ev.summary, ev.latitude::float8, ev.longitude::float8,
         coalesce(co.name, ar.name), m.path, false, ev.contact_phone, null, null, ev.starts_at
  from events ev
  left join communities co on co.id = ev.community_id
  left join administrative_areas ar on ar.id = ev.administrative_area_id
  left join media m on m.id = ev.cover_media_id
  where ev.status = 'published' and ev.deleted_at is null and ev.latitude is not null and ev.longitude is not null
    and ev.starts_at >= now() and ev.event_status <> 'cancelled'
  union all
  -- Schools and universities
  select 'institution', i.id, i.slug, null, 'education', i.name, i.summary, i.latitude::float8, i.longitude::float8,
         coalesce(co.name, ar.name), m.path, i.verification_status::text = 'verified', i.contact_phone, null, null, null
  from institutions i
  left join communities co on co.id = i.community_id
  left join administrative_areas ar on ar.id = i.administrative_area_id
  left join media m on m.id = i.cover_media_id
  where i.status = 'published' and i.deleted_at is null and i.latitude is not null and i.longitude is not null
  union all
  -- Sports venues
  select 'sports', s.id, s.slug, null, 'sports', s.name, s.summary, s.latitude::float8, s.longitude::float8,
         coalesce(co.name, ar.name), m.path, s.verification_status::text = 'verified', s.contact_phone, null, null, null
  from sports_venues s
  left join communities co on co.id = s.community_id
  left join administrative_areas ar on ar.id = s.administrative_area_id
  left join media m on m.id = s.cover_media_id
  where s.status = 'published' and s.deleted_at is null and s.latitude is not null and s.longitude is not null
  union all
  -- Transport providers
  select 'transport', t.id, t.slug, null, 'transport', t.name, t.summary, t.latitude::float8, t.longitude::float8,
         coalesce(co.name, ar.name), m.path, t.verification_status::text = 'verified', t.contact_phone, null, t.operating_info, null
  from transport_providers t
  left join communities co on co.id = t.community_id
  left join administrative_areas ar on ar.id = t.administrative_area_id
  left join media m on m.id = t.cover_media_id
  where t.status = 'published' and t.deleted_at is null and t.latitude is not null and t.longitude is not null;

grant select on map_places to anon, authenticated;

-- Speed up bounding-box searches on the tables most likely to grow.
create index if not exists attractions_geo_idx on attractions (latitude, longitude) where latitude is not null and deleted_at is null;
create index if not exists listings_geo_idx on listings (latitude, longitude) where latitude is not null and deleted_at is null;

-- Places inside the visible map area. p_categories: chip groups to include (null = all). p_q: text in name, town or summary.
create or replace function map_places_in_bounds(
  p_west float8, p_south float8, p_east float8, p_north float8,
  p_categories text[] default null, p_verified boolean default false, p_q text default null, p_limit int default 500
) returns setof map_places language sql stable security invoker set search_path = public as $$
  select * from map_places
  where latitude between p_south and p_north
    and (case when p_west <= p_east then longitude between p_west and p_east else (longitude >= p_west or longitude <= p_east) end)
    and (p_categories is null or category = any (p_categories))
    and (not coalesce(p_verified, false) or verified)
    and (p_q is null or p_q = '' or name ilike '%' || p_q || '%' or town ilike '%' || p_q || '%' or coalesce(summary, '') ilike '%' || p_q || '%')
  order by verified desc, name
  limit least(greatest(coalesce(p_limit, 500), 1), 1000);
$$;

-- Places within p_km of a point, nearest first (distance in km, straight line; for ranking and display only).
create or replace function map_places_near(
  p_lat float8, p_lng float8, p_km float8 default 25,
  p_categories text[] default null, p_verified boolean default false, p_limit int default 100
) returns table (
  source text, id uuid, slug text, subtype text, category text, name text, summary text, latitude float8, longitude float8,
  town text, image_path text, verified boolean, phone text, whatsapp text, hours text, starts_at timestamptz, distance_km float8
) language sql stable security invoker set search_path = public as $$
  select x.source, x.id, x.slug, x.subtype, x.category, x.name, x.summary, x.latitude, x.longitude, x.town, x.image_path,
         x.verified, x.phone, x.whatsapp, x.hours, x.starts_at, x.distance_km from (
    select p.source, p.id, p.slug, p.subtype, p.category, p.name, p.summary, p.latitude, p.longitude, p.town, p.image_path,
      p.verified, p.phone, p.whatsapp, p.hours, p.starts_at, 6371 * 2 * asin(sqrt(
      power(sin(radians(p.latitude - p_lat) / 2), 2) +
      cos(radians(p_lat)) * cos(radians(p.latitude)) * power(sin(radians(p.longitude - p_lng) / 2), 2)
    )) as distance_km
    from map_places p
    where p.latitude between p_lat - (p_km / 111.0) and p_lat + (p_km / 111.0)
      and (p_categories is null or p.category = any (p_categories))
      and (not coalesce(p_verified, false) or p.verified)
  ) x
  where distance_km <= p_km
  order by distance_km
  limit least(greatest(coalesce(p_limit, 100), 1), 500);
$$;

grant execute on function map_places_in_bounds(float8, float8, float8, float8, text[], boolean, text, int) to anon, authenticated;
grant execute on function map_places_near(float8, float8, float8, text[], boolean, int) to anon, authenticated;
