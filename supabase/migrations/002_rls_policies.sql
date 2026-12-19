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
