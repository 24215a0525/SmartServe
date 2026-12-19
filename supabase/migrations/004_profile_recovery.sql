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
