# MASTER BUILD PROMPT — SMARTSERVE
## Premium Animated React + Supabase Home-Service Platform

Act as a senior full-stack engineer, software architect, UI/UX designer, Three.js creative developer, and application security engineer.

I am building my final-year B.Tech CSE major project:

**SmartServe — AI-Based Home Service Platform**

Your task is to build a complete, responsive, professional web application—not just a plan, landing-page mockup, or collection of screenshots.

## FIRST: READ THE PROJECT MATERIALS

1. Inspect all project documentation and review presentations available in this workspace.
2. Treat those documents as the source of truth for academic project requirements.
3. Use `02_VISUAL_DESIGN_AND_REFERENCE_PROMPT.md` and the attached `SmartServe_Visual_Reference.png` as the source of truth for the visual direction.
4. Resolve conflicts in this order:
   - Project documentation for required project functionality.
   - This master prompt for implementation, security, and technology decisions.
   - Visual reference and design prompt for appearance and animation.
5. Do not invent project features that are not required. Clearly label optional enhancements.

## 1. ACTUAL PROJECT CONCEPT

SmartServe connects customers who need household services with suitable local service professionals.

Example services:
- Electrical work
- Plumbing
- Carpentry
- Cleaning
- Painting
- Appliance repair

### Customer journey

A customer should be able to:
1. Register or log in.
2. Browse or search household services.
3. Select a service and describe the problem.
4. Take a photo using the device camera or upload an existing image.
5. Provide/select a service location.
6. Receive AI-based professional recommendations.
7. Compare suitable professionals and select one.
8. Book a normal or emergency service.
9. Track the assigned professional's actual GPS location when sharing is active.
10. Follow booking status updates.
11. Submit a rating and feedback after completion.

### Professional journey

Professionals can create and manage their profiles, skills, services, pricing, availability, verification documents, booking requests, active services, and permitted location sharing.

### Administrator journey

Administrators manage customers, professionals, professional verification, service categories, bookings, emergency requests, complaints, and platform reports.

There are three distinct role-based experiences:
- Customer
- Service Professional
- Administrator

## 2. VISUAL DESIGN — MATCH THE PROVIDED REFERENCE

The attached reference image is the intended visual direction. Reproduce its overall design language and composition, not its placeholder names, sample figures, or exact text.

The visual target:
- Warm cream/ivory canvas with peach and beige gradients.
- Sage and deep olive green for primary actions and navigation.
- Terracotta/orange for highlights and emergency actions.
- Large, confident dark typography.
- Rounded panels with soft, natural shadows.
- Editorial layouts with generous spacing.
- Realistic, carefully art-directed home/service imagery and tasteful 3D illustrations.
- Premium startup quality: warm, trustworthy, friendly, polished.
- Distinct page compositions rather than repeating one generic card grid.

Suggested palette:
- Warm ivory: `#FAF7F0`
- Soft cream: `#F3EBDD`
- Warm peach: `#F4C9A8`
- Muted terracotta: `#C8795B`
- Sage green: `#A8B5A0`
- Deep olive: `#39483C`
- Warm charcoal: `#33312E`

Use cream, peach, warm beige, and subtle sage gradients. Dark colours are for readable text and selected controls—not the main page background.

### Avoid
- Black futuristic/gaming visual style.
- Generic purple AI SaaS template.
- Default-looking admin dashboard kits.
- Excessive glassmorphism, random floating circles, and meaningless decoration.
- Repeating identical cards on every page.
- Fake testimonials, fake reviews, fake bookings, fake payments, fake locations, or fabricated analytics.
- Overcrowded layouts and animations that obstruct tasks.

## 3. THREE.JS IS A MAJOR PART OF THE ANIMATION EXPERIENCE

Do not interpret Three.js as a request to place one isolated 3D object in the homepage hero. It should contribute meaningfully to the site's visual storytelling across the public experience and selected product screens.

Use:
- Three.js through React Three Fiber and Drei for 3D scenes and interactive visual compositions.
- GSAP for carefully designed scroll-triggered sequences and timelines.
- Framer Motion for page transitions, component entrances, and interface interactions.
- CSS for lightweight micro-interactions.

