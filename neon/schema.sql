-- Hindsight on Neon, or any plain Postgres. Paste this whole file into the
-- SQL editor and run it once. Running it again changes nothing.
--
-- The same tables and functions as supabase/migrations/, without the lines
-- that only mean something on Supabase (row level security and its anon,
-- authenticated and service_role roles). Here the only way in is the
-- connection string in DATABASE_URL, which stays on the server.
--
-- What is kept: docs/adr/0001-no-user-records.md and 0007-anonymous-rank-rows.md.
-- No tokens, no identity, no raw transactions.

-- Recap summaries: kept for seven days.
create table if not exists public.recap_summaries (
  session_id text primary key,
  summary    jsonb not null,
  created_at timestamptz not null default now(),
  -- Seven days after the summary was written. The app reads only rows with
  -- `expires_at` in the future, and clears expired rows whenever it writes one.
  expires_at timestamptz not null
);

create index if not exists recap_summaries_expires_at_idx on public.recap_summaries (expires_at);

-- Share cards: one per session, kept until the person deletes their data.
create table if not exists public.share_cards (
  -- Short public id used in /s/<id>.
  id         text primary key,
  session_id text not null unique,
  card       jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Anonymous rank rows: one per recap, its arrival number and six scores.
-- `rank_key` is an HMAC of the session id made with a server secret, so a row
-- cannot be joined to the two tables above, which hold the plain session id.
create table if not exists public.recap_ranks (
  rank_key          text primary key,
  number            integer not null unique check (number > 0),
  activity          smallint not null check (activity between 0 and 99),
  nerve             smallint not null check (nerve between 0 and 99),
  patience          smallint not null check (patience between 0 and 99),
  loyalty           smallint not null check (loyalty between 0 and 99),
  range             smallint not null check (range between 0 and 99),
  income            smallint not null check (income between 0 and 99),
  first_recorded_at timestamptz not null default now(),
  last_recorded_at  timestamptz not null default now()
);

-- The last number handed out. A counter rather than max(number) + 1, so a
-- removed row's number is never handed out again.
create table if not exists public.recap_rank_counter (
  id          boolean primary key default true check (id),
  last_number integer not null default 0
);
insert into public.recap_rank_counter (id, last_number) values (true, 0) on conflict (id) do nothing;

-- Records a recap's scores and returns its number, the row count, and for
-- each score how many rows (this one included) are at or above it. The first
-- call for a key takes the next number; later calls keep it and replace the
-- scores. New arrivals are serialised on the counter row, so two recaps
-- arriving together never share a number and numbers have no gaps. The
-- counting is one pass in SQL; no rows leave the database.
create or replace function public.record_recap_rank(
  p_key text,
  p_activity integer,
  p_nerve integer,
  p_patience integer,
  p_loyalty integer,
  p_range integer,
  p_income integer
)
returns table (
  rank_number     integer,
  recap_count     integer,
  activity_at_or_above integer,
  nerve_at_or_above    integer,
  patience_at_or_above integer,
  loyalty_at_or_above  integer,
  range_at_or_above    integer,
  income_at_or_above   integer
)
language plpgsql
set search_path = public
as $$
declare
  v_number integer;
begin
  update public.recap_ranks r
     set activity = p_activity, nerve = p_nerve, patience = p_patience,
         loyalty = p_loyalty, range = p_range, income = p_income,
         last_recorded_at = now()
   where r.rank_key = p_key
  returning r.number into v_number;

  if not found then
    -- Wait for any other new arrival, then look again: it may have been this key.
    perform 1 from public.recap_rank_counter c where c.id for update;

    update public.recap_ranks r
       set activity = p_activity, nerve = p_nerve, patience = p_patience,
           loyalty = p_loyalty, range = p_range, income = p_income,
           last_recorded_at = now()
     where r.rank_key = p_key
    returning r.number into v_number;

    if not found then
      update public.recap_rank_counter c
         set last_number = c.last_number + 1
       where c.id
      returning c.last_number into v_number;

      insert into public.recap_ranks (rank_key, number, activity, nerve, patience, loyalty, range, income)
      values (p_key, v_number, p_activity, p_nerve, p_patience, p_loyalty, p_range, p_income);
    end if;
  end if;

  return query
  select
    v_number,
    count(*)::integer,
    (count(*) filter (where r.activity >= p_activity))::integer,
    (count(*) filter (where r.nerve    >= p_nerve))::integer,
    (count(*) filter (where r.patience >= p_patience))::integer,
    (count(*) filter (where r.loyalty  >= p_loyalty))::integer,
    (count(*) filter (where r.range    >= p_range))::integer,
    (count(*) filter (where r.income   >= p_income))::integer
  from public.recap_ranks r;
end;
$$;

-- End of season: rank rows recorded before 2027-01-31 can go. Does nothing
-- before that date. Run it by hand in the SQL editor once the season is over:
--   select public.delete_season_recap_ranks();
create or replace function public.delete_season_recap_ranks()
returns integer
language sql
set search_path = public
as $$
  with gone as (
    delete from public.recap_ranks
     where now() >= timestamptz '2027-01-31 00:00:00+00'
       and last_recorded_at < timestamptz '2027-01-31 00:00:00+00'
    returning 1
  )
  select count(*)::integer from gone;
$$;
