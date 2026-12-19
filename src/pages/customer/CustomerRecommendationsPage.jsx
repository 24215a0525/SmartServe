import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BrainCircuit, Navigation, Siren, Star } from 'lucide-react';
import CustomerLayout from './CustomerLayout';
import { EmptyState, LoadingState } from '../../components/common/UiPrimitives';
import { useAuth } from '../../context/AuthContext';
import { fetchActiveServices, fetchVerifiedProfessionals } from '../../services/smartserveApi';
import { EMERGENCY_WEIGHTS, NORMAL_WEIGHTS, rankProfessionals } from '../../lib/recommendation';
import { formatCurrency, getInitials } from '../../lib/formatters';

export default function CustomerRecommendationsPage() {
  const { roleProfile } = useAuth();
  const [services, setServices] = useState([]);
  const [professionals, setProfessionals] = useState([]);
  const [loading, setLoading] = useState(true);

  const [serviceSlug, setServiceSlug] = useState('plumbing');
  const [problemDesc, setProblemDesc] = useState('');
  const [city, setCity] = useState(roleProfile?.city || '');
  const [locality, setLocality] = useState(roleProfile?.locality || '');
  const [isEmergency, setIsEmergency] = useState(false);
  const [customerLat, setCustomerLat] = useState(roleProfile?.latitude || null);
  const [customerLng, setCustomerLng] = useState(roleProfile?.longitude || null);
  const [gpsMsg, setGpsMsg] = useState('');

  useEffect(() => {
    Promise.all([fetchActiveServices(), fetchVerifiedProfessionals()])
      .then(([svcs, pros]) => {
        setServices(svcs);
        setProfessionals(pros);
        if (svcs.length && !svcs.some((s) => s.slug === serviceSlug)) {
          setServiceSlug(svcs[0].slug);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const activeService = useMemo(
    () => services.find((s) => s.slug === serviceSlug) || services[0] || null,
    [services, serviceSlug]
  );

  const ranked = useMemo(() => {
    if (!activeService) return [];
    return rankProfessionals(professionals, {
      serviceId: activeService.id,
      serviceName: activeService.name,
      serviceSlug: activeService.slug,
      problemDescription: problemDesc,
      customerLat,
      customerLng,
      customerCity: city,
      customerLocality: locality,
      isEmergency,
    });
  }, [professionals, activeService, problemDesc, customerLat, customerLng, city, locality, isEmergency]);

  const detectLocation = () => {
    if (!navigator.geolocation) return setGpsMsg('Geolocation not supported.');
    setGpsMsg('Requesting GPS...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCustomerLat(pos.coords.latitude);
        setCustomerLng(pos.coords.longitude);
        setGpsMsg(`Using real GPS (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`);
      },
      () => setGpsMsg('GPS permission denied.'),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const weights = isEmergency ? EMERGENCY_WEIGHTS : NORMAL_WEIGHTS;

  return (
    <CustomerLayout>
      <div className="space-y-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-terracotta">
          <BrainCircuit className="h-4 w-4" /> Weighted Multi-Criteria AI Recommendation System
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-charcoal">
          AI Professional Recommendations
        </h1>
        <p className="text-sm text-warm-muted max-w-3xl">
          SmartServe ranks verified professionals from Supabase using transparent weighted scoring across Rating (
          {Math.round(weights.rating * 100)}%), Distance ({Math.round(weights.distance * 100)}%), Availability (
          {Math.round(weights.availability * 100)}%), Skills ({Math.round(weights.skills * 100)}%), and Past Performance
          ({Math.round(weights.performance * 100)}%).
        </p>
      </div>

      {/* Inputs */}
      <div className="ss-surface rounded-3xl p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-3">
          <label className="block text-xs font-semibold text-warm-muted mb-1">Required Service</label>
          <select value={serviceSlug} onChange={(e) => setServiceSlug(e.target.value)} className="ss-input">
            {services.map((s) => (
              <option key={s.id} value={s.slug}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-4">
          <label className="block text-xs font-semibold text-warm-muted mb-1">Problem Description (Skill Match)</label>
          <input
            type="text"
            value={problemDesc}
            onChange={(e) => setProblemDesc(e.target.value)}
            placeholder="e.g. leaking sink pipe, tripping MCB..."
            className="ss-input"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-warm-muted mb-1">Service Locality</label>
          <input
            type="text"
            value={locality}
            onChange={(e) => setLocality(e.target.value)}
            placeholder="Area / Locality"
            className="ss-input"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-warm-muted mb-1">Service City</label>
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="City"
            className="ss-input"
          />
        </div>

        <div className="md:col-span-1">
          <button type="button" onClick={detectLocation} className="ss-btn-cream w-full py-3 px-2 text-xs">
            <Navigation className="h-3.5 w-3.5 text-terracotta-bright" />
            {customerLat ? 'GPS' : 'GPS'}
          </button>
        </div>

        <div className="md:col-span-2">
          <button
            type="button"
            onClick={() => setIsEmergency((v) => !v)}
            className={`w-full py-3 px-3 text-xs ${isEmergency ? 'ss-btn-emergency' : 'ss-btn-cream'}`}
          >
            <Siren className="h-3.5 w-3.5" />
            {isEmergency ? 'Emergency ON' : 'Normal'}
          </button>
        </div>
        {gpsMsg && <p className="md:col-span-12 text-xs text-warm-muted">{gpsMsg}</p>}
      </div>

      {loading ? (
        <LoadingState label="Calculating live recommendation scores..." />
      ) : ranked.length === 0 ? (
        <EmptyState
          icon={BrainCircuit}
          title="No eligible verified professionals found"
          description="Only admin-verified professionals offering the selected service (and currently online in Emergency mode) appear here. SmartServe never displays fabricated scores."
        />
      ) : (
        <div className="space-y-4">
          {ranked.map((pro, idx) => (
            <div key={pro.id} className="ss-surface rounded-3xl p-5 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-olive text-sm font-bold text-ivory">
                    {getInitials(pro.full_name)}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-lg font-bold text-charcoal">{pro.full_name}</h2>
                      {idx === 0 && (
                        <span className="rounded-full bg-sage-soft px-2.5 py-0.5 text-[11px] font-bold text-olive-dark">
                          #1 Best Match
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-charcoal">
                        <Star className="h-3.5 w-3.5 text-terracotta-bright fill-current" />
                        {pro.total_reviews > 0 ? Number(pro.avg_rating).toFixed(1) : 'New'} ({pro.total_reviews})
                      </span>
                    </div>
                    <p className="text-xs text-warm-muted mt-0.5">
                      {pro.experience_years} yrs exp · {pro.is_available ? 'Online now' : 'Scheduled'} ·{' '}
                      {pro.distanceKm !== null ? `${pro.distanceKm.toFixed(1)} km away` : 'Distance pending GPS'}
                    </p>
                    <p className="mt-2 text-xs font-medium text-charcoal">{pro.summaryReason}</p>
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right">
                    <p className="font-display text-2xl font-extrabold text-olive">{pro.score}/100</p>
                    <p className="text-xs font-semibold text-charcoal">{formatCurrency(pro.quotedPrice)}</p>
                  </div>
                  <Link
                    to={`/customer/book?service=${activeService?.slug}&pro=${pro.id}${isEmergency ? '&emergency=1' : ''}`}
                    className="ss-btn-olive py-2.5 px-4 text-xs"
                  >
                    Book <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-3 border-t border-sand/60 text-[11px]">
                {Object.entries(pro.breakdown).map(([key, val]) => (
                  <div key={key}>
                    <div className="flex justify-between capitalize text-warm-muted">
                      <span>{key}</span>
                      <span className="font-bold text-charcoal">{val}%</span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-sand overflow-hidden">
                      <div className="h-full bg-olive rounded-full" style={{ width: `${val}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </CustomerLayout>
  );
}
