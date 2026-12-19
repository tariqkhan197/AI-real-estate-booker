-- =============================================================================
-- Noor Estates: AI Real Estate Lead & Viewing Booker
-- Run this whole file once in: Supabase Dashboard -> SQL Editor -> New query
-- It is safe to re-run (idempotent).
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Tables
-- -----------------------------------------------------------------------------

create table if not exists public.properties (
  id             uuid primary key default gen_random_uuid(),
  title          text not null unique,
  location       text not null,
  price          bigint not null check (price > 0),            -- in PKR (rupees)
  bedrooms       integer not null default 0 check (bedrooms >= 0),
  marla_size     numeric(6,2) not null check (marla_size > 0), -- 1 Kanal = 20 Marla
  property_type  text not null
                 check (property_type in ('House','Apartment','Villa','Plot','Penthouse')),
  description    text,
  image_url      text
);

create index if not exists properties_price_idx on public.properties (price);

create table if not exists public.bookings (
  id              uuid primary key default gen_random_uuid(),
  property_id     uuid not null references public.properties(id) on delete cascade,
  customer_name   text not null check (char_length(customer_name) between 2 and 100),
  customer_phone  text not null check (char_length(customer_phone) between 7 and 20),
  preferred_date  date not null,
  status          text not null default 'pending'
                  check (status in ('pending','confirmed','cancelled')),
  created_at      timestamptz not null default now()
);

create index if not exists bookings_property_idx on public.bookings (property_id);

-- -----------------------------------------------------------------------------
-- 2. Row Level Security
--    - Anyone can READ properties.
--    - Anyone can INSERT a booking (pending, date not in the past).
--    - Nobody can read / update / delete bookings with the public key
--      (view them in the Supabase dashboard or with the service-role key).
-- -----------------------------------------------------------------------------

alter table public.properties enable row level security;
alter table public.bookings   enable row level security;

grant select on public.properties to anon, authenticated;
grant insert on public.bookings   to anon, authenticated;

drop policy if exists "Public can read properties" on public.properties;
create policy "Public can read properties"
  on public.properties
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Public can create bookings" on public.bookings;
create policy "Public can create bookings"
  on public.bookings
  for insert
  to anon, authenticated
  with check (
    status = 'pending'
    and preferred_date >= (now() at time zone 'Asia/Karachi')::date
  );

-- -----------------------------------------------------------------------------
-- 3. Sample data (Islamabad & Rawalpindi). Prices are illustrative.
-- -----------------------------------------------------------------------------

insert into public.properties
  (title, location, price, bedrooms, marla_size, property_type, description, image_url)
values
  (
    'Modern 10 Marla Family Home in Bahria Town Phase 7',
    'Bahria Town Phase 7, Rawalpindi',
    38500000, 4, 10, 'House',
    'Brand-new double-unit home on a 40 ft road with a spacious lounge, imported fittings, a modern kitchen, servant quarter and a lawn. Close to the Bahria Town Grand Mosque and commercial area.',
    'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1200&q=80'
  ),
  (
    'Luxury 1 Kanal Villa in DHA Phase 2',
    'DHA Phase 2, Islamabad',
    145000000, 5, 20, 'Villa',
    'Elegant 1 Kanal villa with a double-height lounge, home cinema, private garden and covered terrace. Five en-suite bedrooms, a maid room and parking for four cars, in a secure gated community.',
    'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1200&q=80'
  ),
  (
    'Executive 3-Bed Apartment in F-10 Markaz',
    'F-10, Islamabad',
    52000000, 3, 9, 'Apartment',
    'High-floor corner apartment with Margalla Hills views, a large living area, an open kitchen, two balconies and 24/7 security, with basement parking and a lift. Walking distance to F-10 Markaz.',
    'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=80'
  ),
  (
    'Corner 7 Marla House in Westridge 1',
    'Westridge, Rawalpindi',
    24500000, 3, 7, 'House',
    'Well-maintained corner house in a quiet, family-friendly block near Murree Road. Three bedrooms with attached baths, a tiled lounge, a car porch and a rooftop terrace. Gas and electricity are available.',
    'https://images.unsplash.com/photo-1568605114967-8130f3a36994?auto=format&fit=crop&w=1200&q=80'
  ),
  (
    'Prime 10 Marla Residential Plot in DHA Phase 2',
    'DHA Phase 2, Islamabad',
    21000000, 0, 10, 'Plot',
    'Possession-ready, park-facing 10 Marla plot on a wide boulevard with all utilities in place. A good option to build a dream home or hold as an investment.',
    'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=80'
  )
on conflict (title) do nothing;
