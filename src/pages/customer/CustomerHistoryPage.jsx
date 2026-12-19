import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { History, Plus, Star } from 'lucide-react';
import CustomerLayout from './CustomerLayout';
import { useAuth } from '../../context/AuthContext';
import { fetchCustomerBookings } from '../../services/smartserveApi';
import { EmptyState, LoadingState, StatusBadge } from '../../components/common/UiPrimitives';
import { formatCurrency, formatDateTime } from '../../lib/formatters';

export default function CustomerHistoryPage() {
  const { user } = useAuth();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) {
      setLoading(false);
      return;
    }
    fetchCustomerBookings(user.id)
      .then((rows) => setHistory(rows.filter((b) => ['Completed', 'Cancelled', 'Rejected'].includes(b.status))))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <CustomerLayout>
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-charcoal">Booking History</h1>
          <p className="text-sm text-warm-muted">Completed, cancelled, and closed service requests.</p>
        </div>
        <Link to="/customer/book" className="ss-btn-olive py-2.5 px-4 text-xs">
          <Plus className="h-4 w-4" /> Book Again
        </Link>
      </div>

      {loading ? (
        <LoadingState label="Loading booking history..." />
      ) : history.length === 0 ? (
        <EmptyState
          icon={History}
          title="No past bookings yet"
          description="Completed and closed bookings will appear here along with ratings and receipts."
        />
      ) : (
        <div className="space-y-3">
          {history.map((b) => {
            const review = Array.isArray(b.review) ? b.review[0] : b.review;
            return (
              <div
                key={b.id}
                className="ss-surface rounded-3xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-base font-bold text-charcoal">
                      {b.service?.name} · {b.booking_code}
                    </span>
                    <StatusBadge status={b.status} isEmergency={b.booking_type === 'emergency'} />
                  </div>
                  <p className="text-xs text-warm-muted">
                    Professional: {b.professional?.profile?.full_name || 'Unassigned'} ·{' '}
                    {formatDateTime(b.completed_at || b.created_at)} · {formatCurrency(b.total_price)}
                  </p>
                  {review && (
                    <p className="text-xs font-semibold text-olive inline-flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 text-terracotta-bright fill-current" /> Rated {review.rating}/5
                    </p>
                  )}
                </div>

                <div className="flex gap-2">
                  <Link to={`/customer/bookings/${b.id}`} className="ss-btn-cream py-2 px-4 text-xs">
                    {b.status === 'Completed' && !review ? 'Rate & View' : 'View Details'}
                  </Link>
                  <Link to={`/customer/book?service=${b.service?.slug || 'electrical'}`} className="ss-btn-olive py-2 px-4 text-xs">
                    Rebook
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
