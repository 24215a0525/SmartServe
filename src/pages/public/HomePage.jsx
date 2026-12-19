import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BrainCircuit,
  CalendarCheck,
  Camera,
  MapPin,
  Play,
  ShieldCheck,
  Siren,
  Sparkles,
  Star,
} from 'lucide-react';
import PublicLayout from '../../components/layout/PublicLayout';
import { CORE_SERVICES } from '../../data/serviceCatalog';
import { formatCurrency } from '../../lib/formatters';

gsap.registerPlugin(ScrollTrigger);

const HeroHomeScene = lazy(() => import('../../components/three/HeroHomeScene'));
const ServiceVignetteScene = lazy(() => import('../../components/three/ServiceVignetteScene'));
const HowItWorksScene = lazy(() => import('../../components/three/HowItWorksScene'));
const ProToolkitScene = lazy(() => import('../../components/three/ProToolkitScene'));

const JOURNEY_STEPS = [
  {
    title: 'Choose Your Service',
    detail: 'Pick from Electrical, Plumbing, Cleaning, Painting, Carpentry, or Appliance Repair with upfront base pricing.',
  },
  {
    title: 'Capture or Upload Problem Photo',
    detail: 'Use your device camera or upload an existing photo so the assigned professional sees the issue before arrival.',
  },
  {
    title: 'AI Multi-Criteria Matching',
    detail: 'SmartServe scores verified professionals transparently using Rating, Distance, Availability, Skills, and Performance.',
  },
  {
    title: 'Normal or Emergency Booking',
    detail: 'Schedule a convenient time slot or trigger Emergency Dispatch to prioritize nearby online specialists.',
  },
  {
    title: 'Live GPS Tracking & OTP Start',
    detail: 'Follow permission-based GPS updates on OpenStreetMap and verify arrival with a 4-digit service OTP.',
  },
  {
    title: 'Service Completion & Rating',
    detail: 'Review the completed work—only verified customers with completed bookings can submit real ratings.',
  },
];

