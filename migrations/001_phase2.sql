create table if not exists match_kickoffs (
  match_key text primary key,
  kickoff_at timestamptz not null,
  updated_by text,
  updated_at timestamptz not null default now()
);

create table if not exists predictions (
  id bigserial primary key,
  user_id text not null,
  match_key text not null,
  pick_coach_id integer not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, match_key)
);

create table if not exists user_profiles (
  user_id text primary key,
  display_name text not null,
  bio text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists coach_links (
  id bigserial primary key,
  user_id text not null,
  coach_id integer not null,
  discord_account_id text,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  requested_at timestamptz not null default now(),
  reviewed_by text,
  reviewed_at timestamptz
);

create unique index if not exists coach_links_one_approved_per_user
  on coach_links (user_id) where status = 'approved';

create unique index if not exists coach_links_one_approved_per_coach
  on coach_links (coach_id) where status = 'approved';
