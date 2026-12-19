import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Clock, Search, Siren } from 'lucide-react';
import PublicLayout from '../../components/layout/PublicLayout';
import { CORE_SERVICES, getServiceVisualBySlug } from '../../data/serviceCatalog';
import { fetchActiveServices } from '../../services/smartserveApi';
import { formatCurrency } from '../../lib/formatters';
import { LoadingState } from '../../components/common/UiPrimitives';
import ServiceVignetteScene from '../../components/three/ServiceVignetteScene';

export default function ServicesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const selectedSlug = searchParams.get('category') || 'all';

  useEffect(() => {
    let active = true;
    fetchActiveServices()
      .then((rows) => {
        if (active) setServices(rows);
      })
      .catch(() => {
        if (active) {
          setServices(
            CORE_SERVICES.map((s) => ({
              id: s.slug,
              slug: s.slug,
              name: s.fullName,
              category: s.category,
              description: s.description,
              base_price: s.basePrice,
              emergency_surcharge_pct: s.emergencySurchargePct,
              estimated_duration_mins: s.durationMins,
            }))
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = services.filter((svc) => {
    const matchesCategory = selectedSlug === 'all' || svc.slug === selectedSlug;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      svc.name.toLowerCase().includes(q) ||
      svc.category.toLowerCase().includes(q) ||
      svc.description.toLowerCase().includes(q);
    return matchesCategory && matchesQuery;
  });

  const spotlightSlug = selectedSlug !== 'all' ? selectedSlug : filtered[0]?.slug || 'electrical';

  return (
    <PublicLayout>
      <section className="ss-peach-glow border-b border-sand/70 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <span className="text-xs font-bold uppercase tracking-widest text-terracotta">
              Service Catalog
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-charcoal">
              Explore SmartServe Home Services
            </h1>
            <p className="text-base text-warm-muted max-w-xl">
              Browse transparent service categories, inspect estimated durations and emergency surcharges, and start a
              normal or emergency booking with AI-ranked verified professionals.
            </p>

            <div className="relative max-w-md pt-2">
              <Search className="pointer-events-none absolute left-4 top-[calc(50%+4px)] h-4 w-4 -translate-y-1/2 text-warm-muted" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search electrical, leak, AC, carpentry..."
                className="w-full rounded-full border border-sand bg-ivory/95 py-3 pl-11 pr-4 text-sm text-charcoal focus:border-olive focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSearchParams({})}
                className={`rounded-full px-4 py-2 text-xs font-semibold border transition ${
                  selectedSlug === 'all'
                    ? 'bg-olive text-ivory border-olive'
                    : 'bg-ivory/85 text-charcoal border-sand hover:bg-cream'
                }`}
              >
                All Categories
              </button>
              {CORE_SERVICES.map((cat) => (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => setSearchParams({ category: cat.slug })}
                  className={`rounded-full px-4 py-2 text-xs font-semibold border transition ${
                    selectedSlug === cat.slug
                      ? 'bg-olive text-ivory border-olive'
                      : 'bg-ivory/85 text-charcoal border-sand hover:bg-cream'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-[2rem] border border-white/75 bg-ivory/75 p-4 shadow-warm">
            <ServiceVignetteScene serviceSlug={spotlightSlug} />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {loading ? (
          <LoadingState label="Loading service categories..." />
        ) : filtered.length === 0 ? (
          <div className="rounded-3xl border border-sand bg-cream/60 p-10 text-center">
            <p className="font-display text-lg font-bold text-charcoal">No matching services found</p>
            <p className="mt-1 text-sm text-warm-muted">Try clearing your search or selecting another category.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((svc) => {
              const visual = getServiceVisualBySlug(svc.slug);
              const Icon = visual.icon;
              return (
                <article
                  key={svc.id}
                  className="ss-surface rounded-3xl p-6 flex flex-col justify-between transition hover:-translate-y-1"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${visual.accentBg} ${visual.iconColor}`}
                      >
                        <Icon className="h-6 w-6" />
                      </div>
                      <span className="rounded-full bg-cream border border-sand px-3 py-1 text-xs font-semibold text-olive">
                        {formatCurrency(svc.base_price)} base
                      </span>
                    </div>

                    <h2 className="mt-4 font-display text-xl font-bold text-charcoal">{svc.name}</h2>
                    <p className="mt-2 text-sm text-warm-muted leading-relaxed">{svc.description}</p>

                    <div className="mt-4 flex flex-wrap gap-2 text-xs text-warm-muted">
                      <span className="inline-flex items-center gap-1 rounded-full bg-ivory border border-sand px-3 py-1">
                        <Clock className="h-3.5 w-3.5 text-olive" />
                        ~{svc.estimated_duration_mins} mins
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-peach/30 border border-peach px-3 py-1 text-charcoal">
                        <Siren className="h-3.5 w-3.5 text-terracotta-bright" />
                        Emergency +{svc.emergency_surcharge_pct}%
                      </span>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center gap-2.5">
                    <Link
                      to={`/customer/book?service=${svc.slug}`}
                      className="ss-btn-olive flex-1 py-2.5 px-4 text-xs"
                    >
                      Book Now <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      to={`/customer/book?service=${svc.slug}&emergency=1`}
                      className="ss-btn-emergency py-2.5 px-4 text-xs"
                    >
                      Emergency
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </PublicLayout>
  );
}
