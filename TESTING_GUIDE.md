# SmartServe Testing Guide

## 1. Automated Unit Tests
Run Vitest to verify the AI recommendation engine and booking state/pricing rules:
```bash
npm test
```

## 2. Production Build Check
```bash
npm run build
```

## 3. End-to-End Manual Workflow Checklist (Requires Live Supabase `.env` + Browser Permissions)
1. **Authentication & Role Isolation**:
   - Register a Customer (`/register`) and a Professional (`/pro/register`).
   - Verify a Customer cannot access `/pro/dashboard` or `/admin/dashboard`.
   - Verify `/admin/login` rejects non-admin accounts.
2. **Verification Gate**:
   - As Professional, upload ID & Certificate under `/pro/verification`.
   - Confirm unverified professional does NOT appear in Customer AI recommendations.
   - As Admin (`/admin/verifications`), inspect signed document URLs and click **Approve**.
3. **Camera Capture & Booking**:
   - As Customer (`/customer/book`), test **Take a Photo** (`getUserMedia`), retake/confirm, and **Upload from Device**.
   - Test both **Normal** and **Emergency** booking modes and verify AI score breakdown.
4. **Live GPS Tracking & OTP Execution**:
   - As Professional, accept the booking, click **Start Sharing Location**, and move status to `On the Way` → `Arrived`.
   - As Customer (`/customer/tracking`), verify live Leaflet map receives updates over Realtime and displays the 4-digit OTP.
   - As Professional, enter the 4-digit OTP to move to `In Progress`, then `Complete Service`.
5. **Post-Completion Review**:
   - As Customer, submit a 1–5 star rating and confirm `professional_profiles.avg_rating` updates automatically.
