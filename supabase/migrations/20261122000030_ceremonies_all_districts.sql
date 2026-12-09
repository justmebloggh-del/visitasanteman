-- Some ceremonies and festivals are celebrated by every district in Asanteman. all_districts records that, in place of
-- a single administrative area. Such a record carries no district and may be published without one; every other rule
-- (authority approval, editorial workflow, verification) is unchanged.

alter table ceremonies add column if not exists all_districts boolean not null default false;

create or replace function guard_ceremony_area() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.all_districts then
    new.administrative_area_id := null;   -- may have been filled in from the community; "all" wins
    return new;
  end if;
  if new.status = 'published' and not exists (
    select 1 from administrative_areas a join regions r on r.id = a.region_id
    where a.id = new.administrative_area_id and a.is_active and r.is_active
  ) then
    raise exception 'Content cannot be published without an active administrative area (district, municipality or metropolis)';
  end if;
  return new;
end $$;

drop trigger if exists tg_b_publish_area on ceremonies;
create trigger tg_b_publish_area before insert or update on ceremonies for each row execute function guard_ceremony_area();
