-- I-R-L cloud saves for Supabase. Paste this whole file into the SQL Editor and run it, then run 2-catalog.sql.
-- Both files are safe to run again: they keep every player's data.
--
-- How it is protected
--   * Every table has row-level security. A player can read their own rows and nothing else.
--   * Nobody can write to a table directly. All changes go through the functions below, which work out
--     who is asking from the signed-in session (auth.uid()), never from anything the browser claims.
--   * Friends see only what fellowship() builds: the same short list as js/social/privacy.js.
--   * Purchases and Journey claims are decided here, with the server's clock, inside one locked transaction.

create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9][a-z0-9._]{2,19}$'),
  timezone text not null default 'UTC',
  timezone_set_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create table if not exists public.saves (
  user_id uuid primary key references public.profiles (user_id) on delete cascade,
  state jsonb not null check (jsonb_typeof(state) = 'object'),
  revision bigint not null default 1,
  extra_coins integer not null default 0, -- earned before cloud saves and not explained by the history
  extra_xp integer not null default 0,
  old_spent bigint not null default 0, -- coins spent before cloud saves
  updated_at timestamptz not null default now()
);
-- One copy a day for two weeks, in case anything ever has to be put right by hand.
create table if not exists public.save_backups (
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  day date not null, state jsonb not null, revision bigint not null, primary key (user_id, day)
);
create table if not exists public.journey_claims (
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  journey text not null, n integer not null check (n > 0),
  day date not null, claimed_at timestamptz not null default now(),
  primary key (user_id, journey, n),
  unique (user_id, day) -- the database itself refuses a second reward on the same day
);
create table if not exists public.purchases (
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  item_id text not null, price integer not null check (price >= 0),
  bought_at timestamptz not null default now(), primary key (user_id, item_id)
);
create table if not exists public.friendships (
  requester uuid not null references public.profiles (user_id) on delete cascade,
  addressee uuid not null references public.profiles (user_id) on delete cascade,
  accepted boolean not null default false, created_at timestamptz not null default now(),
  primary key (requester, addressee), check (requester <> addressee)
);
create unique index if not exists friendships_pair on public.friendships (least(requester, addressee), greatest(requester, addressee));
create table if not exists public.blocks (
  blocker uuid not null references public.profiles (user_id) on delete cascade,
  blocked uuid not null references public.profiles (user_id) on delete cascade, primary key (blocker, blocked)
);
create table if not exists public.reactions (
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  owner_id uuid not null references public.profiles (user_id) on delete cascade,
  event_id text not null, kind text not null check (kind in ('cheers', 'respect', 'played')),
  primary key (user_id, owner_id, event_id, kind)
);
-- Prices and names, filled by 2-catalog.sql.
create table if not exists public.items (id text primary key, slot text not null, price integer not null, level integer not null, earned boolean not null, pieces text[] not null default '{}');
create table if not exists public.achievements (id text primary key, coins integer not null);
create table if not exists public.weekly_goals (id text primary key, coins integer not null);
create table if not exists public.activity_names (id text primary key, name text not null); -- only names that may be shared
create table if not exists public.journeys (id text primary key, position integer not null unique, days integer not null);
alter table public.items add column if not exists rarity text not null default 'common';
alter table public.items add column if not exists needs text; -- an earlier item that has to be owned first: a room before its upgrade
create table if not exists public.journey_items (id text primary key, journey text not null, day integer not null);
-- How often each activity pays, and the other ways people word it. Together they let the server spot one deed logged twice.
create table if not exists public.activity_rules (id text primary key, schedule text not null, cooldown integer not null, most integer not null);
-- An activity that was folded into another keeps its id here and shares the other one's limits.
alter table public.activity_rules add column if not exists same text;
-- What each tier of a path pays, once. Its id is "<path>.<tier>".
create table if not exists public.tier_prizes (id text primary key, path text not null, tier integer not null, cat text not null, prize integer not null);
create table if not exists public.activity_phrases (phrase text primary key, id text not null, words text[] not null, alias boolean not null);
-- Base coins each category pays in a day. Filled by 2-catalog.sql from js/data/activities.js.
create table if not exists public.category_caps (cat text primary key, coins integer not null);
create table if not exists public.plain_words (word text primary key, kind text not null, root text not null default '');
-- Exceptional Effort: which activities may take the bonus, and one row with its rules. Filled by 2-catalog.sql from js/core/boost.js.
alter table public.activity_rules add column if not exists boost boolean not null default false;
create table if not exists public.boost_rules (id integer primary key check (id = 1), bonus numeric not null, per_day integer not null, cats text[] not null, words text not null);

-- Inviting friends. A code says nothing about its owner. One row per invited player, so nobody can be counted twice.
create table if not exists public.referral_rules (id integer primary key check (id = 1), deeds integer not null, days integer not null, welcome integer not null, fresh_days integer not null);
create table if not exists public.referral_rewards (n integer primary key, item text not null, title text);
create table if not exists public.referral_codes (user_id uuid primary key references public.profiles (user_id) on delete cascade, code text not null unique, created_at timestamptz not null default now());
create table if not exists public.referrals (
  friend uuid primary key references public.profiles (user_id) on delete cascade,
  inviter uuid not null references public.profiles (user_id) on delete cascade,
  created_at timestamptz not null default now(), qualified_at timestamptz, check (friend <> inviter)
);
create index if not exists referrals_inviter on public.referrals (inviter);
-- Deeds the server saw an invited player log, dated by the server's clock and not by the browser's.
create table if not exists public.referral_deeds (friend uuid not null references public.referrals (friend) on delete cascade, deed text not null, day date not null, primary key (friend, deed));
create table if not exists public.referral_claims (user_id uuid not null references public.profiles (user_id) on delete cascade, n integer not null, claimed_at timestamptz not null default now(), primary key (user_id, n));

-- Fellowship challenges: one group of friends, one week. Only numbers ever leave these tables: see irl.challenge_view().
create table if not exists public.challenge_rules (id text primary key, per_day integer not null, most integer not null, each integer not null, target integer not null, everyone boolean not null);
create table if not exists public.challenge_rewards (n integer primary key, item text not null);
create table if not exists public.challenges (id uuid primary key default gen_random_uuid(), kind text not null, week date not null, host uuid not null references public.profiles (user_id) on delete cascade, created_at timestamptz not null default now());
create table if not exists public.challenge_members (
  challenge uuid not null references public.challenges (id) on delete cascade, user_id uuid not null references public.profiles (user_id) on delete cascade,
  week date not null, joined boolean not null default false, at timestamptz not null default now(), primary key (challenge, user_id)
);
create unique index if not exists one_challenge_a_week on public.challenge_members (user_id, week) where joined;
create index if not exists challenge_members_user on public.challenge_members (user_id, week);
create table if not exists public.challenge_wins (user_id uuid not null references public.profiles (user_id) on delete cascade, week date not null, kind text not null, won_at timestamptz not null default now(), primary key (user_id, week));

-- Beta feedback. Players can send it and never read it back. Only the accounts listed in admins can, through review_feedback().
create table if not exists public.admins (user_id uuid primary key references public.profiles (user_id) on delete cascade);
create table if not exists public.feedback (
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles (user_id) on delete set null,
  kind text not null check (kind in ('bug', 'idea', 'art')), body text not null check (length(body) between 3 and 2000),
  version text not null, device text not null, screen text not null,
  status text not null default 'new' check (status in ('new', 'seen', 'done')), created_at timestamptz not null default now()
);
create table if not exists public.feedback_shots (feedback_id bigint not null references public.feedback (id) on delete cascade, n integer not null, image text not null, primary key (feedback_id, n));

