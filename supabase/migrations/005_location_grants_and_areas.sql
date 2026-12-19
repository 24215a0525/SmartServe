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
