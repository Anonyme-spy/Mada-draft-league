alter table user_profiles add column if not exists favorite_pokemon text;

alter table user_profiles add column if not exists favorite_coach_id integer;
