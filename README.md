# SmartServe — AI-Based Home Service Platform

SmartServe is a full-stack React + Supabase web platform that connects homeowners with verified local service professionals (Electrical, Plumbing, Home Cleaning, Painting, Carpentry, and Appliance Repair) using transparent multi-criteria AI recommendations, device camera problem photo capture, normal & emergency booking dispatch, and permission-based live GPS tracking.

## Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS, React Router v6, Lucide React
- **3D & Motion**: Three.js, React Three Fiber (`@react-three/fiber`), Drei (`@react-three/drei`), GSAP + ScrollTrigger, Framer Motion
- **Maps**: Leaflet + OpenStreetMap
- **Backend**: Supabase Authentication, PostgreSQL + Row Level Security (RLS), Supabase Storage, Supabase Realtime
- **Testing**: Vitest

## Quick Start

```bash
npm install
cp .env.example .env
# Fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env
npm run dev
```

## Build & Unit Tests

```bash
npm test
npm run build
```

## Documentation

- [Setup Guide](./SETUP_GUIDE.md)
- [Database Schema](./DATABASE_SCHEMA.md)
- [System Architecture](./SYSTEM_ARCHITECTURE.md)
- [Feature Checklist](./FEATURE_CHECKLIST.md)
- [Testing Guide](./TESTING_GUIDE.md)
