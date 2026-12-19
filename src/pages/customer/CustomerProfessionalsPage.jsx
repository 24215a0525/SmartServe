import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, MapPin, Navigation, Search, SlidersHorizontal, Star, Users } from 'lucide-react';
import CustomerLayout from './CustomerLayout';
import { EmptyState, LoadingState } from '../../components/common/UiPrimitives';
import { useAuth } from '../../context/AuthContext';
import { fetchActiveServices, fetchVerifiedProfessionals } from '../../services/smartserveApi';
import { rankProfessionals } from '../../lib/recommendation';
import { formatCurrency, getInitials } from '../../lib/formatters';

export default function CustomerProfessionalsPage() {
  const [searchParams] = useSearchParams();
  const { roleProfile } = useAuth();

  const [services, setServices] = useState([]);
  const [professionals, setProfessionals] = useState([]);
  const [loading, setLoading] = useState(true);

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [serviceFilter, setServiceFilter] = useState(searchParams.get('service') || 'all');
  const [cityFilter, setCityFilter] = useState(roleProfile?.city || '');
  const [localityFilter, setLocalityFilter] = useState(roleProfile?.locality || '');
  const [minRating, setMinRating] = useState('0');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [maxDistanceKm, setMaxDistanceKm] = useState('');
  const [sortBy, setSortBy] = useState('score');

  const [customerLat, setCustomerLat] = useState(roleProfile?.latitude || null);
  const [customerLng, setCustomerLng] = useState(roleProfile?.longitude || null);
  const [gpsStatus, setGpsStatus] = useState('');

  useEffect(() => {
    Promise.all([fetchActiveServices(), fetchVerifiedProfessionals()])
      .then(([svcs, pros]) => {
        setServices(svcs);
        setProfessionals(pros);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const detectLocation = () => {
    if (!navigator.geolocation) {
      setGpsStatus('Geolocation unavailable in this browser.');
      return;
    }
    setGpsStatus('Requesting location...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCustomerLat(pos.coords.latitude);
        setCustomerLng(pos.coords.longitude);
        setGpsStatus('GPS distance enabled');
      },
      () => setGpsStatus('Location permission denied'),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const selectedServiceObj = useMemo(
    () => services.find((s) => s.slug === serviceFilter || s.id === serviceFilter) || null,
    [services, serviceFilter]
  );

  const results = useMemo(() => {
    // Score all verified professionals transparently using rankProfessionals
    const scored = rankProfessionals(professionals, {
      serviceId: selectedServiceObj?.id,
      serviceName: selectedServiceObj?.name || '',
      serviceSlug: selectedServiceObj?.slug || '',
      problemDescription: query,
      customerLat,
      customerLng,
      customerCity: cityFilter,
      customerLocality: localityFilter,
      onlyAvailable,
      isEmergency: false,
    });

    const q = query.trim().toLowerCase();
    const minR = Number(minRating) || 0;
    const minP = minPrice ? Number(minPrice) : null;
    const maxP = maxPrice ? Number(maxPrice) : null;
    const maxD = maxDistanceKm ? Number(maxDistanceKm) : null;

    return scored
      .filter((pro) => {
        if (onlyAvailable && !pro.is_available) return false;
        if (minR > 0 && Number(pro.avg_rating) < minR) return false;
        if (minP !== null && pro.quotedPrice < minP) return false;
        if (maxP !== null && pro.quotedPrice > maxP) return false;
        if (maxD !== null && pro.distanceKm !== null && pro.distanceKm > maxD) return false;

        if (q) {
          const serviceNames = (pro.services || []).map((s) => s.service?.name || '').join(' ').toLowerCase();
          const skillNames = (pro.skills || []).join(' ').toLowerCase();
          const areaNames = (pro.service_areas || []).join(' ').toLowerCase();
          const matches =
            pro.full_name.toLowerCase().includes(q) ||
            (pro.headline || '').toLowerCase().includes(q) ||
            (pro.service_city || '').toLowerCase().includes(q) ||
            (pro.service_locality || '').toLowerCase().includes(q) ||
            areaNames.includes(q) ||
            serviceNames.includes(q) ||
            skillNames.includes(q);
          if (!matches) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'rating') return Number(b.avg_rating) - Number(a.avg_rating);
        if (sortBy === 'distance') {
          if (a.distanceKm === null && b.distanceKm === null) return 0;
          if (a.distanceKm === null) return 1;
          if (b.distanceKm === null) return -1;
          return a.distanceKm - b.distanceKm;
        }
        if (sortBy === 'price-asc') return a.quotedPrice - b.quotedPrice;
        if (sortBy === 'price-desc') return b.quotedPrice - a.quotedPrice;
        return b.score - a.score;
      });
  }, [
    professionals,
    selectedServiceObj,
    query,
    customerLat,
    customerLng,
    cityFilter,
    localityFilter,
    minRating,
    onlyAvailable,
    minPrice,
    maxPrice,
    maxDistanceKm,
    sortBy,
  ]);

  const resetAll = () => {
    setQuery('');
    setServiceFilter('all');
    setCityFilter('');
    setLocalityFilter('');
    setMinRating('0');
    setOnlyAvailable(false);
    setMinPrice('');
    setMaxPrice('');
    setMaxDistanceKm('');
    setSortBy('score');
  };

  return (
    <CustomerLayout
      searchValue={query}
      onSearchChange={setQuery}
      searchPlaceholder="Search by professional name, skill, or service..."
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-charcoal">Search & Filter Professionals</h1>
          <p className="text-sm text-warm-muted">
            Showing only admin-verified professionals stored in Supabase, scored transparently.
          </p>
        </div>

        <button type="button" onClick={detectLocation} className="ss-btn-cream py-2 px-4 text-xs self-start">
          <Navigation className="h-3.5 w-3.5 text-terracotta-bright" />
          {gpsStatus || (customerLat ? 'Update GPS Distance' : 'Use My GPS for Distance')}
        </button>
      </div>

      {/* Comprehensive Search & Filter Panel */}
      <div className="ss-surface rounded-3xl p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-warm-muted mb-1">Name, Service, or Skill</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-warm-muted" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. Rahul, plumbing, wiring"
                className="ss-input py-2 pl-9"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-warm-muted mb-1">Service Category</label>
            <select value={serviceFilter} onChange={(e) => setServiceFilter(e.target.value)} className="ss-input py-2">
              <option value="all">All Services</option>
              {services.map((s) => (
                <option key={s.id} value={s.slug}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-warm-muted mb-1">City</label>
              <input
                type="text"
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                placeholder="City"
                className="ss-input py-2"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-warm-muted mb-1">Locality / Area</label>
              <input
                type="text"
                value={localityFilter}
                onChange={(e) => setLocalityFilter(e.target.value)}
                placeholder="Locality"
                className="ss-input py-2"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-warm-muted mb-1 flex items-center gap-1">
              <SlidersHorizontal className="h-3 w-3" /> Sort By
            </label>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="ss-input py-2">
              <option value="score">AI Recommendation Score</option>
              <option value="rating">Highest Rating</option>
              <option value="distance">Nearest Distance</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 items-end pt-2 border-t border-sand/60">
          <div>
            <label className="block text-[11px] font-semibold text-warm-muted mb-1">Min Rating</label>
            <select value={minRating} onChange={(e) => setMinRating(e.target.value)} className="ss-input py-2">
              <option value="0">Any rating</option>
              <option value="4.5">4.5★ & above</option>
              <option value="4">4.0★ & above</option>
              <option value="3">3.0★ & above</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-warm-muted mb-1">Min Price (₹)</label>
            <input
              type="number"
              min="0"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder="₹0"
              className="ss-input py-2"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-warm-muted mb-1">Max Price (₹)</label>
            <input
              type="number"
              min="0"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="Any"
              className="ss-input py-2"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-warm-muted mb-1">Max Distance (km)</label>
            <input
              type="number"
              min="1"
              value={maxDistanceKm}
              onChange={(e) => setMaxDistanceKm(e.target.value)}
              placeholder={customerLat ? 'e.g. 10' : 'Enable GPS'}
              className="ss-input py-2"
            />
          </div>

          <label className="flex items-center gap-2 rounded-2xl bg-ivory border border-sand px-3 py-2.5 text-xs font-semibold text-charcoal cursor-pointer">
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => setOnlyAvailable(e.target.checked)}
              className="h-4 w-4 accent-olive"
            />
            Online Now Only
          </label>
        </div>
      </div>

      {loading ? (
        <LoadingState label="Searching verified professionals..." />
      ) : results.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No verified professionals match your filters"
          description="Either no professionals are verified in Supabase for this query yet, or your filters are too narrow."
          action={
            <button type="button" onClick={resetAll} className="ss-btn-cream py-2 px-4 text-xs">
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="space-y-4">
          {results.map((pro) => {
            const firstServiceSlug =
              selectedServiceObj?.slug || pro.services?.[0]?.service?.slug || 'electrical';
            return (
              <div key={pro.id} className="ss-surface rounded-3xl p-5 space-y-3">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start gap-4">
                    {pro.avatar_url ? (
                      <img
                        src={pro.avatar_url}
                        alt={pro.full_name}
                        className="h-14 w-14 rounded-2xl object-cover border border-sand shrink-0"
                      />
                    ) : (
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-olive text-base font-bold text-ivory">
                        {getInitials(pro.full_name)}
                      </div>
                    )}

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-lg font-bold text-charcoal">{pro.full_name}</h2>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            pro.is_available
                              ? 'bg-sage-soft text-olive-dark'
                              : 'bg-cream text-warm-muted border border-sand'
                          }`}
                        >
                          {pro.is_available ? 'Available Online' : 'Scheduled Only'}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-charcoal">
                          <Star className="h-3.5 w-3.5 text-terracotta-bright fill-current" />
                          {pro.total_reviews > 0 ? Number(pro.avg_rating).toFixed(1) : 'New'} ({pro.total_reviews})
                        </span>
                      </div>

                      <p className="text-xs text-warm-muted mt-0.5 flex flex-wrap items-center gap-2">
                        <span>{pro.headline || 'Verified Home Service Specialist'}</span>
                        <span>· {pro.experience_years} yrs exp</span>
                        {pro.service_city && (
                          <span className="inline-flex items-center gap-0.5">
                            · <MapPin className="h-3 w-3" /> {pro.service_city}
                          </span>
                        )}
                        {pro.distanceKm !== null && <span>· {pro.distanceKm.toFixed(1)} km away</span>}
                      </p>

                      {pro.skills?.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {pro.skills.slice(0, 6).map((sk) => (
                            <span
                              key={sk}
                              className="rounded-full bg-ivory border border-sand px-2.5 py-0.5 text-[11px] text-charcoal"
                            >
                              {sk}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 md:flex-col md:items-end shrink-0">
                    <div className="text-left md:text-right">
                      <span className="font-display text-2xl font-extrabold text-olive">{pro.score}</span>
                      <span className="text-xs text-warm-muted"> / 100 AI score</span>
                      <p className="text-sm font-bold text-charcoal mt-0.5">{formatCurrency(pro.quotedPrice)} visit</p>
                    </div>
                    <div className="flex gap-2">
                      <Link to={`/customer/professionals/${pro.id}`} className="ss-btn-cream py-2 px-4 text-xs">
                        View Profile
                      </Link>
                      <Link
                        to={`/customer/book?service=${firstServiceSlug}&pro=${pro.id}`}
                        className="ss-btn-olive py-2 px-4 text-xs"
                      >
                        Book <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>

                <p className="rounded-2xl bg-ivory/90 border border-sand/70 px-4 py-2 text-xs text-warm-muted">
                  {pro.summaryReason}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </CustomerLayout>
  );
}
