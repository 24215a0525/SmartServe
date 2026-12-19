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