export default function HomePage() {
  const [selectedSlug, setSelectedSlug] = useState('electrical');
  const [activeJourneyStep, setActiveJourneyStep] = useState(0);
  const pageRef = useRef(null);
  const navigate = useNavigate();

  const activeService = CORE_SERVICES.find((s) => s.slug === selectedSlug) || CORE_SERVICES[0];

  useEffect(() => {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.hero-stagger',
        { y: 18, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.65, stagger: 0.08, ease: 'power3.out', clearProps: 'transform,opacity' }
      );

      gsap.fromTo(
        '.orbit-chip',
        { scale: 0.9, opacity: 0 },
        { scale: 1, opacity: 1, duration: 0.5, stagger: 0.06, delay: 0.2, ease: 'back.out(1.4)', clearProps: 'transform,opacity' }
      );

      gsap.fromTo(
        '.story-card',
        { y: 18 },
        {
          y: 0,
          duration: 0.55,
          stagger: 0.08,
          ease: 'power2.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: '.story-grid',
            start: 'top 90%',
            once: true,
          },
        }
      );
    }, pageRef);

    return () => ctx.revert();
  }, []);

  return (
    <PublicLayout>
      <div ref={pageRef}>
        {/* HERO SECTION — Closely mirrors SmartServe_Visual_Reference.png */}
        <section className="relative overflow-hidden ss-peach-glow border-b border-sand/70">
          <div className="mx-auto max-w-7xl px-4 pt-10 pb-6 sm:px-6 lg:px-8 lg:pt-14">
            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
              {/* Left Editorial Copy */}
              <div className="lg:col-span-5 space-y-5 z-10">
                <div className="hero-stagger inline-flex items-center gap-2 rounded-full border border-sand bg-ivory/85 px-3.5 py-1.5 text-xs font-semibold text-olive shadow-warm-sm">
                  <Sparkles className="h-3.5 w-3.5 text-terracotta-bright" />
                  AI-Powered Home Service Platform
                </div>

                <div className="hero-stagger">
                  <h1 className="font-display text-5xl sm:text-6xl font-extrabold tracking-tight text-charcoal leading-[1.02]">
                    Smart<span className="text-[#D96B3B]">Serve</span>
                  </h1>
                  <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-charcoal/90">
                    Your Home, Our Priority
                  </p>
                </div>

                <p className="hero-stagger max-w-md text-base text-warm-muted leading-relaxed">
                  AI-powered home service platform connecting you with trusted, verified professionals near you—complete
                  with problem photo capture and real-time GPS tracking.
                </p>

                <div className="hero-stagger flex flex-wrap items-center gap-3.5 pt-1">
                  <Link to="/customer/book" className="ss-btn-olive">
                    Book a Service
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link to="/services" className="ss-btn-cream">
                    Explore Services
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-olive text-ivory">
                      <Play className="h-2.5 w-2.5 fill-current ml-0.5" />
                    </span>
                  </Link>
                </div>
              </div>

              {/* Right 3D Home Composition + Floating Service Orbit Callouts */}
              <div className="lg:col-span-7 relative">
                <div className="relative rounded-[2.25rem] border border-white/60 bg-gradient-to-br from-ivory/50 via-peach/30 to-sage-soft/55 p-3 shadow-warm-lg">
                  <Suspense
                    fallback={
                      <div className="h-[360px] sm:h-[430px] lg:h-[490px] rounded-3xl bg-cream/70 animate-pulse flex items-center justify-center text-sm text-warm-muted">
                        Loading 3D SmartServe Home Studio...
                      </div>
                    }
                  >
                    <HeroHomeScene />
                  </Suspense>

                  {/* 6 Service Category Callout Cards around the 3D Scene */}
                  <div className="hidden sm:block pointer-events-none absolute inset-0 z-20">
                    {CORE_SERVICES.map((svc) => {
                      const Icon = svc.icon;
                      return (
                        <button
                          key={svc.slug}
                          type="button"
                          onClick={() => {
                            setSelectedSlug(svc.slug);
                            navigate(`/services?category=${svc.slug}`);
                          }}
                          className={`orbit-chip pointer-events-auto absolute ${svc.orbitPosition} z-20 flex flex-col items-center gap-1 rounded-2xl border border-white/85 bg-ivory/95 px-3.5 py-2.5 shadow-warm transition hover:-translate-y-1 hover:bg-white`}
                        >
                          <span
                            className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${svc.accentBg} ${svc.iconColor}`}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          <span className="text-[11px] font-bold text-charcoal">{svc.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Mobile Service Strip */}
                <div className="mt-3 grid grid-cols-3 gap-2 sm:hidden">
                  {CORE_SERVICES.map((svc) => {
                    const Icon = svc.icon;
                    return (
                      <Link
                        key={svc.slug}
                        to={`/services?category=${svc.slug}`}
                        className="flex items-center gap-2 rounded-2xl border border-sand bg-ivory/90 px-3 py-2 text-xs font-semibold text-charcoal shadow-warm-sm"
                      >
                        <Icon className={`h-4 w-4 ${svc.iconColor}`} />
                        {svc.name}
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Bottom Trust / Feature Strip */}
            <div className="mt-10 rounded-3xl border border-white/75 bg-ivory/75 backdrop-blur-md px-6 py-5 shadow-warm-sm">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p className="font-display text-lg font-bold text-charcoal leading-snug">
                    Trusted Services
                  </p>
                  <p className="text-sm text-warm-muted">for a Better Home Life</p>
                </div>

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:gap-8">
                  {[
                    { icon: BrainCircuit, label: 'AI Recommendations' },
                    { icon: MapPin, label: 'Live Tracking' },
                    { icon: CalendarCheck, label: 'Instant Booking' },
                    { icon: ShieldCheck, label: 'Trusted Professionals' },
                  ].map(({ icon: Icon, label }) => (
                    <div key={label} className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-cream border border-sand text-olive">
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="text-xs sm:text-sm font-semibold text-charcoal">{label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: INTERACTIVE 3D SERVICE DISCOVERY */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-terracotta">
                Interactive 3D Discovery
              </span>
              <h2 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-charcoal">
                Every household craft, thoughtfully matched
              </h2>
            </div>
            <Link to="/services" className="ss-btn-cream self-start md:self-auto">
              View All Services <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Selector Tiles */}
            <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-4">
              {CORE_SERVICES.map((svc) => {
                const Icon = svc.icon;
                const isSelected = svc.slug === selectedSlug;
                return (
                  <button
                    key={svc.slug}
                    type="button"
                    onClick={() => setSelectedSlug(svc.slug)}
                    className={`group text-left rounded-3xl p-5 border transition-all ${
                      isSelected
                        ? 'bg-olive text-ivory border-olive shadow-warm'
                        : 'ss-surface hover:border-terracotta/50 hover:-translate-y-0.5'
                    }`}
                  >
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-2xl mb-4 ${
                        isSelected
                          ? 'bg-ivory/15 text-peach'
                          : `bg-gradient-to-br ${svc.accentBg} ${svc.iconColor}`
                      }`}
                    >
                      <Icon className="h-6 w-6" />
                    </div>
                    <h3 className={`font-display text-base font-bold ${isSelected ? 'text-ivory' : 'text-charcoal'}`}>
                      {svc.fullName}
                    </h3>
                    <p className={`mt-1 text-xs ${isSelected ? 'text-ivory/80' : 'text-warm-muted'}`}>
                      From {formatCurrency(svc.basePrice)} · ~{svc.durationMins} min
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Active 3D Service Vignette Panel */}
            <motion.div
              key={activeService.slug}
              initial={{ opacity: 0.7, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
              className="lg:col-span-5 rounded-[2rem] border border-sand bg-gradient-to-br from-cream via-ivory to-peach/35 p-6 shadow-warm flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-olive/10 px-3 py-1 text-xs font-semibold text-olive">
                    3D Service Vignette
                  </span>
                  <span className="text-xs font-semibold text-terracotta">
                    Emergency surcharge +{activeService.emergencySurchargePct}%
                  </span>
                </div>

                <Suspense
                  fallback={<div className="h-[260px] flex items-center justify-center text-sm text-warm-muted">Loading 3D vignette...</div>}
                >
                  <ServiceVignetteScene serviceSlug={activeService.slug} />
                </Suspense>

                <h3 className="font-display text-2xl font-bold text-charcoal mt-2">
                  {activeService.fullName}
                </h3>
                <p className="mt-2 text-sm text-warm-muted leading-relaxed">{activeService.description}</p>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  to={`/customer/book?service=${activeService.slug}`}
                  className="ss-btn-olive flex-1"
                >
                  Book {activeService.name} <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to={`/customer/book?service=${activeService.slug}&emergency=1`}
                  className="ss-btn-emergency"
                >
                  <Siren className="h-4 w-4" />
                  Emergency
                </Link>
              </div>
            </motion.div>
          </div>
        </section>

        {/* SECTION 3: HOW IT WORKS — 3D + GSAP STORYTELLING */}
        <section className="bg-cream/65 border-y border-sand/70 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <span className="text-xs font-bold uppercase tracking-widest text-terracotta">
                End-to-End Workflow
              </span>
              <h2 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-charcoal">
                From problem photo to verified doorstep arrival
              </h2>
              <p className="mt-2 text-sm text-warm-muted">
                Click any stage below to watch SmartServe&apos;s interactive 3D dispatch journey respond in real time.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-6 rounded-[2rem] border border-white/80 bg-gradient-to-br from-ivory via-cream to-peach/40 p-5 shadow-warm">
                <Suspense
                  fallback={<div className="h-[320px] flex items-center justify-center text-sm text-warm-muted">Loading 3D journey...</div>}
                >
                  <HowItWorksScene activeStep={activeJourneyStep} />
                </Suspense>
                <div className="mt-4 flex items-center justify-between rounded-2xl bg-ivory/90 border border-sand px-4 py-3 text-xs">
                  <span className="font-semibold text-olive">
                    Step {activeJourneyStep + 1} of {JOURNEY_STEPS.length}: {JOURNEY_STEPS[activeJourneyStep].title}
                  </span>
                  <span className="text-warm-muted">Drag 3D scene to inspect</span>
                </div>
              </div>

              <div className="lg:col-span-6 story-grid grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {JOURNEY_STEPS.map((step, idx) => {
                  const active = idx === activeJourneyStep;
                  return (
                    <button
                      key={step.title}
                      type="button"
                      onClick={() => setActiveJourneyStep(idx)}
                      className={`story-card text-left rounded-3xl p-4 border transition-all ${
                        active
                          ? 'bg-olive text-ivory border-olive shadow-warm'
                          : 'bg-ivory/90 border-sand hover:border-terracotta/50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                            active ? 'bg-peach text-charcoal' : 'bg-cream text-olive'
                          }`}
                        >
                          {idx + 1}
                        </span>
                      </div>
                      <h3 className={`mt-3 font-display text-sm font-bold ${active ? 'text-ivory' : 'text-charcoal'}`}>
                        {step.title}
                      </h3>
                      <p className={`mt-1 text-xs leading-relaxed ${active ? 'text-ivory/80' : 'text-warm-muted'}`}>
                        {step.detail}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 4: TRANSPARENT AI + CAMERA + GPS HIGHLIGHTS */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-3xl border border-sand bg-ivory p-6 shadow-warm-sm">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-peach/45 text-terracotta-bright">
                <BrainCircuit className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-lg font-bold text-charcoal">
                Transparent AI Scoring
              </h3>
              <p className="mt-2 text-sm text-warm-muted leading-relaxed">
                Every recommendation displays its exact normalized score across Rating (25%), Distance (20%),
                Availability (20%), Skills (20%), and Performance (15%).
              </p>
            </div>

            <div className="rounded-3xl border border-sand bg-ivory p-6 shadow-warm-sm">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sage-soft text-olive">
                <Camera className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-lg font-bold text-charcoal">
                Live Camera Problem Capture
              </h3>
              <p className="mt-2 text-sm text-warm-muted leading-relaxed">
                Snap a problem photo directly with your device camera or upload an image into private Supabase Storage
                so your professional arrives prepared.
              </p>
            </div>

            <div className="rounded-3xl border border-sand bg-ivory p-6 shadow-warm-sm">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-terracotta-bright/15 text-terracotta-bright">
                <MapPin className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-lg font-bold text-charcoal">
                Permission-Based GPS Tracking
              </h3>
              <p className="mt-2 text-sm text-warm-muted leading-relaxed">
                Real browser geolocation updates stream over Supabase Realtime on OpenStreetMap only while sharing is
                enabled by the assigned professional.
              </p>
            </div>
          </div>
        </section>

        {/* SECTION 5: BECOME A PROFESSIONAL CTA */}
        <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
          <div className="rounded-[2.25rem] ss-sage-card border border-white/75 p-8 sm:p-10 shadow-warm grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-ivory/90 px-3 py-1 text-xs font-bold text-olive">
                <Star className="h-3.5 w-3.5 text-terracotta-bright fill-current" />
                For Skilled Service Professionals
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-charcoal">
                Grow your local service practice with verified trust
              </h2>
              <p className="text-sm sm:text-base text-charcoal/80 max-w-xl leading-relaxed">
                Register your skills, upload identity verification documents, set your service pricing and schedule, and
                receive qualified normal and emergency job requests near you.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link to="/pro/register" className="ss-btn-olive">
                  Register as a Professional <ArrowRight className="h-4 w-4" />
                </Link>
                <Link to="/become-a-pro" className="ss-btn-cream">
                  Learn How Verification Works
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-3xl bg-ivory/75 border border-white/80 p-3">
              <Suspense fallback={<div className="h-[240px]" />}>
                <ProToolkitScene />
              </Suspense>
            </div>
          </div>
        </section>
      </div>
    </PublicLayout>
  );
}
