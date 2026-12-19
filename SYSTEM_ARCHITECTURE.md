# SmartServe System Architecture

## Layered Architecture

1. **Presentation & 3D Storytelling Layer**
   - Warm ivory/cream/peach/olive/terracotta design system (`tailwind.config.js`, `src/index.css`).
   - Three.js (`HeroHomeScene`, `ServiceVignetteScene`, `HowItWorksScene`, `ProToolkitScene`) wrapped in `ThreeCanvasWrapper` with WebGL detection and `prefers-reduced-motion` support.
   - GSAP ScrollTrigger for scroll-linked landing page reveals; Framer Motion for page transitions.

2. **Application & Routing Layer**
   - `AuthContext` manages Supabase Auth sessions and loads role-specific profiles (`customer`, `professional`, `admin`).
   - `ProtectedRoute` enforces role-separated portals across Customer (`/customer/*`), Professional (`/pro/*`), and Administrator (`/admin/*`).
   - `src/services/smartserveApi.js` isolates all Supabase PostgreSQL, Storage, and Realtime queries.

3. **Intelligence Layer (AI Recommendation Engine)**
   - Implemented in `src/lib/recommendation.js` (`rankProfessionals`).
   - Filters out unverified professionals, non-matching services, and offline professionals in emergency mode.
   - Computes a normalized 0–100 score:
     - **Normal**: `0.25*Rating + 0.20*Distance + 0.20*Availability + 0.20*Skills + 0.15*Performance`
     - **Emergency**: `0.15*Rating + 0.40*Distance + 0.25*Availability + 0.10*Skills + 0.10*Performance`
   - Uses Haversine distance (`haversineDistanceKm`) when coordinates are present and safe neutral defaults (50) when coordinates are missing.

4. **Data, Security & Realtime Layer (Supabase)**
   - PostgreSQL RLS ensures customers only read/create their own bookings, professionals only view/update assigned bookings when verified, and only admins approve verifications.
   - Database triggers prevent client-side role elevation (`admin` cannot be chosen on signup) and enforce valid booking status transitions.