### Where to use 3D and motion
1. **Home hero:** A polished 3D home/service scene, with controlled camera movement, lighting, depth, and service-related elements. It should be a focal point, balanced with readable copy and clear calls to action.
2. **Service discovery:** Distinct service illustrations or 3D vignettes for categories such as plumbing, electrical, cleaning, carpentry, and appliance repair. Keep these cohesive and avoid loading a heavy scene for every small card.
3. **How It Works:** Scroll-led visual storytelling for service selection → problem photo → recommendation → booking → professional arrival → completion.
4. **About/Become a Professional:** Use restrained 3D accents or animated compositions that reinforce the brand.
5. **Customer and professional portals:** Use motion for status timelines, map/tracking transitions, navigation indicators, and meaningful data visualizations. Keep operational screens fast and easy to use; do not force 3D into forms or dense tables.
6. **Page transitions:** Consistent, quick transitions that do not delay navigation or reduce accessibility.

Three.js should be used where it adds visual value across the experience, not indiscriminately on every page. Use GSAP and Framer Motion to complement—not compete with—Three.js.

### Performance and accessibility
- Lazy-load heavy 3D scenes.
- Use optimized geometry, textures, lighting, and draw calls.
- Provide static/image/CSS fallbacks if WebGL is unavailable.
- Respect `prefers-reduced-motion`.
- Avoid scroll-jacking and excessive parallax.
- Keep text, buttons, forms, camera controls, and maps fully usable.
- Disable or simplify expensive effects on low-powered/mobile devices.
- Never let animation block authentication, booking, camera, or GPS workflows.

## 4. COMPLETE PAGE STRUCTURE

Use React Router and separate page components. Do not build the entire application inside one giant component.

### Public website
- Home
- About SmartServe
- Explore Services
- How It Works
- Become a Professional
- Contact
- Customer Login
- Customer Registration
- Professional Login
- Professional Registration
- Admin Login
- Forgot Password
- Reset Password

### Customer portal
- Customer Dashboard
- Customer Profile
- Edit Profile
- Service Categories
- Service Search
- Professional Search Results
- Professional Details
- AI Recommendations
- Create Booking
- Problem Image Capture and Upload
- Normal Booking
- Emergency Booking
- Booking Confirmation
- My Bookings
- Booking Details
- Live Tracking
- Booking History
- Reviews and Ratings
- Complaints
- Notifications
- Settings

### Professional portal
- Professional Dashboard
- Professional Profile
- Edit Profile
- Identity Verification
- Verification Status
- Manage Services
- Manage Skills
- Pricing
- Availability Calendar
- Booking Requests
- Booking Details
- Accepted Bookings
- Active Services
- Customer Problem Images
- Customer Requirements
- GPS Location Sharing
- Completed Bookings
- Earnings (only when supported by real data)
- Ratings and Reviews
- Notifications
- Settings

### Administrator portal
- Admin Login
- Admin Dashboard
- Customer Management
- Professional Management
- Professional Verification
- Service Category Management
- Booking Management
- Emergency Booking Management
- Complaint Management
- Review Management
- Payment Management only if payment functionality is implemented
- Reports and Analytics
- Admin Settings

Ensure every route has a clear purpose, correct navigation, and role protection.

## 5. AUTHENTICATION AND ROLE MANAGEMENT

Use Supabase Authentication.

### Customer
- Signup, login, email verification, forgot/reset password, logout, profile management.

### Professional
- Signup, login, email verification, forgot/reset password, profile creation, document upload, verification status, logout.

### Administrator
- Separate admin login interface.
- No public admin registration.
- Admin accounts must be securely provisioned by the project owner.

### Security requirements
- Store roles in a protected database profile.
- Use Supabase Row Level Security (RLS).
- Protect frontend routes, but never rely on frontend checks alone.
- Enforce authorization through database policies and secure backend operations.
- Prevent users from changing their own roles.
- Prevent unverified professionals from accepting bookings.
- Customers must not access other customers' private data.
- Professionals must only access bookings assigned to them and permitted request data.
- Only authorized administrators can approve/reject professional verification.
- Never expose Supabase service-role keys in frontend code.
- Provide proper loading, error, success, and logout states.

## 6. SUPABASE BACKEND AND TECHNOLOGY

### Frontend
- React
- Vite
- JavaScript
- Tailwind CSS
- React Router
- Framer Motion
- GSAP
- Three.js / React Three Fiber / Drei
- Lucide React

### Backend
- Supabase Authentication
- Supabase PostgreSQL
- Supabase Storage
- Supabase Realtime
- Supabase Edge Functions when required

Do not use MongoDB, Express, Mongoose, a separate JWT/bcrypt authentication system, or Socket.IO when Supabase Realtime is sufficient.

Create a maintainable structure with reusable components, page-level components, hooks, context where appropriate, validation, and a clear service/data-access layer.

