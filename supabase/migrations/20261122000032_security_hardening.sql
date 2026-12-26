-- Security fixes from the pre-deployment audit. Safe to run more than once. Run it BEFORE deploying the matching code.

-- ───────── 1. Profiles: a person may change only their name and phone ─────────
-- "email" is shown to super admins when they grant roles, so it must not be editable by its owner.
revoke update on profiles from anon, authenticated;
grant update (full_name, phone) on profiles to authenticated;

-- ───────── 2. Vacancies: an approved advert cannot be rewritten or extended by its employer ─────────
create or replace function guard_vacancy() returns trigger
language plpgsql security definer set search_path = public as $$
declare emp employer_profiles;
begin
  select * into emp from employer_profiles where id = new.employer_id;
  if tg_op = 'UPDATE' and new.employer_id is distinct from old.employer_id and auth.uid() is not null and not is_admin() then
    raise exception 'A vacancy cannot be moved to another employer';
  end if;
  if auth.uid() is not null and not can_approve() then
    if tg_op = 'INSERT' then
      new.published_at := null;
      new.expires_at := null;
    elsif (new.published_at, new.expires_at, new.deleted_at) is distinct from (old.published_at, old.expires_at, old.deleted_at)
       or (old.is_filled and not new.is_filled)
       or (new.status in ('approved', 'published')
           and (to_jsonb(new) - 'is_filled' - 'updated_at') is distinct from (to_jsonb(old) - 'is_filled' - 'updated_at')) then
      raise exception 'Send the vacancy back for review to change it';
    end if;
  end if;
  if new.status = 'published' and (emp.verification_status = 'suspended' or emp.deleted_at is not null) then
    raise exception 'A suspended employer cannot have published vacancies';
  end if;
  if new.status = 'published' and (tg_op = 'INSERT' or old.status is distinct from 'published') then
    new.published_at := coalesce(new.published_at, now());
    new.expires_at := coalesce(new.expires_at, new.published_at + interval '30 days');
  end if;
  return new;
end $$;
revoke execute on function guard_vacancy() from public, anon, authenticated;

-- ───────── 3. Employers: renaming a verified business removes the badge until it is checked again ─────────
create or replace function guard_employer_privileged_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    if new.verification_status <> 'unverified' or new.verified_at is not null or new.verified_by is not null or new.suspended_reason is not null then
      raise exception 'New employer profiles start unverified';
    end if;
    return new;
  end if;
  if new.owner_id is distinct from old.owner_id or new.verified_at is distinct from old.verified_at
     or new.verified_by is distinct from old.verified_by or new.suspended_reason is distinct from old.suspended_reason then
    raise exception 'Only administrators can change verification or ownership fields';
  end if;
  if new.verification_status is distinct from old.verification_status
     and not (old.verification_status = 'unverified' and new.verification_status = 'pending') then
    raise exception 'Only administrators can change the verification status';
  end if;
  if old.verification_status = 'verified' and (new.name, new.website) is distinct from (old.name, old.website) then
    new.verification_status := 'pending';
    new.verification_requested_at := now();
    new.verified_at := null;
    new.verified_by := null;
  end if;
  return new;
end $$;
revoke execute on function guard_employer_privileged_fields() from public, anon, authenticated;

