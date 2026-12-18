-- ALYSION GUIDE : user deck board (2026-12-11)
-- Supabase > SQL Editor > New query > paste all > Run. Running it twice is safe.

create table if not exists public.ud_decks (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  nick text not null check (char_length(nick) between 1 and 20),
  title text not null check (char_length(title) between 1 and 40),
  body text not null default '' check (char_length(body) <= 1000),
  tier text check (tier in ('S','A','B','C')),
  code text check (code ~ '^[0-9]{6,12}$'),
  eggs jsonb not null default '[]',
  main jsonb not null,
  colors text[] not null default '{}',
  lang text not null default 'ja' check (lang in ('ja','en','ko')),
  report_count int not null default 0,
  hidden boolean not null default false,
  ip_hash text not null,
  del_hash text not null
);
create index if not exists ud_decks_new on public.ud_decks (created_at desc) where not hidden;
create index if not exists ud_decks_ip on public.ud_decks (ip_hash, created_at desc);

create table if not exists public.ud_reports (
  deck_id bigint not null references public.ud_decks(id) on delete cascade,
  ip_hash text not null,
  created_at timestamptz not null default now(),
  primary key (deck_id, ip_hash)
);
create table if not exists public.ud_secret (k text primary key, v text not null);
insert into public.ud_secret values ('salt', md5(random()::text || clock_timestamp()::text)) on conflict do nothing;

alter table public.ud_decks enable row level security;
alter table public.ud_reports enable row level security;
alter table public.ud_secret enable row level security;
revoke all on public.ud_decks, public.ud_reports, public.ud_secret from anon, authenticated;
grant select (id, created_at, nick, title, body, tier, code, eggs, main, colors, lang) on public.ud_decks to anon, authenticated;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'ud_decks' and policyname = 'ud_read') then
    create policy ud_read on public.ud_decks for select to anon, authenticated using (not hidden);
  end if;
end $$;

-- visitor fingerprint (salted hash of IP, never the IP itself)
create or replace function public.ud_ip() returns text
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare h json; ip text;
begin
  h := nullif(current_setting('request.headers', true), '')::json;
  ip := coalesce(h->>'cf-connecting-ip', split_part(h->>'x-forwarded-for', ',', 1), h->>'x-real-ip', 'none');
  return md5((select v from ud_secret where k = 'salt') || trim(ip));
end $$;

create or replace function public.ud_check_cards(p jsonb, p_min int, p_max int) returns void
language plpgsql immutable set search_path = public, pg_temp as $$
declare total int; bad int; dup int;
begin
  if jsonb_typeof(p) <> 'array' or jsonb_array_length(p) > 60 then raise exception 'bad_cards'; end if;
  select count(*) filter (where jsonb_typeof(e) <> 'array' or jsonb_array_length(e) <> 2
           or coalesce(e->>0, '') !~ '^[A-Z]{1,3}[0-9]{0,2}-[0-9]{2,3}$'
           or jsonb_typeof(e->1) <> 'number' or (e->>1)::numeric not in (1,2,3,4)
           or (e->>0 in ('BT2-047','BT3-103') and (e->>1)::numeric > 1)),
         coalesce(sum(case when jsonb_typeof(e->1) = 'number' then (e->>1)::numeric else 0 end), 0),
         count(*) - count(distinct e->>0)
    into bad, total, dup from jsonb_array_elements(p) e;
  if bad > 0 or dup > 0 then raise exception 'bad_cards'; end if;
  if total < p_min or total > p_max then raise exception 'bad_count'; end if;
end $$;

create or replace function public.ud_post(p_nick text, p_title text, p_body text, p_tier text, p_code text,
  p_eggs jsonb, p_main jsonb, p_colors text[], p_lang text, p_key text) returns bigint
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare me text := ud_ip(); new_id bigint;
begin
  p_nick := btrim(coalesce(p_nick, '')); p_title := btrim(coalesce(p_title, '')); p_body := btrim(coalesce(p_body, ''));
  p_tier := nullif(btrim(coalesce(p_tier, '')), ''); p_code := nullif(regexp_replace(coalesce(p_code, ''), '\s', '', 'g'), '');
  if char_length(p_nick) not between 1 and 20 or char_length(p_title) not between 1 and 40 or char_length(p_body) > 1000 then raise exception 'bad_text'; end if;
  if p_tier is not null and p_tier not in ('S','A','B','C') then raise exception 'bad_text'; end if;
  if p_code is not null and p_code !~ '^[0-9]{6,12}$' then raise exception 'bad_code'; end if;
  if p_lang not in ('ja','en','ko') then p_lang := 'ja'; end if;
  if coalesce(char_length(p_key), 0) < 16 then raise exception 'bad_text'; end if;
  perform ud_check_cards(coalesce(p_eggs, '[]'::jsonb), 0, 5);
  perform ud_check_cards(p_main, 50, 50);
  p_colors := coalesce(p_colors, '{}');
  if cardinality(p_colors) > 7 or not (p_colors <@ array['red','blue','yellow','green','black','purple','white']) then raise exception 'bad_text'; end if;
  -- spam limits: 1 post per minute and 10 per day per visitor, 60 per hour for the whole board
  if exists (select 1 from ud_decks where ip_hash = me and created_at > now() - interval '1 minute') then raise exception 'too_fast'; end if;
  if (select count(*) from ud_decks where ip_hash = me and created_at > now() - interval '1 day') >= 10 then raise exception 'too_many'; end if;
  if (select count(*) from ud_decks where created_at > now() - interval '1 hour') >= 60 then raise exception 'busy'; end if;
  if exists (select 1 from ud_decks where ip_hash = me and main = p_main and created_at > now() - interval '1 day') then raise exception 'dup'; end if;
  insert into ud_decks (nick, title, body, tier, code, eggs, main, colors, lang, ip_hash, del_hash)
  values (p_nick, p_title, p_body, p_tier, p_code, coalesce(p_eggs, '[]'::jsonb), p_main, p_colors, p_lang, me, md5(p_key))
  returning id into new_id;
  return new_id;
end $$;

-- 3 reports from different visitors hide a deck (unhide in Table Editor: ud_decks.hidden)
create or replace function public.ud_report(p_id bigint) returns boolean
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare me text := ud_ip(); n int;
begin
  if (select count(*) from ud_reports where ip_hash = me and created_at > now() - interval '1 day') >= 20 then raise exception 'too_many'; end if;
  if not exists (select 1 from ud_decks where id = p_id and not hidden) then return false; end if;
  insert into ud_reports (deck_id, ip_hash) values (p_id, me) on conflict do nothing;
  if not found then return false; end if;
  update ud_decks set report_count = report_count + 1, hidden = (report_count + 1 >= 3) where id = p_id returning report_count into n;
  return true;
end $$;

-- the poster can delete with the key kept in their browser
create or replace function public.ud_delete(p_id bigint, p_key text) returns boolean
language plpgsql volatile security definer set search_path = public, pg_temp as $$
begin
  delete from ud_decks where id = p_id and del_hash = md5(coalesce(p_key, ''));
  return found;
end $$;

revoke all on function public.ud_ip(), public.ud_check_cards(jsonb, int, int) from public, anon, authenticated;
revoke all on function public.ud_post(text, text, text, text, text, jsonb, jsonb, text[], text, text), public.ud_report(bigint), public.ud_delete(bigint, text) from public;
grant execute on function public.ud_post(text, text, text, text, text, jsonb, jsonb, text[], text, text), public.ud_report(bigint), public.ud_delete(bigint, text) to anon, authenticated;

select 'OK' as result;