### Database tables to consider
- `profiles`
- `customer_profiles`
- `professional_profiles`
- `services`
- `professional_services`
- `bookings`
- `booking_images`
- `booking_status_history`
- `professional_availability`
- `professional_locations`
- `reviews`
- `complaints`
- `notifications`
- `payments` only if payments are implemented

Create correct primary/foreign keys, relationships, constraints, indexes, timestamps, and RLS policies. Create suitable storage buckets and policies for customer problem images and private professional verification documents.

Prepare `.env.example` and clear Supabase setup instructions. If credentials are unavailable, implement the integration structure and document exactly what must be configured. Never claim that Supabase is connected when it is not.

## 7. CAMERA AND PROBLEM IMAGE UPLOAD

During booking, provide:
1. **Take a Photo**
2. **Upload from Device**

For camera capture:
- Use the browser MediaDevices API (`getUserMedia`).
- Prefer the rear/environment camera on supported mobile devices.
- Request permission only when the user chooses camera capture.
- Show a live preview.
- Provide capture, retake, confirm, and cancel actions.
- Handle permission denial, unavailable cameras, and unsupported browsers gracefully.

For file upload:
- Allow image selection.
- Show previews.
- Allow removal and replacement.
- Validate file type and size.
- Upload to Supabase Storage.
- Save image references against the booking.

Allow a written problem description. The assigned professional must be able to view the permitted images and description.

**Important:** Photo upload is for the professional to understand the household problem. Do not invent automatic AI image diagnosis/classification as a core feature unless the project documentation explicitly requires it.

## 8. ACTUAL GPS AND LIVE TRACKING

This must be real, permission-based location sharing—not random coordinates or a decorative moving marker.

### Professional side
- Ask for browser geolocation permission.
- Provide Start Sharing Location and Stop Sharing controls.
- Use `navigator.geolocation.watchPosition` (or a suitable equivalent) to obtain actual coordinates.
- Send updates securely for the active assigned booking using Supabase Realtime or a suitable backend mechanism.
- Stop sharing when the professional stops it or the booking ends.

### Customer side
- Show service destination and the assigned professional's latest available location.
- Update the map when new authorized GPS coordinates arrive.
- Show booking status.
- Show a clear unavailable/stale-location state if permission, GPS, or connectivity is unavailable.

Use Leaflet with OpenStreetMap or another suitable map solution without requiring a paid map provider by default.

Only the assigned customer and professional may access relevant tracking information. Do not expose coordinates publicly or track professionals without permission. Explain that accuracy depends on device permission, GPS, and network conditions.

## 9. AI-BASED PROFESSIONAL RECOMMENDATION

Implement a transparent, working recommendation algorithm based on:
- Required service category
- Professional skills
- Ratings
- Distance
- Availability
- Previous performance

Example weighted score (normalize each input to 0–100):
`Score = (0.25 × Rating) + (0.20 × Distance) + (0.20 × Availability) + (0.20 × Skills) + (0.15 × Performance)`

For distance, a nearer professional should receive a higher normalized score. Document the normalization method.

Filter out professionals who do not match the required service, are unverified, or are unavailable for the requested booking. Rank eligible professionals by score.

Display recommendation score, name/profile, matching skills, experience, rating, distance when available, availability, pricing, and a short reason explaining the recommendation.

Handle missing location, ratings, and incomplete profiles safely. Do not call a weighted scoring algorithm a trained machine-learning model. Keep the algorithm understandable and testable.

## 10. NORMAL AND EMERGENCY BOOKINGS

### Normal booking
- Select service.
- Describe problem.
- Capture/upload images.
- Select address or current location.
- Select date and time.
- View suitable professionals and recommendations.
- Confirm booking.
- Display confirmation and status.

### Emergency booking
- Provide a dedicated emergency action with clear visual treatment.
- Collect problem description and location.
- Prioritize nearby eligible and available professionals.
- Send urgent booking requests.
- Show request progress.
- Clearly state when no suitable professional is available. Do not imply guaranteed emergency response.

### Booking states
`Pending → Accepted → On the Way → Arrived → In Progress → Completed`

Also support `Rejected` and `Cancelled`.

Enforce valid status transitions securely. A user must not be able to update a status they are not authorized to change. Record status history.

## 11. CUSTOMER FEEDBACK

After a completed booking, the associated customer can:
- Rate the professional.
- Submit written feedback.
- View previous reviews.

