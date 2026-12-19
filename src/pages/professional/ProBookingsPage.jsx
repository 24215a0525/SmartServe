import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ClipboardList } from 'lucide-react';
import ProLayout from './ProLayout';
import { useAuth } from '../../context/AuthContext';
import { fetchProfessionalBookings } from '../../services/smartserveApi';
import { EmptyState, LoadingState, StatusBadge } from '../../components/common/UiPrimitives';
import { formatCurrency, formatDateTime } from '../../lib/formatters';

export default function ProBookingsPage() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('All');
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

  const filtered = bookings.filter((b) => {
    const matchesTab =
      tab === 'All' ||
      (tab === 'Requests' && b.status === 'Pending') ||
      (tab === 'Accepted' && b.status === 'Accepted') ||
      (tab === 'Active Services' && ['On the Way', 'Arrived', 'In Progress'].includes(b.status)) ||
      (tab === 'Completed' && b.status === 'Completed') ||
      (tab === 'Closed' && ['Rejected', 'Cancelled'].includes(b.status));
    const q = search.trim().toLowerCase();
    const matchesQ =
      !q ||
      b.booking_code.toLowerCase().includes(q) ||
      (b.service?.name || '').toLowerCase().includes(q) ||
      (b.customer?.full_name || '').toLowerCase().includes(q);
    return matchesTab && matchesQ;
  });

  return (
    <ProLayout searchValue={search} onSearchChange={setSearch}>
      <div>
        <h1 className="font-display text-2xl font-extrabold text-charcoal">Booking Requests & Active Jobs</h1>
        <p className="text-sm text-warm-muted">
          Inspect customer requirements, uploaded problem photos, and manage real-time job progress.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {['All', 'Requests', 'Accepted', 'Active Services', 'Completed', 'Closed'].map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-full px-4 py-2 text-xs font-semibold border transition ${
              tab === t ? 'bg-olive text-ivory border-olive' : 'bg-ivory border-sand text-charcoal hover:bg-cream'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingState label="Loading bookings..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No bookings in this category"
          description="Incoming customer requests and accepted jobs will show up here."
        />
      ) : (
        <div className="space-y-3.5">
          {filtered.map((b) => (
            <div
              key={b.id}
              className="ss-surface rounded-3xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-base font-bold text-charcoal">
                    {b.service?.name} · {b.booking_code}
                  </span>
                  <StatusBadge status={b.status} isEmergency={b.booking_type === 'emergency'} />
                </div>
                <p className="text-xs text-warm-muted">
                  Customer: <b className="text-charcoal">{b.customer?.full_name || 'Customer'}</b> ·{' '}
                  {formatDateTime(b.scheduled_for || b.created_at)} · {formatCurrency(b.total_price)}
                </p>
                <p className="text-xs text-charcoal/80 line-clamp-1">{b.problem_description}</p>
              </div>
              <Link to={`/pro/bookings/${b.id}`} className="ss-btn-olive py-2.5 px-4 text-xs self-start md:self-auto">
                Open Job <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))}
        </div>
      )}
    </ProLayout>
  );
}
