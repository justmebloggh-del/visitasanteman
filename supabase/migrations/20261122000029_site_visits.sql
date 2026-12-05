-- First-party visitor counter. Cookieless and anonymous: no IP address, no user agent and no cookie id is stored.
-- The server turns (secret + day + IP + browser) into a one-way hash that changes every day, so a visitor can be counted
-- once per day but never followed from one day to the next or identified. Only staff can read the numbers.

create table if not exists site_visits (
  id bigint generated always as identity primary key,
  day date not null default ((now() at time zone 'utc')::date),   -- Ghana is UTC+0 all year
  visitor_hash text not null check (char_length(visitor_hash) between 16 and 128),
  path text not null check (char_length(path) between 1 and 300 and left(path, 1) = '/'),
  device text not null default 'desktop' check (device in ('mobile', 'tablet', 'desktop')),
  source text check (source is null or char_length(source) <= 120),   -- referring site's host name only
  created_at timestamptz not null default now()
);
create index if not exists site_visits_day_idx on site_visits (day);
create index if not exists site_visits_day_path_idx on site_visits (day, path);

alter table site_visits enable row level security;
create policy site_visits_staff_read on site_visits for select using (is_staff());
-- No insert/update/delete policies: writes go only through record_site_visit below.

create or replace function record_site_visit(p_hash text, p_path text, p_device text default 'desktop', p_source text default null)
returns void language sql security definer set search_path = public as $$
  insert into site_visits (visitor_hash, path, device, source)
  select p_hash, left(p_path, 300), case when p_device in ('mobile', 'tablet') then p_device else 'desktop' end, nullif(left(p_source, 120), '')
  where char_length(coalesce(p_hash, '')) between 16 and 128 and left(coalesce(p_path, ''), 1) = '/'
$$;
revoke all on function record_site_visit(text, text, text, text) from public;
grant execute on function record_site_visit(text, text, text, text) to anon, authenticated;

-- Staff-only reports. Each returns nothing for anyone who is not staff.
create or replace function site_visits_daily(p_days int default 30)
returns table (day date, visitors bigint, page_views bigint, mobile_visitors bigint)
language sql stable security definer set search_path = public as $$
  select d::date, coalesce(v.visitors, 0), coalesce(v.page_views, 0), coalesce(v.mobile_visitors, 0)
  from generate_series(((now() at time zone 'utc')::date - (least(greatest(coalesce(p_days, 30), 1), 366) - 1))::timestamp, ((now() at time zone 'utc')::date)::timestamp, interval '1 day') d
  left join (
    select s.day, count(distinct s.visitor_hash) as visitors, count(*) as page_views,
           count(distinct s.visitor_hash) filter (where s.device in ('mobile', 'tablet')) as mobile_visitors
    from site_visits s group by s.day
  ) v on v.day = d::date
  where is_staff()
  order by d desc
$$;

create or replace function site_visits_top_pages(p_days int default 7, p_limit int default 10)
returns table (path text, visitors bigint, page_views bigint)
language sql stable security definer set search_path = public as $$
  select s.path, count(distinct s.visitor_hash), count(*)
  from site_visits s
  where is_staff() and s.day > ((now() at time zone 'utc')::date) - least(greatest(coalesce(p_days, 7), 1), 366)
  group by s.path order by count(*) desc, s.path limit least(greatest(coalesce(p_limit, 10), 1), 50)
$$;

create or replace function site_visits_top_sources(p_days int default 7, p_limit int default 10)
returns table (source text, visitors bigint)
language sql stable security definer set search_path = public as $$
  select s.source, count(distinct s.visitor_hash)
  from site_visits s
  where is_staff() and s.source is not null and s.day > ((now() at time zone 'utc')::date) - least(greatest(coalesce(p_days, 7), 1), 366)
  group by s.source order by count(distinct s.visitor_hash) desc, s.source limit least(greatest(coalesce(p_limit, 10), 1), 50)
$$;

revoke all on function site_visits_daily(int), site_visits_top_pages(int, int), site_visits_top_sources(int, int) from public;
grant execute on function site_visits_daily(int), site_visits_top_pages(int, int), site_visits_top_sources(int, int) to authenticated;
