-- ============================================================================
-- SMARTSERVE — COMPLETE ORDERED SUPABASE SETUP SCRIPT
-- ============================================================================
-- Safe to run on a fresh or existing Supabase project:
--   - Uses CREATE TABLE IF NOT EXISTS, ADD COLUMN IF NOT EXISTS, DROP POLICY IF EXISTS
--   - Does NOT drop existing tables or delete auth.users accounts
--   - Execute this entire script once in Supabase Dashboard -> SQL Editor -> New query
-- ============================================================================

-- >>> BEGIN supabase/migrations/001_schema.sql <<<
-- SmartServe Core Database Schema (PostgreSQL / Supabase)
-- Run 001_schema.sql, then 002_rls_policies.sql, then 003_storage_and_realtime.sql

create extension if not exists "pgcrypto";

-- 1. Profiles (extends auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'customer' check (role in ('customer', 'professional', 'admin')),
  full_name text not null,
  email text not null unique,
  phone text,
  avatar_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Customer Profiles
create table if not exists public.customer_profiles (
  id uuid primary key references public.profiles(id) on delete cascade,
  default_address text,
  city text,
  latitude double precision,
  longitude double precision,
  saved_addresses jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- 3. Professional Profiles
create table if not exists public.professional_profiles (
  id uuid primary key references public.profiles(id) on delete cascade,
  headline text,
  bio text,
  experience_years integer not null default 0 check (experience_years >= 0),
  skills text[] not null default '{}',
  service_city text,
  service_radius_km numeric(5,2) not null default 15.0,
  latitude double precision,
  longitude double precision,
  is_available boolean not null default false,
  verification_status text not null default 'pending' check (verification_status in ('pending', 'under_review', 'verified', 'rejected')),
  verification_notes text,
  id_document_path text,
  certificate_path text,
  avg_rating numeric(3,2) not null default 0.00,
  total_reviews integer not null default 0,
  completed_jobs integer not null default 0,
  on_time_rate numeric(4,3) not null default 0.900,
  base_visit_fee numeric(10,2) not null default 350.00,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Service Categories / Services
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  category text not null,
  description text not null,
  base_price numeric(10,2) not null check (base_price >= 0),
  emergency_surcharge_pct numeric(5,2) not null default 40.00,
  estimated_duration_mins integer not null default 60,
  icon_key text not null default 'wrench',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 5. Professional <-> Service Mapping
create table if not exists public.professional_services (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.professional_profiles(id) on delete cascade,
  service_id uuid not null references public.services(id) on delete cascade,
  custom_price numeric(10,2) check (custom_price >= 0),
  years_experience integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (professional_id, service_id)
);

-- 6. Professional Availability Schedule
create table if not exists public.professional_availability (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.professional_profiles(id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 0 and 6),
  start_time time not null default '08:00',
  end_time time not null default '20:00',
  is_available boolean not null default true,
  unique (professional_id, day_of_week)
);

-- 7. Bookings
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_code text not null unique default ('SS-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6))),
  customer_id uuid not null references public.profiles(id) on delete restrict,
  professional_id uuid references public.professional_profiles(id) on delete set null,
  service_id uuid not null references public.services(id) on delete restrict,
  booking_type text not null default 'normal' check (booking_type in ('normal', 'emergency')),
  status text not null default 'Pending' check (
    status in ('Pending', 'Accepted', 'On the Way', 'Arrived', 'In Progress', 'Completed', 'Rejected', 'Cancelled')
  ),
  problem_description text not null,
  address_text text not null,
  customer_lat double precision,
  customer_lng double precision,
  scheduled_for timestamptz,
  ai_match_score numeric(5,2),
  ai_match_reasons jsonb not null default '[]'::jsonb,
  quoted_price numeric(10,2) not null default 0,
  emergency_surcharge numeric(10,2) not null default 0,
  total_price numeric(10,2) not null default 0,
  service_otp text not null default lpad((floor(random() * 9000 + 1000))::int::text, 4, '0'),
  location_sharing_active boolean not null default false,
  accepted_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 8. Booking Problem Images
create table if not exists public.booking_images (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  uploaded_by uuid not null references public.profiles(id) on delete cascade,
  storage_path text not null,
  source_type text not null default 'upload' check (source_type in ('camera', 'upload')),
  created_at timestamptz not null default now()
);

-- 9. Booking Status History
create table if not exists public.booking_status_history (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  from_status text,
  to_status text not null,
  changed_by uuid references public.profiles(id) on delete set null,
  note text,
  created_at timestamptz not null default now()
);

-- 10. Real-Time Professional GPS Locations (per active booking)
create table if not exists public.professional_locations (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id) on delete cascade,
  professional_id uuid not null references public.professional_profiles(id) on delete cascade,
  latitude double precision not null,
  longitude double precision not null,
  accuracy_meters numeric(8,2),
  heading numeric(6,2),
  speed_mps numeric(6,2),
  is_sharing boolean not null default true,
  recorded_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 11. Reviews & Ratings
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id) on delete cascade,
  customer_id uuid not null references public.profiles(id) on delete cascade,
  professional_id uuid not null references public.professional_profiles(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  comment text,
  is_visible boolean not null default true,
  created_at timestamptz not null default now()
);

-- 12. Complaints
create table if not exists public.complaints (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references public.bookings(id) on delete set null,
  filed_by uuid not null references public.profiles(id) on delete cascade,
  against_user_id uuid references public.profiles(id) on delete set null,
  subject text not null,
  description text not null,
  status text not null default 'Open' check (status in ('Open', 'Investigating', 'Resolved', 'Dismissed')),
  admin_notes text,
  resolved_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 13. Notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  booking_id uuid references public.bookings(id) on delete cascade,
  title text not null,
  message text not null,
  type text not null default 'info' check (type in ('info', 'booking', 'emergency', 'verification', 'review', 'complaint')),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- 14. Booking Chat Messages
create table if not exists public.booking_messages (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  message text not null,
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_bookings_customer on public.bookings(customer_id, created_at desc);
create index if not exists idx_bookings_professional on public.bookings(professional_id, status);
create index if not exists idx_bookings_status on public.bookings(status, booking_type);
create index if not exists idx_notifications_user on public.notifications(user_id, is_read, created_at desc);
create index if not exists idx_reviews_professional on public.reviews(professional_id, created_at desc);
create index if not exists idx_pro_services_service on public.professional_services(service_id, professional_id);
create index if not exists idx_pro_locations_booking on public.professional_locations(booking_id);

-- Updated-at trigger helper
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();

drop trigger if exists trg_customer_profiles_updated_at on public.customer_profiles;
create trigger trg_customer_profiles_updated_at before update on public.customer_profiles for each row execute function public.set_updated_at();

drop trigger if exists trg_professional_profiles_updated_at on public.professional_profiles;
create trigger trg_professional_profiles_updated_at before update on public.professional_profiles for each row execute function public.set_updated_at();

drop trigger if exists trg_bookings_updated_at on public.bookings;
create trigger trg_bookings_updated_at before update on public.bookings for each row execute function public.set_updated_at();

drop trigger if exists trg_complaints_updated_at on public.complaints;
create trigger trg_complaints_updated_at before update on public.complaints for each row execute function public.set_updated_at();

-- Auto-create profile and role sub-profile on auth.users signup (never allow client-supplied 'admin' role)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text;
  safe_role text;
  user_name text;
begin
  requested_role := coalesce(new.raw_user_meta_data->>'role', 'customer');
  if requested_role = 'professional' then
    safe_role := 'professional';
  else
    safe_role := 'customer';
  end if;

  user_name := coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1));

  insert into public.profiles (id, role, full_name, email, phone)
  values (new.id, safe_role, user_name, new.email, new.raw_user_meta_data->>'phone')
  on conflict (id) do nothing;

  if safe_role = 'customer' then
    insert into public.customer_profiles (id) values (new.id) on conflict (id) do nothing;
  elsif safe_role = 'professional' then
    insert into public.professional_profiles (id, service_city, headline)
    values (
      new.id,
      nullif(trim(new.raw_user_meta_data->>'service_city'), ''),
      nullif(trim(new.raw_user_meta_data->>'headline'), '')
    )
    on conflict (id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Seed core service catalog (platform configuration, not fake users/bookings)
insert into public.services (slug, name, category, description, base_price, emergency_surcharge_pct, estimated_duration_mins, icon_key)
values
  ('electrical', 'Electrical Work', 'Electrical', 'Wiring repair, MCB panel diagnostics, switchboard installation, fan and lighting fixes.', 400, 45, 60, 'zap'),
  ('plumbing', 'Plumbing', 'Plumbing', 'Pipe leak repairs, faucet replacements, drainage clearing, sink traps, and geyser connections.', 350, 50, 60, 'droplets'),
  ('cleaning', 'Home Cleaning', 'Cleaning', 'Deep kitchen and bathroom sanitization, sofa shampooing, floor scrubbing, and full-home cleaning.', 450, 25, 120, 'sparkles'),
  ('painting', 'Painting', 'Painting', 'Interior and exterior wall painting, dampness waterproofing, putty touch-ups, and texture finishes.', 650, 20, 180, 'paintbrush'),
  ('carpentry', 'Carpentry', 'Carpentry', 'Door alignment, hinge & lock repair, wardrobe assembly, custom shelving, and furniture fixes.', 450, 35, 90, 'hammer'),
  ('appliance-repair', 'Appliance Repair', 'Appliance Repair', 'AC servicing and gas top-up, refrigerator cooling issues, washing machine and microwave repair.', 550, 45, 75, 'wrench')
on conflict (slug) do nothing;
-- >>> END supabase/migrations/001_schema.sql <<<

-- >>> BEGIN supabase/migrations/002_rls_policies.sql <<<
-- SmartServe Row Level Security & Authorization Triggers

create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false);
$$;

-- Prevent users from changing their own role or active status
create or replace function public.guard_profile_updates()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_setting('role', true) = 'service_role' or public.is_admin() then
    return new;
  end if;

  if new.role is distinct from old.role then
    raise exception 'Unauthorized: users cannot change their own role.';
  end if;
  if new.is_active is distinct from old.is_active then
    raise exception 'Unauthorized: only administrators can activate or deactivate accounts.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_profile_updates on public.profiles;
create trigger trg_guard_profile_updates
  before update on public.profiles
  for each row execute function public.guard_profile_updates();

-- Prevent professionals from self-verifying or falsifying rating/job stats
create or replace function public.guard_professional_updates()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_setting('role', true) = 'service_role' or public.is_admin() or pg_trigger_depth() > 0 then
    return new;
  end if;

  if new.verification_status is distinct from old.verification_status then
    if not (old.verification_status in ('pending', 'rejected') and new.verification_status = 'under_review') then
      raise exception 'Unauthorized: only administrators can approve or reject verification.';
    end if;
  end if;

  if new.verification_notes is distinct from old.verification_notes then
    raise exception 'Unauthorized: only administrators can update verification notes.';
  end if;

  if new.avg_rating is distinct from old.avg_rating
     or new.total_reviews is distinct from old.total_reviews
     or new.completed_jobs is distinct from old.completed_jobs then
    raise exception 'Unauthorized: performance metrics are system-managed.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_professional_updates on public.professional_profiles;
create trigger trg_guard_professional_updates
  before update on public.professional_profiles
  for each row execute function public.guard_professional_updates();

-- Enforce valid booking state transitions and role authorization
create or replace function public.guard_booking_updates()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  actor_id uuid := auth.uid();
  actor_role text := public.current_user_role();
  pro_verified boolean := false;
begin
  if current_setting('role', true) = 'service_role' or actor_role = 'admin' then
    if new.status = 'Completed' and old.status is distinct from 'Completed' then
      new.completed_at := now();
      new.location_sharing_active := false;
      update public.professional_profiles
      set completed_jobs = completed_jobs + 1
      where id = new.professional_id;
    end if;
    return new;
  end if;

  if new.status is distinct from old.status then
    -- Customer cancellation only
    if actor_id = old.customer_id then
      if new.status <> 'Cancelled' or old.status not in ('Pending', 'Accepted', 'On the Way', 'Arrived') then
        raise exception 'Invalid customer status transition from % to %', old.status, new.status;
      end if;
      new.location_sharing_active := false;
    -- Assigned verified professional transitions
    elsif actor_id = old.professional_id then
      select (verification_status = 'verified') into pro_verified
      from public.professional_profiles where id = actor_id;

      if not coalesce(pro_verified, false) then
        raise exception 'Only verified professionals can manage booking statuses.';
      end if;

      if not (
        (old.status = 'Pending' and new.status in ('Accepted', 'Rejected')) or
        (old.status = 'Accepted' and new.status = 'On the Way') or
        (old.status = 'On the Way' and new.status = 'Arrived') or
        (old.status = 'Arrived' and new.status = 'In Progress') or
        (old.status = 'In Progress' and new.status = 'Completed')
      ) then
        raise exception 'Invalid booking transition from % to %', old.status, new.status;
      end if;

      if new.status = 'Accepted' then
        new.accepted_at := now();
      elsif new.status = 'Completed' then
        new.completed_at := now();
        new.location_sharing_active := false;
        update public.professional_profiles
        set completed_jobs = completed_jobs + 1
        where id = new.professional_id;
      end if;
    else
      raise exception 'Unauthorized booking status change.';
    end if;

    insert into public.booking_status_history (booking_id, from_status, to_status, changed_by)
    values (new.id, old.status, new.status, actor_id);
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_booking_updates on public.bookings;
create trigger trg_guard_booking_updates
  before update on public.bookings
  for each row execute function public.guard_booking_updates();

-- Log initial Pending status
create or replace function public.log_booking_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.booking_status_history (booking_id, from_status, to_status, changed_by, note)
  values (new.id, null, new.status, new.customer_id, 'Booking created');
  return new;
end;
$$;

drop trigger if exists trg_log_booking_insert on public.bookings;
create trigger trg_log_booking_insert
  after insert on public.bookings
  for each row execute function public.log_booking_insert();

-- Recalculate professional rating when reviews are inserted/updated
create or replace function public.recalculate_pro_rating()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.professional_profiles
  set
    avg_rating = coalesce((select round(avg(rating)::numeric, 2) from public.reviews where professional_id = new.professional_id and is_visible = true), 0),
    total_reviews = (select count(*) from public.reviews where professional_id = new.professional_id and is_visible = true)
  where id = new.professional_id;
  return new;
end;
$$;

drop trigger if exists trg_recalculate_pro_rating on public.reviews;
create trigger trg_recalculate_pro_rating
  after insert or update on public.reviews
  for each row execute function public.recalculate_pro_rating();

-- Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.customer_profiles enable row level security;
alter table public.professional_profiles enable row level security;
alter table public.services enable row level security;
alter table public.professional_services enable row level security;
alter table public.professional_availability enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_images enable row level security;
alter table public.booking_status_history enable row level security;
alter table public.professional_locations enable row level security;
alter table public.reviews enable row level security;
alter table public.complaints enable row level security;
alter table public.notifications enable row level security;
alter table public.booking_messages enable row level security;

-- PROFILES POLICIES
drop policy if exists "profiles_select_own_or_admin_or_verified_pro" on public.profiles;
create policy "profiles_select_own_or_admin_or_verified_pro" on public.profiles
for select using (
  auth.uid() = id
  or public.is_admin()
  or exists (
    select 1 from public.professional_profiles pp
    where pp.id = profiles.id and pp.verification_status = 'verified'
  )
  or exists (
    select 1 from public.bookings b
    where (b.customer_id = auth.uid() and b.professional_id = profiles.id)
       or (b.professional_id = auth.uid() and b.customer_id = profiles.id)
  )
);

drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin" on public.profiles
for update using (auth.uid() = id or public.is_admin());

-- CUSTOMER PROFILES
drop policy if exists "customer_profiles_own_or_admin" on public.customer_profiles;
create policy "customer_profiles_own_or_admin" on public.customer_profiles
for all using (auth.uid() = id or public.is_admin())
with check (auth.uid() = id or public.is_admin());

-- PROFESSIONAL PROFILES
drop policy if exists "professional_profiles_select" on public.professional_profiles;
create policy "professional_profiles_select" on public.professional_profiles
for select using (
  verification_status = 'verified'
  or auth.uid() = id
  or public.is_admin()
);

drop policy if exists "professional_profiles_update" on public.professional_profiles;
create policy "professional_profiles_update" on public.professional_profiles
for update using (auth.uid() = id or public.is_admin());

-- SERVICES (publicly readable active services; admin full control)
drop policy if exists "services_public_read" on public.services;
create policy "services_public_read" on public.services
for select using (is_active = true or public.is_admin());

drop policy if exists "services_admin_write" on public.services;
create policy "services_admin_write" on public.services
for all using (public.is_admin()) with check (public.is_admin());

-- PROFESSIONAL SERVICES
drop policy if exists "pro_services_read" on public.professional_services;
create policy "pro_services_read" on public.professional_services
for select using (
  auth.uid() = professional_id
  or public.is_admin()
  or exists (select 1 from public.professional_profiles pp where pp.id = professional_id and pp.verification_status = 'verified')
);

drop policy if exists "pro_services_write_own" on public.professional_services;
create policy "pro_services_write_own" on public.professional_services
for all using (auth.uid() = professional_id or public.is_admin())
with check (auth.uid() = professional_id or public.is_admin());

-- PROFESSIONAL AVAILABILITY
drop policy if exists "pro_availability_read" on public.professional_availability;
create policy "pro_availability_read" on public.professional_availability
for select using (
  auth.uid() = professional_id
  or public.is_admin()
  or exists (select 1 from public.professional_profiles pp where pp.id = professional_id and pp.verification_status = 'verified')
);

drop policy if exists "pro_availability_write" on public.professional_availability;
create policy "pro_availability_write" on public.professional_availability
for all using (auth.uid() = professional_id or public.is_admin())
with check (auth.uid() = professional_id or public.is_admin());

-- BOOKINGS
drop policy if exists "bookings_select_participants_or_admin" on public.bookings;
create policy "bookings_select_participants_or_admin" on public.bookings
for select using (
  auth.uid() = customer_id
  or auth.uid() = professional_id
  or public.is_admin()
);

drop policy if exists "bookings_insert_customer" on public.bookings;
create policy "bookings_insert_customer" on public.bookings
for insert with check (
  auth.uid() = customer_id
  and public.current_user_role() = 'customer'
);

drop policy if exists "bookings_update_participants_or_admin" on public.bookings;
create policy "bookings_update_participants_or_admin" on public.bookings
for update using (
  auth.uid() = customer_id
  or auth.uid() = professional_id
  or public.is_admin()
);

-- BOOKING IMAGES
drop policy if exists "booking_images_select" on public.booking_images;
create policy "booking_images_select" on public.booking_images
for select using (
  exists (
    select 1 from public.bookings b
    where b.id = booking_id
      and (b.customer_id = auth.uid() or b.professional_id = auth.uid() or public.is_admin())
  )
);

drop policy if exists "booking_images_insert" on public.booking_images;
create policy "booking_images_insert" on public.booking_images
for insert with check (
  auth.uid() = uploaded_by
  and exists (
    select 1 from public.bookings b
    where b.id = booking_id and b.customer_id = auth.uid()
  )
);

-- BOOKING STATUS HISTORY
drop policy if exists "booking_history_select" on public.booking_status_history;
create policy "booking_history_select" on public.booking_status_history
for select using (
  exists (
    select 1 from public.bookings b
    where b.id = booking_id
      and (b.customer_id = auth.uid() or b.professional_id = auth.uid() or public.is_admin())
  )
);

-- PROFESSIONAL LOCATIONS (strictly assigned customer, assigned pro, or admin)
drop policy if exists "pro_locations_select" on public.professional_locations;
create policy "pro_locations_select" on public.professional_locations
for select using (
  auth.uid() = professional_id
  or public.is_admin()
  or exists (
    select 1 from public.bookings b
    where b.id = booking_id and b.customer_id = auth.uid()
      and b.status in ('Accepted', 'On the Way', 'Arrived', 'In Progress')
  )
);

drop policy if exists "pro_locations_upsert_pro" on public.professional_locations;
create policy "pro_locations_upsert_pro" on public.professional_locations
for all using (
  auth.uid() = professional_id
  and exists (
    select 1 from public.bookings b
    where b.id = booking_id and b.professional_id = auth.uid()
      and b.status in ('Accepted', 'On the Way', 'Arrived', 'In Progress')
  )
)
with check (
  auth.uid() = professional_id
  and exists (
    select 1 from public.bookings b
    where b.id = booking_id and b.professional_id = auth.uid()
      and b.status in ('Accepted', 'On the Way', 'Arrived', 'In Progress')
  )
);

-- REVIEWS
drop policy if exists "reviews_select_visible" on public.reviews;
create policy "reviews_select_visible" on public.reviews
for select using (is_visible = true or auth.uid() = customer_id or public.is_admin());

drop policy if exists "reviews_insert_completed_customer" on public.reviews;
create policy "reviews_insert_completed_customer" on public.reviews
for insert with check (
  auth.uid() = customer_id
  and exists (
    select 1 from public.bookings b
    where b.id = booking_id
      and b.customer_id = auth.uid()
      and b.professional_id = professional_id
      and b.status = 'Completed'
  )
);

drop policy if exists "reviews_admin_update" on public.reviews;
create policy "reviews_admin_update" on public.reviews
for update using (public.is_admin());

-- COMPLAINTS
drop policy if exists "complaints_select" on public.complaints;
create policy "complaints_select" on public.complaints
for select using (auth.uid() = filed_by or auth.uid() = against_user_id or public.is_admin());

drop policy if exists "complaints_insert" on public.complaints;
create policy "complaints_insert" on public.complaints
for insert with check (auth.uid() = filed_by);

drop policy if exists "complaints_admin_update" on public.complaints;
create policy "complaints_admin_update" on public.complaints
for update using (public.is_admin());

-- NOTIFICATIONS
drop policy if exists "notifications_own" on public.notifications;
create policy "notifications_own" on public.notifications
for select using (auth.uid() = user_id or public.is_admin());

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own" on public.notifications
for update using (auth.uid() = user_id or public.is_admin());

drop policy if exists "notifications_insert_authenticated" on public.notifications;
create policy "notifications_insert_authenticated" on public.notifications
for insert with check (auth.uid() is not null);

-- BOOKING MESSAGES
drop policy if exists "booking_messages_select" on public.booking_messages;
create policy "booking_messages_select" on public.booking_messages
for select using (
  exists (
    select 1 from public.bookings b
    where b.id = booking_id
      and (b.customer_id = auth.uid() or b.professional_id = auth.uid() or public.is_admin())
  )
);

drop policy if exists "booking_messages_insert" on public.booking_messages;
create policy "booking_messages_insert" on public.booking_messages
for insert with check (
  auth.uid() = sender_id
  and exists (
    select 1 from public.bookings b
    where b.id = booking_id
      and (b.customer_id = auth.uid() or b.professional_id = auth.uid())
  )
);
-- >>> END supabase/migrations/002_rls_policies.sql <<<

-- >>> BEGIN supabase/migrations/003_storage_and_realtime.sql <<<
-- SmartServe Storage Buckets & Realtime Publication

-- 1. Create private buckets for problem images and professional verification documents
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('booking-images', 'booking-images', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('verification-docs', 'verification-docs', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

-- 2. Storage RLS Policies for booking-images
-- Folder convention: <customer_id>/<booking_id>/<filename>
drop policy if exists "booking_images_upload_own" on storage.objects;
create policy "booking_images_upload_own" on storage.objects
for insert to authenticated
with check (
  bucket_id = 'booking-images'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "booking_images_read_participants" on storage.objects;
create policy "booking_images_read_participants" on storage.objects
for select to authenticated
using (
  bucket_id = 'booking-images'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.is_admin()
    or exists (
      select 1 from public.bookings b
      where b.id::text = (storage.foldername(name))[2]
        and b.professional_id = auth.uid()
    )
  )
);

drop policy if exists "booking_images_update_own" on storage.objects;
create policy "booking_images_update_own" on storage.objects
for update to authenticated
using (
  bucket_id = 'booking-images'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "booking_images_delete_own" on storage.objects;
create policy "booking_images_delete_own" on storage.objects
for delete to authenticated
using (
  bucket_id = 'booking-images'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- 3. Storage RLS Policies for verification-docs (private to professional & admin only)
-- Folder convention: <professional_id>/<filename>
drop policy if exists "verification_docs_upload_own" on storage.objects;
create policy "verification_docs_upload_own" on storage.objects
for insert to authenticated
with check (
  bucket_id = 'verification-docs'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "verification_docs_read_own_or_admin" on storage.objects;
create policy "verification_docs_read_own_or_admin" on storage.objects
for select to authenticated
using (
  bucket_id = 'verification-docs'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.is_admin()
  )
);

drop policy if exists "verification_docs_update_own" on storage.objects;
create policy "verification_docs_update_own" on storage.objects
for update to authenticated
using (
  bucket_id = 'verification-docs'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "verification_docs_delete_own" on storage.objects;
create policy "verification_docs_delete_own" on storage.objects
for delete to authenticated
using (
  bucket_id = 'verification-docs'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- 4. Enable Realtime for bookings, locations, notifications, and messages
alter table public.bookings replica identity full;
alter table public.professional_locations replica identity full;
alter table public.notifications replica identity full;
alter table public.booking_messages replica identity full;

do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'bookings') then
    alter publication supabase_realtime add table public.bookings;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'professional_locations') then
    alter publication supabase_realtime add table public.professional_locations;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'notifications') then
    alter publication supabase_realtime add table public.notifications;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'booking_messages') then
    alter publication supabase_realtime add table public.booking_messages;
  end if;
end $$;
-- >>> END supabase/migrations/003_storage_and_realtime.sql <<<

-- >>> BEGIN supabase/migrations/004_profile_recovery.sql <<<
-- SmartServe Auth User Profile Recovery & Safe Backfill
-- Safely recovers any existing auth.users rows that lack public.profiles or role sub-profiles.
-- Never deletes users or allows self-escalation to 'admin'.

-- 1. Self-healing RPC callable by any signed-in user if their profile row is missing
create or replace function public.ensure_user_profile()
returns public.profiles
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  uid uuid := auth.uid();
  auth_rec record;
  existing_prof public.profiles;
  requested_role text;
  safe_role text;
  user_name text;
begin
  if uid is null then
    raise exception 'Authentication required to recover profile.';
  end if;

  select * into auth_rec from auth.users where id = uid;
  if not found then
    raise exception 'Authenticated user record not found.';
  end if;

  select * into existing_prof from public.profiles where id = uid;

  if not found then
    requested_role := coalesce(auth_rec.raw_user_meta_data->>'role', 'customer');
    if requested_role = 'professional' then
      safe_role := 'professional';
    else
      safe_role := 'customer';
    end if;

    user_name := coalesce(
      nullif(trim(auth_rec.raw_user_meta_data->>'full_name'), ''),
      split_part(coalesce(auth_rec.email, 'user@smartserve.local'), '@', 1)
    );

    insert into public.profiles (id, role, full_name, email, phone)
    values (
      uid,
      safe_role,
      user_name,
      coalesce(auth_rec.email, uid::text || '@recovered.local'),
      nullif(trim(auth_rec.raw_user_meta_data->>'phone'), '')
    )
    on conflict (id) do nothing;

    select * into existing_prof from public.profiles where id = uid;
  end if;

  if existing_prof.role = 'customer' then
    insert into public.customer_profiles (id)
    values (uid)
    on conflict (id) do nothing;
  elsif existing_prof.role = 'professional' then
    insert into public.professional_profiles (id, service_city, headline)
    values (
      uid,
      nullif(trim(auth_rec.raw_user_meta_data->>'service_city'), ''),
      nullif(trim(auth_rec.raw_user_meta_data->>'headline'), '')
    )
    on conflict (id) do nothing;
  end if;

  return existing_prof;
end;
$$;

revoke all on function public.ensure_user_profile() from public;
grant execute on function public.ensure_user_profile() to authenticated;

-- 2. One-time safe backfill for any pre-existing auth.users missing profile rows
insert into public.profiles (id, role, full_name, email, phone)
select
  u.id,
  case when coalesce(u.raw_user_meta_data->>'role', 'customer') = 'professional' then 'professional' else 'customer' end,
  coalesce(nullif(trim(u.raw_user_meta_data->>'full_name'), ''), split_part(coalesce(u.email, 'user'), '@', 1)),
  coalesce(u.email, u.id::text || '@recovered.local'),
  nullif(trim(u.raw_user_meta_data->>'phone'), '')
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id)
on conflict (id) do nothing;

-- Backfill missing customer_profiles
insert into public.customer_profiles (id)
select p.id
from public.profiles p
where p.role = 'customer'
  and not exists (select 1 from public.customer_profiles cp where cp.id = p.id)
on conflict (id) do nothing;

-- Backfill missing professional_profiles
insert into public.professional_profiles (id, service_city, headline)
select
  p.id,
  nullif(trim(u.raw_user_meta_data->>'service_city'), ''),
  nullif(trim(u.raw_user_meta_data->>'headline'), '')
from public.profiles p
left join auth.users u on u.id = p.id
where p.role = 'professional'
  and not exists (select 1 from public.professional_profiles pp where pp.id = p.id)
on conflict (id) do nothing;
-- >>> END supabase/migrations/004_profile_recovery.sql <<<

-- >>> BEGIN supabase/migrations/005_location_grants_and_areas.sql <<<
-- SmartServe Location Fields, Professional Service Areas, Profile Avatars, and Schema Grants
-- Safe, idempotent migration (does not drop tables or delete users).

-- 1. Structured location fields on customer_profiles
alter table public.customer_profiles
  add column if not exists locality text,
  add column if not exists state text,
  add column if not exists postal_code text;

-- 2. Business address and service coverage areas on professional_profiles
alter table public.professional_profiles
  add column if not exists business_address text,
  add column if not exists service_locality text,
  add column if not exists service_state text,
  add column if not exists postal_code text,
  add column if not exists service_areas text[] not null default '{}';

-- 3. Structured customer service location fields on bookings
alter table public.bookings
  add column if not exists address_line text,
  add column if not exists locality text,
  add column if not exists city text,
  add column if not exists state text,
  add column if not exists postal_code text;

-- 4. Dedicated Professional Service Areas table (city, locality, radius, and services covered)
create table if not exists public.professional_service_areas (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.professional_profiles(id) on delete cascade,
  city text not null,
  locality text not null,
  radius_km numeric(5,2) not null default 15.0,
  service_ids uuid[] not null default '{}',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (professional_id, city, locality)
);

create index if not exists idx_pro_service_areas_pro on public.professional_service_areas(professional_id);
create index if not exists idx_pro_service_areas_loc on public.professional_service_areas(lower(city), lower(locality));

alter table public.professional_service_areas enable row level security;

drop policy if exists "pro_service_areas_read" on public.professional_service_areas;
create policy "pro_service_areas_read" on public.professional_service_areas
for select using (
  auth.uid() = professional_id
  or public.is_admin()
  or exists (
    select 1 from public.professional_profiles pp
    where pp.id = professional_id and pp.verification_status = 'verified'
  )
);

drop policy if exists "pro_service_areas_write_own" on public.professional_service_areas;
create policy "pro_service_areas_write_own" on public.professional_service_areas
for all using (auth.uid() = professional_id or public.is_admin())
with check (auth.uid() = professional_id or public.is_admin());

-- 5. Profile Avatars storage bucket (public read for verified profile display, authenticated owner write)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('profile-avatars', 'profile-avatars', true, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "profile_avatars_public_read" on storage.objects;
create policy "profile_avatars_public_read" on storage.objects
for select using (bucket_id = 'profile-avatars');

drop policy if exists "profile_avatars_upload_own" on storage.objects;
create policy "profile_avatars_upload_own" on storage.objects
for insert to authenticated
with check (
  bucket_id = 'profile-avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "profile_avatars_update_own" on storage.objects;
create policy "profile_avatars_update_own" on storage.objects
for update to authenticated
using (
  bucket_id = 'profile-avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "profile_avatars_delete_own" on storage.objects;
create policy "profile_avatars_delete_own" on storage.objects
for delete to authenticated
using (
  bucket_id = 'profile-avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- 6. Update handle_new_user() and ensure_user_profile() to persist professional onboarding metadata safely
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text;
  safe_role text;
  user_name text;
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  areas_arr text[] := '{}';
  skills_arr text[] := '{}';
begin
  requested_role := coalesce(meta->>'role', 'customer');
  if requested_role = 'professional' then
    safe_role := 'professional';
  else
    safe_role := 'customer';
  end if;

  user_name := coalesce(nullif(trim(meta->>'full_name'), ''), split_part(new.email, '@', 1));

  insert into public.profiles (id, role, full_name, email, phone)
  values (new.id, safe_role, user_name, new.email, nullif(trim(meta->>'phone'), ''))
  on conflict (id) do nothing;

  if safe_role = 'customer' then
    insert into public.customer_profiles (id) values (new.id) on conflict (id) do nothing;
  elsif safe_role = 'professional' then
    if jsonb_typeof(meta->'service_areas') = 'array' then
      select coalesce(array_agg(value), '{}') into areas_arr from jsonb_array_elements_text(meta->'service_areas');
    end if;
    if jsonb_typeof(meta->'skills') = 'array' then
      select coalesce(array_agg(value), '{}') into skills_arr from jsonb_array_elements_text(meta->'skills');
    end if;

    insert into public.professional_profiles (
      id, headline, business_address, service_city, service_locality, service_state, postal_code,
      service_radius_km, experience_years, base_visit_fee, skills, service_areas
    )
    values (
      new.id,
      nullif(trim(meta->>'headline'), ''),
      nullif(trim(meta->>'business_address'), ''),
      nullif(trim(meta->>'service_city'), ''),
      nullif(trim(meta->>'service_locality'), ''),
      nullif(trim(meta->>'service_state'), ''),
      nullif(trim(meta->>'postal_code'), ''),
      coalesce(nullif(meta->>'service_radius_km', '')::numeric, 15.0),
      coalesce(nullif(meta->>'experience_years', '')::integer, 0),
      coalesce(nullif(meta->>'base_visit_fee', '')::numeric, 350.00),
      skills_arr,
      areas_arr
    )
    on conflict (id) do nothing;

    if nullif(trim(meta->>'service_city'), '') is not null and nullif(trim(meta->>'service_locality'), '') is not null then
      insert into public.professional_service_areas (professional_id, city, locality, radius_km)
      values (
        new.id,
        trim(meta->>'service_city'),
        trim(meta->>'service_locality'),
        coalesce(nullif(meta->>'service_radius_km', '')::numeric, 15.0)
      )
      on conflict (professional_id, city, locality) do nothing;
    end if;
  end if;

  return new;
end;
$$;

-- 7. Essential PostgreSQL Role Grants (RLS still enforces row-level access on all tables!)
grant usage on schema public to anon, authenticated;

-- Restrictive anon grants: public service catalog & verified directory metadata only (never user emails/phones/bookings/complaints)
revoke all on all tables in schema public from anon;
grant select on public.services,
  public.professional_profiles,
  public.professional_services,
  public.professional_availability,
  public.professional_service_areas,
  public.reviews
to anon;

-- Authenticated role gets table access governed strictly by Row Level Security policies and triggers
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
-- >>> END supabase/migrations/005_location_grants_and_areas.sql <<<

-- >>> VERIFICATION CHECK <<<
select
  (select count(*) from public.services) as seeded_services,
  (select count(*) from public.profiles) as profiles_count,
  (select count(*) from storage.buckets where id in ('booking-images', 'verification-docs', 'profile-avatars')) as storage_buckets;
