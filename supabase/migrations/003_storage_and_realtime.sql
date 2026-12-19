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
