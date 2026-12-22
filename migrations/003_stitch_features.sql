alter table user_profiles add column if not exists showdown_username text;
alter table user_profiles add column if not exists notify_predictions boolean not null default true;
alter table user_profiles add column if not exists notify_transactions boolean not null default true;

create table if not exists league_announcements (
  id bigserial primary key,
  title text not null,
  body text not null,
  category text not null default 'info' check (category in ('info', 'urgent', 'draft', 'match')),
  created_by text not null,
  created_at timestamptz not null default now()
);

create table if not exists transaction_proposals (
  id bigserial primary key,
  user_id text not null,
  coach_id integer not null,
  type text not null check (type in ('free_agency', 'trade')),
  pokemon_out text not null,
  pokemon_in text not null,
  other_coach_id integer,
  notes text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  reviewed_by text,
  reviewed_at timestamptz
);

create table if not exists match_result_overrides (
  match_key text primary key,
  score_a integer not null check (score_a >= 0),
  score_b integer not null check (score_b >= 0),
  diff_a integer not null default 0,
  replay_url text,
  updated_by text not null,
  updated_at timestamptz not null default now()
);

create table if not exists draft_state (
  id integer primary key default 1 check (id = 1),
  status text not null default 'completed' check (status in ('upcoming', 'live', 'paused', 'completed')),
  current_round integer not null default 1,
  current_pick integer not null default 1,
  current_coach_id integer,
  pick_deadline_at timestamptz,
  updated_by text,
  updated_at timestamptz not null default now()
);