Only customers associated with completed bookings may review those services. Use actual database records for ratings and recommendation calculations.

## 12. ROLE-SPECIFIC DASHBOARDS

### Customer dashboard
- Personalized welcome
- Service search
- Service categories
- Quick booking
- Emergency booking shortcut
- Recommended professionals when real data is available
- Upcoming bookings
- Recent booking history
- Notifications

### Professional dashboard
- Profile and verification status
- Availability control
- New booking requests
- Active bookings
- Completed services
- Location sharing control
- Ratings and feedback
- Earnings only when backed by real payment/booking data

### Admin dashboard
- Actual customer count
- Actual professional count
- Pending verifications
- Booking statistics
- Emergency requests
- Completed bookings
- Complaints
- Recent activity

All statistics must come from Supabase. If no records exist, show polished empty states—not invented figures. Do not use the sample figures in the visual reference as real data.

## 13. FUNCTIONALITY AND QUALITY BAR

Every visible button must perform its advertised action. Every form must validate. Every navigation link must lead to the correct route. Search and filters must work.

Implement:
- Loading, error, success, and empty states
- Confirmation dialogs for consequential actions
- Responsive navigation
- Form validation and helpful error messages
- Protected routes and role-aware navigation
- Secure authorization
- Graceful API/network error handling
- Accessible labels, keyboard support, and focus states
- Responsive layouts for mobile, tablet, and desktop

Do not leave decorative buttons that do nothing. Do not hardcode fake accounts, bookings, payments, reviews, professional locations, or analytics. If seed data is required for development/testing, clearly separate it from production data and label it as sample data.

## 14. PROJECT STRUCTURE AND DELIVERABLES

Create a clean, understandable project with:
- Complete React source code
- Organized pages and reusable components
- Supabase client and service layer
- Authentication and role handling
- SQL migrations
- RLS policies
- Storage policies
- Recommendation algorithm and tests
- Camera capture/upload
- GPS tracking
- Responsive design and animation system
- `.env.example`
- `README.md`
- `DATABASE_SCHEMA.md`
- `SYSTEM_ARCHITECTURE.md`
- `FEATURE_CHECKLIST.md`
- `SETUP_GUIDE.md`
- `TESTING_GUIDE.md`

Include exact installation, development, build, and run commands.

## 15. BUILD WORKFLOW — DO NOT SKIP

### Phase A: inspect and plan
1. Read all uploaded project documents and presentations.
2. Summarize the required workflows and identify ambiguities.
3. Inspect the visual reference image.
4. Define routes, component structure, database schema, authorization, and animation strategy.
5. Create a concise implementation plan and feature checklist.

### Phase B: establish the visual foundation
1. Set up React/Vite/Tailwind and routing.
2. Build design tokens, typography, buttons, navigation, and responsive layout.
3. Build the landing page to closely follow the visual reference's warm cream/peach/olive design.
4. Implement the Three.js scene and animation foundation.
5. Check the result at desktop and mobile sizes before expanding.

### Phase C: build the application
Implement the customer, professional, and admin experiences, then connect Supabase, camera upload, recommendation, bookings, and GPS.

### Phase D: test and document
- Run the app and fix build/runtime errors.
- Test navigation and responsive layouts.
- Test form validation and role-based access.
- Test core booking flows.
- Test camera permission/error paths.
- Test GPS permission, updates, and stop-sharing behavior.
- Test RLS and storage access using separate roles.
- Document anything that cannot be tested without credentials or real devices.

Do not stop after a plan or screenshots. Build the actual application. If credentials are missing, continue with all work possible without them and provide exact setup instructions. Do not silently replace a real feature with a fake demonstration.

## FINAL ACCEPTANCE CRITERIA

SmartServe should be a premium, original home-service product with:
- The same warm, cream/peach/olive visual language as the provided reference.
- Meaningful Three.js-based visual storytelling across suitable parts of the website—not just one hero object.
- Smooth GSAP and Framer Motion transitions.
- Separate public, customer, professional, and admin pages.
- Three distinct role-based dashboards.
- Secure Supabase authentication, database, storage, and RLS.
- Camera-based problem photo capture and upload.
- Actual permission-based GPS sharing and tracking.
- Transparent AI-based professional recommendations.
- Normal and emergency booking workflows.
- Secure booking status management.
- Feedback and ratings.
- Admin management.
- Responsive, accessible, tested code and clear documentation.

**Build SmartServe as a coherent product with its own identity. Match the reference design direction closely while keeping every real workflow usable and technically honest.**
