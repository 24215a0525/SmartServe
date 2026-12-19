import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, MapPin, Plus } from 'lucide-react';
import CustomerLayout from './CustomerLayout';
import { useAuth } from '../../context/AuthContext';
import { fetchCustomerBookings } from '../../services/smartserveApi';
import { EmptyState, LoadingState, StatusBadge } from '../../components/common/UiPrimitives';
import { formatCurrency, formatDateTime } from '../../lib/formatters';

export default function CustomerBookingsPage() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!user?.id) {
      setLoading(false);
      return;
    }
    fetchCustomerBookings(user.id)
      .then(setBookings)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  const filtered = bookings.filter((b) => {
    const matchesTab =
      filter === 'All' ||
      (filter === 'Active' && !['Completed', 'Rejected', 'Cancelled'].includes(b.status)) ||
      (filter === 'Completed' && b.status === 'Completed') ||
      (filter === 'Closed' && ['Rejected', 'Cancelled'].includes(b.status));
    const q = search.trim().toLowerCase();
    const matchesQ =
      !q ||
      b.booking_code.toLowerCase().includes(q) ||
      (b.service?.name || '').toLowerCase().includes(q) ||
      (b.problem_description || '').toLowerCase().includes(q);
    return matchesTab && matchesQ;
  });

  return (
    <CustomerLayout searchValue={search} onSearchChange={setSearch}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-charcoal">My Bookings</h1>
          <p className="text-sm text-warm-muted">Track active requests, live GPS arrivals, and completed history.</p>
        </div>
        <Link to="/customer/book" className="ss-btn-olive py-2.5 px-5 text-xs self-start">
          <Plus className="h-4 w-4" /> New Booking
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {['All', 'Active', 'Completed', 'Closed'].map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`rounded-full px-4 py-2 text-xs font-semibold border transition ${
              filter === tab
                ? 'bg-olive text-ivory border-olive'
                : 'bg-ivory/85 text-charcoal border-sand hover:bg-cream'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingState label="Loading your bookings..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="No bookings match this view"
          description="Create a new normal or emergency booking to connect with a verified professional."
          action={
            <Link to="/customer/book" className="ss-btn-olive py-2.5 px-5 text-xs">
              Book a Service
            </Link>
          }
        />
      ) : (
        <div className="space-y-3.5">
          {filtered.map((b) => (
            <div key={b.id} className="ss-surface rounded-3xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-display text-base font-bold text-charcoal">
                    {b.service?.name || 'Service'} · {b.booking_code}
                  </span>
                  <StatusBadge status={b.status} isEmergency={b.booking_type === 'emergency'} />
                </div>
                <p className="text-xs text-warm-muted">
                  Professional: <b className="text-charcoal">{b.professional?.profile?.full_name || 'Pending assignment'}</b> ·{' '}
                  {formatDateTime(b.scheduled_for || b.created_at)} · {formatCurrency(b.total_price)}
                </p>
                <p className="text-xs text-charcoal/80 line-clamp-1">{b.problem_description}</p>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                {['Accepted', 'On the Way', 'Arrived', 'In Progress'].includes(b.status) && (
                  <Link to={`/customer/tracking/${b.id}`} className="ss-btn-cream py-2 px-4 text-xs">
                    <MapPin className="h-3.5 w-3.5 text-terracotta-bright" /> Live Tracking
                  </Link>
                )}
                <Link to={`/customer/bookings/${b.id}`} className="ss-btn-olive py-2 px-4 text-xs">
                  View Details
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </CustomerLayout>
  );
}
