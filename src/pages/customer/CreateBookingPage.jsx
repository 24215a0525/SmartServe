import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BrainCircuit,
  Calendar,
  CheckCircle2,
  Siren,
  Sparkles,
  Star,
} from 'lucide-react';
import CustomerLayout from './CustomerLayout';
import ProblemPhotoCapture from '../../components/booking/ProblemPhotoCapture';
import ServiceLocationPicker, { formatFullServiceAddress } from '../../components/location/ServiceLocationPicker';
import { AlertBanner, EmptyState, LoadingState } from '../../components/common/UiPrimitives';
import { useAuth } from '../../context/AuthContext';
import { getServiceVisualBySlug } from '../../data/serviceCatalog';
import {
  createBooking,
  fetchActiveServices,
  fetchVerifiedProfessionals,
} from '../../services/smartserveApi';
import { rankProfessionals } from '../../lib/recommendation';
import { calculateBookingPrice } from '../../lib/bookingRules';
import { formatCurrency, getInitials, getReadableError } from '../../lib/formatters';

export default function CreateBookingPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, roleProfile, isConfigured } = useAuth();

  const initialServiceParam = searchParams.get('service') || 'electrical';
  const initialEmergencyParam = searchParams.get('emergency') === '1';
  const initialProParam = searchParams.get('pro') || null;

  const [step, setStep] = useState(1);
  const [services, setServices] = useState([]);
  const [professionals, setProfessionals] = useState([]);
  const [loadingInit, setLoadingInit] = useState(true);

  const [selectedServiceSlug, setSelectedServiceSlug] = useState(initialServiceParam);
  const [bookingType, setBookingType] = useState(initialEmergencyParam ? 'emergency' : 'normal');
  const [description, setDescription] = useState('');
  const [problemImages, setProblemImages] = useState([]);
  const [serviceLocation, setServiceLocation] = useState({
    addressLine: '',
    locality: '',
    city: '',
    state: '',
    postalCode: '',
    lat: null,
    lng: null,
  });
  const [scheduledFor, setScheduledFor] = useState(() => {
    const dt = new Date(Date.now() + 2 * 3600 * 1000);
    return dt.toISOString().slice(0, 16);
  });

  const [selectedProId, setSelectedProId] = useState(initialProParam);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (roleProfile && !serviceLocation.addressLine && !serviceLocation.city) {
      setServiceLocation((prev) => ({
        ...prev,
        addressLine: roleProfile.default_address || prev.addressLine,
        locality: roleProfile.locality || prev.locality,
        city: roleProfile.city || prev.city,
        state: roleProfile.state || prev.state,
        postalCode: roleProfile.postal_code || prev.postalCode,
        lat: roleProfile.latitude ?? prev.lat,
        lng: roleProfile.longitude ?? prev.lng,
      }));
    }
  }, [roleProfile]);

  useEffect(() => {
    let active = true;
    Promise.all([fetchActiveServices(), fetchVerifiedProfessionals()])
      .then(([svcRows, proRows]) => {
        if (!active) return;
        setServices(svcRows);
        setProfessionals(proRows);
        if (svcRows.length && !svcRows.some((s) => s.slug === selectedServiceSlug)) {
          setSelectedServiceSlug(svcRows[0].slug);
        }
      })
      .catch((err) => {
        if (active) setError(getReadableError(err));
      })
      .finally(() => {
        if (active) setLoadingInit(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const activeService = useMemo(
    () => services.find((s) => s.slug === selectedServiceSlug) || services[0] || null,
    [services, selectedServiceSlug]
  );

  const rankedPros = useMemo(() => {
    if (!activeService) return [];
    return rankProfessionals(professionals, {
      serviceId: activeService.id,
      serviceName: activeService.name,
      serviceSlug: activeService.slug,
      problemDescription: description,
      customerLat: serviceLocation.lat,
      customerLng: serviceLocation.lng,
      customerCity: serviceLocation.city,
      customerLocality: serviceLocation.locality,
      isEmergency: bookingType === 'emergency',
    });
  }, [professionals, activeService, description, serviceLocation, bookingType]);

  const selectedPro = useMemo(
    () => rankedPros.find((p) => p.id === selectedProId) || rankedPros[0] || null,
    [rankedPros, selectedProId]
  );

  const handleStepNext = () => {
    setError('');
    if (step === 2 && !description.trim()) {
      setError('Please enter a short description of your household problem.');
      return;
    }
    if (step === 3 && (!serviceLocation.addressLine.trim() || !serviceLocation.locality.trim() || !serviceLocation.city.trim())) {
      setError('Please enter your service address, locality/area, and city.');
      return;
    }
    setStep((s) => Math.min(4, s + 1));
  };

  const handleConfirmBooking = async () => {
    setError('');
    if (!isConfigured) {
      setError('Supabase is not configured. Add credentials to .env to save bookings.');
      return;
    }
    if (!activeService || !selectedPro) {
      setError('Please select a verified professional before confirming.');
      return;
    }

    const pricing = calculateBookingPrice(
      selectedPro.quotedPrice || activeService.base_price,
      bookingType === 'emergency',
      activeService.emergency_surcharge_pct
    );

    const formattedAddress = formatFullServiceAddress(serviceLocation);

    setSubmitting(true);
    try {
      const booking = await createBooking(
        {
          customer_id: user.id,
          professional_id: selectedPro.id,
          service_id: activeService.id,
          booking_type: bookingType,
          problem_description: description.trim(),
          address_text: formattedAddress,
          address_line: serviceLocation.addressLine.trim(),
          locality: serviceLocation.locality.trim(),
          city: serviceLocation.city.trim(),
          state: serviceLocation.state.trim() || null,
          postal_code: serviceLocation.postalCode.trim() || null,
          customer_lat: serviceLocation.lat,
          customer_lng: serviceLocation.lng,
          scheduled_for: bookingType === 'emergency' ? new Date().toISOString() : new Date(scheduledFor).toISOString(),
          ai_match_score: selectedPro.score,
          ai_match_reasons: selectedPro.reasons,
          quoted_price: pricing.quotedPrice,
          emergency_surcharge: pricing.emergencySurcharge,
          total_price: pricing.totalPrice,
        },
        problemImages
      );
      navigate(`/customer/bookings/${booking.id}`, { state: { justCreated: true } });
    } catch (err) {
      setError(getReadableError(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingInit) {
    return (
      <CustomerLayout>
        <LoadingState label="Preparing service catalog and verified professionals..." />
      </CustomerLayout>
    );
  }

  return (
    <CustomerLayout>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/customer/dashboard" className="inline-flex items-center gap-1.5 text-sm font-semibold text-olive hover:underline">
          <ArrowLeft className="h-4 w-4" /> Back to Dashboard
        </Link>

        {/* Stepper Pills */}
        <div className="flex items-center gap-2 text-xs font-semibold">
          {['Service & Type', 'Problem & Photo', 'Location & Time', 'AI Match & Confirm'].map((label, idx) => {
            const sNum = idx + 1;
            const active = sNum === step;
            const done = sNum < step;
            return (
              <button
                key={label}
                type="button"
                onClick={() => sNum < step && setStep(sNum)}
                className={`rounded-full px-3 py-1.5 transition ${
                  active
                    ? 'bg-olive text-ivory'
                    : done
                    ? 'bg-sage-soft text-olive-dark'
                    : 'bg-cream text-warm-muted'
                }`}
              >
                {sNum}. {label}
              </button>
            );
          })}
        </div>
      </div>

      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}

      <div className="ss-surface rounded-[2rem] p-6 sm:p-8 space-y-6">
        {/* STEP 1: SERVICE & BOOKING MODE */}
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <h1 className="font-display text-2xl font-bold text-charcoal">Select Service & Booking Mode</h1>
              <p className="mt-1 text-sm text-warm-muted">
                Choose the service you need and whether this is a scheduled normal booking or an urgent emergency.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setBookingType('normal')}
                className={`text-left rounded-3xl p-5 border transition ${
                  bookingType === 'normal'
                    ? 'bg-olive text-ivory border-olive shadow-warm'
                    : 'bg-ivory border-sand hover:border-olive/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-base font-bold">Normal Booking</span>
                  <Calendar className="h-5 w-5" />
                </div>
                <p className={`mt-1.5 text-xs ${bookingType === 'normal' ? 'text-ivory/80' : 'text-warm-muted'}`}>
                  Pick your preferred date & time. AI ranks all verified professionals by rating, distance, skills, and
                  performance.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setBookingType('emergency')}
                className={`text-left rounded-3xl p-5 border transition ${
                  bookingType === 'emergency'
                    ? 'bg-terracotta-bright text-white border-terracotta-bright shadow-warm'
                    : 'bg-peach/25 border-terracotta/40 hover:border-terracotta-bright'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-base font-bold">Emergency Dispatch</span>
                  <Siren className="h-5 w-5" />
                </div>
                <p className={`mt-1.5 text-xs ${bookingType === 'emergency' ? 'text-white/90' : 'text-warm-muted'}`}>
                  Urgent issue right now. Prioritizes nearby currently online professionals (surcharge applies).
                </p>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {services.map((svc) => {
                const visual = getServiceVisualBySlug(svc.slug);
                const Icon = visual.icon;
                const active = svc.slug === selectedServiceSlug;
                return (
                  <button
                    key={svc.id}
                    type="button"
                    onClick={() => setSelectedServiceSlug(svc.slug)}
                    className={`rounded-3xl p-4 text-left border transition ${
                      active
                        ? 'bg-cream border-olive ring-2 ring-olive/25'
                        : 'bg-ivory/85 border-sand hover:bg-cream/60'
                    }`}
                  >
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br ${visual.accentBg} ${visual.iconColor}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <p className="mt-3 font-display text-sm font-bold text-charcoal">{svc.name}</p>
                    <p className="mt-0.5 text-xs text-warm-muted">Base {formatCurrency(svc.base_price)}</p>
                  </button>
                );
              })}
            </div>

            <div className="flex justify-end">
              <button type="button" onClick={handleStepNext} className="ss-btn-olive">
                Continue to Problem & Photo <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: CAMERA CAPTURE & PROBLEM DESCRIPTION */}
        {step === 2 && (
          <div className="space-y-6">
            <ProblemPhotoCapture
              images={problemImages}
              onImagesChange={setProblemImages}
              description={description}
              onDescriptionChange={setDescription}
            />

            <div className="flex items-center justify-between pt-4 border-t border-sand/70">
              <button type="button" onClick={() => setStep(1)} className="ss-btn-cream">
                Cancel / Back
              </button>
              <button type="button" onClick={handleStepNext} className="ss-btn-olive">
                Continue <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: LOCATION & SCHEDULE */}
        {step === 3 && (
          <div className="space-y-6 max-w-2xl">
            <div>
              <h2 className="font-display text-2xl font-bold text-charcoal">Service Address & Timing</h2>
              <p className="mt-1 text-sm text-warm-muted">
                Enter the exact address where the service is needed. SmartServe matches professionals who cover this
                locality or radius.
              </p>
            </div>

            <ServiceLocationPicker value={serviceLocation} onChange={setServiceLocation} />

            {bookingType === 'normal' ? (
              <div>
                <label className="block text-xs font-semibold text-warm-muted mb-1.5">Preferred Date & Time</label>
                <input
                  type="datetime-local"
                  value={scheduledFor}
                  onChange={(e) => setScheduledFor(e.target.value)}
                  className="ss-input max-w-xs"
                />
              </div>
            ) : (
              <AlertBanner
                type="warning"
                title="Emergency Dispatch Mode"
                message="Only currently available, verified professionals within service range will be recommended. Response depends on real-time partner availability."
              />
            )}

            <div className="flex items-center justify-between pt-4 border-t border-sand/70">
              <button type="button" onClick={() => setStep(2)} className="ss-btn-cream">
                ← Back
              </button>
              <button type="button" onClick={handleStepNext} className="ss-btn-olive">
                Get AI Recommendations <Sparkles className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: AI RECOMMENDATIONS & CONFIRMATION */}
        {step === 4 && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-terracotta">
                  <BrainCircuit className="h-4 w-4" />
                  Weighted AI Recommendation Engine
                </span>
                <h2 className="mt-1 font-display text-2xl font-bold text-charcoal">
                  Recommended {activeService?.name} Professionals
                </h2>
              </div>
              {bookingType === 'emergency' && (
                <span className="rounded-full bg-terracotta-bright px-3.5 py-1.5 text-xs font-bold text-white self-start">
                  Emergency Priority Active
                </span>
              )}
            </div>

            {rankedPros.length === 0 ? (
              <EmptyState
                icon={Siren}
                title={
                  bookingType === 'emergency'
                    ? 'No verified professionals are currently online for emergency dispatch'
                    : 'No verified professionals found for this service yet'
                }
                description="SmartServe never invents placeholder professionals. Try switching to Normal Booking, or register and verify a professional account in the Admin Portal."
                action={
                  bookingType === 'emergency' ? (
                    <button
                      type="button"
                      onClick={() => setBookingType('normal')}
                      className="ss-btn-olive py-2.5 px-5 text-xs"
                    >
                      Switch to Normal Booking
                    </button>
                  ) : (
                    <button type="button" onClick={() => setStep(1)} className="ss-btn-cream py-2.5 px-5 text-xs">
                      Choose Another Service
                    </button>
                  )
                }
              />
            ) : (
              <div className="space-y-4">
                {rankedPros.map((pro, idx) => {
                  const isSelected = selectedPro?.id === pro.id;
                  const pricing = calculateBookingPrice(
                    pro.quotedPrice,
                    bookingType === 'emergency',
                    activeService?.emergency_surcharge_pct
                  );
                  return (
                    <div
                      key={pro.id}
                      onClick={() => setSelectedProId(pro.id)}
                      className={`cursor-pointer rounded-3xl p-5 border transition ${
                        isSelected
                          ? 'bg-cream border-olive ring-2 ring-olive/25 shadow-warm'
                          : 'bg-ivory/90 border-sand hover:border-terracotta/50'
                      }`}
                    >
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="flex items-start gap-4">
                          {pro.avatar_url ? (
                            <img
                              src={pro.avatar_url}
                              alt={pro.full_name}
                              className="h-12 w-12 shrink-0 rounded-2xl object-cover border border-sand"
                            />
                          ) : (
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-olive text-sm font-bold text-ivory">
                              {getInitials(pro.full_name)}
                            </div>
                          )}
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-display text-base font-bold text-charcoal">{pro.full_name}</h3>
                              {idx === 0 && (
                                <span className="rounded-full bg-sage-soft px-2.5 py-0.5 text-[11px] font-bold text-olive-dark">
                                  Top AI Match
                                </span>
                              )}
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                  pro.is_available ? 'bg-sage-soft/70 text-olive-dark' : 'bg-cream text-warm-muted'
                                }`}
                              >
                                {pro.is_available ? 'Online' : 'Scheduled'}
                              </span>
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-charcoal">
                                <Star className="h-3.5 w-3.5 text-terracotta-bright fill-current" />
                                {pro.total_reviews > 0 ? Number(pro.avg_rating).toFixed(1) : 'New'} ({pro.total_reviews})
                              </span>
                            </div>
                            <p className="text-xs text-warm-muted mt-0.5">
                              {pro.headline || 'Verified Service Professional'} · {pro.experience_years} yrs exp
                              {pro.distanceKm !== null ? ` · ${pro.distanceKm.toFixed(1)} km away` : ''}
                            </p>
                            {pro.summaryReason && (
                              <p className="mt-1.5 text-xs text-charcoal/90">{pro.summaryReason}</p>
                            )}
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {(pro.skills || []).slice(0, 4).map((sk) => (
                                <span key={sk} className="rounded-full bg-cream border border-sand px-2 py-0.5 text-[10px] font-semibold text-olive">
                                  {sk}
                                </span>
                              ))}
                              {pro.reasons.map((r) => (
                                <span key={r} className="rounded-full bg-ivory border border-sand px-2.5 py-0.5 text-[11px] text-charcoal">
                                  {r}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between md:flex-col md:items-end gap-2 shrink-0">
                          <div className="text-left md:text-right">
                            <span className="font-display text-2xl font-extrabold text-olive">{pro.score}</span>
                            <span className="text-xs text-warm-muted"> / 100 AI score</span>
                          </div>
                          <div className="text-right">
                            <p className="font-display text-sm font-bold text-charcoal">
                              {formatCurrency(pricing.totalPrice)}
                            </p>
                            {pricing.emergencySurcharge > 0 && (
                              <p className="text-[11px] text-terracotta-bright">
                                Includes {formatCurrency(pricing.emergencySurcharge)} emergency fee
                              </p>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Transparent Breakdown Bars */}
                      <div className="mt-4 pt-3 border-t border-sand/60 grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px]">
                        {Object.entries(pro.breakdown).map(([factor, val]) => (
                          <div key={factor}>
                            <div className="flex justify-between capitalize text-warm-muted">
                              <span>{factor}</span>
                              <span className="font-semibold text-charcoal">{val}%</span>
                            </div>
                            <div className="mt-1 h-1.5 rounded-full bg-sand overflow-hidden">
                              <div className="h-full bg-olive rounded-full" style={{ width: `${val}%` }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-sand/70">
              <button type="button" onClick={() => setStep(3)} className="ss-btn-cream">
                ← Back
              </button>
              <button
                type="button"
                disabled={submitting || !selectedPro}
                onClick={handleConfirmBooking}
                className={bookingType === 'emergency' ? 'ss-btn-emergency' : 'ss-btn-olive'}
              >
                {submitting ? 'Confirming Booking...' : 'Confirm & Request Professional'}
                <CheckCircle2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </CustomerLayout>
  );
}
