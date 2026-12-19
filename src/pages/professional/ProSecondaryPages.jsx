import React, { useEffect, useState } from 'react';
import { BadgeCheck, CalendarClock, IndianRupee, MapPin, Star, Trash2, Upload } from 'lucide-react';
import ProLayout from './ProLayout';
import { AlertBanner, EmptyState, LoadingState } from '../../components/common/UiPrimitives';
import { useAuth } from '../../context/AuthContext';
import {
  fetchActiveServices,
  fetchNotifications,
  fetchProfessionalAvailability,
  fetchProfessionalBookings,
  fetchProfessionalServiceAreas,
  fetchProfessionalServices,
  fetchReviewsForProfessional,
  getSignedStorageUrl,
  markAllNotificationsRead,
  removeProfessionalService,
  removeProfessionalServiceArea,
  saveProfessionalAvailability,
  saveProfessionalService,
  saveProfessionalServiceArea,
  updateBaseProfile,
  updateProfessionalProfile,
  uploadProfileAvatar,
  uploadVerificationDocument,
} from '../../services/smartserveApi';
import { formatCurrency, formatDateTime, formatRelativeTime, getReadableError } from '../../lib/formatters';

export function ProServicesPricingPage() {
  const { user, roleProfile, refreshProfile } = useAuth();
  const [catalog, setCatalog] = useState([]);
  const [myServices, setMyServices] = useState([]);
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [customPrice, setCustomPrice] = useState('400');
  const [skillsText, setSkillsText] = useState((roleProfile?.skills || []).join(', '));
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState(null);

  const load = async () => {
    if (!user?.id) return setLoading(false);
    try {
      const [cat, mine] = await Promise.all([fetchActiveServices(), fetchProfessionalServices(user.id)]);
      setCatalog(cat);
      setMyServices(mine);
      if (cat[0] && !selectedServiceId) setSelectedServiceId(cat[0].id);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    setSkillsText((roleProfile?.skills || []).join(', '));
  }, [user, roleProfile]);

  const handleAddService = async (e) => {
    e.preventDefault();
    setMsg(null);
    try {
      await saveProfessionalService({
        professional_id: user.id,
        service_id: selectedServiceId,
        custom_price: Number(customPrice) || 350,
        years_experience: roleProfile?.experience_years || 1,
      });
      setMsg({ type: 'success', text: 'Service & pricing updated.' });
      load();
    } catch (err) {
      setMsg({ type: 'error', text: getReadableError(err) });
    }
  };

  const handleSaveSkills = async (e) => {
    e.preventDefault();
    setMsg(null);
    try {
      const skills = skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await updateProfessionalProfile(user.id, { skills });
      await refreshProfile();
      setMsg({ type: 'success', text: 'Skills saved for AI recommendation matching.' });
    } catch (err) {
      setMsg({ type: 'error', text: getReadableError(err) });
    }
  };

  return (
    <ProLayout>
      <h1 className="font-display text-2xl font-extrabold text-charcoal">My Services, Pricing & Skills</h1>
      {msg && <AlertBanner type={msg.type} message={msg.text} onClose={() => setMsg(null)} />}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleAddService} className="lg:col-span-5 ss-surface rounded-3xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-charcoal">Offer a Service Category</h2>
          <div>
            <label className="block text-xs font-semibold text-warm-muted mb-1">Service Category</label>
            <select value={selectedServiceId} onChange={(e) => setSelectedServiceId(e.target.value)} className="ss-input">
              {catalog.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} (Platform base {formatCurrency(s.base_price)})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-warm-muted mb-1">Your Visit / Service Rate (₹)</label>
            <input
              type="number"
              min="100"
              value={customPrice}
              onChange={(e) => setCustomPrice(e.target.value)}
              className="ss-input"
              required
            />
          </div>
          <button type="submit" className="ss-btn-olive w-full">
            Save Service Offering
          </button>
        </form>

        <div className="lg:col-span-7 space-y-5">
          <div className="ss-surface rounded-3xl p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-charcoal">Active Service Offerings</h2>
            {loading ? (
              <LoadingState />
            ) : myServices.length === 0 ? (
              <p className="text-xs text-warm-muted">Add at least one service category so customers can match with you.</p>
            ) : (
              <div className="space-y-2.5">
                {myServices.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-2xl bg-ivory border border-sand px-4 py-3 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-charcoal">{item.service?.name}</p>
                      <p className="text-xs text-warm-muted">Your rate: {formatCurrency(item.custom_price)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeProfessionalService(item.id).then(load)}
                      className="rounded-xl p-2 text-warm-muted hover:text-terracotta-bright"
                      aria-label="Remove service"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <form onSubmit={handleSaveSkills} className="ss-surface rounded-3xl p-6 space-y-3">
            <h2 className="font-display text-base font-bold text-charcoal">Skills & Keywords (for AI Matching)</h2>
            <input
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="wiring, mcb, fan installation, leak repair, sink trap"
              className="ss-input"
            />
            <button type="submit" className="ss-btn-cream py-2.5 px-5 text-xs">
              Update Skills
            </button>
          </form>
        </div>
      </div>
    </ProLayout>
  );
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function ProAvailabilityPage() {
  const { user } = useAuth();
  const [rows, setRows] = useState(
    DAYS.map((_, idx) => ({ day_of_week: idx, start_time: '09:00', end_time: '19:00', is_available: idx !== 0 }))
  );
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    if (!user?.id) return;
    fetchProfessionalAvailability(user.id).then((saved) => {
      if (saved.length > 0) {
        setRows(
          DAYS.map((_, idx) => {
            const match = saved.find((r) => r.day_of_week === idx);
            return match || { day_of_week: idx, start_time: '09:00', end_time: '19:00', is_available: true };
          })
        );
      }
    });
  }, [user]);

  const handleSave = async () => {
    setSaving(true);
    setMsg(null);
    try {
      await saveProfessionalAvailability(user.id, rows);
      setMsg({ type: 'success', text: 'Weekly availability calendar saved.' });
    } catch (err) {
      setMsg({ type: 'error', text: getReadableError(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <ProLayout>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-charcoal">Availability Calendar</h1>
          <p className="text-sm text-warm-muted">Configure your weekly working hours.</p>
        </div>
        <button type="button" onClick={handleSave} disabled={saving} className="ss-btn-olive py-2.5 px-5 text-xs">
          <CalendarClock className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Schedule'}
        </button>
      </div>
      {msg && <AlertBanner type={msg.type} message={msg.text} onClose={() => setMsg(null)} />}

      <div className="ss-surface rounded-3xl p-6 space-y-3">
        {rows.map((row, idx) => (
          <div key={row.day_of_week} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-ivory border border-sand p-3.5">
            <label className="flex items-center gap-3 min-w-[140px] text-sm font-semibold text-charcoal">
              <input
                type="checkbox"
                checked={row.is_available}
                onChange={(e) => {
                  const next = [...rows];
                  next[idx] = { ...row, is_available: e.target.checked };
                  setRows(next);
                }}
                className="h-4 w-4 accent-olive"
              />
              {DAYS[row.day_of_week]}
            </label>
            <div className="flex items-center gap-2 text-xs">
              <input
                type="time"
                value={String(row.start_time).slice(0, 5)}
                onChange={(e) => {
                  const next = [...rows];
                  next[idx] = { ...row, start_time: e.target.value };
                  setRows(next);
                }}
                className="ss-input py-1.5 w-32"
              />
              <span>to</span>
              <input
                type="time"
                value={String(row.end_time).slice(0, 5)}
                onChange={(e) => {
                  const next = [...rows];
                  next[idx] = { ...row, end_time: e.target.value };
                  setRows(next);
                }}
                className="ss-input py-1.5 w-32"
              />
            </div>
          </div>
        ))}
      </div>
    </ProLayout>
  );
}

export function ProVerificationPage() {
  const { user, roleProfile, refreshProfile } = useAuth();
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState(null);
  const [idUrl, setIdUrl] = useState(null);
  const [certUrl, setCertUrl] = useState(null);

  useEffect(() => {
    if (roleProfile?.id_document_path) {
      getSignedStorageUrl('verification-docs', roleProfile.id_document_path).then(setIdUrl);
    }
    if (roleProfile?.certificate_path) {
      getSignedStorageUrl('verification-docs', roleProfile.certificate_path).then(setCertUrl);
    }
  }, [roleProfile]);

  const handleUpload = async (e, kind) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setMsg(null);
    try {
      await uploadVerificationDocument(user.id, file, kind);
      await refreshProfile();
      setMsg({ type: 'success', text: `${kind === 'id' ? 'ID proof' : 'Certificate'} uploaded securely for admin review.` });
    } catch (err) {
      setMsg({ type: 'error', text: getReadableError(err) });
    } finally {
      setUploading(false);
    }
  };

  return (
    <ProLayout>
      <h1 className="font-display text-2xl font-extrabold text-charcoal">Identity & Skill Verification</h1>
      {msg && <AlertBanner type={msg.type} message={msg.text} onClose={() => setMsg(null)} />}

      <div className="ss-surface rounded-3xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-sand">
          <div className="flex items-center gap-3">
            <BadgeCheck className="h-6 w-6 text-olive" />
            <div>
              <p className="font-display text-base font-bold text-charcoal">
                Status: {(roleProfile?.verification_status || 'pending').toUpperCase()}
              </p>
              <p className="text-xs text-warm-muted">
                {roleProfile?.verification_notes || 'Documents are private and readable only by you and administrators.'}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-3xl bg-ivory border border-sand p-5 space-y-3">
            <h2 className="font-display text-sm font-bold text-charcoal">Government Photo ID</h2>
            <label className="ss-btn-cream py-2.5 px-4 text-xs cursor-pointer">
              <Upload className="h-4 w-4" />
              {uploading ? 'Uploading...' : 'Upload ID (JPG/PNG/PDF)'}
              <input type="file" accept="image/*,.pdf" onChange={(e) => handleUpload(e, 'id')} className="hidden" />
            </label>
            {idUrl && (
              <a href={idUrl} target="_blank" rel="noreferrer" className="block text-xs font-semibold text-olive underline">
                View Uploaded ID Document →
              </a>
            )}
          </div>

          <div className="rounded-3xl bg-ivory border border-sand p-5 space-y-3">
            <h2 className="font-display text-sm font-bold text-charcoal">Trade / Skill Certificate</h2>
            <label className="ss-btn-cream py-2.5 px-4 text-xs cursor-pointer">
              <Upload className="h-4 w-4" />
              {uploading ? 'Uploading...' : 'Upload Certificate (JPG/PNG/PDF)'}
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={(e) => handleUpload(e, 'certificate')}
                className="hidden"
              />
            </label>
            {certUrl && (
              <a href={certUrl} target="_blank" rel="noreferrer" className="block text-xs font-semibold text-olive underline">
                View Uploaded Certificate →
              </a>
            )}
          </div>
        </div>
      </div>
    </ProLayout>
  );
}

export function ProEarningsPage() {
  const { user } = useAuth();
  const [completed, setCompleted] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) return setLoading(false);
    fetchProfessionalBookings(user.id)
      .then((rows) => setCompleted(rows.filter((b) => b.status === 'Completed')))
      .finally(() => setLoading(false));
  }, [user]);

  const total = completed.reduce((s, b) => s + (Number(b.total_price) || 0), 0);

  return (
    <ProLayout>
      <h1 className="font-display text-2xl font-extrabold text-charcoal">Completed Bookings & Earnings</h1>
      <div className="ss-surface rounded-3xl p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-warm-muted">Total Completed Booking Value</p>
        <p className="font-display text-3xl font-extrabold text-olive mt-1">{formatCurrency(total)}</p>
        <p className="text-xs text-warm-muted mt-1">Calculated strictly from real completed bookings in PostgreSQL.</p>
      </div>

      {loading ? (
        <LoadingState />
      ) : completed.length === 0 ? (
        <EmptyState
          icon={IndianRupee}
          title="No completed bookings yet"
          description="Completed jobs and their recorded amounts will appear here automatically."
        />
      ) : (
        <div className="space-y-3">
          {completed.map((b) => (
            <div key={b.id} className="ss-surface rounded-3xl p-4 flex items-center justify-between text-sm">
              <div>
                <p className="font-bold text-charcoal">
                  {b.booking_code} · {b.service?.name}
                </p>
                <p className="text-xs text-warm-muted">Completed {formatDateTime(b.completed_at || b.updated_at)}</p>
              </div>
              <span className="font-display font-bold text-olive">{formatCurrency(b.total_price)}</span>
            </div>
          ))}
        </div>
      )}
    </ProLayout>
  );
}

export function ProReviewsPage() {
  const { user } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) return setLoading(false);
    fetchReviewsForProfessional(user.id)
      .then(setReviews)
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <ProLayout>
      <h1 className="font-display text-2xl font-extrabold text-charcoal">Customer Ratings & Reviews</h1>
      {loading ? (
        <LoadingState />
      ) : reviews.length === 0 ? (
        <EmptyState icon={Star} title="No reviews yet" description="Customer ratings appear once bookings are completed." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reviews.map((r) => (
            <div key={r.id} className="ss-surface rounded-3xl p-5 space-y-2">
              <div className="flex justify-between">
                <p className="font-bold text-sm text-charcoal">{r.customer?.full_name || 'Customer'}</p>
                <span className="text-sm font-bold text-terracotta-bright">{'★'.repeat(r.rating)}</span>
              </div>
              <p className="text-xs text-warm-muted">{r.comment || 'No comment.'}</p>
            </div>
          ))}
        </div>
      )}
    </ProLayout>
  );
}

