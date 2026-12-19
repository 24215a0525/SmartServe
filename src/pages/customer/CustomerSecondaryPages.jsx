import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bell, CheckCheck, MessageSquareWarning, Star, User } from 'lucide-react';
import CustomerLayout from './CustomerLayout';
import { AlertBanner, EmptyState, LoadingState } from '../../components/common/UiPrimitives';
import { useAuth } from '../../context/AuthContext';
import {
  fetchCustomerBookings,
  fetchCustomerReviews,
  fetchNotifications,
  fetchUserComplaints,
  markAllNotificationsRead,
  markNotificationRead,
  submitComplaint,
  updateBaseProfile,
  updateCustomerProfile,
} from '../../services/smartserveApi';
import { formatRelativeTime, getReadableError } from '../../lib/formatters';

export function CustomerNotificationsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    if (!user?.id) return setLoading(false);
    fetchNotifications(user.id)
      .then(setItems)
      .finally(() => setLoading(false));
  };

  useEffect(load, [user]);

  return (
    <CustomerLayout>
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-extrabold text-charcoal">Notifications</h1>
        {items.some((n) => !n.is_read) && (
          <button
            type="button"
            onClick={() => markAllNotificationsRead(user.id).then(load)}
            className="ss-btn-cream py-2 px-4 text-xs"
          >
            <CheckCheck className="h-3.5 w-3.5" /> Mark all read
          </button>
        )}
      </div>

      {loading ? (
        <LoadingState />
      ) : items.length === 0 ? (
        <EmptyState icon={Bell} title="No notifications yet" description="Booking updates and alerts will appear here." />
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div
              key={n.id}
              onClick={() => !n.is_read && markNotificationRead(n.id).then(load)}
              className={`cursor-pointer rounded-3xl border p-4 transition ${
                n.is_read ? 'bg-ivory/75 border-sand' : 'bg-peach/25 border-terracotta/40 shadow-warm-sm'
              }`}
            >
              <div className="flex items-center justify-between">
                <p className="font-display text-sm font-bold text-charcoal">{n.title}</p>
                <span className="text-[11px] text-warm-muted">{formatRelativeTime(n.created_at)}</span>
              </div>
              <p className="mt-1 text-xs text-warm-muted">{n.message}</p>
            </div>
          ))}
        </div>
      )}
    </CustomerLayout>
  );
}

export function CustomerReviewsPage() {
  const { user } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) return setLoading(false);
    fetchCustomerReviews(user.id)
      .then(setReviews)
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <CustomerLayout>
      <h1 className="font-display text-2xl font-extrabold text-charcoal">My Reviews & Ratings</h1>
      {loading ? (
        <LoadingState />
      ) : reviews.length === 0 ? (
        <EmptyState
          icon={Star}
          title="No reviews submitted yet"
          description="You can rate and review a professional once a booking is marked Completed."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reviews.map((r) => (
            <div key={r.id} className="ss-surface rounded-3xl p-5 space-y-2">
              <div className="flex items-center justify-between">
                <p className="font-display text-sm font-bold text-charcoal">
                  {r.professional?.profile?.full_name || 'Professional'} · {r.booking?.service?.name}
                </p>
                <span className="text-sm font-bold text-terracotta-bright">{'★'.repeat(r.rating)}</span>
              </div>
              <p className="text-xs text-warm-muted">{r.comment || 'No written comment.'}</p>
            </div>
          ))}
        </div>
      )}
    </CustomerLayout>
  );
}

