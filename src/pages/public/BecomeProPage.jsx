import React, { Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, CalendarClock, FileCheck2, MapPin } from 'lucide-react';
import PublicLayout from '../../components/layout/PublicLayout';

const ProToolkitScene = lazy(() => import('../../components/three/ProToolkitScene'));

export default function BecomeProPage() {
  return (
    <PublicLayout>
      <section className="ss-peach-glow border-b border-sand/70 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <span className="text-xs font-bold uppercase tracking-widest text-terracotta">
              Professional Partner Program
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-charcoal">
              Join SmartServe as a Verified Professional
            </h1>
            <p className="text-base text-warm-muted max-w-xl leading-relaxed">
              Manage your own service categories, custom pricing, weekly availability calendar, and live job workflow—with
              full control over when you go online and when you share GPS location.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link to="/pro/register" className="ss-btn-olive">
                Create Professional Account <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/pro/login" className="ss-btn-cream">
                Professional Login
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-[2rem] border border-white/80 bg-ivory/80 p-4 shadow-warm">
            <Suspense fallback={<div className="h-[240px]" />}>
              <ProToolkitScene />
            </Suspense>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          {
            icon: FileCheck2,
            title: '1. Submit Verification',
            desc: 'Upload your government ID and skill certificate securely to private Supabase Storage.',
          },
          {
            icon: BadgeCheck,
            title: '2. Admin Approval',
            desc: 'Platform administrators review documents before enabling your profile for customer bookings.',
          },
          {
            icon: CalendarClock,
            title: '3. Set Skills & Pricing',
            desc: 'Choose the services you offer, set visit rates, and toggle availability anytime.',
          },
          {
            icon: MapPin,
            title: '4. Accept & Track Jobs',
            desc: 'Inspect customer problem photos beforehand, share GPS only during active travel, and verify with OTP.',
          },
        ].map(({ icon: Icon, title, desc }) => (
          <div key={title} className="ss-surface rounded-3xl p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sage-soft text-olive">
              <Icon className="h-5 w-5" />
            </div>
            <h2 className="mt-4 font-display text-base font-bold text-charcoal">{title}</h2>
            <p className="mt-2 text-sm text-warm-muted leading-relaxed">{desc}</p>
          </div>
        ))}
      </section>
    </PublicLayout>
  );
}
