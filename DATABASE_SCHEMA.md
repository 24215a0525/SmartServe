# SmartServe Database Schema

All schema migrations live in `supabase/migrations/` (and are combined in order inside `supabase/FULL_SETUP_ORDERED.sql`):

1. `001_schema.sql` — Tables, constraints, foreign keys, indexes, `handle_new_user` signup trigger, and initial `services` catalog.
2. `002_rls_policies.sql` — Role-check functions, privilege-escalation protection triggers, valid booking state-transition trigger, automatic review rating recalculation trigger, and Row Level Security policies.
3. `003_storage_and_realtime.sql` — Private storage buckets (`booking-images`, `verification-docs`), storage RLS policies (including insert/select/update/delete), `REPLICA IDENTITY FULL`, and `supabase_realtime` publications.
4. `004_profile_recovery.sql` — `public.ensure_user_profile()` self-healing RPC function and non-destructive backfill for existing `auth.users` missing `profiles`, `customer_profiles`, or `professional_profiles`.

## Core Tables

| Table | Purpose |
|---|---|
| `profiles` | Base user identity (`id`, `role`, `full_name`, `email`, `phone`, `is_active`) linked to `auth.users` |
| `customer_profiles` | Customer default address, city, saved GPS coordinates |
| `professional_profiles` | Specialty headline, experience, skills, service radius, availability toggle, verification status/docs, aggregate rating |
| `services` | Platform service categories, base prices, emergency surcharge percentages |
| `professional_services` | Junction table linking professionals to offered services with custom visit rates |
| `professional_availability` | Weekly working hours (`day_of_week`, `start_time`, `end_time`) |
| `bookings` | Normal & emergency service requests, status lifecycle, OTP, pricing, and AI match metadata |
| `booking_images` | Private Storage references for camera/uploaded problem photos |
| `booking_status_history` | Immutable audit log of booking status transitions |
| `professional_locations` | Permission-based live GPS coordinates per active booking |
| `reviews` | Customer ratings (1–5) restricted to completed bookings |
| `complaints` | Customer/user issue tickets with admin resolution notes |
| `notifications` | Role-targeted real-time notifications |
| `booking_messages` | In-booking coordination chat between assigned customer and professional |
