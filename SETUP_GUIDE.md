# SmartServe Supabase Setup Guide

## 1. Prerequisites
- Node.js 18+ and npm
- A Supabase project ([https://supabase.com](https://supabase.com))

## 2. Configure `.env` (Frontend Public Keys Only)
Ensure `.env` exists in the project root with your Supabase project URL and **anon** public key:
```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```
> **Security Rule:** Never place your `service_role` or `secret` key inside `.env` or any frontend file.

## 3. Execute the Database Setup in Supabase SQL Editor

You have two options—both are safe, non-destructive (`CREATE TABLE IF NOT EXISTS`, `ON CONFLICT DO NOTHING`, `DROP POLICY IF EXISTS`), and will **not** drop existing tables or delete `auth.users` accounts:

### Option A (Recommended): Run the Single Ordered Setup Script
1. Open your Supabase Dashboard → **SQL Editor** (left sidebar) → **New query**.
2. Open [supabase/FULL_SETUP_ORDERED.sql](./supabase/FULL_SETUP_ORDERED.sql) from this repository and copy its entire contents.
3. Paste into the SQL Editor and click **Run** (or press `Ctrl + Enter`).
4. Confirm the final query result returns:
   - `seeded_services`: `6` (or higher)
   - `storage_buckets`: `2` (`booking-images` and `verification-docs`)

### Option B: Run Individual Migrations in Exact Order
Execute each file in **SQL Editor → New query** in this strict sequence:
1. `supabase/migrations/001_schema.sql`
2. `supabase/migrations/002_rls_policies.sql`
3. `supabase/migrations/003_storage_and_realtime.sql`
4. `supabase/migrations/004_profile_recovery.sql`

## 4. Recover Existing Auth Users (Automatic + Manual)
- `004_profile_recovery.sql` automatically backfills any existing `auth.users` rows that are missing `public.profiles`, `public.customer_profiles`, or `public.professional_profiles`.
- On subsequent logins, `AuthContext.jsx` also calls `supabase.rpc('ensure_user_profile')` automatically if a signed-in user is missing a profile row.

## 5. Provision an Administrator Account
Public admin signup is intentionally blocked for security. To promote your admin user:
1. Register a normal account at `/register` (or create one in **Supabase Dashboard → Authentication → Users**).
2. Run this in **SQL Editor**:
```sql
update public.profiles
set role = 'admin'
where email = 'your-admin-email@example.com';
```
3. Sign in at `/admin/login`.

## 6. Run & Verify Locally
```bash
npm install
npm test
npm run build
npm run dev
```
> **Note on Email Confirmation:** In Supabase **Authentication → Providers → Email**, if *Confirm email* is enabled, new users must click the verification link in their email before `signInWithPassword` succeeds (for local dev/demo testing, you can optionally disable *Confirm email* or manually confirm test users in **Authentication → Users**).
