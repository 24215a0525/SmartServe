# SmartServe Feature Checklist

## Implemented in Codebase (Tested Locally via Vitest, Vite Build & Browser Check)
- [x] Warm cream/ivory/peach/olive/terracotta design system (`tailwind.config.js`, `src/index.css`)
- [x] Three.js + React Three Fiber + Drei 3D scenes (`HeroHomeScene`, `ServiceVignetteScene`, `HowItWorksScene`, `ProToolkitScene`) with WebGL & `prefers-reduced-motion` fallbacks
- [x] GSAP ScrollTrigger & Framer Motion transitions
- [x] Public Website: Home, Services, How It Works, About, Become a Pro, Contact
- [x] Auth UI & Role Guards: Customer Login/Register, Pro Login/Register, Admin Login (no public admin signup), Forgot/Reset Password, `ProtectedRoute`
- [x] Customer Portal Routes:
  - Dashboard (`/customer/dashboard`)
  - Browse & Search Services (`/customer/services`)
  - Search & Filter Professionals (`/customer/professionals` — search by service/pro/skill, filter by category, city, distance, rating, availability, price range, sort by AI score/rating/distance/price)
  - Professional Details (`/customer/professionals/:id`)
  - AI Recommendations Explorer (`/customer/recommendations`)
  - Create Booking Wizard (`/customer/book` — Normal & Emergency, camera capture, file upload, location, AI match)
  - My Bookings (`/customer/bookings`), Booking Details (`/customer/bookings/:id`), Booking History (`/customer/history`)
  - Live Tracking (`/customer/tracking` & `/customer/tracking/:id` with Leaflet + OpenStreetMap + Realtime)
  - Reviews (`/customer/reviews`), Complaints (`/customer/complaints`), Notifications (`/customer/notifications`), Profile (`/customer/profile`), Settings (`/customer/settings`)
- [x] Professional Portal Routes:
  - Dashboard (`/pro/dashboard`), Go Online toggle, Verification upload (`/pro/verification` -> `under_review`)
  - Services, Skills & Custom Pricing (`/pro/services`), Availability Calendar (`/pro/availability`)
  - Booking Requests & Active Jobs (`/pro/bookings` with Requests / Accepted / Active Services / Completed / Closed filters)
  - Booking Details (`/pro/bookings/:id` with customer problem photos, Accept/Reject, OTP verification start, real `watchPosition` GPS sharing & clean stop-sharing)
  - Earnings (`/pro/earnings`), Reviews (`/pro/reviews`), Notifications (`/pro/notifications`), Profile (`/pro/profile`), Settings (`/pro/settings`)
- [x] Administrator Portal Routes:
  - Dashboard (`/admin/dashboard`), Verification Queue (`/admin/verifications` with signed document links & Approve/Reject)
  - User & Pro Account Management (`/admin/users`), Service Category CRUD (Add, Edit, Enable/Disable, Delete) (`/admin/services`)
  - Booking Management & Status Override (`/admin/bookings`), Emergency Queue (`/admin/emergency`)
  - Complaint Management (`/admin/complaints`), Review Moderation (`/admin/reviews`), Reports (`/admin/reports`), Settings (`/admin/settings`)
- [x] Supabase SQL Schema, RLS Policies, Triggers & Storage Buckets (`supabase/migrations/001_schema.sql`, `002_rls_policies.sql`, `003_storage_and_realtime.sql`)
- [x] Unit Tests (`npm test` — AI recommendation scoring & booking state/pricing rules)

## Pending External Configuration (Requires User's Live Supabase Project & Device Hardware)
- [ ] Populate `.env` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
- [ ] Execute SQL migrations `001`–`003` in Supabase Dashboard SQL Editor
- [ ] Promote at least one admin user via SQL (`update public.profiles set role = 'admin' where email = '...'`)
- [ ] Live end-to-end verification across Customer, Professional, and Admin sessions, camera capture upload, and live browser GPS tracking
