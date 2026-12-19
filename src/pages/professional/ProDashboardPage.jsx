import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, ClipboardList, ShieldAlert, Star } from 'lucide-react';
import ProLayout from './ProLayout';
import { useAuth } from '../../context/AuthContext';
import { fetchProfessionalBookings } from '../../services/smartserveApi';
import { AlertBanner, EmptyState, LoadingState, StatusBadge } from '../../components/common/UiPrimitives';
import { formatCurrency, formatDateTime } from '../../lib/formatters';

const ProToolkitScene = lazy(() => import('../../components/three/ProToolkitScene'));

export default function ProDashboardPage() {
  const { user, profile, roleProfile } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!user?.id) {
      setLoading(false);
      return;
    }
    fetchProfessionalBookings(user.id)
      .then(setBookings)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  const activeBookings = bookings.filter((b) =>
    ['Pending', 'Accepted', 'On the Way', 'Arrived', 'In Progress'].includes(b.status)
  );
  const completedBookings = bookings.filter((b) => b.status === 'Completed');
  const totalEarnings = completedBookings.reduce((sum, b) => sum + (Number(b.total_price) || 0), 0);

  const isVerified = roleProfile?.verification_status === 'verified';
  const isOnline = Boolean(roleProfile?.is_available);
  const firstName = profile?.full_name?.split(' ')[0] || 'Professional';

  const visibleUpcoming = activeBookings.filter((b) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      b.booking_code.toLowerCase().includes(q) ||
      (b.service?.name || '').toLowerCase().includes(q) ||
      (b.customer?.full_name || '').toLowerCase().includes(q)
    );
  });

  return (
    <ProLayout searchValue={search} onSearchChange={setSearch}>
      {/* Verification Warning if not verified */}
      {!isVerified && (
        <AlertBanner
          type="warning"
          title={`Verification status: ${(roleProfile?.verification_status || 'pending').toUpperCase()}`}
          message="Upload your ID proof and skill certificate under Verification. Only admin-verified professionals appear in customer AI recommendations and can accept bookings."
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* Header Row (matches Bottom-Right of SmartServe_Visual_Reference.png) */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-charcoal">
                Hello, {firstName}!
              </h1>
              <p className="mt-1 text-sm text-warm-muted">Ready to take on new bookings?</p>
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold border ${
                  isOnline
                    ? 'bg-sage-soft text-olive-dark border-sage'
                    : 'bg-cream text-warm-muted border-sand'
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${isOnline ? 'bg-olive' : 'bg-warm-muted'}`} />
                {isOnline ? 'Online' : 'Offline'}
              </span>

              <Link
                to="/pro/verification"
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold border ${
                  isVerified
                    ? 'bg-olive text-ivory border-olive'
                    : 'bg-peach/40 text-charcoal border-terracotta/40'
                }`}
              >
                {isVerified ? <BadgeCheck className="h-3.5 w-3.5" /> : <ShieldAlert className="h-3.5 w-3.5" />}
                {isVerified ? 'Verified' : 'Verify Account'}
              </Link>
            </div>
          </div>

          {/* 4 Real KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div className="ss-surface rounded-3xl p-4">
              <p className="font-display text-2xl font-extrabold text-charcoal">{activeBookings.length}</p>
              <p className="text-xs text-warm-muted mt-0.5">Active Bookings</p>
            </div>
            <div className="ss-surface rounded-3xl p-4">
              <p className="font-display text-2xl font-extrabold text-charcoal">{completedBookings.length}</p>
              <p className="text-xs text-warm-muted mt-0.5">Completed</p>
            </div>
            <div className="ss-surface rounded-3xl p-4">
              <p className="font-display text-2xl font-extrabold text-charcoal flex items-center gap-1">
                {roleProfile?.total_reviews > 0 ? Number(roleProfile.avg_rating).toFixed(1) : '—'}
                <Star className="h-4 w-4 text-terracotta-bright fill-current" />
              </p>
              <p className="text-xs text-warm-muted mt-0.5">
                Rating ({roleProfile?.total_reviews || 0})
              </p>
            </div>
            <div className="ss-surface rounded-3xl p-4">
              <p className="font-display text-2xl font-extrabold text-charcoal">
                {formatCurrency(totalEarnings)}
              </p>
              <p className="text-xs text-warm-muted mt-0.5">Completed Value</p>
            </div>
          </div>

          {/* Upcoming Bookings List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-charcoal">Upcoming & Active Bookings</h2>
              <Link to="/pro/bookings" className="text-xs font-semibold text-olive hover:underline">
                View All →
              </Link>
            </div>

            {loading ? (
              <LoadingState label="Loading assigned bookings..." />
            ) : visibleUpcoming.length === 0 ? (
              <EmptyState
                icon={ClipboardList}
                title="No active booking requests"
                description="Ensure your profile is verified, your services & pricing are configured, and Go Online is switched on."
                action={
                  <Link to="/pro/services" className="ss-btn-olive py-2.5 px-5 text-xs">
                    Configure Services & Pricing
                  </Link>
                }
              />
            ) : (
              <div className="space-y-3">
                {visibleUpcoming.slice(0, 4).map((b) => (
                  <div
                    key={b.id}
                    className="ss-surface rounded-3xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-sm font-bold text-charcoal">
                          {b.service?.name} · {b.booking_code}
                        </span>
                        <StatusBadge status={b.status} isEmergency={b.booking_type === 'emergency'} />
                      </div>
                      <p className="text-xs text-warm-muted">
                        Customer: <b className="text-charcoal">{b.customer?.full_name || 'Customer'}</b> ·{' '}
                        {formatDateTime(b.scheduled_for || b.created_at)}
                      </p>
                    </div>
                    <Link to={`/pro/bookings/${b.id}`} className="ss-btn-olive py-2 px-4 text-xs self-start sm:self-auto">
                      View Details <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Accent 3D Toolkit Panel */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-[2rem] ss-sage-card border border-white/80 p-5 shadow-warm">
            <Suspense fallback={<div className="h-[240px]" />}>
              <ProToolkitScene />
            </Suspense>
            <h3 className="font-display text-base font-bold text-charcoal mt-2">Professional Controls</h3>
            <p className="text-xs text-charcoal/80 mt-1 leading-relaxed">
              Review customer problem photos, share live GPS only when travelling to a booking, and verify arrival with
              the customer&apos;s 4-digit OTP.
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <Link to="/pro/services" className="ss-btn-olive py-2.5 text-xs">
                Manage Services & Skills
              </Link>
              <Link to="/pro/availability" className="ss-btn-cream py-2.5 text-xs">
                Set Weekly Availability
              </Link>
            </div>
          </div>
        </div>
      </div>
    </ProLayout>
  );
}