export function ProNotificationsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const load = () => user?.id && fetchNotifications(user.id).then(setItems);
  useEffect(() => {
    load();
  }, [user]);

  return (
    <ProLayout>
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-extrabold text-charcoal">Notifications</h1>
        {items.some((n) => !n.is_read) && (
          <button type="button" onClick={() => markAllNotificationsRead(user.id).then(load)} className="ss-btn-cream py-2 px-4 text-xs">
            Mark all read
          </button>
        )}
      </div>
      {items.length === 0 ? (
        <EmptyState title="No notifications" description="New booking requests and verification updates appear here." />
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div key={n.id} className="ss-surface rounded-3xl p-4">
              <div className="flex justify-between text-sm font-bold text-charcoal">
                <span>{n.title}</span>
                <span className="text-xs font-normal text-warm-muted">{formatRelativeTime(n.created_at)}</span>
              </div>
              <p className="text-xs text-warm-muted mt-1">{n.message}</p>
            </div>
          ))}
        </div>
      )}
    </ProLayout>
  );
}

export function ProProfilePage() {
  const { user, profile, roleProfile, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [headline, setHeadline] = useState(roleProfile?.headline || '');
  const [bio, setBio] = useState(roleProfile?.bio || '');
  const [businessAddress, setBusinessAddress] = useState(roleProfile?.business_address || '');
  const [locality, setLocality] = useState(roleProfile?.service_locality || '');
  const [city, setCity] = useState(roleProfile?.service_city || '');
  const [stateName, setStateName] = useState(roleProfile?.service_state || '');
  const [postalCode, setPostalCode] = useState(roleProfile?.postal_code || '');
  const [areasText, setAreasText] = useState((roleProfile?.service_areas || []).join(', '));
  const [exp, setExp] = useState(roleProfile?.experience_years || 1);
  const [radius, setRadius] = useState(roleProfile?.service_radius_km || 15);
  const [lat, setLat] = useState(roleProfile?.latitude || '');
  const [lng, setLng] = useState(roleProfile?.longitude || '');
  const [areaRows, setAreaRows] = useState([]);
  const [newAreaCity, setNewAreaCity] = useState(roleProfile?.service_city || '');
  const [newAreaLoc, setNewAreaLoc] = useState('');
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    if (!user?.id) return;
    fetchProfessionalServiceAreas(user.id).then(setAreaRows).catch(() => {});
  }, [user]);

  const captureBaseLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setLat(pos.coords.latitude.toFixed(6));
      setLng(pos.coords.longitude.toFixed(6));
    });
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await uploadProfileAvatar(user.id, file);
      await refreshProfile();
      setMsg({ type: 'success', text: 'Profile photo updated.' });
    } catch (err) {
      setMsg({ type: 'error', text: getReadableError(err) });
    }
  };

  const handleAddArea = async () => {
    if (!newAreaCity.trim() || !newAreaLoc.trim()) return;
    try {
      await saveProfessionalServiceArea({
        professional_id: user.id,
        city: newAreaCity.trim(),
        locality: newAreaLoc.trim(),
        radius_km: Number(radius) || 15,
      });
      setNewAreaLoc('');
      const updated = await fetchProfessionalServiceAreas(user.id);
      setAreaRows(updated);
      setMsg({ type: 'success', text: 'Service area added.' });
    } catch (err) {
      setMsg({ type: 'error', text: getReadableError(err) });
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setMsg(null);
    const serviceAreas = areasText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    try {
      await updateBaseProfile(user.id, { full_name: fullName.trim(), phone: phone.trim(), avatar_url: profile?.avatar_url });
      await updateProfessionalProfile(user.id, {
        headline: headline.trim(),
        bio: bio.trim(),
        business_address: businessAddress.trim(),
        service_locality: locality.trim(),
        service_city: city.trim(),
        service_state: stateName.trim(),
        postal_code: postalCode.trim(),
        service_areas: serviceAreas,
        experience_years: Number(exp) || 0,
        service_radius_km: Number(radius) || 15,
        latitude: lat ? Number(lat) : null,
        longitude: lng ? Number(lng) : null,
      });
      await refreshProfile();
      setMsg({ type: 'success', text: 'Professional profile and service areas updated.' });
    } catch (err) {
      setMsg({ type: 'error', text: getReadableError(err) });
    }
  };

  return (
    <ProLayout>
      <h1 className="font-display text-2xl font-extrabold text-charcoal">Professional Profile & Service Areas</h1>
      {msg && <AlertBanner type={msg.type} message={msg.text} onClose={() => setMsg(null)} />}

      <form onSubmit={handleSave} className="ss-surface rounded-3xl p-6 max-w-3xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-sand">
          <div className="flex items-center gap-3">
            {profile?.avatar_url ? (
              <img src={profile.avatar_url} alt={fullName} className="h-14 w-14 rounded-2xl object-cover border border-sand" />
            ) : (
              <div className="h-14 w-14 rounded-2xl bg-olive text-ivory flex items-center justify-center font-bold">
                {(fullName || 'SP').slice(0, 2).toUpperCase()}
              </div>
            )}
            <div>
              <p className="font-display text-base font-bold text-charcoal">{profile?.email}</p>
              <p className="text-xs text-warm-muted">Verification: {(roleProfile?.verification_status || 'pending').toUpperCase()}</p>
            </div>
          </div>
          <label className="ss-btn-cream py-2 px-4 text-xs cursor-pointer">
            Upload Profile Photo
            <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
          </label>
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
          <div>
            <label className="block text-xs font-semibold text-warm-muted mb-1">Specialty Headline</label>
            <input type="text" value={headline} onChange={(e) => setHeadline(e.target.value)} className="ss-input" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-warm-muted mb-1">Experience (Years)</label>
            <input type="number" min="0" value={exp} onChange={(e) => setExp(e.target.value)} className="ss-input" />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-warm-muted mb-1">Business / Base Address</label>
          <input type="text" value={businessAddress} onChange={(e) => setBusinessAddress(e.target.value)} className="ss-input" />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-semibold text-warm-muted mb-1">Primary Locality</label>
            <input type="text" value={locality} onChange={(e) => setLocality(e.target.value)} className="ss-input" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-warm-muted mb-1">Service City</label>
            <input type="text" value={city} onChange={(e) => setCity(e.target.value)} className="ss-input" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-warm-muted mb-1">State</label>
            <input type="text" value={stateName} onChange={(e) => setStateName(e.target.value)} className="ss-input" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-warm-muted mb-1">Radius (km)</label>
            <input type="number" min="1" value={radius} onChange={(e) => setRadius(e.target.value)} className="ss-input" />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-warm-muted mb-1">
            Additional Coverage Localities (comma-separated)
          </label>
          <input
            type="text"
            value={areasText}
            onChange={(e) => setAreasText(e.target.value)}
            placeholder="Madhapur, Kondapur, Gachibowli"
            className="ss-input"
          />
        </div>

        <div className="rounded-2xl bg-cream/70 border border-sand p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs">
            <p className="font-semibold text-charcoal flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-terracotta-bright" /> Base Service Coordinates
            </p>
            <p className="text-warm-muted">{lat && lng ? `${lat}, ${lng}` : 'Not set yet (used for AI distance score)'}</p>
          </div>
          <button type="button" onClick={captureBaseLocation} className="ss-btn-cream py-2 px-4 text-xs">
            Detect Current GPS
          </button>
        </div>

        <div>
          <label className="block text-xs font-semibold text-warm-muted mb-1">Bio</label>
          <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} className="ss-input" />
        </div>

        <button type="submit" className="ss-btn-olive">
          Save Professional Profile
        </button>
      </form>

      {/* Structured Service Areas Table Manager */}
      <div className="ss-surface rounded-3xl p-6 max-w-3xl space-y-4">
        <h2 className="font-display text-base font-bold text-charcoal">Managed Service Coverage Areas</h2>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={newAreaCity}
            onChange={(e) => setNewAreaCity(e.target.value)}
            placeholder="City"
            className="ss-input py-2 w-40"
          />
          <input
            type="text"
            value={newAreaLoc}
            onChange={(e) => setNewAreaLoc(e.target.value)}
            placeholder="Locality / Area"
            className="ss-input py-2 flex-1 min-w-[160px]"
          />
          <button type="button" onClick={handleAddArea} className="ss-btn-olive py-2 px-4 text-xs">
            Add Area
          </button>
        </div>

        {areaRows.length === 0 ? (
          <p className="text-xs text-warm-muted">No structured coverage rows added yet.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {areaRows.map((a) => (
              <span
                key={a.id}
                className="inline-flex items-center gap-2 rounded-full bg-ivory border border-sand px-3 py-1.5 text-xs font-semibold"
              >
                {a.locality}, {a.city} ({a.radius_km} km)
                <button
                  type="button"
                  onClick={() => removeProfessionalServiceArea(a.id).then(() => fetchProfessionalServiceAreas(user.id).then(setAreaRows))}
                  className="text-terracotta-bright hover:underline"
                  aria-label="Remove area"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </div>
    </ProLayout>
  );
}

export function ProSettingsPage() {
  const { updatePassword } = useAuth();
  const [pw, setPw] = useState('');
  const [msg, setMsg] = useState(null);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await updatePassword(pw);
      setPw('');
      setMsg({ type: 'success', text: 'Password updated.' });
    } catch (err) {
      setMsg({ type: 'error', text: getReadableError(err) });
    }
  };

  return (
    <ProLayout>
      <h1 className="font-display text-2xl font-extrabold text-charcoal">Settings</h1>
      {msg && <AlertBanner type={msg.type} message={msg.text} onClose={() => setMsg(null)} />}
      <form onSubmit={handleSave} className="ss-surface rounded-3xl p-6 max-w-md space-y-4">
        <h2 className="font-display text-base font-bold text-charcoal">Update Password</h2>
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
    </ProLayout>
  );
}
