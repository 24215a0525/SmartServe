import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BadgeCheck, CalendarClock, MapPin, Star } from 'lucide-react';
import CustomerLayout from './CustomerLayout';
import { AlertBanner, EmptyState, LoadingState } from '../../components/common/UiPrimitives';
import { fetchProfessionalById, fetchReviewsForProfessional } from '../../services/smartserveApi';
import { formatCurrency, getInitials, getReadableError } from '../../lib/formatters';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function CustomerProDetailPage() {
  const { id } = useParams();
  const [pro, setPro] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([fetchProfessionalById(id), fetchReviewsForProfessional(id)])
      .then(([p, r]) => {
        setPro(p);
        setReviews(r);
      })
      .catch((err) => setError(getReadableError(err)))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <CustomerLayout>
        <LoadingState label="Loading professional profile..." />
      </CustomerLayout>
    );
  }

  if (error || !pro) {
    return (
      <CustomerLayout>
        <AlertBanner type="error" title="Profile unavailable" message={error || 'Professional not found.'} />
      </CustomerLayout>
    );
  }

  const fullName = pro.profile?.full_name || 'Verified Professional';
  const primarySlug = pro.services?.[0]?.service?.slug || 'electrical';

  return (
    <CustomerLayout>
      <Link
        to="/customer/professionals"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-olive hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Search Professionals
      </Link>

      <div className="ss-surface rounded-[2rem] p-6 sm:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 border-b border-sand pb-6">
          <div className="flex items-start gap-4">
            {pro.profile?.avatar_url ? (
              <img
                src={pro.profile.avatar_url}
                alt={fullName}
                className="h-16 w-16 rounded-3xl object-cover border border-sand"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-olive text-xl font-bold text-ivory">
                {getInitials(fullName)}
              </div>
            )}

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-extrabold text-charcoal">{fullName}</h1>
                {pro.verification_status === 'verified' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-sage-soft px-3 py-1 text-xs font-bold text-olive-dark">
                    <BadgeCheck className="h-3.5 w-3.5" /> Admin Verified
                  </span>
                )}
              </div>
              <p className="text-sm text-warm-muted mt-0.5">{pro.headline || 'Home Service Specialist'}</p>
              <div className="mt-2 flex flex-wrap gap-3 text-xs text-charcoal">
                <span className="inline-flex items-center gap-1 font-semibold">
                  <Star className="h-3.5 w-3.5 text-terracotta-bright fill-current" />
                  {pro.total_reviews > 0 ? `${Number(pro.avg_rating).toFixed(1)} (${pro.total_reviews} reviews)` : 'No reviews yet'}
                </span>
                <span>· {pro.experience_years} yrs experience</span>
                <span>· {pro.completed_jobs} completed jobs</span>
                {pro.service_city && (
                  <span className="inline-flex items-center gap-1">
                    · <MapPin className="h-3.5 w-3.5 text-terracotta" /> {pro.service_city} ({pro.service_radius_km} km)
                  </span>
                )}
              </div>
            </div>
          </div>

          <Link to={`/customer/book?service=${primarySlug}&pro=${pro.id}`} className="ss-btn-olive self-start">
            Book This Professional <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-5">
            <div>
              <h2 className="font-display text-base font-bold text-charcoal">About</h2>
              <p className="mt-1.5 text-sm text-warm-muted leading-relaxed">
                {pro.bio || 'No biography added yet.'}
              </p>
            </div>

            {pro.skills?.length > 0 && (
              <div>
                <h2 className="font-display text-base font-bold text-charcoal">Skills & Expertise</h2>
                <div className="mt-2 flex flex-wrap gap-2">
                  {pro.skills.map((s) => (
                    <span key={s} className="rounded-full bg-ivory border border-sand px-3 py-1 text-xs font-medium">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {(pro.service_area_rows?.length > 0 || pro.service_areas?.length > 0 || pro.service_locality) && (
              <div>
                <h2 className="font-display text-base font-bold text-charcoal">Service Coverage Areas</h2>
                <p className="text-xs text-warm-muted mt-1">
                  {pro.business_address ? `Base: ${pro.business_address} · ` : ''}
                  Coverage radius: {pro.service_radius_km || 15} km
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {pro.service_area_rows?.length
                    ? pro.service_area_rows.map((a) => (
                        <span key={a.id} className="rounded-full bg-sage-soft/60 px-3 py-1 text-xs font-semibold text-olive-dark">
                          {a.locality}, {a.city} ({a.radius_km} km)
                        </span>
                      ))
                    : (pro.service_areas?.length ? pro.service_areas : [pro.service_locality]).filter(Boolean).map((area) => (
                        <span key={area} className="rounded-full bg-sage-soft/60 px-3 py-1 text-xs font-semibold text-olive-dark">
                          {area}{pro.service_city ? `, ${pro.service_city}` : ''}
                        </span>
                      ))}
                </div>
              </div>
            )}

            <div>
              <h2 className="font-display text-base font-bold text-charcoal mb-2">Customer Reviews</h2>
              {reviews.length === 0 ? (
                <EmptyState icon={Star} title="No reviews yet" description="Reviews appear after completed services." />
              ) : (
                <div className="space-y-3">
                  {reviews.map((r) => (
                    <div key={r.id} className="rounded-2xl bg-ivory border border-sand p-4">
                      <div className="flex justify-between text-xs font-bold">
                        <span>{r.customer?.full_name || 'Customer'}</span>
                        <span className="text-terracotta-bright">{'★'.repeat(r.rating)}</span>
                      </div>
                      <p className="mt-1 text-xs text-warm-muted">{r.comment || 'No written comment.'}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-3xl bg-ivory border border-sand p-5 space-y-3">
              <h2 className="font-display text-base font-bold text-charcoal">Services & Rates</h2>
              {pro.services?.length ? (
                pro.services.map((item) => (
                  <div key={item.id} className="flex items-center justify-between text-xs py-2 border-b border-sand/60 last:border-0">
                    <div>
                      <p className="font-bold text-charcoal">{item.service?.name}</p>
                      <p className="text-warm-muted">{item.years_experience} yrs experience</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-olive">{formatCurrency(item.custom_price ?? item.service?.base_price)}</p>
                      <Link
                        to={`/customer/book?service=${item.service?.slug}&pro=${pro.id}`}
                        className="text-[11px] font-semibold text-terracotta hover:underline"
                      >
                        Book →
                      </Link>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-warm-muted">No individual services configured yet.</p>
              )}
            </div>

            <div className="rounded-3xl bg-ivory border border-sand p-5 space-y-3">
              <h2 className="font-display text-base font-bold text-charcoal flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-olive" /> Weekly Availability
              </h2>
              {pro.availability?.length ? (
                <div className="space-y-1.5 text-xs">
                  {pro.availability.map((a) => (
                    <div key={a.day_of_week} className="flex justify-between">
                      <span className="font-semibold text-charcoal">{DAYS[a.day_of_week]}</span>
                      <span className="text-warm-muted">
                        {a.is_available
                          ? `${String(a.start_time).slice(0, 5)} – ${String(a.end_time).slice(0, 5)}`
                          : 'Unavailable'}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-warm-muted">Weekly schedule not published yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </CustomerLayout>
  );
}
