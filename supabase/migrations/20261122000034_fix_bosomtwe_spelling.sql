-- The lake is spelled "Bosomtwe". Earlier text used Bosumtwi, Bosomtwi and Bosumtwe. This rewrites the wrong spellings in every
-- ordinary text, list and JSON column of the content tables (web addresses, slugs and file paths are left alone), keeping capitals as written.
-- History tables (revisions, audit log) are not touched. Safe to run more than once.

create or replace function pg_temp.fix_bosomtwe(t text) returns text language sql immutable as $$
  select regexp_replace(regexp_replace(regexp_replace(t,
    'Bos(umtw[ie]|omtwi)', 'Bosomtwe', 'g'),
    'bos(umtw[ie]|omtwi)', 'bosomtwe', 'g'),
    'BOS(UMTW[IE]|OMTWI)', 'BOSOMTWE', 'g')
$$;

do $$
declare c record; t text; wrong constant text := '(bos(umtw[ie]|omtwi))'; n bigint;
begin
  for t in
    select distinct table_name from information_schema.columns
    where table_schema = 'public' and table_name not in ('content_revisions', 'audit_logs')
      and (data_type in ('text', 'character varying', 'jsonb') or udt_name = '_text')
      and column_name !~ '(^|_)(slug|path|href|url|email|token)$'
      and table_name in (select table_name from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE')
  loop
    execute format('alter table %I disable trigger user', t);
    for c in
      select column_name, data_type, udt_name from information_schema.columns
      where table_schema = 'public' and table_name = t
        and (data_type in ('text', 'character varying', 'jsonb') or udt_name = '_text')
        and column_name !~ '(^|_)(slug|path|href|url|email|token)$'
    loop
      if c.data_type = 'jsonb' then
        execute format('update %I set %I = pg_temp.fix_bosomtwe(%I::text)::jsonb where %I::text ~* %L', t, c.column_name, c.column_name, c.column_name, wrong);
      elsif c.udt_name = '_text' then
        execute format('update %I set %I = (select array_agg(pg_temp.fix_bosomtwe(x)) from unnest(%I) x) where array_to_string(%I, chr(31)) ~* %L', t, c.column_name, c.column_name, c.column_name, wrong);
      else
        execute format('update %I set %I = pg_temp.fix_bosomtwe(%I) where %I ~* %L', t, c.column_name, c.column_name, c.column_name, wrong);
      end if;
      get diagnostics n = row_count;
      if n > 0 then raise notice 'fixed % row(s) in %.%', n, t, c.column_name; end if;
    end loop;
    execute format('alter table %I enable trigger user', t);
  end loop;
end $$;
