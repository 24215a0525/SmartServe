import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Clock, Search, Siren, SlidersHorizontal, Users } from 'lucide-react';
import CustomerLayout from './CustomerLayout';
import { EmptyState, LoadingState } from '../../components/common/UiPrimitives';
import { getServiceVisualBySlug } from '../../data/serviceCatalog';
import { fetchActiveServices } from '../../services/smartserveApi';
import { formatCurrency } from '../../lib/formatters';

export default function CustomerServicesPage() {
  const [searchParams] = useSearchParams();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState('name');

  useEffect(() => {
    fetchActiveServices()
      .then(setServices)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => {
    const set = new Set(services.map((s) => s.category));
    return Array.from(set);
  }, [services]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const maxP = maxPrice ? Number(maxPrice) : null;

    return services
      .filter((svc) => {
        if (category !== 'all' && svc.category !== category && svc.slug !== category) return false;
        if (maxP !== null && Number(svc.base_price) > maxP) return false;
        if (
          q &&
          !svc.name.toLowerCase().includes(q) &&
          !svc.category.toLowerCase().includes(q) &&
          !svc.description.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') return Number(a.base_price) - Number(b.base_price);
        if (sortBy === 'price-desc') return Number(b.base_price) - Number(a.base_price);
        if (sortBy === 'duration') return Number(a.estimated_duration_mins) - Number(b.estimated_duration_mins);
        return a.name.localeCompare(b.name);
      });
  }, [services, query, category, maxPrice, sortBy]);

  return (
    <CustomerLayout searchValue={query} onSearchChange={setQuery} searchPlaceholder="Search services by name or keyword...">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-charcoal">Browse & Search Services</h1>
          <p className="text-sm text-warm-muted">Filter household service categories by price, duration, or keyword.</p>
        </div>
        <Link to="/customer/professionals" className="ss-btn-cream py-2.5 px-4 text-xs self-start">
          <Users className="h-3.5 w-3.5" /> Search Professionals
        </Link>
      </div>

      {/* Filters Bar */}
      <div className="ss-surface rounded-3xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
        <div>
          <label className="block text-[11px] font-semibold text-warm-muted mb-1">Keyword</label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-warm-muted" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. pipe, wiring, AC"
              className="ss-input py-2 pl-9"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-warm-muted mb-1">Category</label>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="ss-input py-2">
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-warm-muted mb-1">Max Base Price (₹)</label>
          <input
            type="number"
            min="0"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="Any price"
            className="ss-input py-2"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-warm-muted mb-1 flex items-center gap-1">
            <SlidersHorizontal className="h-3 w-3" /> Sort By
          </label>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="ss-input py-2">
            <option value="name">Name (A–Z)</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="duration">Shortest Duration</option>
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingState label="Loading services from database..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No services match your filters"
          description="Try clearing the price limit or selecting All Categories."
          action={
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategory('all');
                setMaxPrice('');
              }}
              className="ss-btn-cream py-2 px-4 text-xs"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((svc) => {
            const visual = getServiceVisualBySlug(svc.slug);
            const Icon = visual.icon;
            return (
              <div key={svc.id} className="ss-surface rounded-3xl p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${visual.accentBg} ${visual.iconColor}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full bg-cream border border-sand px-3 py-1 text-xs font-bold text-olive">
                      {formatCurrency(svc.base_price)} base
                    </span>
                  </div>
                  <h2 className="mt-3 font-display text-lg font-bold text-charcoal">{svc.name}</h2>
                  <p className="mt-1 text-xs text-warm-muted leading-relaxed">{svc.description}</p>
                  <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-warm-muted">
                    <span className="inline-flex items-center gap-1 rounded-full bg-ivory border border-sand px-2.5 py-1">
                      <Clock className="h-3 w-3 text-olive" /> ~{svc.estimated_duration_mins} min
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-peach/30 px-2.5 py-1 text-charcoal">
                      <Siren className="h-3 w-3 text-terracotta-bright" /> +{svc.emergency_surcharge_pct}% emergency
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex items-center gap-2">
                  <Link to={`/customer/book?service=${svc.slug}`} className="ss-btn-olive flex-1 py-2 px-3 text-xs">
                    Book <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    to={`/customer/professionals?service=${svc.slug}`}
                    className="ss-btn-cream py-2 px-3 text-xs"
                  >
                    Find Pros
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </CustomerLayout>
  );
}
