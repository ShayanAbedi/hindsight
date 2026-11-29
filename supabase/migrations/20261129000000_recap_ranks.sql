-- Anonymous rank rows (docs/spec.md "Ranking", docs/adr/0007-anonymous-rank-rows.md).
-- One row per recap: its arrival number and its six Trader Card scores.
-- No identity, no dollar amounts. `rank_key` is an HMAC of the session id made
-- with a server secret, so a row cannot be joined to recap_summaries or
-- share_cards (which hold the plain session id). Service-role access only.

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

alter table public.recap_ranks enable row level security;
alter table public.recap_rank_counter enable row level security;
revoke all on table public.recap_ranks from anon, authenticated;
revoke all on table public.recap_rank_counter from anon, authenticated;

-- Records a recap's scores and returns its number, the row count, and for
-- each score how many rows (this one included) are at or above it. The first
-- call for a key takes the next number; later calls keep it and replace the
-- scores. New arrivals are serialised on the counter row, so two recaps
-- arriving together never share a number and numbers have no gaps. The
-- counting is one pass in SQL; no rows leave the database.
-- Security invoker: only a role that can already read the tables (the
-- service role) can run it.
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

revoke all on function public.record_recap_rank(text, integer, integer, integer, integer, integer, integer)
  from public, anon, authenticated;
grant execute on function public.record_recap_rank(text, integer, integer, integer, integer, integer, integer)
  to service_role;

-- End of season: rows recorded before 2027-01-31 can go. Does nothing before
-- that date, so it is safe to schedule early.
create or replace function public.delete_season_recap_ranks()
returns integer
language sql
security definer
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

revoke all on function public.delete_season_recap_ranks() from public, anon, authenticated;

-- With the pg_cron extension enabled on the project:
-- select cron.schedule('delete-season-recap-ranks', '0 6 31 1 *',
--   $$select public.delete_season_recap_ranks()$$);