-- ───────── 4. Public forms: nobody can file a request in another person's name ─────────
drop policy if exists enquiries_insert on enquiries;
create policy enquiries_insert on enquiries for insert with check (
  status = 'new' and handled_by is null
  and (not details ? 'user_id' or details ->> 'user_id' = auth.uid()::text)
  and (not details ? 'owner_id' or details ->> 'owner_id' = auth.uid()::text)
  and (details ->> 'type' is distinct from 'account_deletion'
       or (auth.uid() is not null and lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')))));

drop policy if exists newsletter_insert on newsletter_subscribers;
create policy newsletter_insert on newsletter_subscribers for insert with check (unsubscribed_at is null);

-- ───────── 5a. Internal notes move to a staff-only table ─────────
-- Published rows are readable by everyone, column by column, so notes cannot stay on them.
create table if not exists internal_notes (
  entity_table text not null,
  entity_id uuid not null,
  research_notes text,
  verification_notes text,
  updated_at timestamptz not null default now(),
  primary key (entity_table, entity_id)
);
alter table internal_notes enable row level security;
revoke all on internal_notes from anon;
grant select, insert, update, delete on internal_notes to authenticated;
drop policy if exists internal_notes_staff on internal_notes;
create policy internal_notes_staff on internal_notes for all using (is_staff()) with check (is_staff());

-- Anything still written to the old columns (imports, later data migrations) is moved across at once.
create or replace function move_internal_notes() returns trigger
language plpgsql security definer set search_path = public as $$
declare n jsonb := to_jsonb(new); r text := n ->> 'research_notes'; v text := n ->> 'verification_notes';
begin
  if r is null and v is null then return new; end if;
  insert into internal_notes (entity_table, entity_id, research_notes, verification_notes)
  values (tg_table_name, new.id, r, v)
  on conflict (entity_table, entity_id) do update set
    research_notes = coalesce(excluded.research_notes, internal_notes.research_notes),
    verification_notes = coalesce(excluded.verification_notes, internal_notes.verification_notes),
    updated_at = now();
  new := jsonb_populate_record(new, jsonb_build_object('research_notes', null, 'verification_notes', null));
  return new;
end $$;
revoke execute on function move_internal_notes() from public, anon, authenticated;

do $$
declare t record; expr_r text; expr_v text;
begin
  for t in
    select c.table_name,
           bool_or(c.column_name = 'research_notes') as has_r,
           bool_or(c.column_name = 'verification_notes') as has_v
    from information_schema.columns c
    join information_schema.tables tb on tb.table_schema = c.table_schema and tb.table_name = c.table_name and tb.table_type = 'BASE TABLE'
    where c.table_schema = 'public' and c.column_name in ('research_notes', 'verification_notes') and c.table_name <> 'internal_notes'
    group by c.table_name
  loop
    expr_r := case when t.has_r then 'research_notes' else 'null::text' end;
    expr_v := case when t.has_v then 'verification_notes' else 'null::text' end;
    -- Copy, then blank the public columns without firing publishing rules or changing "last edited" dates.
    execute format('insert into internal_notes (entity_table, entity_id, research_notes, verification_notes)
      select %L, id, %s, %s from %I where %s is not null or %s is not null
      on conflict (entity_table, entity_id) do nothing', t.table_name, expr_r, expr_v, t.table_name, expr_r, expr_v);
    execute format('alter table %I disable trigger user', t.table_name);
    if t.has_r then execute format('update %I set research_notes = null where research_notes is not null', t.table_name); end if;
    if t.has_v then execute format('update %I set verification_notes = null where verification_notes is not null', t.table_name); end if;
    execute format('alter table %I enable trigger user', t.table_name);
    execute format('drop trigger if exists tg_z_internal_notes on %I', t.table_name);
    execute format('create trigger tg_z_internal_notes before insert or update on %I for each row execute function move_internal_notes()', t.table_name);
  end loop;
end $$;

-- ───────── 5b. Limits on public forms, enforced even when the website is bypassed ─────────
-- Per address: 5 an hour. All visitors together: 100 per 10 minutes. Staff and the database owner are exempt.
create or replace function throttle_public_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  time_col text := tg_argv[0]; email_col text := tg_argv[1];
  addr text := lower(to_jsonb(new) ->> tg_argv[1]);
  mine int; everyone int;
begin
  if coalesce(auth.jwt() ->> 'role', '') not in ('anon', 'authenticated') or is_staff() then return new; end if;
  execute format('select count(*) filter (where lower(%I) = $1 and %I > now() - interval ''1 hour''),
                         count(*) filter (where %I > now() - interval ''10 minutes'')
                  from %I where %I > now() - interval ''1 hour''', email_col, time_col, time_col, tg_table_name, time_col)
    into mine, everyone using addr;
  if mine >= 5 or everyone >= 100 then raise exception 'Too many requests. Please try again later.'; end if;
  new := jsonb_populate_record(new, jsonb_build_object(time_col, now()));   -- a back-dated row cannot slip under the limit
  return new;
end $$;
revoke execute on function throttle_public_insert() from public, anon, authenticated;

drop trigger if exists tg_throttle on enquiries;
create trigger tg_throttle before insert on enquiries for each row execute function throttle_public_insert('created_at', 'email');
drop trigger if exists tg_throttle on newsletter_subscribers;
create trigger tg_throttle before insert on newsletter_subscribers for each row execute function throttle_public_insert('subscribed_at', 'email');
drop trigger if exists tg_throttle on award_nominations;
create trigger tg_throttle before insert on award_nominations for each row execute function throttle_public_insert('created_at', 'nominator_email');
drop trigger if exists tg_throttle on event_registrations;
create trigger tg_throttle before insert on event_registrations for each row execute function throttle_public_insert('created_at', 'email');

-- ───────── 6a. A partner changing the photos of a live listing sends it back for review ─────────
create or replace function review_partner_photo_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare link media_links;
begin
  if auth.uid() is null or not is_partner() then return null; end if;
  if tg_op = 'DELETE' then link := old; else link := new; end if;
  if link.entity_type = 'listing' then
    update listings set status = 'pending_review' where id = link.entity_id and status = 'published';
  end if;
  return null;
end $$;
revoke execute on function review_partner_photo_change() from public, anon, authenticated;
drop trigger if exists tg_review_photos on media_links;
create trigger tg_review_photos after insert or update or delete on media_links for each row execute function review_partner_photo_change();

-- ───────── 6b. Uploads: only the expected file types ─────────
drop policy if exists cvs_owner_insert on storage.objects;
create policy cvs_owner_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'cvs' and (storage.foldername(name))[1] = auth.uid()::text and lower(storage.extension(name)) in ('pdf', 'docx'));
drop policy if exists media_objects_partner_insert on storage.objects;
create policy media_objects_partner_insert on storage.objects for insert with check (
  bucket_id = 'media' and is_partner() and name like 'partners/' || auth.uid()::text || '/%'
  and lower(storage.extension(name)) in ('webp', 'jpg', 'jpeg', 'png', 'avif'));
