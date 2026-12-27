-- Map locations for published attractions that had no pin, plus two corrections.
-- Coordinates come from OpenStreetMap. The six additions are village or town
-- centres, not the exact site. Places OpenStreetMap could not find (Asuhyiae,
-- Bonkro, Bosomtwe Forest Reserves, Gyadam cave, Tewobaabi, Golden Stool cave at
-- Barekese) are left without a pin rather than guessed.

-- 1. Pins for published attractions that have none (only where latitude is empty)
update public.attractions a
set latitude = v.lat, longitude = v.lng
from (values
  ('adanwomase-kente-weaving',        6.8125318, -1.4756719),
  ('bonsam-shrine-patakro',           6.2797784, -1.6445656),
  ('dwease-grottoes',                 6.5341795, -1.2450613),
  ('kyekyebiase-traditional-shrines', 6.6889333, -1.1464169),
  ('sasabonsam-kye-bodwesango',       6.2799690, -1.4217600),
  ('treaty-of-fomena-fomena',         6.2810430, -1.5124530)
) as v(slug, lat, lng)
where a.slug = v.slug and a.deleted_at is null and a.latitude is null;

-- 2. Corrections: these two pins were in the wrong place
--    Barekese Dam was pinned in central Kumasi; the dam is at Barekese (OpenStreetMap way 407081342).
--    Ntonso was pinned about 7 km from the village centre (OpenStreetMap place node).
update public.attractions set latitude = 6.835013,  longitude = -1.721831 where slug = 'barekese-dam'          and deleted_at is null;
update public.attractions set latitude = 6.829706,  longitude = -1.51998  where slug = 'ntonso-adinkra-village' and deleted_at is null;