-- ---- Row-level security
do $$ declare t text; begin
  foreach t in array array['profiles','saves','save_backups','journey_claims','purchases','friendships','blocks','reactions','items','achievements','weekly_goals','activity_names','journeys','journey_items','activity_rules','tier_prizes','activity_phrases','plain_words','category_caps','boost_rules','referral_rules','referral_rewards','referral_codes','referrals','referral_deeds','referral_claims','challenge_rules','challenge_rewards','challenges','challenge_members','challenge_wins','admins','feedback','feedback_shots'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;
grant select on public.profiles, public.saves, public.journey_claims, public.purchases, public.friendships, public.blocks, public.reactions to authenticated;
drop policy if exists "own profile" on public.profiles;           create policy "own profile" on public.profiles for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "own save" on public.saves;                 create policy "own save" on public.saves for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "own claims" on public.journey_claims;      create policy "own claims" on public.journey_claims for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "own purchases" on public.purchases;        create policy "own purchases" on public.purchases for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "own friendships" on public.friendships;    create policy "own friendships" on public.friendships for select to authenticated using ((select auth.uid()) in (requester, addressee));
drop policy if exists "own blocks" on public.blocks;              create policy "own blocks" on public.blocks for select to authenticated using (blocker = (select auth.uid()));
drop policy if exists "own reactions" on public.reactions;        create policy "own reactions" on public.reactions for select to authenticated using (user_id = (select auth.uid()));

-- ---- Helpers. Not callable from the browser.
create schema if not exists irl;
revoke all on schema irl from public, anon, authenticated;

create or replace function irl.me() returns uuid language plpgsql stable set search_path = '' as $$
begin if auth.uid() is null then raise exception 'Sign in first.' using errcode = '42501'; end if; return auth.uid(); end $$;

create or replace function irl.whole(v jsonb, most bigint default 1000000000) returns bigint language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(v) = 'number' then greatest(0, least(most, floor((v #>> '{}')::numeric)))::bigint else 0 end $$;

create or replace function irl.list(v jsonb) returns jsonb language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(v) = 'array' then v else '[]'::jsonb end $$;

-- The same curve as LEVEL_CURVE in js/data/config.js: 30 XP to leave level 1, then 15 more each time.
create or replace function irl.level(p_xp bigint) returns integer language plpgsql immutable set search_path = '' as $$
declare l integer := 1; left_over bigint := p_xp; need bigint := 30;
begin while left_over >= need loop left_over := left_over - need; need := need + 15; l := l + 1; end loop; return l; end $$;

-- What the recorded history can account for. A balance may never be higher than this plus the imported extra.
create or replace function irl.earned(p_state jsonb, out coins bigint, out xp bigint) language sql stable set search_path = '' as $$
  with deeds as (
    select distinct on (e ->> 'id') e, irl.whole(e -> 'coins', 50) as c, irl.whole(e -> 'xp', 50) as x
    from jsonb_array_elements(irl.list(p_state -> 'history')) e
    where jsonb_typeof(e) = 'object' and irl.whole(e -> 't', 9000000000000) <= (extract(epoch from now()) + 86400) * 1000
  ), by_day as (select least(sum(c), 110) as c, sum(x) as x from deeds group by e ->> 'day', e ->> 'cat'),
  goals as (select sum(g.coins) as c from (select key, value from jsonb_each(case when jsonb_typeof(p_state -> 'goals') = 'object' then p_state -> 'goals' else '{}' end)) w
    cross join lateral (select distinct x from jsonb_array_elements_text(irl.list(w.value)) x) ids join public.weekly_goals g on g.id = ids.x),
  feats as (select sum(a.coins) as c from public.achievements a where jsonb_typeof(p_state -> 'achievements') = 'object' and p_state -> 'achievements' ? a.id),
  -- A path takes one step a day at most, so nobody has finished more tiers than the days they stepped on it.
  steps as (select tp.path, count(distinct e ->> 'day') as days from deeds cross join lateral jsonb_array_elements_text(irl.list(e -> 'steps')) k join public.tier_prizes tp on tp.id = k group by tp.path),
  -- Exceptional Effort: never more than the bonus on what the deed itself paid, for so many deeds a day.
  extra as (select sum(bc) as c, sum(bx) as x from (select least(irl.whole(e #> '{boost,coins}', 50), greatest(1, round(c * b.bonus))) as bc, least(irl.whole(e #> '{boost,xp}', 50), greatest(1, round(x * b.bonus))) as bx,
      row_number() over (partition by e ->> 'day' order by c desc) as nth, b.per_day from deeds cross join public.boost_rules b where c > 0 and jsonb_typeof(e -> 'boost') = 'object') q where nth <= per_day),
  climbs as (select sum(tp.prize) as c from public.tier_prizes tp join steps st on st.path = tp.path and st.days >= tp.tier where jsonb_typeof(p_state -> 'tiers') = 'object' and p_state -> 'tiers' ? tp.id)
  select (coalesce((select sum(c) from by_day), 0) + coalesce((select c from goals), 0) + coalesce((select c from feats), 0) + coalesce((select c from climbs), 0) + coalesce((select c from extra), 0))::bigint,
    (coalesce((select sum(x) from by_day), 0) + coalesce((select c from climbs), 0) + coalesce((select x from extra), 0))::bigint $$;

-- The parts of a save that only the server may decide, put back over whatever the browser sent.
create or replace function irl.settle(p_user uuid, p_state jsonb, p_extra_coins integer, p_extra_xp integer, p_old_spent bigint) returns jsonb language plpgsql stable set search_path = '' as $$
declare spent bigint; bought jsonb; claims jsonb; e record; had bigint; won jsonb; no text[]; bare text[]; wins integer; s jsonb := p_state;
begin
  -- Rewards for inviting friends are worn only by players who claimed them here.
  select coalesce(jsonb_agg(n order by n), '[]') into won from public.referral_claims where user_id = p_user;
  select coalesce(array_agg(item) filter (where item is not null), '{}'), coalesce(array_agg(title) filter (where title is not null), '{}') into no, bare from public.referral_rewards where not won @> to_jsonb(n);
  select count(*) into wins from public.challenge_wins where user_id = p_user;
  select no || coalesce(array_agg(item), '{}') into no from public.challenge_rewards where n > wins;
  if jsonb_typeof(s -> 'equipped') = 'object' then s := jsonb_set(s, '{equipped}', (select coalesce(jsonb_object_agg(key, case when value #>> '{}' = any (no) then 'null'::jsonb else value end), '{}') from jsonb_each(s -> 'equipped'))); end if;
  if irl.list(s -> 'titles') ?| bare then s := jsonb_set(s, '{titles}', (s -> 'titles') - bare); end if;
  if s ->> 'title' = any (bare) then s := jsonb_set(s, '{title}', 'null'); end if;
  select coalesce(sum(price), 0) + p_old_spent, coalesce(jsonb_agg(item_id order by bought_at, item_id), '[]') into spent, bought from public.purchases where user_id = p_user;
  select coalesce(jsonb_object_agg(journey, days), '{}') into claims from (
    select journey, jsonb_agg(jsonb_build_object('day', to_char(day, 'YYYY-MM-DD'), 't', floor(extract(epoch from claimed_at) * 1000)::bigint) order by n) as days from public.journey_claims where user_id = p_user group by journey) j;
  select * into e from irl.earned(p_state);
  had := irl.whole(p_state -> 'coins') + irl.whole(p_state -> 'spent');
  return s || jsonb_build_object('fellowship', jsonb_build_object('wins', wins), 'referral', jsonb_build_object('claimed', won, 'welcome', exists (select 1 from public.referrals where friend = p_user and qualified_at is not null)),'purchased', bought, 'spent', spent, 'journeys', claims,
    'coins', greatest(0, least(had, e.coins + p_extra_coins) - spent), 'xp', least(irl.whole(p_state -> 'xp'), e.xp + p_extra_xp));
end $$;

-- ---- One deed, one payment. The same rules as js/core/match.js and status() in js/core/game.js.
create or replace function irl.stem(p_word text) returns text language plpgsql stable set search_path = '' as $$
declare w text := coalesce((select root from public.plain_words where word = p_word and kind = 'root'), p_word);
begin
  if length(w) > 4 then w := regexp_replace(w, '(ing|ed|es|s)$', ''); elsif length(w) > 3 then w := regexp_replace(w, 's$', ''); end if;
  if length(w) > 3 then w := regexp_replace(w, '([bdgmnprt])\1$', '\1'); end if;
  if length(w) > 3 then w := regexp_replace(w, 'e$', ''); end if;
  return w;
end $$;
create or replace function irl.meaning(p_name text) returns text[] language sql stable set search_path = '' as $$
  select coalesce(array_agg(distinct irl.stem(w)), '{}') from regexp_split_to_table(regexp_replace(regexp_replace(normalize(lower(left(p_name, 60)), NFKD), '[-/]', ' ', 'g'), '[^[:alnum:] ]', '', 'g'), ' +') w
  where w <> '' and not exists (select 1 from public.plain_words p where p.word = w and p.kind = 'filler') $$;
-- The catalog activity a typed name certainly is, or null.
create or replace function irl.same_as(p_name text) returns text language plpgsql stable set search_path = '' as $$
declare said text[] := irl.meaning(p_name); heavy text[]; hit text; ids text[];
begin
  if cardinality(said) = 0 then return null; end if;
  select coalesce(array_agg(w), '{}') into heavy from unnest(said) w where not exists (select 1 from public.plain_words p where p.word = w and p.kind = 'light');
  select id into hit from public.activity_phrases where words @> said and words <@ said order by alias limit 1;
  if hit is null and cardinality(heavy) > 0 then select id into hit from public.activity_phrases where words @> heavy and words <@ heavy order by alias limit 1; end if;
  if hit is null and cardinality(said) > 2 then
    select array_agg(distinct p.id) into ids from public.activity_phrases p where p.alias and cardinality(p.words) > 1 and p.words <@ said and (select count(*) from unnest(heavy) w where w <> all (p.words)) <= 1;
    if cardinality(ids) = 1 then hit := ids[1]; end if;
  end if;
  return hit;
end $$;
create or replace function irl.deed_key(p_aid text, p_name text) returns text language sql stable set search_path = '' as $$
  select coalesce((select coalesce(same, id) from public.activity_rules where id = p_aid), irl.same_as(p_name), p_aid) $$;
-- The stretch of time a schedule pays once in. The same as js/core/rhythm.js.
create or replace function irl.period(p_schedule text, p_day text, p_week text) returns text language sql immutable set search_path = '' as $$
  select case p_schedule when 'weekly' then p_week when 'few' then p_week when 'monthly' then left(p_day, -3) when 'yearly' then left(p_day, -6) when 'once' then 'once'
    when 'seasonal' then left(p_day, -5) || 'q' || ((nullif(regexp_replace(left(right(p_day, 5), 2), '\D', '', 'g'), '')::integer + 2) / 3) else p_day end $$;

-- Limits that activities had before they were edited or deleted, each with the last deed it paid for. The device keeps them too (js/core/custom.js).
-- They are worked out again here, so a save that leaves them out changes nothing.
create or replace function irl.old_rules(p_old jsonb, p_state jsonb) returns jsonb language sql immutable set search_path = '' as $$
  with was as (select a ->> 'id' as id, a from jsonb_array_elements(irl.list(p_old -> 'activities')) a),
  now_ as (select a ->> 'id' as id, a from jsonb_array_elements(irl.list(p_state -> 'activities')) a),
  told as (select k as id, r, src, n from (values (0, p_old -> 'oldRules'), (1, p_state -> 'oldRules')) v(src, rules), jsonb_each(case when jsonb_typeof(rules) = 'object' then rules else '{}' end) e(k, list), jsonb_array_elements(irl.list(list)) with ordinality x(r, n) where jsonb_typeof(r) = 'object'),
  changed as (select was.id, jsonb_build_object('schedule', was.a -> 'schedule', 'cooldown', was.a -> 'cooldown', 'max', was.a -> 'max', 't', d.e -> 't', 'day', d.e -> 'day', 'week', d.e -> 'week') as r, 2 as src, 1::bigint as n
    from was left join now_ on now_.id = was.id
    cross join lateral (select e from jsonb_array_elements(irl.list(p_old -> 'history')) e where e ->> 'aid' = was.id and irl.whole(e -> 'coins') + irl.whole(e -> 'xp') > 0 order by irl.whole(e -> 't', 9000000000000) desc limit 1) d
    where now_.id is null or was.a ->> 'schedule' is distinct from now_.a ->> 'schedule' or (was.a ->> 'schedule' = 'repeat' and was.a -> 'cooldown' is distinct from now_.a -> 'cooldown')
      or (was.a ->> 'schedule' in ('repeat', 'few') and was.a -> 'max' is distinct from now_.a -> 'max')),
  -- The same limit twice: the later deed counts. No more than six for one activity.
  one as (select distinct on (id, r -> 'schedule', r -> 'cooldown', r -> 'max') id, r, src, n from (select * from told union all select * from changed) q order by id, r -> 'schedule', r -> 'cooldown', r -> 'max', irl.whole(r -> 't', 9000000000000) desc),
  last as (select id, r, row_number() over (partition by id order by irl.whole(r -> 't', 9000000000000) desc, src desc, n desc) as back from one)
  select coalesce(jsonb_object_agg(id, list), '{}') from (select id, jsonb_agg(r order by back desc) as list from last where back <= 6 group by id) g $$;

-- The limit an activity had at some moment, if it was edited afterwards. Null: the one it has now.
-- An activity whose limit is the same as in the stored save was not edited, whatever the new save says.
create or replace function irl.rule_then(p_old jsonb, p_state jsonb, p_id text, p_t bigint) returns jsonb language sql immutable set search_path = '' as $$
  select o from jsonb_array_elements(irl.list(p_state #> array['oldRules', p_id])) o
  where irl.whole(o -> 't', 9000000000000) >= p_t and not exists (select 1 from jsonb_array_elements(irl.list(p_old -> 'activities')) a, jsonb_array_elements(irl.list(p_state -> 'activities')) b
    where a ->> 'id' = p_id and b ->> 'id' = p_id and a -> 'schedule' = b -> 'schedule' and a -> 'cooldown' = b -> 'cooldown' and a -> 'max' = b -> 'max')
  order by irl.whole(o -> 't', 9000000000000) limit 1 $$;

-- Looks only at deeds that are new in this save. One that should not have paid stays in the history, without its reward.
-- Deeds stored before keep whatever they earned.
create or replace function irl.judge(p_old jsonb, p_state jsonb) returns jsonb language plpgsql stable set search_path = '' as $$
declare s jsonb := p_state; ledger jsonb; d record; r record; k text; twins jsonb; mark jsonb; bad boolean; refused text[] := '{}'; c bigint; x bigint; cx bigint; pot jsonb; spot text; left_over bigint; cut jsonb := '{}';
begin
  -- What each category paid on each day, in deeds stored before. Whatever those earned stays theirs.
  select coalesce(jsonb_object_agg(k2, v2), '{}') into pot from (select (e ->> 'day') || '|' || (e ->> 'cat') as k2, sum(irl.whole(e -> 'coins', 1000)) as v2
    from jsonb_array_elements(irl.list(s -> 'history')) e where e ->> 'day' is not null and e ->> 'cat' is not null and exists (select 1 from jsonb_array_elements(irl.list(p_old -> 'history')) o where o ->> 'id' = e ->> 'id') group by 1) q;
  with old as (select distinct e ->> 'id' as id from jsonb_array_elements(irl.list(p_old -> 'history')) e),
  paid as (select e ->> 'aid' as aid, coalesce(e ->> 'name', '') as name, jsonb_build_object('id', e ->> 'id', 't', irl.whole(e -> 't', 9000000000000), 'day', e ->> 'day', 'week', e ->> 'week') as v
    from jsonb_array_elements(irl.list(s -> 'history')) e where irl.whole(e -> 'coins') + irl.whole(e -> 'xp') > 0 and e ->> 'id' in (select id from old)),
  keys as materialized (select aid, name, irl.deed_key(aid, name) as key from (select distinct aid, name from paid) q)
  -- Filed under what the deed stands for and under the activity itself, so a new name does not start a new count.
  select coalesce(jsonb_object_agg(key, list), '{}') into ledger from (select key, jsonb_agg(v) as list from (select key, v from paid join keys using (aid, name) union select aid, v from paid) f where key is not null group by key) l;
  s := s || jsonb_build_object('oldRules', irl.old_rules(p_old, s));
  for d in select e, irl.whole(e -> 't', 9000000000000) as t from jsonb_array_elements(irl.list(s -> 'history')) e
    where irl.whole(e -> 'coins') + irl.whole(e -> 'xp') > 0 and not exists (select 1 from jsonb_array_elements(irl.list(p_old -> 'history')) o where o ->> 'id' = e ->> 'id') order by 2 loop
    k := coalesce(irl.deed_key(d.e ->> 'aid', coalesce(d.e ->> 'name', '')), ''); bad := false;
    select coalesce(jsonb_agg(distinct v), '[]') into twins from jsonb_array_elements(coalesce(ledger -> k, '[]') || coalesce(ledger -> (d.e ->> 'aid'), '[]')) v;
    for r in
      select coalesce(own.a ->> 'schedule', g.schedule, case when d.e ->> 'effort' = 'grand' then 'once' else 'repeat' end) as schedule,
        coalesce(nullif(irl.whole(own.a -> 'cooldown', 1440), 0), g.cooldown, 60) as cooldown, coalesce(nullif(irl.whole(own.a -> 'max', 20), 0), g.most, 3) as most
      from (select distinct unnest(array[d.e ->> 'aid', k]) as id) ids
      left join lateral (select irl.rule_then(p_old, s, ids.id, d.t) as o) past on true
      left join lateral (select a from jsonb_array_elements(irl.list(s -> 'activities')) a where a ->> 'id' = ids.id limit 1) own on true
      left join public.activity_rules g on g.id = ids.id
      where past.o is null
      union all -- the limit it had when the deed was logged, if it was edited after that
      select o ->> 'schedule', coalesce(nullif(irl.whole(o -> 'cooldown', 1440), 0), 60), coalesce(nullif(irl.whole(o -> 'max', 20), 0), 3)
      from (select distinct unnest(array[d.e ->> 'aid', k]) as id) ids, lateral (select irl.rule_then(p_old, s, ids.id, d.t) as o) past where o is not null
      union all -- limits from before an edit, until the time they were used in is over
      select case o ->> 'schedule' when 'once' then 'daily' else o ->> 'schedule' end, coalesce(nullif(irl.whole(o -> 'cooldown', 1440), 0), 60), coalesce(nullif(irl.whole(o -> 'max', 20), 0), 3)
      from (select distinct unnest(array[d.e ->> 'aid', k]) as id) ids, jsonb_array_elements(irl.list(s #> array['oldRules', ids.id])) o
      where irl.whole(o -> 't', 9000000000000) < d.t and case when o ->> 'schedule' in ('daily', 'once') then o ->> 'day' = d.e ->> 'day'
        when o ->> 'schedule' = 'repeat' then o ->> 'day' = d.e ->> 'day' or abs(irl.whole(o -> 't', 9000000000000) - d.t) < coalesce(nullif(irl.whole(o -> 'cooldown', 1440), 0), 60) * 60000
        else irl.period(o ->> 'schedule', o ->> 'day', o ->> 'week') = irl.period(o ->> 'schedule', d.e ->> 'day', d.e ->> 'week') end
    loop
      bad := bad or case r.schedule when 'once' then jsonb_array_length(twins) > 0
        when 'daily' then exists (select 1 from jsonb_array_elements(twins) w where w ->> 'day' = d.e ->> 'day')
        when 'few' then exists (select 1 from jsonb_array_elements(twins) w where w ->> 'day' = d.e ->> 'day') or (select count(*) from jsonb_array_elements(twins) w where w ->> 'week' = d.e ->> 'week') >= least(r.most, 7)
        when 'weekly' then exists (select 1 from jsonb_array_elements(twins) w where w ->> 'week' = d.e ->> 'week')
        when 'monthly' then exists (select 1 from jsonb_array_elements(twins) w where irl.period(r.schedule, w ->> 'day', w ->> 'week') = irl.period(r.schedule, d.e ->> 'day', d.e ->> 'week'))
        when 'seasonal' then exists (select 1 from jsonb_array_elements(twins) w where irl.period(r.schedule, w ->> 'day', w ->> 'week') = irl.period(r.schedule, d.e ->> 'day', d.e ->> 'week'))
        when 'yearly' then exists (select 1 from jsonb_array_elements(twins) w where irl.period(r.schedule, w ->> 'day', w ->> 'week') = irl.period(r.schedule, d.e ->> 'day', d.e ->> 'week'))
        else (select count(*) from jsonb_array_elements(twins) w where w ->> 'day' = d.e ->> 'day') >= r.most
          or exists (select 1 from jsonb_array_elements(twins) w where abs((w ->> 't')::bigint - d.t) < r.cooldown * 60000 - 1000) end;
    end loop;
    -- The category's limit for that day. The deed that reaches it pays the coins that are left, as in complete() in js/core/game.js.
    c := irl.whole(d.e -> 'coins', 1000); spot := (d.e ->> 'day') || '|' || (d.e ->> 'cat');
    if not bad and c > 0 and spot is not null then
      left_over := greatest(0, coalesce((select coins from public.category_caps where cat = d.e ->> 'cat'), 1000000) - irl.whole(pot -> spot));
      if left_over = 0 then bad := true;
      elsif left_over < c then cut := cut || jsonb_build_object(d.e ->> 'id', left_over); s := s || jsonb_build_object('coins', greatest(0, irl.whole(s -> 'coins') - (c - left_over))); c := left_over; end if;
      if not bad then pot := pot || jsonb_build_object(spot, irl.whole(pot -> spot) + c); end if;
    end if;
    if bad then
      refused := refused || (d.e ->> 'id'); x := irl.whole(d.e -> 'xp', 1000); cx := irl.whole(s #> array['catXp', d.e ->> 'cat']);
      s := s || jsonb_build_object('coins', greatest(0, irl.whole(s -> 'coins') - c), 'xp', greatest(0, irl.whole(s -> 'xp') - x));
      if d.e ->> 'cat' is not null and jsonb_typeof(s -> 'catXp') = 'object' then s := jsonb_set(s, array['catXp', d.e ->> 'cat'], to_jsonb(greatest(0, cx - x))); end if;
    else
      mark := jsonb_build_object('id', d.e ->> 'id', 't', d.t, 'day', d.e ->> 'day', 'week', d.e ->> 'week');
      ledger := ledger || jsonb_build_object(k, coalesce(ledger -> k, '[]') || mark); if d.e ->> 'aid' is distinct from k then ledger := ledger || jsonb_build_object(d.e ->> 'aid', coalesce(ledger -> (d.e ->> 'aid'), '[]') || mark); end if;
    end if;
  end loop;
  if cardinality(refused) > 0 or cut <> '{}' then
    s := jsonb_set(s, '{history}', (select jsonb_agg(case when e ->> 'id' = any (refused) then e || '{"coins": 0, "xp": 0}' when cut ? (e ->> 'id') then e || jsonb_build_object('coins', cut -> (e ->> 'id')) else e end order by o) from jsonb_array_elements(s -> 'history') with ordinality q(e, o)));
  end if;
  return s;
end $$;

-- Exceptional Effort, decided again here. A bonus that is new in this save stays only if the deed may take one, was logged today or
-- yesterday where the player lives, is the first of its kind that day and is within the day's allowance. The same rules as js/core/boost.js.
create or replace function irl.boosts(p_user uuid, p_old jsonb, p_state jsonb) returns jsonb language plpgsql stable set search_path = '' as $$
declare s jsonb := p_state; rule public.boost_rules; d record; k text; may boolean; today date; bc bigint; bx bigint; drops text[] := '{}'; used jsonb := '{}'; keys jsonb := '{}'; day text; cx bigint;
begin
  if not jsonb_path_exists(s, '$.history[*].boost') then return s; end if;
  select * into rule from public.boost_rules; select (now() at time zone timezone)::date into today from public.profiles where user_id = p_user;
  for d in select e, exists (select 1 from jsonb_array_elements(irl.list(p_old -> 'history')) o where o ->> 'id' = e ->> 'id' and o #> '{boost,coins}' = e #> '{boost,coins}' and o #> '{boost,xp}' = e #> '{boost,xp}') as kept
    from jsonb_array_elements(irl.list(s -> 'history')) e where e ? 'boost' order by 2 desc, irl.whole(e -> 't', 9000000000000) loop
    day := coalesce(d.e ->> 'day', ''); k := coalesce(irl.deed_key(d.e ->> 'aid', coalesce(d.e ->> 'name', '')), ''); bc := irl.whole(d.e -> 'coins', 50); bx := irl.whole(d.e -> 'xp', 50);
    may := d.kept;
    if not may and rule.id is not null then
      may := bc > 0 and d.e ->> 'effort' is distinct from 'quick' and coalesce((select boost from public.activity_rules where id = k), d.e ->> 'cat' = any (rule.cats) and coalesce(d.e ->> 'name', '') !~* rule.words)
        and day in (to_char(today, 'YYYY-MM-DD'), to_char(today - 1, 'YYYY-MM-DD')) and irl.whole(used -> day) < rule.per_day and not coalesce(keys -> day, '[]') ? k
        and irl.whole(d.e #> '{boost,coins}', 1000) <= greatest(1, round(bc * rule.bonus)) and irl.whole(d.e #> '{boost,xp}', 1000) <= greatest(1, round(bx * rule.bonus));
    end if;
    if coalesce(may, false) then
      used := used || jsonb_build_object(day, irl.whole(used -> day) + 1); keys := keys || jsonb_build_object(day, coalesce(keys -> day, '[]') || to_jsonb(k));
    else
      drops := drops || (d.e ->> 'id'); bc := irl.whole(d.e #> '{boost,coins}', 1000); bx := irl.whole(d.e #> '{boost,xp}', 1000); cx := irl.whole(s #> array['catXp', d.e ->> 'cat']);
      s := s || jsonb_build_object('coins', greatest(0, irl.whole(s -> 'coins') - bc), 'xp', greatest(0, irl.whole(s -> 'xp') - bx));
      if d.e ->> 'cat' is not null and jsonb_typeof(s -> 'catXp') = 'object' then s := jsonb_set(s, array['catXp', d.e ->> 'cat'], to_jsonb(greatest(0, cx - bx))); end if;
    end if;
  end loop;
  if cardinality(drops) > 0 then s := jsonb_set(s, '{history}', (select jsonb_agg(case when e ->> 'id' = any (drops) then e - 'boost' else e end order by o) from jsonb_array_elements(s -> 'history') with ordinality q(e, o))); end if;
  return s;
end $$;

-- Notes the paid deeds an invited player has just logged, and says whether they have now really started playing.
create or replace function irl.settle_in(p_user uuid, p_old jsonb, p_state jsonb) returns boolean language plpgsql set search_path = '' as $$
declare r public.referral_rules; got record;
begin
  if not exists (select 1 from public.referrals where friend = p_user and qualified_at is null) then return false; end if;
  select * into r from public.referral_rules; if not found then return false; end if;
  insert into public.referral_deeds select p_user, e ->> 'id', (now() at time zone p.timezone)::date from jsonb_array_elements(irl.list(p_state -> 'history')) e, public.profiles p
    where p.user_id = p_user and length(e ->> 'id') between 1 and 80 and irl.whole(e -> 'coins') > 0 and irl.whole(e -> 't', 9000000000000) > (extract(epoch from now()) - 172800) * 1000
      and not exists (select 1 from jsonb_array_elements(irl.list(p_old -> 'history')) o where o ->> 'id' = e ->> 'id') on conflict do nothing;
  -- A deed that was undone afterwards does not count.
  select count(*) as deeds, count(distinct d.day) as days into got from public.referral_deeds d where d.friend = p_user
    and exists (select 1 from jsonb_array_elements(irl.list(p_state -> 'history')) e where e ->> 'id' = d.deed and irl.whole(e -> 'coins') > 0);
  if p_state -> 'onboarded' is distinct from 'true' or got.deeds < r.deeds or got.days < r.days then return false; end if;
  update public.referrals set qualified_at = now() where friend = p_user and qualified_at is null; delete from public.referral_deeds where friend = p_user;
  return true;
end $$;

create or replace function irl.check_state(p_state jsonb) returns void language plpgsql immutable set search_path = '' as $$
begin
  if jsonb_typeof(p_state) is distinct from 'object' or p_state ->> 'app' is distinct from 'i-r-l' or jsonb_typeof(p_state -> 'version') is distinct from 'number'
    or jsonb_typeof(p_state -> 'history') is distinct from 'array' or jsonb_typeof(p_state -> 'activities') is distinct from 'array' then raise exception 'That is not an I-R-L save.' using errcode = '22023'; end if;
  if octet_length(p_state::text) > 6000000 then raise exception 'That save is too large.' using errcode = '22023'; end if;
end $$;

create or replace function irl.known_zone(p_zone text) returns text language sql stable set search_path = '' as $$
  select coalesce((select name from pg_catalog.pg_timezone_names where name = p_zone limit 1), 'UTC') $$;

-- Remembers where the player lives. It changes at most once in 20 hours, so hopping between time zones cannot open a second day.
create or replace function irl.keep_zone(p_user uuid, p_zone text) returns void language sql set search_path = '' as $$
  update public.profiles set timezone = irl.known_zone(p_zone), timezone_set_at = now()
  where user_id = p_user and p_zone is not null and timezone <> irl.known_zone(p_zone) and timezone_set_at < now() - interval '20 hours' $$;

create or replace function irl.answer(p_user uuid) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('username', p.username, 'timezone', p.timezone, 'today', to_char(now() at time zone p.timezone, 'YYYY-MM-DD'), 'state', s.state, 'revision', s.revision,
    'admin', exists (select 1 from public.admins a where a.user_id = p.user_id))
  from public.profiles p left join public.saves s using (user_id) where p.user_id = p_user $$;

-- ---- The account and its save
create or replace function public.my_account(p_timezone text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := irl.me(); tries integer := 0;
begin
  while not exists (select 1 from public.profiles where user_id = me) loop
    tries := tries + 1;
    begin insert into public.profiles (user_id, username, timezone) values (me, 'hero.' || substr(md5(me::text || random()::text), 1, 8), irl.known_zone(p_timezone)) on conflict (user_id) do nothing;
    exception when unique_violation then if tries > 5 then raise; end if; end;
  end loop;
  perform irl.keep_zone(me, p_timezone);
  return irl.answer(me);
end $$;

-- Starts an account's save, from nothing or from the progress on this device. It works once and never replaces a save.
create or replace function public.create_save(p_state jsonb, p_timezone text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := irl.me(); e record; extra_c integer; extra_x integer; c record; j record; last_day date; today date; k integer;
begin
  perform irl.check_state(p_state); perform public.my_account(p_timezone);
  perform 1 from public.profiles where user_id = me for update;
  if exists (select 1 from public.saves where user_id = me) then return irl.answer(me) || '{"exists": true}'; end if;
  insert into public.purchases (user_id, item_id, price)
    select me, i.id, 0 from public.items i where not i.earned and i.price > 0 and irl.list(p_state -> 'purchased') ? i.id;
  select (now() at time zone timezone)::date into today from public.profiles where user_id = me;
  for j in select id, days from public.journeys order by position loop
    k := 0;
    for c in select x ->> 'day' as day, irl.whole(x -> 't', 9000000000000) as t from jsonb_array_elements(irl.list(p_state -> 'journeys' -> j.id)) with ordinality q(x, o) order by o loop
      exit when k >= j.days or c.day !~ '^\d{4}-\d\d-\d\d$' or c.day::date > today or (last_day is not null and c.day::date <= last_day);
      k := k + 1; last_day := c.day::date; insert into public.journey_claims values (me, j.id, k, last_day, to_timestamp(c.t / 1000.0));
    end loop;
    exit when k < j.days; -- the next collection opens when this one is finished
  end loop;
  select * into e from irl.earned(p_state);
  extra_c := least(600, greatest(0, irl.whole(p_state -> 'coins') + irl.whole(p_state -> 'spent') - e.coins));
  extra_x := least(600, greatest(0, irl.whole(p_state -> 'xp') - e.xp));
  insert into public.saves (user_id, state, extra_coins, extra_xp, old_spent) values (me, irl.settle(me, p_state, extra_c, extra_x, irl.whole(p_state -> 'spent')), extra_c, extra_x, irl.whole(p_state -> 'spent'));
  return irl.answer(me);
end $$;

-- Stores a change made on top of revision p_base. If another device was faster, nothing is written and the newer save comes back.
create or replace function public.push_save(p_state jsonb, p_base bigint, p_timezone text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := irl.me(); old public.saves; next jsonb; gift integer := 0;
begin
  perform irl.check_state(p_state);
  select * into old from public.saves where user_id = me for update;
  if not found then raise exception 'This account has no save yet.' using errcode = 'P0002'; end if;
  -- A tab still running an older release would drop what it does not know about, so it has to reload first.
  if irl.whole(p_state -> 'version') < irl.whole(old.state -> 'version') then raise exception 'I-R-L was updated. Reload the page to go on.' using errcode = '22023'; end if;
  -- An older release still open somewhere does not know these parts of a save. What is stored stays as it was.
  select coalesce(jsonb_object_agg(k, old.state -> k), '{}') || p_state into p_state from unnest(array['stronghold', 'journal', 'pets', 'plans']) k where old.state ? k and not p_state ? k;
  if old.revision <> p_base then return irl.answer(me) || '{"conflict": true}'; end if;
  insert into public.save_backups values (me, current_date, old.state, old.revision) on conflict do nothing;
  delete from public.save_backups where user_id = me and day < current_date - 14;
  next := irl.boosts(me, old.state, irl.judge(old.state, p_state));
  if irl.settle_in(me, old.state, next) then select welcome into gift from public.referral_rules; next := next || jsonb_build_object('coins', irl.whole(next -> 'coins') + gift); end if;
  update public.saves set state = irl.settle(me, next, old.extra_coins + gift, old.extra_xp, old.old_spent), extra_coins = old.extra_coins + gift, revision = revision + 1, updated_at = now() where user_id = me;
  perform irl.keep_zone(me, p_timezone);
  return irl.answer(me);
end $$;

-- ---- Purchases and login rewards
create or replace function public.purchase_item(p_item text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := irl.me(); s public.saves; i public.items; mine text[]; cost integer; coins bigint;
begin
  select * into s from public.saves where user_id = me for update; -- a second device waits here
  if not found then raise exception 'This account has no save yet.' using errcode = 'P0002'; end if;
  select * into i from public.items where id = p_item;
  if not found then return jsonb_build_object('error', 'That item does not exist.'); end if;
  select coalesce(array_agg(item_id), '{}') into mine from public.purchases where user_id = me;
  if p_item = any (mine) or (cardinality(i.pieces) > 0 and i.pieces <@ mine) or exists (select 1 from public.items x where x.id = any (mine) and p_item = any (x.pieces)) then return irl.answer(me) || jsonb_build_object('error', 'You already own this.'); end if;
  if i.earned or i.price = 0 then return jsonb_build_object('error', 'This item is earned, not sold.'); end if;
  if i.needs is not null and not i.needs = any (mine) and exists (select 1 from public.items x where x.id = i.needs and x.price > 0) then return jsonb_build_object('error', 'Something else comes first.'); end if;
  if irl.level(irl.whole(s.state -> 'xp')) < i.level then return jsonb_build_object('error', format('Reach level %s to buy this.', i.level)); end if;
  select greatest(0, i.price - coalesce(sum(x.price), 0)) into cost from public.items x where x.id = any (i.pieces) and x.id = any (mine);
  coins := irl.whole(s.state -> 'coins');
  if coins < cost then return irl.answer(me) || jsonb_build_object('error', format('You need %s more coins.', cost - coins)); end if;
  insert into public.purchases (user_id, item_id, price) values (me, p_item, cost);
  update public.saves set state = irl.settle(me, s.state, s.extra_coins, s.extra_xp, s.old_spent), revision = revision + 1, updated_at = now() where user_id = me;
  return irl.answer(me) || jsonb_build_object('item', p_item);
end $$;

-- One reward per calendar day where the player lives, by the server's clock.
create or replace function public.claim_journey() returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := irl.me(); s public.saves; today date; j record;
begin
  select * into s from public.saves where user_id = me for update;
  if not found then raise exception 'This account has no save yet.' using errcode = 'P0002'; end if;
  select (now() at time zone timezone)::date into today from public.profiles where user_id = me;
  select q.id, q.days, q.done into j from (select x.id, x.position, x.days, (select count(*) from public.journey_claims c where c.user_id = me and c.journey = x.id)::integer as done from public.journeys x) q where q.done < q.days order by q.position limit 1;
  if not found then return irl.answer(me) || jsonb_build_object('error', 'You have claimed every reward here.'); end if;
  if exists (select 1 from public.journey_claims where user_id = me and day >= today) then return irl.answer(me) || jsonb_build_object('error', 'You have claimed today. The next reward opens tomorrow.'); end if;
  insert into public.journey_claims (user_id, journey, n, day) values (me, j.id, j.done + 1, today);
  update public.saves set state = irl.settle(me, s.state, s.extra_coins, s.extra_xp, s.old_spent), revision = revision + 1, updated_at = now() where user_id = me;
  return irl.answer(me) || jsonb_build_object('journey', j.id, 'day', j.done + 1, 'complete', j.done + 1 = j.days);
end $$;

-- ---- Inviting friends. Only counts come back: never a name, an account id or an email address.
create or replace function public.my_referrals() returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := irl.me(); mine text; tries integer := 0; letters constant text := 'ABCDEFGHJKMNPQRSTVWXYZ23456789'; made text;
begin
  select code into mine from public.referral_codes where user_id = me;
  while mine is null loop
    select string_agg(substr(letters, 1 + (get_byte(b, i) % 30), 1), '') into made from (select decode(replace(gen_random_uuid()::text, '-', ''), 'hex') as b) r, unnest(array[0, 1, 2, 3, 4, 5, 10, 11]) i;
    begin insert into public.referral_codes (user_id, code) values (me, made) on conflict (user_id) do nothing; exception when unique_violation then tries := tries + 1; if tries > 5 then raise; end if; end;
    select code into mine from public.referral_codes where user_id = me;
  end loop;
  return jsonb_build_object('code', mine, 'joined', (select count(*) from public.referrals where inviter = me and qualified_at is not null), 'waiting', (select count(*) from public.referrals where inviter = me and qualified_at is null),
    'claimed', coalesce((select jsonb_agg(n order by n) from public.referral_claims where user_id = me), '[]'),
    'invited', (select jsonb_build_object('done', qualified_at is not null, 'deeds', (select count(*) from public.referral_deeds where friend = me), 'days', (select count(distinct day) from public.referral_deeds where friend = me)) from public.referrals where friend = me),
    'canEnter', not exists (select 1 from public.referrals where friend = me) and exists (select 1 from public.profiles p, public.referral_rules r where p.user_id = me and p.created_at > now() - make_interval(days => r.fresh_days)));
end $$;
-- Used once, by a new account. Whoever invited must have been here first, so two players cannot invite each other.
create or replace function public.use_referral(p_code text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := irl.me(); host uuid; mine public.profiles; r public.referral_rules;
begin
  select * into mine from public.profiles where user_id = me for update; select * into r from public.referral_rules;
  if mine.user_id is null or r.id is null then return jsonb_build_object('error', 'Try again in a moment.'); end if;
  if exists (select 1 from public.referrals where friend = me) then return jsonb_build_object('error', 'You have already used an invite.', 'final', true); end if;
  if mine.created_at < now() - make_interval(days => r.fresh_days) then return jsonb_build_object('error', 'Invites are for new accounts.', 'final', true); end if;
  select user_id into host from public.referral_codes where code = upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  if host is null then return jsonb_build_object('error', 'No invite has that code.', 'final', true); end if;
  if host = me then return jsonb_build_object('error', 'That is your own code.', 'final', true); end if;
  perform 1 from public.profiles where user_id = host for update; -- so two friends arriving at once are counted one by one
  if (select created_at from public.profiles where user_id = host) >= mine.created_at then return jsonb_build_object('error', 'That player joined after you did.', 'final', true); end if;
  if (select count(*) from public.referrals where inviter = host and created_at > now() - interval '1 day') >= 10 then return jsonb_build_object('error', 'That invite is very popular today. Try again tomorrow.'); end if;
  insert into public.referrals (friend, inviter) values (me, host);
  return jsonb_build_object('ok', true);
end $$;
create or replace function public.claim_referral(p_n integer) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := irl.me(); s public.saves; reward public.referral_rewards;
begin
  select * into s from public.saves where user_id = me for update;
  if not found then raise exception 'This account has no save yet.' using errcode = 'P0002'; end if;
  select * into reward from public.referral_rewards where n = p_n; if not found then return jsonb_build_object('error', 'There is no such reward.'); end if;
  if (select count(*) from public.referrals where inviter = me and qualified_at is not null) < p_n then return irl.answer(me) || jsonb_build_object('error', 'Not enough friends have started playing yet.'); end if;
  insert into public.referral_claims (user_id, n) values (me, p_n) on conflict do nothing;
  if not found then return irl.answer(me) || jsonb_build_object('error', 'You have claimed this already.'); end if;
  update public.saves set state = irl.settle(me, s.state, s.extra_coins, s.extra_xp, s.old_spent), revision = revision + 1, updated_at = now() where user_id = me;
  return irl.answer(me) || jsonb_build_object('item', reward.item);
end $$;

-- ---- Fellowship challenges
create or replace function irl.week_of(p_user uuid) returns date language sql stable set search_path = '' as $$
  select date_trunc('week', now() at time zone timezone)::date from public.profiles where user_id = p_user $$;
create or replace function irl.befriended(p_a uuid, p_b uuid) returns boolean language sql stable set search_path = '' as $$
  select exists (select 1 from public.friendships where accepted and (requester, addressee) in ((p_a, p_b), (p_b, p_a))) $$;

-- What one hero's own history brings to a challenge. The same count as partOf() in js/core/challenges.js.
create or replace function irl.part(p_user uuid, p_kind text, p_week date, out value integer, out cats text[]) language sql stable set search_path = '' as $$
  with r as (select * from public.challenge_rules where id = p_kind),
  paid as (select e ->> 'day' as day, e ->> 'cat' as cat, o from public.saves s, jsonb_array_elements(irl.list(s.state -> 'history')) with ordinality q(e, o)
    where s.user_id = p_user and e ->> 'week' = to_char(p_week, 'YYYY-MM-DD') and irl.whole(e -> 'coins', 50) + irl.whole(e -> 'xp', 50) > 0),
  kinds as (select cat from paid group by cat order by min(o) limit (select most from r))
  select least((select most from r), case when p_kind = 'five' then (select count(*) from kinds) else (select coalesce(sum(least(n, (select per_day from r))), 0) from (select count(*) as n from paid group by day) d) end)::integer,
    case when p_kind = 'five' then coalesce((select array_agg(cat) from kinds), '{}') else '{}' end $$;

-- Everything a member may know. Friends are named. Someone who is only a friend of a friend is a number without a name. No activity, category or note is ever in here.
create or replace function irl.challenge_view(p_id uuid, p_viewer uuid) returns jsonb language sql stable set search_path = '' as $$
  with c as (select * from public.challenges where id = p_id), r as (select x.* from public.challenge_rules x, c where x.id = c.kind),
  m as (select cm.user_id, cm.joined, cm.at, p.value, p.cats, cm.user_id = p_viewer or irl.befriended(cm.user_id, p_viewer) as known from public.challenge_members cm, c, lateral irl.part(cm.user_id, c.kind, c.week) p where cm.challenge = c.id),
  g as (select count(*)::integer as n, coalesce(sum(value), 0)::integer as total, bool_and(value > 0) as all_in, bool_and(value >= r.each) as all_done, (select count(distinct x) from m, unnest(m.cats) x where m.joined)::integer as kinds from m, r where joined),
  s as (select case when c.kind = 'five' then r.target else r.each * g.n end as target, case when c.kind = 'five' then g.kinds else g.total end as total,
    g.n > 1 and g.all_in and case when c.kind = 'five' then g.kinds >= r.target when r.everyone then g.all_done else g.total >= r.each * g.n end as done from c, r, g)
  select jsonb_build_object('id', c.id, 'kind', c.kind, 'week', to_char(c.week, 'YYYY-MM-DD'), 'mine', c.host = p_viewer, 'total', least(s.total, s.target), 'target', s.target, 'done', s.done,
    'won', exists (select 1 from public.challenge_wins w where w.user_id = p_viewer and w.week = c.week),
    'members', (select jsonb_agg(jsonb_build_object('id', case when m.known then m.user_id end, 'you', m.user_id = p_viewer, 'joined', m.joined, 'value', case when m.joined then m.value else 0 end,
      'name', case when m.known then (select left(coalesce(sv.state ->> 'name', 'Hero'), 20) from public.saves sv where sv.user_id = m.user_id) end) order by m.user_id = p_viewer desc, m.at) from m where m.joined or m.known))
  from c, r, s $$;

create or replace function public.my_challenges() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := irl.me(); wk date := irl.week_of(me);
begin
  return jsonb_build_object('week', to_char(wk, 'YYYY-MM-DD'), 'wins', (select count(*) from public.challenge_wins where user_id = me),
    'current', (select irl.challenge_view(challenge, me) from public.challenge_members where user_id = me and week = wk and joined),
    -- Last week's stays until its reward is taken.
    'last', (select v from (select irl.challenge_view(challenge, me) as v from public.challenge_members where user_id = me and week = wk - 7 and joined) x where v -> 'done' = 'true' and v -> 'won' = 'false'),
    'invites', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'kind', c.kind, 'from', (select left(coalesce(sv.state ->> 'name', 'Hero'), 20) from public.saves sv where sv.user_id = c.host)) order by c.created_at)
      from public.challenge_members m join public.challenges c on c.id = m.challenge where m.user_id = me and m.week = wk and not m.joined and irl.befriended(me, c.host)), '[]'));
end $$;

-- Starts a challenge with accepted friends, or asks more of them to one that was already started.
create or replace function public.start_challenge(p_kind text, p_friends jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := irl.me(); wk date := irl.week_of(me); c public.challenges; ask uuid[]; n integer;
begin
  perform 1 from public.profiles where user_id = me for update; -- one tap at a time
  if not exists (select 1 from public.challenge_rules where id = p_kind) then return jsonb_build_object('error', 'There is no such challenge.'); end if;
  if not exists (select 1 from public.saves where user_id = me) then return jsonb_build_object('error', 'Save your progress to your account first.'); end if;
  if jsonb_array_length(irl.list(p_friends)) > 20 then return jsonb_build_object('error', 'A group holds five heroes at most.'); end if;
  select coalesce(array_agg(distinct f), '{}') into ask from (select x::uuid as f from jsonb_array_elements_text(irl.list(p_friends)) x where x ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$') q where irl.befriended(me, f) and f <> me;
  select x.* into c from public.challenges x join public.challenge_members m on m.challenge = x.id where m.user_id = me and m.week = wk and m.joined;
  if found and c.host <> me then return jsonb_build_object('error', 'You are in a challenge already this week.'); end if;
  if c.id is not null and c.kind <> p_kind then return jsonb_build_object('error', 'You are in a challenge already this week.'); end if;
  if cardinality(ask) = 0 then return jsonb_build_object('error', 'Pick at least one friend.'); end if;
  if c.id is null then
    insert into public.challenges (kind, week, host) values (p_kind, wk, me) returning * into c;
    insert into public.challenge_members (challenge, user_id, week, joined) values (c.id, me, wk, true);
  end if;
  select count(*) into n from (select user_id from public.challenge_members where challenge = c.id union select unnest(ask)) x;
  if n > 5 then raise exception 'A group holds five heroes at most.' using errcode = '22023'; end if;
  insert into public.challenge_members (challenge, user_id, week) select c.id, f, wk from unnest(ask) f on conflict do nothing;
  return public.my_challenges();
end $$;

create or replace function public.answer_challenge(p_id uuid, p_join boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := irl.me(); wk date := irl.week_of(me);
begin
  perform 1 from public.profiles where user_id = me for update;
  if not p_join then delete from public.challenge_members where challenge = p_id and user_id = me and not joined; return public.my_challenges(); end if;
  if exists (select 1 from public.challenge_members where user_id = me and week = wk and joined) then return public.my_challenges() || jsonb_build_object('error', 'You are in a challenge already this week.'); end if;
  update public.challenge_members m set joined = true, at = now() from public.challenges c where c.id = p_id and m.challenge = c.id and m.user_id = me and m.week = wk and irl.befriended(me, c.host);
  if not found then return public.my_challenges() || jsonb_build_object('error', 'That invitation is gone.'); end if;
  return public.my_challenges();
end $$;

-- Leaving is always fine. If the one who started it leaves, the oldest member carries on.
create or replace function public.leave_challenge(p_id uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := irl.me(); heir uuid;
begin
  perform 1 from public.challenges where id = p_id for update;
  delete from public.challenge_members where challenge = p_id and user_id = me;
  if found then
    select user_id into heir from public.challenge_members where challenge = p_id and joined order by at limit 1;
    if heir is null then delete from public.challenges where id = p_id; else update public.challenges set host = heir where id = p_id and host = me; end if;
  end if;
  return public.my_challenges();
end $$;

-- The reward for a finished challenge, once a week per player. The server counts everything again before it says yes.
create or replace function public.claim_challenge(p_id uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := irl.me(); wk date := irl.week_of(me); s public.saves; c public.challenges; wins integer; prize text;
begin
  select * into s from public.saves where user_id = me for update;
  if not found then raise exception 'This account has no save yet.' using errcode = 'P0002'; end if;
  select x.* into c from public.challenges x join public.challenge_members m on m.challenge = x.id where x.id = p_id and m.user_id = me and m.joined;
  if not found or c.week not in (wk, wk - 7) then return irl.answer(me) || jsonb_build_object('error', 'That challenge is over.'); end if;
  if irl.challenge_view(p_id, me) -> 'done' <> 'true' then return irl.answer(me) || jsonb_build_object('error', 'The challenge is not finished yet.'); end if;
  insert into public.challenge_wins (user_id, week, kind) values (me, c.week, c.kind) on conflict do nothing;
  if not found then return irl.answer(me) || jsonb_build_object('error', 'You have this reward already.'); end if;
  select count(*) into wins from public.challenge_wins where user_id = me;
  select item into prize from public.challenge_rewards where n = wins;
  update public.saves set state = irl.settle(me, s.state, s.extra_coins, s.extra_xp, s.old_spent), revision = revision + 1, updated_at = now() where user_id = me;
  return irl.answer(me) || jsonb_build_object('item', prize, 'wins', wins);
end $$;

-- ---- Beta feedback
create or replace function public.send_feedback(p_kind text, p_body text, p_version text, p_device text, p_screen text, p_shots jsonb default '[]') returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := irl.me(); made bigint; words text := trim(coalesce(p_body, '')); shots jsonb := irl.list(p_shots);
begin
  perform 1 from public.profiles where user_id = me for update; if not found then return jsonb_build_object('error', 'Try again in a moment.'); end if;
  if p_kind is null or p_kind not in ('bug', 'idea', 'art') then return jsonb_build_object('error', 'Choose what this is about.'); end if;
  if length(words) not between 3 and 2000 then return jsonb_build_object('error', 'Write between 3 and 2,000 characters.'); end if;
  if jsonb_array_length(shots) > 2 or exists (select 1 from jsonb_array_elements(shots) x where jsonb_typeof(x) <> 'string' or length(x #>> '{}') > 620000 or x #>> '{}' !~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$') then return jsonb_build_object('error', 'That screenshot could not be used.'); end if;
  if (select count(*) from public.feedback where user_id = me and created_at > now() - interval '1 day') >= 10 then return jsonb_build_object('error', 'That is a lot of feedback for one day. Thank you! Send more tomorrow.'); end if;
  insert into public.feedback (user_id, kind, body, version, device, screen) values (me, p_kind, words, left(coalesce(p_version, ''), 40), left(coalesce(p_device, ''), 60), left(coalesce(p_screen, ''), 40)) returning id into made;
  insert into public.feedback_shots select made, o, x #>> '{}' from jsonb_array_elements(shots) with ordinality q(x, o);
  return jsonb_build_object('ok', true);
end $$;
create or replace function irl.admin() returns void language plpgsql stable set search_path = '' as $$
begin if not exists (select 1 from public.admins where user_id = irl.me()) then raise exception 'Only an admin can do that.' using errcode = '42501'; end if; end $$;
create or replace function public.review_feedback(p_status text default null, p_before bigint default null) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform irl.admin();
  return jsonb_build_object('counts', (select coalesce(jsonb_object_agg(status, n), '{}') from (select status, count(*) as n from public.feedback group by status) c),
    'list', coalesce((select jsonb_agg(to_jsonb(q) order by q.id desc) from (select f.id, f.kind, f.body, f.version, f.device, f.screen, f.status, floor(extract(epoch from f.created_at) * 1000)::bigint as t, p.username as "from", (select count(*) from public.feedback_shots x where x.feedback_id = f.id) as shots
      from public.feedback f left join public.profiles p using (user_id) where (p_status is null or f.status = p_status) and (p_before is null or f.id < p_before) order by f.id desc limit 30) q), '[]'));
end $$;
create or replace function public.feedback_images(p_id bigint) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin perform irl.admin(); return coalesce((select jsonb_agg(image order by n) from public.feedback_shots where feedback_id = p_id), '[]'); end $$;
create or replace function public.mark_feedback(p_id bigint, p_status text) returns void language plpgsql security definer set search_path = '' as $$
begin perform irl.admin(); update public.feedback set status = p_status where id = p_id; end $$;

-- ---- Fellowship
create or replace function public.set_username(p_username text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := irl.me(); u text := lower(trim(p_username));
begin
  if u is null or u !~ '^[a-z0-9][a-z0-9._]{2,19}$' then return jsonb_build_object('error', 'Use 3 to 20 letters, numbers, dots or underscores.'); end if;
  begin update public.profiles set username = u where user_id = me; exception when unique_violation then return jsonb_build_object('error', 'That username is taken.'); end;
  return jsonb_build_object('username', u);
end $$;

-- What another player may see. An allowlist, like publicProfile() in js/social/privacy.js. Emails are never read.
-- Titles, achievements and rare treasures, for players who chose to announce them. Anything that would give away
-- a category they keep to themselves is left out.
create or replace function irl.milestones(p_user uuid, p_state jsonb) returns table (id text, kind text, ref text, t bigint) language sql stable set search_path = '' as $$
  select * from (
    select (e ->> 'id') || '.' || x as id, 'title' as kind, x as ref, irl.whole(e -> 't', 9000000000000) as t from jsonb_array_elements(irl.list(p_state -> 'history')) e, jsonb_array_elements_text(irl.list(e -> 'titles')) x
      where x !~ '^[a-z]+-(lv)?[0-9]+$' or x like 'hero-%' or p_state #> array['privacy', 'share', split_part(x, '-', 1)] = 'true'
    union all select 'ach.' || a.id, 'achievement', a.id, irl.whole(p_state #> array['achievements', a.id], 9000000000000) from public.achievements a
      where jsonb_typeof(p_state -> 'achievements') = 'object' and p_state -> 'achievements' ? a.id and p_state #> '{privacy,achievements}' = 'true' and (a.id !~ '^c-' or p_state #> array['privacy', 'share', split_part(a.id, '-', 2)] = 'true')
    union all select (e ->> 'id') || '.' || tp.id, 'tier', tp.id, irl.whole(e -> 't', 9000000000000) from jsonb_array_elements(irl.list(p_state -> 'history')) e, jsonb_array_elements_text(irl.list(e -> 'tiers')) x join public.tier_prizes tp on tp.id = x
      where p_state #> array['privacy', 'share', tp.cat] = 'true'
    union all select 'item.' || i.id, 'item', i.id, floor(extract(epoch from b.bought_at) * 1000)::bigint from public.purchases b join public.items i on i.id = b.item_id where b.user_id = p_user and b.price > 0 and i.slot not in ('room', 'decor', 'gear') and i.rarity in ('legendary', 'mythic')
    union all select 'item.' || i.id, 'item', i.id, floor(extract(epoch from c.claimed_at) * 1000)::bigint from public.journey_claims c join public.journey_items j on j.journey = c.journey and j.day = c.n join public.items i on i.id = j.id where c.user_id = p_user and i.rarity in ('legendary', 'mythic')) m
  where p_state #> '{privacy,milestones}' = 'true' and m.t > 0 order by m.t desc limit 12 $$;

-- A Stronghold as a friend may see it: only when its owner opened it, which rooms are open, and what stands there. A piece that is sold is shown only if it was bought.
create or replace function irl.stronghold(p_user uuid, p_state jsonb) returns jsonb language sql stable set search_path = '' as $$
  select case when p_state #> '{stronghold,shared}' = 'true' then jsonb_build_object(
    'stages', coalesce((select jsonb_agg(b.item_id) from public.purchases b join public.items i on i.id = b.item_id where b.user_id = p_user and i.slot = 'room'), '[]'),
    'rooms', coalesce((select jsonb_object_agg(r.key, (select coalesce(jsonb_object_agg(x.key, case when i.id is not null and (i.earned or i.price = 0 or exists (select 1 from public.purchases b where b.user_id = p_user and b.item_id = i.id)) then x.value else 'null'::jsonb end), '{}')
        from jsonb_each(case when jsonb_typeof(r.value) = 'object' then r.value else '{}' end) x left join public.items i on i.id = x.value #>> '{}' and i.slot = 'decor'))
      from jsonb_each(case when jsonb_typeof(p_state #> '{stronghold,rooms}') = 'object' then p_state #> '{stronghold,rooms}' else '{}' end) r), '{}')) end $$;
create or replace function irl.card(p_user uuid, p_friend boolean, p_viewer uuid) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', p.user_id, 'username', p.username, 'friend', p_friend,
    'name', left(coalesce(s.state ->> 'name', 'Hero'), 20), 'xp', irl.whole(s.state -> 'xp'),
    'title', coalesce(s.state ->> 'title', irl.list(s.state -> 'titles') ->> -1, 'newcomer'), 'look', s.state -> 'look', 'equipped', s.state -> 'equipped',
    -- Only the colors of what is being worn. The rest of the wardrobe is nobody else's business.
    'colors', case when jsonb_typeof(s.state -> 'colors') = 'object' then (select coalesce(jsonb_object_agg(key, value), '{}') from jsonb_each(s.state -> 'colors') where key in (select v #>> '{}' from jsonb_each(case when jsonb_typeof(s.state -> 'equipped') = 'object' then s.state -> 'equipped' else '{}' end) w(k, v)) or key = 'horns-' || (s.state #>> '{look,horns}')) else '{}' end,
    'achievements', case when p_friend and s.state #> '{privacy,achievements}' = 'true' then coalesce((select jsonb_agg(x.v) from (select v from jsonb_array_elements_text(irl.list(s.state #> '{privacy,picks}')) v limit 3) x), '[]') else '[]' end,
    'hold', case when p_friend then irl.stronghold(p_user, s.state) end,
    'stats', case when p_friend and s.state #> '{privacy,stats}' = 'true' then s.state -> 'catXp' end,
    'events', case when not p_friend then '[]' else coalesce((
      select jsonb_agg(v.body || jsonb_build_object('id', v.id, 't', v.t, 'reactions', (select coalesce(jsonb_object_agg(r.kind, jsonb_build_object('count', r.c, 'mine', r.mine)), '{}') from (select kind, count(*) as c, bool_or(user_id = p_viewer) as mine from public.reactions where owner_id = p_user and event_id = v.id group by kind) r)) order by v.t desc, v.o desc)
      from (
        select h.e ->> 'id' as id, irl.whole(h.e -> 't', 9000000000000) as t, h.o, jsonb_build_object('kind', 'activity', 'cat', h.e ->> 'cat', 'name', n.name, 'coins', irl.whole(h.e -> 'coins', 50), 'xp', irl.whole(h.e -> 'xp', 50)) as body
        from (select e, o from jsonb_array_elements(irl.list(s.state -> 'history')) with ordinality q(e, o) where e -> 'shared' = 'true' and s.state #> array['privacy', 'share', e ->> 'cat'] = 'true' order by o desc limit 30) h
        left join public.activity_names n on n.id = h.e ->> 'aid'
        union all select m.id, m.t, 0, jsonb_build_object('kind', m.kind, 'ref', m.ref) from irl.milestones(p_user, s.state) m) v), '[]') end)
  from public.profiles p join public.saves s using (user_id) where p.user_id = p_user $$;

create or replace function public.fellowship() returns jsonb language sql stable security definer set search_path = '' as $$
  with me as (select irl.me() as id), pairs as (
    select case when f.requester = me.id then f.addressee else f.requester end as other, f.accepted, f.requester = me.id as sent, me.id as viewer from public.friendships f, me where me.id in (f.requester, f.addressee))
  select jsonb_build_object(
    'friends', coalesce((select jsonb_agg(irl.card(other, true, viewer)) from pairs where accepted), '[]'),
    'incoming', coalesce((select jsonb_agg(irl.card(other, false, viewer)) from pairs where not accepted and not sent), '[]'),
    'sent', coalesce((select jsonb_agg(irl.card(other, false, viewer)) from pairs where not accepted and sent), '[]'),
    'blocked', coalesce((select jsonb_agg(irl.card(b.blocked, false, me.id)) from public.blocks b, me where b.blocker = me.id), '[]')) $$;

create or replace function public.find_player(p_username text) returns jsonb language sql stable security definer set search_path = '' as $$
  with me as (select irl.me() as id), q as (select regexp_replace(lower(trim(p_username)), '^@', '') as u)
  select coalesce(jsonb_agg(irl.card(p.user_id, false, me.id)), '[]') from me, q, lateral (
    select x.user_id from public.profiles x where length(q.u) >= 3 and starts_with(x.username, q.u) and x.user_id <> me.id
      and not exists (select 1 from public.blocks b where (b.blocker, b.blocked) in ((me.id, x.user_id), (x.user_id, me.id))) order by x.username limit 8) p $$;

create or replace function public.friend_request(p_user uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := irl.me();
begin
  if exists (select 1 from public.blocks where (blocker, blocked) in ((me, p_user), (p_user, me))) or not exists (select 1 from public.profiles where user_id = p_user) then return; end if;
  if (select count(*) from public.friendships where requester = me and not accepted) >= 50 then raise exception 'Too many open requests.' using errcode = '22023'; end if;
  update public.friendships set accepted = true where requester = p_user and addressee = me; -- they had already asked
  if not found then insert into public.friendships (requester, addressee) values (me, p_user) on conflict do nothing; end if;
end $$;
create or replace function public.friend_respond(p_user uuid, p_accept boolean) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := irl.me();
begin if p_accept then update public.friendships set accepted = true where requester = p_user and addressee = me; else delete from public.friendships where requester = p_user and addressee = me and not accepted; end if; end $$;
create or replace function public.friend_remove(p_user uuid) returns void language sql security definer set search_path = '' as $$
  delete from public.friendships where (requester, addressee) in ((irl.me(), p_user), (p_user, irl.me())) $$;
create or replace function public.player_block(p_user uuid) returns void language plpgsql security definer set search_path = '' as $$
begin perform public.friend_remove(p_user); insert into public.blocks values (irl.me(), p_user) on conflict do nothing; end $$;
create or replace function public.player_unblock(p_user uuid) returns void language sql security definer set search_path = '' as $$
  delete from public.blocks where blocker = irl.me() and blocked = p_user $$;
create or replace function public.react(p_owner uuid, p_event text, p_kind text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := irl.me();
begin
  if not exists (select 1 from jsonb_array_elements(irl.card(p_owner, true, me) -> 'events') e where e ->> 'id' = p_event) or not exists (select 1 from public.friendships where accepted and (requester, addressee) in ((me, p_owner), (p_owner, me))) then return; end if;
  delete from public.reactions where user_id = me and owner_id = p_owner and event_id = p_event and kind = p_kind;
  if not found then insert into public.reactions values (me, p_owner, p_event, p_kind); end if;
end $$;

-- ---- Only signed-in players may call these
do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public'
    and p.proname in ('my_account','create_save','push_save','purchase_item','claim_journey','set_username','fellowship','find_player','friend_request','friend_respond','friend_remove','player_block','player_unblock','react','my_referrals','use_referral','claim_referral','my_challenges','start_challenge','answer_challenge','leave_challenge','claim_challenge','send_feedback','review_feedback','feedback_images','mark_feedback') loop
    execute format('revoke all on function %s from public, anon', f.sig); execute format('grant execute on function %s to authenticated', f.sig);
  end loop;
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'irl' loop execute format('revoke all on function %s from public', f.sig); end loop;
end $$;
