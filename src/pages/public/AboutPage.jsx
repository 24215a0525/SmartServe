import React, { Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Database, Lock, Navigation, Sparkles } from 'lucide-react';
import PublicLayout from '../../components/layout/PublicLayout';

const ProToolkitScene = lazy(() => import('../../components/three/ProToolkitScene'));

export default function AboutPage() {
  return (
    <PublicLayout>
      <section className="ss-peach-glow border-b border-sand/70 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <span className="text-xs font-bold uppercase tracking-widest text-terracotta">
              About SmartServe
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-charcoal">
              Built for trustworthy local home care
            </h1>
            <p className="text-base text-warm-muted leading-relaxed">
              SmartServe is an AI-Based Home Service Platform designed as a final-year B.Tech Computer Science &
              Engineering major project. It solves real household service friction: ambiguous problem descriptions,
              unverified technicians, slow urgent dispatch, and lack of real-time arrival visibility.
            </p>
          </div>
          <div className="lg:col-span-5 rounded-[2rem] border border-white/80 bg-ivory/80 p-4 shadow-warm">
            <Suspense fallback={<div className="h-[240px]" />}>
              <ProToolkitScene />
            </Suspense>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-6">
        {[
          {
            icon: Sparkles,
            title: 'Explainable Multi-Criteria Recommendation',
            desc: 'Instead of opaque recommendations, SmartServe computes and displays normalized factor scores for rating, distance, availability, skill match, and completion reliability.',
          },
          {
            icon: Lock,
            title: 'Defense-in-Depth Security with RLS',
            desc: 'Supabase Row Level Security and PostgreSQL triggers enforce role separation, protect private verification documents, and block unauthorized booking state changes.',
          },
          {
            icon: Navigation,
            title: 'Honest Permission-First Hardware APIs',
            desc: 'Camera photo capture (getUserMedia) and live professional tracking (geolocation.watchPosition) request explicit user consent and clearly indicate unavailable states.',
          },
          {
            icon: Database,
            title: 'Zero Fabricated Metrics',
            desc: 'Every counter, rating, review, and booking history table in SmartServe queries real PostgreSQL records, presenting clean empty states whenever no records exist yet.',
          },
        ].map(({ icon: Icon, title, desc }) => (
          <div key={title} className="ss-surface rounded-3xl p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cream text-olive border border-sand">
              <Icon className="h-5 w-5" />
            </div>
            <h2 className="mt-4 font-display text-xl font-bold text-charcoal">{title}</h2>
            <p className="mt-2 text-sm text-warm-muted leading-relaxed">{desc}</p>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8 text-center">
        <Link to="/services" className="ss-btn-olive">
          Explore Available Services <ArrowRight className="h-4 w-4" />
        </Link>
      </section>
    </PublicLayout>
  );
}
