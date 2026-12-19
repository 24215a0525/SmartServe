import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CalendarCheck, MapPin, Siren, Zap } from 'lucide-react';
import CustomerLayout from './CustomerLayout';
import { useAuth } from '../../context/AuthContext';
import { CORE_SERVICES, getServiceVisualBySlug } from '../../data/serviceCatalog';
import { fetchCustomerBookings } from '../../services/smartserveApi';
import { EmptyState, LoadingState, StatusBadge } from '../../components/common/UiPrimitives';
import { formatCurrency, formatDateTime } from '../../lib/formatters';

const ServiceVignetteScene = lazy(() => import('../../components/three/ServiceVignetteScene'));

export default function CustomerDashboardPage() {
  const { user, profile } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (!user?.id) {
      setLoading(false);
      return;
    }
    fetchCustomerBookings(user.id)
      .then((rows) => setBookings(rows))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  const activeBookings = bookings.filter(
    (b) => !['Completed', 'Rejected', 'Cancelled'].includes(b.status)
  );
  const primaryActive = activeBookings[0] || null;

  const filteredServices = CORE_SERVICES.filter(
    (s) =>
      !search.trim() ||
      s.fullName.toLowerCase().includes(search.toLowerCase()) ||
      s.description.toLowerCase().includes(search.toLowerCase())
  );

  const firstName = profile?.full_name?.split(' ')[0] || 'there';

  return (
    <CustomerLayout searchValue={search} onSearchChange={setSearch}>
      {/* Welcome Row + Quick Emergency Action (matches top-right of SmartServe_Visual_Reference.png) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-charcoal">
            Welcome back, {firstName}!
          </h1>
          <p className="mt-1 text-sm text-warm-muted">Let&apos;s keep your home in great shape.</p>
        </div>

        <div className="rounded-3xl bg-ivory/90 border border-sand p-3.5 shadow-warm-sm flex flex-wrap items-center gap-3 self-start md:self-auto">
          <div className="flex items-center gap-2 text-xs font-bold text-charcoal pl-1">
            <Zap className="h-4 w-4 text-terracotta-bright" />
            Quick Actions
          </div>
          <Link to="/customer/professionals" className="ss-btn-cream py-2 px-4 text-xs">
            Find Professionals
          </Link>
          <Link to="/customer/book?emergency=1" className="ss-btn-emergency py-2 px-4 text-xs">
            <Siren className="h-3.5 w-3.5" />
            Emergency Booking
          </Link>
        </div>
      </div>

      {/* Prominent Dual Feature Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 rounded-[2rem] ss-sage-card border border-white/75 p-6 shadow-warm grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
          <div className="sm:col-span-7 space-y-3">
            <h2 className="font-display text-2xl font-bold text-charcoal">Book a Service</h2>
            <p className="text-sm text-charcoal/80 leading-relaxed">
              Capture a photo of your issue and get AI-ranked verified professionals near your address.
            </p>
            <div className="pt-1 flex flex-wrap gap-2">
              <Link to="/customer/book" className="ss-btn-olive py-2.5 px-5 text-xs">
                Explore Services <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link to="/customer/recommendations" className="ss-btn-cream py-2.5 px-4 text-xs">
                AI Match Explorer
              </Link>
            </div>
          </div>
          <div className="sm:col-span-5 h-36 rounded-2xl bg-ivory/60 border border-white/70 overflow-hidden">
            <Suspense fallback={<div className="h-full" />}>
              <ServiceVignetteScene serviceSlug="electrical" />
            </Suspense>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-[2rem] ss-surface p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2">
              <h2 className="font-display text-2xl font-bold text-charcoal">Track Your Booking</h2>
              <p className="text-sm text-warm-muted max-w-sm">
                {primaryActive
                  ? `${primaryActive.service?.name || 'Service'} (${primaryActive.booking_code}) is currently ${primaryActive.status}.`
                  : 'Follow your assigned professional in real time once GPS sharing is active.'}
              </p>
            </div>
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-peach/45 text-terracotta-bright">
              <MapPin className="h-6 w-6" />
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-sand/70">
            {primaryActive ? (
              <StatusBadge status={primaryActive.status} isEmergency={primaryActive.booking_type === 'emergency'} />
            ) : (
              <span className="text-xs font-medium text-warm-muted">No active GPS trip in progress</span>
            )}
            <Link
              to={primaryActive ? `/customer/tracking/${primaryActive.id}` : '/customer/tracking'}
              className="ss-btn-cream py-2.5 px-5 text-xs"
            >
              Track Now <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Popular Services Row */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-charcoal">Popular Services</h2>
          <Link to="/services" className="text-xs font-semibold text-olive hover:underline">
            View All →
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {filteredServices.map((svc) => {
            const Icon = svc.icon;
            return (
              <button
                key={svc.slug}
                type="button"
                onClick={() => navigate(`/customer/book?service=${svc.slug}`)}
                className="group rounded-3xl border border-white/80 bg-ivory/90 p-4 text-center shadow-warm-sm transition hover:-translate-y-1 hover:shadow-warm"
              >
                <div
                  className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${svc.accentBg} ${svc.iconColor} transition-transform group-hover:scale-105`}
                >
                  <Icon className="h-7 w-7" />
                </div>
                <p className="mt-3 font-display text-xs font-bold text-charcoal">{svc.fullName}</p>
                <p className="mt-0.5 text-[11px] text-warm-muted">{formatCurrency(svc.basePrice)}+</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Real Bookings Summary */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-charcoal">Recent & Upcoming Bookings</h2>
          <Link to="/customer/bookings" className="text-xs font-semibold text-olive hover:underline">
            All Bookings →
          </Link>
        </div>

        {loading ? (
          <LoadingState label="Fetching your bookings..." />
        ) : bookings.length === 0 ? (
          <EmptyState
            icon={CalendarCheck}
            title="No bookings yet"
            description="When you book an electrical, plumbing, cleaning, painting, carpentry, or appliance repair service, it will appear here."
            action={
              <Link to="/customer/book" className="ss-btn-olive py-2.5 px-5 text-xs">
                Create Your First Booking
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {bookings.slice(0, 4).map((b) => {
              const visual = getServiceVisualBySlug(b.service?.slug);
              const Icon = visual.icon;
              return (
                <Link
                  key={b.id}
                  to={`/customer/bookings/${b.id}`}
                  className="ss-surface rounded-3xl p-5 flex items-center justify-between gap-4 hover:border-olive/40 transition"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${visual.accentBg} ${visual.iconColor}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-display text-sm font-bold text-charcoal truncate">
                        {b.service?.name || 'Home Service'} · {b.booking_code}
                      </p>
                      <p className="text-xs text-warm-muted truncate">
                        {b.professional?.profile?.full_name || 'Awaiting assignment'} ·{' '}
                        {formatDateTime(b.scheduled_for || b.created_at)}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={b.status} isEmergency={b.booking_type === 'emergency'} />
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </CustomerLayout>
  );
}
