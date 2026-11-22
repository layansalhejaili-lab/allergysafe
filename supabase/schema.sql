-- AllergySafe database schema (Supabase / Postgres).
-- Run once in Supabase Dashboard → SQL Editor → New query → paste → Run.
-- Passwords are handled by Supabase Auth (auth.users); this schema never stores them.
-- Every table uses Row-Level Security so each account can only reach its own rows.

create extension if not exists pgcrypto;

-- ---------- profiles ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 60),
  allergies text[] not null default '{}',
  other_allergies text not null default '' check (char_length(other_allergies) <= 200),
  personalize boolean not null default true,
  rejected_swaps text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- analyses (S7 history) ----------
create table if not exists public.analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  source_url text not null check (char_length(source_url) <= 2048),
  recipe jsonb not null,
  allergies_snapshot text[] not null default '{}',
  other_snapshot text not null default '',
  summary jsonb not null default '{}'::jsonb,
  overrides jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists analyses_user_created on public.analyses (user_id, created_at desc);

-- ---------- preferences (S8 saved replacements) ----------
create table if not exists public.preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  trigger_key text not null check (char_length(trigger_key) <= 40),
  ingredient_label text not null default '' check (char_length(ingredient_label) <= 120),
  swap_id text,
  custom_text text check (custom_text is null or char_length(custom_text) <= 120),
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  unique (user_id, trigger_key)
);

-- ---------- chat usage (rate limit only; no message text is stored) ----------
create table if not exists public.chat_events (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists chat_events_user_time on public.chat_events (user_id, created_at desc);

-- ---------- Row-Level Security ----------
alter table public.profiles enable row level security;
alter table public.analyses enable row level security;
alter table public.preferences enable row level security;
alter table public.chat_events enable row level security;

drop policy if exists "own profile read" on public.profiles;
drop policy if exists "own profile update" on public.profiles;
create policy "own profile read" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "own profile update" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

drop policy if exists "own analyses" on public.analyses;
create policy "own analyses" on public.analyses for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "own preferences" on public.preferences;
create policy "own preferences" on public.preferences for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Chat events: insert and read own rows only. No update/delete, so the limit can't be reset by the client.
drop policy if exists "own chat events read" on public.chat_events;
drop policy if exists "own chat events insert" on public.chat_events;
create policy "own chat events read" on public.chat_events for select to authenticated using ((select auth.uid()) = user_id);
create policy "own chat events insert" on public.chat_events for insert to authenticated with check ((select auth.uid()) = user_id);

-- ---------- create a profile when an account is created ----------
-- Copies the name and allergy checkboxes sent at sign-up (A1) into public.profiles.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, allergies, other_allergies)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'display_name', ''), 60),
    coalesce(
      array(
        select a from jsonb_array_elements_text(coalesce(new.raw_user_meta_data -> 'allergies', '[]'::jsonb)) as a
        where a in ('gluten','hazelnut','dairy','eggs','peanut','tree_nuts','soy','sesame','fish','shellfish','molluscs','mustard','celery','lupin','sulphites')
      ),
      '{}'
    ),
    left(coalesce(new.raw_user_meta_data ->> 'other_allergies', ''), 200)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end;
$$;
drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
