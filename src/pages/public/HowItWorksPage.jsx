import React, { Suspense, lazy, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BrainCircuit, Camera, CheckCircle2, MapPin, ShieldCheck, Siren } from 'lucide-react';
import PublicLayout from '../../components/layout/PublicLayout';

const HowItWorksScene = lazy(() => import('../../components/three/HowItWorksScene'));

const DETAILED_STEPS = [
  {
    icon: ShieldCheck,
    title: '1. Role-Secured Onboarding',
    body: 'Customers and service professionals sign up via Supabase Authentication with role-separated profiles and Row Level Security. Professionals must pass administrator document verification before appearing in recommendations.',
  },
  {
    icon: Camera,
    title: '2. Problem Description & Camera Capture',
    body: 'Customers describe their issue and either take a live photo via the browser MediaDevices API (getUserMedia) or upload an image file into private Supabase Storage.',
  },
  {
    icon: BrainCircuit,
    title: '3. Transparent Weighted AI Scoring',
    body: 'SmartServe scores every verified, matching professional out of 100 using Rating (25%), Distance (20%), Availability (20%), Skills (20%), and Past Performance (15%). Missing data degrades safely with clear explanations.',
  },
  {
    icon: Siren,
    title: '4. Normal or Emergency Dispatch',
    body: 'Choose a scheduled Normal booking or Emergency mode, which prioritizes currently online, nearby professionals and warns honestly if none are immediately available.',
  },
  {
    icon: MapPin,
    title: '5. Permission-Based GPS Tracking & OTP',
    body: 'Once accepted, the professional can share real browser GPS coordinates (watchPosition) streamed via Supabase Realtime onto an interactive OpenStreetMap view. Service begins only after the customer shares their 4-digit OTP.',
  },
  {
    icon: CheckCircle2,
    title: '6. Completion, Feedback & Audit Trail',
    body: 'Every status transition is logged in booking_status_history. Only customers on completed bookings can submit ratings that update the professional’s score.',
  },
];

export default function HowItWorksPage() {
  const [stepIndex, setStepIndex] = useState(0);

  return (
    <PublicLayout>
      <section className="ss-peach-glow border-b border-sand/70 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-4">
            <span className="text-xs font-bold uppercase tracking-widest text-terracotta">
              Architecture & User Flow
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-charcoal">
              How SmartServe Works
            </h1>
            <p className="text-base text-warm-muted leading-relaxed">
              Every stage in SmartServe is built for clarity, safety, and technical honesty—connecting real households
              with verified local specialists without opaque black-box claims or fabricated tracking data.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link to="/customer/book" className="ss-btn-olive">
                Start a Booking <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/register" className="ss-btn-cream">
                Create Customer Account
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-[2rem] border border-white/80 bg-ivory/75 p-5 shadow-warm">
            <Suspense fallback={<div className="h-[320px]" />}>
              <HowItWorksScene activeStep={stepIndex} />
            </Suspense>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {DETAILED_STEPS.map((item, idx) => {
            const Icon = item.icon;
            const active = idx === stepIndex;
            return (
              <button
                key={item.title}
                type="button"
                onClick={() => setStepIndex(idx)}
                className={`text-left rounded-3xl p-6 border transition-all ${
                  active ? 'bg-olive text-ivory border-olive shadow-warm' : 'ss-surface hover:border-terracotta/50'
                }`}
              >
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-2xl ${
                    active ? 'bg-ivory/15 text-peach' : 'bg-cream text-olive'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className={`mt-4 font-display text-lg font-bold ${active ? 'text-ivory' : 'text-charcoal'}`}>
                  {item.title}
                </h2>
                <p className={`mt-2 text-sm leading-relaxed ${active ? 'text-ivory/80' : 'text-warm-muted'}`}>
                  {item.body}
                </p>
              </button>
            );
          })}
        </div>
      </section>
    </PublicLayout>
  );
}