export function CustomerComplaintsPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [complaints, setComplaints] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [bookingId, setBookingId] = useState(searchParams.get('booking') || '');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);

  const load = () => {
    if (!user?.id) return;
    Promise.all([fetchUserComplaints(user.id), fetchCustomerBookings(user.id)]).then(([c, b]) => {
      setComplaints(c);
      setBookings(b);
    });
  };

  useEffect(load, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      await submitComplaint({
        booking_id: bookingId || null,
        filed_by: user.id,
        subject: subject.trim(),
        description: description.trim(),
      });
      setSubject('');
      setDescription('');
      setMsg({ type: 'success', text: 'Complaint submitted for administrator review.' });
      load();
    } catch (err) {
      setMsg({ type: 'error', text: getReadableError(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <CustomerLayout>
      <h1 className="font-display text-2xl font-extrabold text-charcoal">Complaints & Resolution</h1>
      {msg && <AlertBanner type={msg.type} message={msg.text} onClose={() => setMsg(null)} />}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleSubmit} className="lg:col-span-5 ss-surface rounded-3xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-charcoal">File a Complaint</h2>
          <div>
            <label className="block text-xs font-semibold text-warm-muted mb-1">Related Booking (Optional)</label>
            <select value={bookingId} onChange={(e) => setBookingId(e.target.value)} className="ss-input">
              <option value="">General Platform Issue</option>
              {bookings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.booking_code} · {b.service?.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-warm-muted mb-1">Subject</label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="ss-input"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-warm-muted mb-1">Details</label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="ss-input"
              required
            />
          </div>
          <button type="submit" disabled={saving} className="ss-btn-olive w-full">
            {saving ? 'Submitting...' : 'Submit Complaint'}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-3">
          {complaints.length === 0 ? (
            <EmptyState
              icon={MessageSquareWarning}
              title="No complaints filed"
              description="Any booking or service disputes you submit will be tracked here."
            />
          ) : (
            complaints.map((c) => (
              <div key={c.id} className="ss-surface rounded-3xl p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="font-display text-sm font-bold text-charcoal">{c.subject}</p>
                  <span className="rounded-full bg-cream border border-sand px-3 py-1 text-xs font-semibold text-olive">
                    {c.status}
                  </span>
                </div>
                <p className="text-xs text-warm-muted">{c.description}</p>
                {c.admin_notes && (
                  <p className="rounded-2xl bg-sage-soft/50 p-3 text-xs text-olive-dark">
                    Admin Note: {c.admin_notes}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </CustomerLayout>
  );
}

export function CustomerProfilePage() {
  const { user, profile, roleProfile, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [address, setAddress] = useState(roleProfile?.default_address || '');
  const [locality, setLocality] = useState(roleProfile?.locality || '');
  const [city, setCity] = useState(roleProfile?.city || '');
  const [stateName, setStateName] = useState(roleProfile?.state || '');
  const [postalCode, setPostalCode] = useState(roleProfile?.postal_code || '');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    setFullName(profile?.full_name || '');
    setPhone(profile?.phone || '');
    setAddress(roleProfile?.default_address || '');
    setLocality(roleProfile?.locality || '');
    setCity(roleProfile?.city || '');
    setStateName(roleProfile?.state || '');
    setPostalCode(roleProfile?.postal_code || '');
  }, [profile, roleProfile]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      await updateBaseProfile(user.id, { full_name: fullName.trim(), phone: phone.trim() });
      await updateCustomerProfile(user.id, {
        default_address: address.trim(),
        locality: locality.trim(),
        city: city.trim(),
        state: stateName.trim(),
        postal_code: postalCode.trim(),
      });
      await refreshProfile();
      setMsg({ type: 'success', text: 'Profile saved successfully.' });
    } catch (err) {
      setMsg({ type: 'error', text: getReadableError(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <CustomerLayout>
      <h1 className="font-display text-2xl font-extrabold text-charcoal">Customer Profile</h1>
      {msg && <AlertBanner type={msg.type} message={msg.text} onClose={() => setMsg(null)} />}

      <form onSubmit={handleSave} className="ss-surface rounded-3xl p-6 max-w-2xl space-y-4">
        <div className="flex items-center gap-3 pb-4 border-b border-sand">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-olive text-ivory">
            <User className="h-5 w-5" />
          </div>
          <div>
            <p className="font-display text-base font-bold text-charcoal">{profile?.email}</p>
            <p className="text-xs text-warm-muted">Role: Customer</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-warm-muted mb-1">Full Name</label>
            <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="ss-input" required />
          </div>
          <div>
            <label className="block text-xs font-semibold text-warm-muted mb-1">Phone</label>
            <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="ss-input" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-warm-muted mb-1">Area / Locality</label>
            <input type="text" value={locality} onChange={(e) => setLocality(e.target.value)} className="ss-input" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-warm-muted mb-1">City</label>
            <input type="text" value={city} onChange={(e) => setCity(e.target.value)} className="ss-input" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-warm-muted mb-1">State</label>
            <input type="text" value={stateName} onChange={(e) => setStateName(e.target.value)} className="ss-input" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-warm-muted mb-1">Postal Code</label>
            <input type="text" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} className="ss-input" />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-warm-muted mb-1">Default Service Address</label>
          <textarea rows={3} value={address} onChange={(e) => setAddress(e.target.value)} className="ss-input" />
        </div>

        <button type="submit" disabled={saving} className="ss-btn-olive">
          {saving ? 'Saving...' : 'Save Profile'}
        </button>
      </form>
    </CustomerLayout>
  );
}

export function CustomerSettingsPage() {
  const { updatePassword } = useAuth();
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState(null);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setMsg(null);
    try {
      await updatePassword(password);
      setPassword('');
      setMsg({ type: 'success', text: 'Password updated successfully.' });
    } catch (err) {
      setMsg({ type: 'error', text: getReadableError(err) });
    }
  };

  return (
    <CustomerLayout>
      <h1 className="font-display text-2xl font-extrabold text-charcoal">Account Settings</h1>
      {msg && <AlertBanner type={msg.type} message={msg.text} onClose={() => setMsg(null)} />}
      <form onSubmit={handlePasswordChange} className="ss-surface rounded-3xl p-6 max-w-md space-y-4">
        <h2 className="font-display text-base font-bold text-charcoal">Change Password</h2>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="New password (min 6 characters)"
          minLength={6}
          className="ss-input"
          required
        />
        <button type="submit" className="ss-btn-olive">
          Update Password
        </button>
      </form>
    </CustomerLayout>
  );
}
