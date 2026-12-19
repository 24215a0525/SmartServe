import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  CalendarCheck,
  CheckCircle2,
  MessageSquareWarning,
  Siren,
  Users,
  Wrench,
} from 'lucide-react';
import AdminLayout from './AdminLayout';
import { AlertBanner, EmptyState, LoadingState, StatusBadge } from '../../components/common/UiPrimitives';
import { fetchAdminOverview } from '../../services/smartserveApi';
import { formatDateTime, getReadableError } from '../../lib/formatters';

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchAdminOverview()
      .then(setData)
      .catch((err) => setError(getReadableError(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <AdminLayout>
        <LoadingState label="Loading live platform metrics..." />
      </AdminLayout>
    );
  }

  if (error || !data) {
    return (
      <AdminLayout>
        <AlertBanner
          type="error"
          title="Unable to load admin overview"
          message={error || 'Ensure Supabase credentials and admin RLS access are configured.'}
        />
      </AdminLayout>
    );
  }

  const pendingPros = data.professionals.filter((p) => p.verification_status !== 'verified');
  const emergencyBookings = data.bookings.filter((b) => b.booking_type === 'emergency');
  const completedBookings = data.bookings.filter((b) => b.status === 'Completed');
  const openComplaints = data.complaints.filter((c) => c.status === 'Open' || c.status === 'Investigating');

  const kpis = [
    { label: 'Customers', value: data.customers.length, icon: Users },
    { label: 'Professionals', value: data.professionals.length, icon: Wrench },
    { label: 'Pending Verifications', value: pendingPros.length, icon: BadgeCheck },
    { label: 'Total Bookings', value: data.bookings.length, icon: CalendarCheck },
    { label: 'Emergency Requests', value: emergencyBookings.length, icon: Siren },
    { label: 'Completed Jobs', value: completedBookings.length, icon: CheckCircle2 },
    { label: 'Open Complaints', value: openComplaints.length, icon: MessageSquareWarning },
  ];

  return (
    <AdminLayout pendingCount={pendingPros.length}>
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-charcoal">
          Administrator Console
        </h1>
        <p className="text-sm text-warm-muted mt-1">
          All counts and activity tables reflect live PostgreSQL records.
        </p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {kpis.map(({ label, value, icon: Icon }) => (
          <div key={label} className="ss-surface rounded-3xl p-4">
            <Icon className="h-4 w-4 text-olive mb-2" />
            <p className="font-display text-2xl font-extrabold text-charcoal">{value}</p>
            <p className="text-[11px] text-warm-muted mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Pending Verification Queue */}
        <div className="lg:col-span-5 ss-surface rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-charcoal">Pending Verifications</h2>
            <Link to="/admin/verifications" className="text-xs font-semibold text-olive hover:underline">
              Review Queue →
            </Link>
          </div>

          {pendingPros.length === 0 ? (
            <EmptyState title="No pending verifications" description="All professionals are verified." />
          ) : (
            <div className="space-y-2.5">
              {pendingPros.slice(0, 5).map((p) => (
                <div key={p.id} className="rounded-2xl bg-ivory border border-sand p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-charcoal">{p.profile?.full_name || 'Professional'}</p>
                    <p className="text-xs text-warm-muted">
                      {p.service_city || 'City unset'} · {p.verification_status}
                    </p>
                  </div>
                  <Link to="/admin/verifications" className="ss-btn-cream py-1.5 px-3 text-xs">
                    Inspect
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Bookings Activity */}
        <div className="lg:col-span-7 ss-surface rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-charcoal">Recent Platform Bookings</h2>
            <Link to="/admin/bookings" className="text-xs font-semibold text-olive hover:underline">
              Manage All →
            </Link>
          </div>

          {data.bookings.length === 0 ? (
            <EmptyState title="No bookings recorded yet" description="New customer bookings will appear here." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-sand text-warm-muted">
                    <th className="py-2 pr-3">Code</th>
                    <th className="py-2 pr-3">Service</th>
                    <th className="py-2 pr-3">Customer</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {data.bookings.slice(0, 8).map((b) => (
                    <tr key={b.id} className="border-b border-sand/50">
                      <td className="py-2.5 pr-3 font-semibold">{b.booking_code}</td>
                      <td className="py-2.5 pr-3">{b.service?.name}</td>
                      <td className="py-2.5 pr-3">{b.customer?.full_name}</td>
                      <td className="py-2.5 pr-3">
                        <StatusBadge status={b.status} isEmergency={b.booking_type === 'emergency'} />
                      </td>
                      <td className="py-2.5 text-warm-muted">{formatDateTime(b.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
