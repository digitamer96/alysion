-- ALYSION GUIDE : user deck board update 2 (2026-12-30)
-- 1) likes: one per browser, can be taken back, at most 5 per deck from the same network
-- 2) the poster can write or change the description later (same browser)
-- 3) the moderator list also returns posts edited in the last 5 days
-- Supabase > SQL Editor > New query > paste all > Run. Running it twice is safe.

alter table public.ud_decks add column if not exists like_count int not null default 0;
alter table public.ud_decks add column if not exists edited_at timestamptz;
grant select (like_count) on public.ud_decks to anon, authenticated;

create table if not exists public.ud_likes (
  deck_id bigint not null references public.ud_decks(id) on delete cascade,
  voter text not null,
  ip_hash text not null,
  created_at timestamptz not null default now(),
  primary key (deck_id, voter)
);
create index if not exists ud_likes_ip on public.ud_likes (ip_hash, created_at desc);
alter table public.ud_likes enable row level security;
revoke all on public.ud_likes from anon, authenticated;

-- like (p_on = true) or take it back (false). Returns the new count, or null when the deck is gone or hidden
create or replace function public.ud_like(p_id bigint, p_key text, p_on boolean) returns int
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare me text := ud_ip(); who text; n int;
begin
  if coalesce(char_length(p_key), 0) not between 16 and 100 then raise exception 'bad_text'; end if;
  who := md5((select v from ud_secret where k = 'salt') || p_key);
  perform 1 from ud_decks where id = p_id and not hidden for update;
  if not found then return null; end if;
  if coalesce(p_on, false) then
    if not exists (select 1 from ud_likes where deck_id = p_id and voter = who) then
      if (select count(*) from ud_likes where deck_id = p_id and ip_hash = me) >= 5
        or (select count(*) from ud_likes where ip_hash = me and created_at > now() - interval '1 day') >= 100
        then raise exception 'like_limit'; end if;
      insert into ud_likes (deck_id, voter, ip_hash) values (p_id, who, me);
    end if;
  else
    delete from ud_likes where deck_id = p_id and voter = who;
  end if;
  select count(*) into n from ud_likes where deck_id = p_id;
  update ud_decks set like_count = n where id = p_id;
  return n;
end $$;

-- the poster can change the description with the key kept in their browser
create or replace function public.ud_edit(p_id bigint, p_key text, p_body text) returns boolean
language plpgsql volatile security definer set search_path = public, pg_temp as $$
begin
  p_body := btrim(coalesce(p_body, ''));
  if char_length(p_body) > 1000 then raise exception 'bad_text'; end if;
  if exists (select 1 from ud_decks where id = p_id and del_hash = md5(coalesce(p_key, '')) and edited_at > now() - interval '5 seconds') then raise exception 'too_fast'; end if;
  update ud_decks set body = p_body, edited_at = now() where id = p_id and not hidden and del_hash = md5(coalesce(p_key, ''));
  return found;
end $$;

create or replace function public.ud_mod_list(p_token text, p_after bigint)
returns table (id bigint, created_at timestamptz, nick text, title text, body text, tier text, code text, eggs jsonb, main jsonb, colors text[], lang text, report_count int, hidden boolean, mod_reason text)
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not ud_mod_ok(p_token) then raise exception 'denied'; end if;
  return query select d.id, d.created_at, d.nick, d.title, d.body, d.tier, d.code, d.eggs, d.main, d.colors, d.lang, d.report_count, d.hidden, d.mod_reason
    from ud_decks d where d.id > coalesce(p_after, 0) or d.edited_at > now() - interval '5 days' order by d.id limit 500;
end $$;

revoke all on function public.ud_like(bigint, text, boolean), public.ud_edit(bigint, text, text), public.ud_mod_list(text, bigint) from public;
grant execute on function public.ud_like(bigint, text, boolean), public.ud_edit(bigint, text, text), public.ud_mod_list(text, bigint) to anon, authenticated;

notify pgrst, 'reload schema';
select 'OK' as result;
