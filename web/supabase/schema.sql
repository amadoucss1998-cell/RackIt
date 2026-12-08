-- RackIt database for Supabase.
-- Run this whole file once in your project: Supabase dashboard → SQL Editor → New query → paste → Run.
-- Safe to run again: it drops nothing and skips what already exists.

-- ============================================================
-- Profiles (one per signed-up user; created automatically on sign-up)
-- ============================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  phone text not null default '',
  county text not null default 'Montserrado',
  area text not null default '',
  photo_url text,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name, phone, county, area, photo_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', ''),
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    coalesce(new.raw_user_meta_data ->> 'county', 'Montserrado'),
    coalesce(new.raw_user_meta_data ->> 'area', ''),
    new.raw_user_meta_data ->> 'photo_url'
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- Listings
-- ============================================================
create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 70),
  category_id text not null,
  price integer not null check (price > 0),           -- US dollars
  negotiable boolean not null default true,
  condition text not null default 'Good',
  description text not null default '' check (char_length(description) <= 1000),
  county text not null,
  area text not null default '',
  photos text[] not null default '{}',
  status text not null default 'Active' check (status in ('Active', 'Sold')),
  views integer not null default 0,
  favorites_count integer not null default 0,
  delivery boolean not null default false,
  created_at timestamptz not null default now(),
  boosted_at timestamptz
);
create index if not exists listings_status_idx on public.listings (status, created_at desc);
create index if not exists listings_seller_idx on public.listings (seller_id);

-- Anyone signed in can count a view (the counter is the only thing it changes).
create or replace function public.increment_listing_views(listing uuid)
returns void language sql security definer set search_path = public as $$
  update public.listings set views = views + 1 where id = listing and seller_id <> auth.uid();
$$;

-- ============================================================
-- Seller reviews
-- ============================================================
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  author_name text not null,
  rating smallint not null check (rating between 1 and 5),
  text text not null default '' check (char_length(text) <= 200),
  created_at timestamptz not null default now(),
  unique (seller_id, author_id),
  check (seller_id <> author_id)
);

