-- TierMe Supabase PostgreSQL Schema
-- Run this SQL in Supabase Dashboard -> SQL Editor -> New Query

create table if not exists public.users (
  telegram_id bigint primary key,
  username text,
  first_name text not null,
  photo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tier_lists (
  id uuid primary key default gen_random_uuid(),
  owner_telegram_id bigint not null references public.users(telegram_id) on delete cascade,
  slug text not null unique,
  title text not null,
  category text not null default 'other',
  mode text not null default 'tier',
  tiers jsonb not null default '[
    {"id":"S","label":"S","color":"#f49597","order":0},
    {"id":"A","label":"A","color":"#f6b889","order":1},
    {"id":"B","label":"B","color":"#f6e38b","order":2},
    {"id":"C","label":"C","color":"#a4e59e","order":3},
    {"id":"D","label":"D","color":"#92c5f7","order":4}
  ]'::jsonb,
  is_public boolean not null default false,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tier_lists_mode_check check (mode in ('tier', 'rank')),
  constraint tier_lists_category_check check (
    category in ('games', 'anime', 'shows', 'food', 'movies', 'music', 'other')
  )
);

create table if not exists public.tier_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.tier_lists(id) on delete cascade,
  title text not null,
  image_url text,
  emoji text,
  color text,
  tier_id text,
  position integer not null default 0,
  score numeric(4,1),
  note text,
  created_at timestamptz not null default now()
);

create index if not exists idx_tier_lists_owner
  on public.tier_lists(owner_telegram_id, position asc, updated_at desc);

create index if not exists idx_tier_lists_slug
  on public.tier_lists(slug);

create index if not exists idx_tier_items_list
  on public.tier_items(list_id, position asc);

-- Enable Row Level Security (all writes/reads go through Next.js server with service_role key)
alter table public.users enable row level security;
alter table public.tier_lists enable row level security;
alter table public.tier_items enable row level security;
