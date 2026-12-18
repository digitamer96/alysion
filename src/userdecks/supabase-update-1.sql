-- ALYSION GUIDE : user deck board update 1 (2026-12-11)
-- 1) reports needed to auto-hide: 3 -> 5
-- 2) moderator functions for Claude's daily check (hide / unhide only, never delete)
-- Supabase > SQL Editor > New query > paste all > Run. Running it twice is safe.

alter table public.ud_decks add column if not exists mod_reason text;

create or replace function public.ud_report(p_id bigint) returns boolean
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare me text := ud_ip();
begin
  if (select count(*) from ud_reports where ip_hash = me and created_at > now() - interval '1 day') >= 20 then raise exception 'too_many'; end if;
  if not exists (select 1 from ud_decks where id = p_id and not hidden) then return false; end if;
  insert into ud_reports (deck_id, ip_hash) values (p_id, me) on conflict do nothing;
  if not found then return false; end if;
  update ud_decks set report_count = report_count + 1,
    hidden = (report_count + 1 >= 5),
    mod_reason = case when report_count + 1 >= 5 then 'reports' else mod_reason end
  where id = p_id;
  return true;
end $$;

create or replace function public.ud_mod_ok(p_token text) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from ud_secret where k = 'mod' and v = md5(coalesce(p_token, '')));
$$;

-- hide (p_hidden = true) or show again (false)
create or replace function public.ud_mod_hide(p_token text, p_id bigint, p_hidden boolean, p_reason text) returns boolean
language plpgsql volatile security definer set search_path = public, pg_temp as $$
begin
  if not ud_mod_ok(p_token) then raise exception 'denied'; end if;
  update ud_decks set hidden = p_hidden, mod_reason = case when p_hidden then left(coalesce(p_reason, ''), 200) else null end where id = p_id;
  return found;
end $$;

-- all posts after an id, hidden ones included (for the daily check)
create or replace function public.ud_mod_list(p_token text, p_after bigint)
returns table (id bigint, created_at timestamptz, nick text, title text, body text, tier text, code text, eggs jsonb, main jsonb, colors text[], lang text, report_count int, hidden boolean, mod_reason text)
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not ud_mod_ok(p_token) then raise exception 'denied'; end if;
  return query select d.id, d.created_at, d.nick, d.title, d.body, d.tier, d.code, d.eggs, d.main, d.colors, d.lang, d.report_count, d.hidden, d.mod_reason
    from ud_decks d where d.id > coalesce(p_after, 0) order by d.id limit 500;
end $$;

revoke all on function public.ud_mod_ok(text) from public, anon, authenticated;
revoke all on function public.ud_mod_hide(text, bigint, boolean, text), public.ud_mod_list(text, bigint) from public;
grant execute on function public.ud_mod_hide(text, bigint, boolean, text), public.ud_mod_list(text, bigint) to anon, authenticated;

select 'OK' as result;