-- ============================================================
-- Saved items (hearts)
-- ============================================================
create table if not exists public.favorites (
  user_id uuid not null references public.profiles (id) on delete cascade,
  listing_id uuid not null references public.listings (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

create or replace function public.sync_favorites_count()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update public.listings set favorites_count = favorites_count + 1 where id = new.listing_id;
  elsif tg_op = 'DELETE' then
    update public.listings set favorites_count = greatest(0, favorites_count - 1) where id = old.listing_id;
  end if;
  return null;
end $$;
drop trigger if exists favorites_count_trg on public.favorites;
create trigger favorites_count_trg after insert or delete on public.favorites
  for each row execute function public.sync_favorites_count();

-- ============================================================
-- Chat
-- ============================================================
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  buyer_id uuid not null references public.profiles (id) on delete cascade,
  seller_id uuid not null references public.profiles (id) on delete cascade,
  title text not null default '',
  buyer_read_at timestamptz not null default now(),
  seller_read_at timestamptz not null default 'epoch',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (listing_id, buyer_id),
  check (buyer_id <> seller_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  text text not null default '' check (char_length(text) <= 1000),
  photo_url text,
  offer integer check (offer is null or offer > 0),     -- US dollars when the message is a price offer
  created_at timestamptz not null default now()
);
create index if not exists messages_conv_idx on public.messages (conversation_id, created_at);

create or replace function public.touch_conversation()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.conversations set updated_at = new.created_at where id = new.conversation_id;
  return null;
end $$;
drop trigger if exists messages_touch_trg on public.messages;
create trigger messages_touch_trg after insert on public.messages
  for each row execute function public.touch_conversation();

-- ============================================================
-- Row level security: who can read and write what
-- ============================================================
alter table public.profiles enable row level security;
alter table public.listings enable row level security;
alter table public.reviews enable row level security;
alter table public.favorites enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;

do $$ begin
  -- profiles: public marketplace profiles (name, area, phone for Call/WhatsApp); you edit only your own
  create policy "profiles readable" on public.profiles for select using (true);
  create policy "profiles self update" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

  -- listings: everyone can browse; sellers manage their own
  create policy "listings readable" on public.listings for select using (true);
  create policy "listings insert own" on public.listings for insert with check (auth.uid() = seller_id);
  create policy "listings update own" on public.listings for update using (auth.uid() = seller_id) with check (auth.uid() = seller_id);
  create policy "listings delete own" on public.listings for delete using (auth.uid() = seller_id);

  -- reviews: everyone can read; you write your own review of someone else
  create policy "reviews readable" on public.reviews for select using (true);
  create policy "reviews insert own" on public.reviews for insert with check (auth.uid() = author_id);

  -- favorites: private to each user
  create policy "favorites own select" on public.favorites for select using (auth.uid() = user_id);
  create policy "favorites own insert" on public.favorites for insert with check (auth.uid() = user_id);
  create policy "favorites own delete" on public.favorites for delete using (auth.uid() = user_id);

  -- conversations: only the buyer and the seller
  create policy "conversations participants select" on public.conversations for select
    using (auth.uid() in (buyer_id, seller_id));
  create policy "conversations buyer insert" on public.conversations for insert
    with check (auth.uid() = buyer_id and seller_id = (select l.seller_id from public.listings l where l.id = listing_id));
  create policy "conversations participants update" on public.conversations for update
    using (auth.uid() in (buyer_id, seller_id)) with check (auth.uid() in (buyer_id, seller_id));

  -- messages: only the two people in the conversation
  create policy "messages participants select" on public.messages for select using (
    exists (select 1 from public.conversations c where c.id = conversation_id and auth.uid() in (c.buyer_id, c.seller_id)));
  create policy "messages participants insert" on public.messages for insert with check (
    auth.uid() = sender_id and
    exists (select 1 from public.conversations c where c.id = conversation_id and auth.uid() in (c.buyer_id, c.seller_id)));
exception when duplicate_object then null;
end $$;

-- ============================================================
-- Realtime (live chat, new listings, sold status)
-- ============================================================
do $$ begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.conversations;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.listings;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.reviews;
exception when duplicate_object then null; end $$;

-- ============================================================
-- Photo storage: public bucket, each user uploads into their own folder
-- ============================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

do $$ begin
  create policy "photos public read" on storage.objects for select using (bucket_id = 'photos');
  create policy "photos upload own folder" on storage.objects for insert to authenticated
    with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
  create policy "photos delete own" on storage.objects for delete to authenticated
    using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
exception when duplicate_object then null;
end $$;

-- ============================================================
-- Trigger functions are internal: nobody calls them over the API
-- ============================================================
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.sync_favorites_count() from public, anon, authenticated;
revoke execute on function public.touch_conversation() from public, anon, authenticated;
revoke execute on function public.increment_listing_views(uuid) from public, anon;
grant execute on function public.increment_listing_views(uuid) to authenticated;

-- ============================================================
-- Security question for "Forgot password" (only the Edge Functions use it)
-- ============================================================
create table if not exists public.account_recovery (
  user_id uuid primary key references auth.users (id) on delete cascade,
  question text not null,
  answer_hash text not null,
  salt text not null,
  failed_attempts integer not null default 0,
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.account_recovery enable row level security;
revoke all on public.account_recovery from anon, authenticated;

-- ============================================================
-- Reports (App Store rule 1.2: users can flag listings and people). Only the RackIt team reads them
-- in the Supabase dashboard; users can only add reports.
-- ============================================================
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  listing_id uuid references public.listings (id) on delete set null,
  reported_user_id uuid references public.profiles (id) on delete set null,
  reason text not null check (char_length(reason) between 2 and 500),
  status text not null default 'open',
  created_at timestamptz not null default now()
);
alter table public.reports enable row level security;
do $$ begin
  create policy "reports insert own" on public.reports for insert to authenticated with check (reporter_id = auth.uid());
exception when duplicate_object then null;
end $$;
revoke all on public.reports from anon;
revoke select, update, delete on public.reports from authenticated;
grant insert on public.reports to authenticated;
