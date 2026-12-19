import React, { useCallback, useEffect, useState } from 'react';
import { BadgeCheck, CheckCircle2, FileText, Pencil, Trash2, XCircle } from 'lucide-react';
import AdminLayout from './AdminLayout';
import { AlertBanner, ConfirmModal, EmptyState, LoadingState, StatusBadge } from '../../components/common/UiPrimitives';
import { useAuth } from '../../context/AuthContext';
import {
  adminToggleReviewVisibility,
  adminToggleUserActive,
  adminUpdateComplaint,
  adminUpdateVerification,
  deleteServiceAdmin,
  fetchAdminOverview,
  getSignedStorageUrl,
  updateBookingStatus,
  upsertServiceAdmin,
} from '../../services/smartserveApi';
import { formatCurrency, formatDateTime, getReadableError } from '../../lib/formatters';

function useAdminData() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(() => {
    setLoading(true);
    fetchAdminOverview()
      .then(setData)
      .catch((err) => setError(getReadableError(err)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, loading, error, setError, reload };
}

export function AdminVerificationPage() {
  const { data, loading, error, setError, reload } = useAdminData();
  const [notes, setNotes] = useState({});
  const [docLinks, setDocLinks] = useState({});
  const [msg, setMsg] = useState(null);

  const openSignedDoc = async (proId, kind, path) => {
    if (!path) return;
    const url = await getSignedStorageUrl('verification-docs', path);
    if (url) {
      setDocLinks((prev) => ({ ...prev, [`${proId}_${kind}`]: url }));
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const handleDecision = async (proId, status) => {
    setMsg(null);
    try {
      await adminUpdateVerification(proId, status, notes[proId] || '');
      setMsg({ type: 'success', text: `Professional marked as ${status}.` });
      reload();
    } catch (err) {
      setError(getReadableError(err));
    }
  };

  return (
    <AdminLayout pendingCount={data?.professionals.filter((p) => p.verification_status !== 'verified').length || 0}>
      <h1 className="font-display text-2xl font-extrabold text-charcoal">Professional Verification Queue</h1>
      {error && <AlertBanner type="error" message={error} />}
      {msg && <AlertBanner type="success" message={msg.text} onClose={() => setMsg(null)} />}

      {loading ? (
        <LoadingState />
      ) : !data?.professionals?.length ? (
        <EmptyState icon={BadgeCheck} title="No professionals registered yet" />
      ) : (
        <div className="space-y-4">
          {data.professionals.map((pro) => (
            <div key={pro.id} className="ss-surface rounded-3xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-charcoal">
                    {pro.profile?.full_name || 'Professional'} ({pro.profile?.email})
                  </h2>
                  <p className="text-xs text-warm-muted">
                    {pro.headline || 'No headline'} · {pro.service_city || 'City unset'} · {pro.experience_years} yrs
                    exp
                  </p>
                </div>
                <span className="rounded-full bg-cream border border-sand px-3 py-1 text-xs font-bold uppercase text-olive">
                  {pro.verification_status}
                </span>
              </div>

              <div className="flex flex-wrap gap-3 text-xs">
                <button
                  type="button"
                  disabled={!pro.id_document_path}
                  onClick={() => openSignedDoc(pro.id, 'id', pro.id_document_path)}
                  className="ss-btn-cream py-2 px-4 text-xs"
                >
                  <FileText className="h-3.5 w-3.5" />
                  {pro.id_document_path ? 'Inspect ID Document' : 'No ID Uploaded'}
                </button>
                <button
                  type="button"
                  disabled={!pro.certificate_path}
                  onClick={() => openSignedDoc(pro.id, 'cert', pro.certificate_path)}
                  className="ss-btn-cream py-2 px-4 text-xs"
                >
                  <FileText className="h-3.5 w-3.5" />
                  {pro.certificate_path ? 'Inspect Certificate' : 'No Certificate Uploaded'}
                </button>
                {docLinks[`${pro.id}_id`] && <span className="text-olive self-center">ID link generated</span>}
              </div>

              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                <input
                  type="text"
                  value={notes[pro.id] ?? pro.verification_notes ?? ''}
                  onChange={(e) => setNotes((prev) => ({ ...prev, [pro.id]: e.target.value }))}
                  placeholder="Optional admin verification notes..."
                  className="ss-input py-2 flex-1"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleDecision(pro.id, 'verified')}
                    className="ss-btn-olive py-2 px-4 text-xs"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDecision(pro.id, 'rejected')}
                    className="ss-btn-emergency py-2 px-4 text-xs"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Reject
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}

export function AdminUsersPage() {
  const { data, loading, error, reload } = useAdminData();
  const [search, setSearch] = useState('');

  const handleToggle = async (uid, current) => {
    await adminToggleUserActive(uid, !current);
    reload();
  };

  return (
    <AdminLayout searchValue={search} onSearchChange={setSearch}>
      <h1 className="font-display text-2xl font-extrabold text-charcoal">Customers & Professionals</h1>
      {error && <AlertBanner type="error" message={error} />}
      {loading ? (
        <LoadingState />
      ) : (
        <div className="space-y-6">
          <div className="ss-surface rounded-3xl p-5">
            <h2 className="font-display text-base font-bold text-charcoal mb-3">
              Customers ({data?.customers.length || 0})
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-sand text-warm-muted">
                    <th className="py-2 pr-3">Name</th>
                    <th className="py-2 pr-3">Email</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.customers || [])
                    .filter((c) => !search || c.full_name.toLowerCase().includes(search.toLowerCase()))
                    .map((c) => (
                      <tr key={c.id} className="border-b border-sand/50">
                        <td className="py-2.5 pr-3 font-semibold">{c.full_name}</td>
                        <td className="py-2.5 pr-3">{c.email}</td>
                        <td className="py-2.5 pr-3">{c.is_active ? 'Active' : 'Suspended'}</td>
                        <td className="py-2.5">
                          <button
                            type="button"
                            onClick={() => handleToggle(c.id, c.is_active)}
                            className="ss-btn-cream py-1 px-3 text-[11px]"
                          >
                            {c.is_active ? 'Suspend' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="ss-surface rounded-3xl p-5">
            <h2 className="font-display text-base font-bold text-charcoal mb-3">
              Professionals ({data?.professionals.length || 0})
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-sand text-warm-muted">
                    <th className="py-2 pr-3">Name</th>
                    <th className="py-2 pr-3">City</th>
                    <th className="py-2 pr-3">Verification</th>
                    <th className="py-2 pr-3">Rating</th>
                    <th className="py-2">Account</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.professionals || []).map((p) => (
                    <tr key={p.id} className="border-b border-sand/50">
                      <td className="py-2.5 pr-3 font-semibold">{p.profile?.full_name}</td>
                      <td className="py-2.5 pr-3">{p.service_city || '—'}</td>
                      <td className="py-2.5 pr-3 uppercase font-semibold">{p.verification_status}</td>
                      <td className="py-2.5 pr-3">{p.total_reviews > 0 ? p.avg_rating : '—'}</td>
                      <td className="py-2.5">
                        <button
                          type="button"
                          onClick={() => handleToggle(p.id, p.profile?.is_active)}
                          className="ss-btn-cream py-1 px-3 text-[11px]"
                        >
                          {p.profile?.is_active ? 'Suspend' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

export function AdminServicesPage() {
  const { data, loading, error, setError, reload } = useAdminData();
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [basePrice, setBasePrice] = useState('400');
  const [emergencyPct, setEmergencyPct] = useState('40');
  const [durationMins, setDurationMins] = useState('60');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [msg, setMsg] = useState(null);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setSlug('');
    setCategory('');
    setDescription('');
    setBasePrice('400');
    setEmergencyPct('40');
    setDurationMins('60');
  };

  const startEdit = (svc) => {
    setEditingId(svc.id);
    setName(svc.name || '');
    setSlug(svc.slug || '');
    setCategory(svc.category || '');
    setDescription(svc.description || '');
    setBasePrice(String(svc.base_price ?? 400));
    setEmergencyPct(String(svc.emergency_surcharge_pct ?? 40));
    setDurationMins(String(svc.estimated_duration_mins ?? 60));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setMsg(null);
    setError('');
    try {
      const payload = {
        ...(editingId ? { id: editingId } : {}),
        name: name.trim(),
        slug: (slug || name).trim().toLowerCase().replace(/\s+/g, '-'),
        category: category.trim() || name.trim(),
        description: description.trim(),
        base_price: Number(basePrice) || 400,
        emergency_surcharge_pct: Number(emergencyPct) || 40,
        estimated_duration_mins: Number(durationMins) || 60,
      };
      await upsertServiceAdmin(payload);
      setMsg({ type: 'success', text: editingId ? 'Service updated.' : 'New service category created.' });
      resetForm();
      reload();
    } catch (err) {
      setError(getReadableError(err));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setError('');
    try {
      await deleteServiceAdmin(deleteTarget.id);
      setMsg({ type: 'success', text: `Deleted "${deleteTarget.name}".` });
      setDeleteTarget(null);
      reload();
    } catch (err) {
      setDeleteTarget(null);
      setError(
        `Cannot delete "${deleteTarget.name}" (${getReadableError(err)}). You can disable it instead to preserve booking history.`
      );
    }
  };

  return (
    <AdminLayout>
      <h1 className="font-display text-2xl font-extrabold text-charcoal">Service Category Management</h1>
      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}
      {msg && <AlertBanner type="success" message={msg.text} onClose={() => setMsg(null)} />}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleSave} className="lg:col-span-4 ss-surface rounded-3xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-charcoal">
              {editingId ? 'Edit Service Category' : 'Add Service Category'}
            </h2>
            {editingId && (
              <button type="button" onClick={resetForm} className="text-xs text-terracotta underline">
                Cancel Edit
              </button>
            )}
          </div>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Service Name" className="ss-input" required />
          <input type="text" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="Slug (e.g. pest-control)" className="ss-input" />
          <input type="text" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Category" className="ss-input" />
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[10px] font-semibold text-warm-muted mb-1">Base ₹</label>
              <input type="number" value={basePrice} onChange={(e) => setBasePrice(e.target.value)} className="ss-input py-2" required />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-warm-muted mb-1">Emerg %</label>
              <input type="number" value={emergencyPct} onChange={(e) => setEmergencyPct(e.target.value)} className="ss-input py-2" required />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-warm-muted mb-1">Mins</label>
              <input type="number" value={durationMins} onChange={(e) => setDurationMins(e.target.value)} className="ss-input py-2" required />
            </div>
          </div>
          <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description" className="ss-input" required />
          <button type="submit" className="ss-btn-olive w-full">
            {editingId ? 'Update Service' : 'Save Service'}
          </button>
        </form>

        <div className="lg:col-span-8 ss-surface rounded-3xl p-5">
          {loading ? (
            <LoadingState />
          ) : (
            <div className="space-y-2.5">
              {(data?.services || []).map((s) => (
                <div key={s.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-ivory border border-sand px-4 py-3 text-xs">
                  <div>
                    <p className="font-bold text-sm text-charcoal">{s.name}</p>
                    <p className="text-warm-muted">{s.description}</p>
                    <p className="text-[11px] text-olive mt-0.5">
                      {formatCurrency(s.base_price)} · +{s.emergency_surcharge_pct}% emergency · ~{s.estimated_duration_mins} min
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(s)}
                      className="ss-btn-cream py-1.5 px-3 text-[11px]"
                      title="Edit service"
                    >
                      <Pencil className="h-3 w-3" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => upsertServiceAdmin({ ...s, is_active: !s.is_active }).then(reload)}
                      className="ss-btn-cream py-1.5 px-3 text-[11px]"
                    >
                      {s.is_active ? 'Disable' : 'Enable'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(s)}
                      className="rounded-full bg-terracotta-bright/15 text-terracotta-bright p-2 hover:bg-terracotta-bright hover:text-white transition"
                      aria-label={`Delete ${s.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Service Category?"
        message={`Permanently delete "${deleteTarget?.name}"? Services already linked to historical bookings cannot be deleted and should be disabled instead.`}
        confirmLabel="Delete Service"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </AdminLayout>
  );
}

export function AdminBookingsPage({ emergencyOnly = false }) {
  const { data, loading, error, setError, reload } = useAdminData();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const rows = (data?.bookings || []).filter((b) => {
    if (emergencyOnly && b.booking_type !== 'emergency') return false;
    if (statusFilter !== 'All' && b.status !== statusFilter) return false;
    const q = search.trim().toLowerCase();
    return (
      !q ||
      b.booking_code.toLowerCase().includes(q) ||
      (b.service?.name || '').toLowerCase().includes(q) ||
      (b.customer?.full_name || '').toLowerCase().includes(q)
    );
  });

  const handleAdminStatusChange = async (booking, nextStatus) => {
    try {
      await updateBookingStatus(
        booking.id,
        nextStatus,
        booking.customer_id,
        `Administrator updated booking ${booking.booking_code} status to ${nextStatus}.`
      );
      reload();
    } catch (err) {
      setError(getReadableError(err));
    }
  };

  return (
    <AdminLayout searchValue={search} onSearchChange={setSearch}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-extrabold text-charcoal">
          {emergencyOnly ? 'Emergency Request Queue' : 'All Platform Bookings'}
        </h1>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="ss-input py-2 w-auto min-w-[160px]"
        >
          <option value="All">All Statuses</option>
          {['Pending', 'Accepted', 'On the Way', 'Arrived', 'In Progress', 'Completed', 'Cancelled', 'Rejected'].map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}
      {loading ? (
        <LoadingState />
      ) : rows.length === 0 ? (
        <EmptyState title="No matching bookings" />
      ) : (
        <div className="ss-surface rounded-3xl p-5 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-sand text-warm-muted">
                <th className="py-2 pr-3">Code</th>
                <th className="py-2 pr-3">Service</th>
                <th className="py-2 pr-3">Customer</th>
                <th className="py-2 pr-3">Professional</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Total</th>
                <th className="py-2 pr-3">Created</th>
                <th className="py-2">Admin Override</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((b) => (
                <tr key={b.id} className="border-b border-sand/50">
                  <td className="py-2.5 pr-3 font-semibold">{b.booking_code}</td>
                  <td className="py-2.5 pr-3">{b.service?.name}</td>
                  <td className="py-2.5 pr-3">{b.customer?.full_name}</td>
                  <td className="py-2.5 pr-3">{b.professional?.profile?.full_name || 'Unassigned'}</td>
                  <td className="py-2.5 pr-3">
                    <StatusBadge status={b.status} isEmergency={b.booking_type === 'emergency'} />
                  </td>
                  <td className="py-2.5 pr-3">{formatCurrency(b.total_price)}</td>
                  <td className="py-2.5 pr-3 text-warm-muted">{formatDateTime(b.created_at)}</td>
                  <td className="py-2.5">
                    <select
                      value={b.status}
                      onChange={(e) => handleAdminStatusChange(b, e.target.value)}
                      className="rounded-xl border border-sand bg-ivory px-2 py-1 text-[11px] font-semibold"
                    >
                      {['Pending', 'Accepted', 'On the Way', 'Arrived', 'In Progress', 'Completed', 'Cancelled', 'Rejected'].map(
                        (st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        )
                      )}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  );
}

export function AdminComplaintsPage() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useAdminData();
  const [notes, setNotes] = useState({});

  const updateStatus = async (cId, status) => {
    await adminUpdateComplaint(cId, status, notes[cId] || '', user?.id);
    reload();
  };

  return (
    <AdminLayout>
      <h1 className="font-display text-2xl font-extrabold text-charcoal">Complaint Management</h1>
      {error && <AlertBanner type="error" message={error} />}
      {loading ? (
        <LoadingState />
      ) : !data?.complaints.length ? (
        <EmptyState title="No complaints recorded" />
      ) : (
        <div className="space-y-4">
          {data.complaints.map((c) => (
            <div key={c.id} className="ss-surface rounded-3xl p-5 space-y-3">
              <div className="flex justify-between">
                <div>
                  <p className="font-display text-base font-bold text-charcoal">{c.subject}</p>
                  <p className="text-xs text-warm-muted">
                    Filed by: {c.reporter?.full_name} ({c.reporter?.email})
                  </p>
                </div>
                <span className="rounded-full bg-cream border border-sand px-3 py-1 text-xs font-bold">{c.status}</span>
              </div>
              <p className="text-xs text-charcoal/85">{c.description}</p>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={notes[c.id] ?? c.admin_notes ?? ''}
                  onChange={(e) => setNotes((p) => ({ ...p, [c.id]: e.target.value }))}
                  placeholder="Admin resolution note..."
                  className="ss-input py-2 flex-1 min-w-[200px]"
                />
                <button type="button" onClick={() => updateStatus(c.id, 'Investigating')} className="ss-btn-cream py-2 px-3 text-xs">
                  Investigate
                </button>
                <button type="button" onClick={() => updateStatus(c.id, 'Resolved')} className="ss-btn-olive py-2 px-3 text-xs">
                  Resolve
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}

export function AdminReviewsPage() {
  const { data, loading, error, reload } = useAdminData();

  return (
    <AdminLayout>
      <h1 className="font-display text-2xl font-extrabold text-charcoal">Review Moderation</h1>
      {error && <AlertBanner type="error" message={error} />}
      {loading ? (
        <LoadingState />
      ) : !data?.reviews.length ? (
        <EmptyState title="No customer reviews yet" />
      ) : (
        <div className="space-y-3">
          {data.reviews.map((r) => (
            <div key={r.id} className="ss-surface rounded-3xl p-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-bold text-charcoal">
                  {r.customer?.full_name} → {r.professional?.profile?.full_name} ({'★'.repeat(r.rating)})
                </p>
                <p className="text-xs text-warm-muted mt-0.5">{r.comment || 'No comment'}</p>
              </div>
              <button
                type="button"
                onClick={() => adminToggleReviewVisibility(r.id, !r.is_visible).then(reload)}
                className="ss-btn-cream py-1.5 px-3 text-xs"
              >
                {r.is_visible ? 'Hide Review' : 'Restore Review'}
              </button>
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}

export function AdminReportsPage() {
  const { data, loading, error } = useAdminData();

  if (loading) {
    return (
      <AdminLayout>
        <LoadingState />
      </AdminLayout>
    );
  }

  const byService = (data?.services || []).map((svc) => ({
    name: svc.name,
    count: (data?.bookings || []).filter((b) => b.service_id === svc.id).length,
  }));
  const maxCount = Math.max(1, ...byService.map((s) => s.count));

  return (
    <AdminLayout>
      <h1 className="font-display text-2xl font-extrabold text-charcoal">Platform Reports & Analytics</h1>
      {error && <AlertBanner type="error" message={error} />}

      <div className="ss-surface rounded-3xl p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-charcoal">Bookings Breakdown by Service Category</h2>
        {byService.map((item) => (
          <div key={item.name} className="space-y-1">
            <div className="flex justify-between text-xs font-semibold text-charcoal">
              <span>{item.name}</span>
              <span>{item.count} bookings</span>
            </div>
            <div className="h-2.5 rounded-full bg-cream overflow-hidden">
              <div className="h-full rounded-full bg-olive" style={{ width: `${(item.count / maxCount) * 100}%` }} />
            </div>
          </div>
        ))}
      </div>
    </AdminLayout>
  );
}

export function AdminSettingsPage() {
  const { updatePassword } = useAuth();
  const [pw, setPw] = useState('');
  const [msg, setMsg] = useState(null);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await updatePassword(pw);
      setPw('');
      setMsg({ type: 'success', text: 'Admin password updated.' });
    } catch (err) {
      setMsg({ type: 'error', text: getReadableError(err) });
    }
  };

  return (
    <AdminLayout>
      <h1 className="font-display text-2xl font-extrabold text-charcoal">Administrator Settings</h1>
      {msg && <AlertBanner type={msg.type} message={msg.text} onClose={() => setMsg(null)} />}
      <form onSubmit={handleSave} className="ss-surface rounded-3xl p-6 max-w-md space-y-4">
        <h2 className="font-display text-base font-bold text-charcoal">Change Admin Password</h2>
        <input
          type="password"
          value={pw}
          onChange={(e) => setPw(e.target.value)}
          placeholder="New password (min 6 chars)"
          minLength={6}
          className="ss-input"
          required
        />
        <button type="submit" className="ss-btn-olive">
          Update Password
        </button>
      </form>
    </AdminLayout>
  );
}
