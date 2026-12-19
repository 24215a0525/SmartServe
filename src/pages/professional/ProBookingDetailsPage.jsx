import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, KeyRound, MapPin, Navigation, Radio, Square, XCircle } from 'lucide-react';
import ProLayout from './ProLayout';
import BookingChatPanel from '../../components/booking/BookingChatPanel';
import { AlertBanner, LoadingState, StatusBadge } from '../../components/common/UiPrimitives';
import { useAuth } from '../../context/AuthContext';
import {
  fetchBookingDetails,
  stopProfessionalLocationSharing,
  updateBookingStatus,
  upsertProfessionalLocation,
} from '../../services/smartserveApi';
import { getNextProAction } from '../../lib/bookingRules';
import { formatCurrency, formatDateTime, getReadableError } from '../../lib/formatters';

export default function ProBookingDetailsPage() {
  const { id } = useParams();
  const { user, roleProfile } = useAuth();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [updating, setUpdating] = useState(false);

  const [gpsSharing, setGpsSharing] = useState(false);
  const [gpsInfo, setGpsInfo] = useState('');
  const watchIdRef = useRef(null);

  const load = useCallback(() => {
    fetchBookingDetails(id)
      .then((data) => {
        setBooking(data);
        setGpsSharing(Boolean(data?.location_sharing_active));
      })
      .catch((err) => setError(getReadableError(err)))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const stopGpsSharing = useCallback(
    async (silent = false) => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      setGpsSharing(false);
      if (!silent && booking && user) {
        try {
          await stopProfessionalLocationSharing(booking.id, user.id);
          setGpsInfo('Live GPS sharing stopped.');
        } catch {
          // Ignore if no location row exists yet or booking already completed
        }
      }
    },
    [booking, user]
  );

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  const startGpsSharing = () => {
    setError('');
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by this browser.');
      return;
    }
    if (!booking || !user) return;

    setGpsInfo('Requesting GPS permission...');
    watchIdRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        try {
          setGpsSharing(true);
          await upsertProfessionalLocation({
            bookingId: booking.id,
            professionalId: user.id,
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracyMeters: pos.coords.accuracy,
            heading: pos.coords.heading,
            speedMps: pos.coords.speed,
            isSharing: true,
          });
          setGpsInfo(
            `Sharing real GPS: ${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)} (±${Math.round(
              pos.coords.accuracy
            )}m)`
          );
        } catch (err) {
          setError(getReadableError(err));
        }
      },
      (err) => {
        setGpsSharing(false);
        setGpsInfo('');
        setError(
          err.code === 1
            ? 'Location permission was denied. Enable browser location permission to share live GPS.'
            : 'Unable to acquire GPS signal right now.'
        );
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
    );
  };

  const handleStatusChange = async (nextStatus, requiresOtp = false) => {
    setError('');
    if (roleProfile?.verification_status !== 'verified') {
      setError('Only verified professionals can accept or advance bookings.');
      return;
    }
    if (requiresOtp && otpInput.trim() !== booking.service_otp) {
      setError('Incorrect 4-digit customer OTP. Ask the customer for their service OTP.');
      return;
    }

    setUpdating(true);
    try {
      await updateBookingStatus(
        booking.id,
        nextStatus,
        booking.customer_id,
        `Your ${booking.service?.name || 'service'} (${booking.booking_code}) is now "${nextStatus}".`
      );
      if (nextStatus === 'Completed') {
        await stopGpsSharing(true);
      }
      load();
    } catch (err) {
      setError(getReadableError(err));
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <ProLayout>
        <LoadingState label="Loading job details..." />
      </ProLayout>
    );
  }

  if (!booking) {
    return (
      <ProLayout>
        <AlertBanner type="error" message={error || 'Booking not found.'} />
      </ProLayout>
    );
  }

  const nextAction = getNextProAction(booking.status);
  const canShareGps = ['Accepted', 'On the Way', 'Arrived', 'In Progress'].includes(booking.status);

  return (
    <ProLayout>
      <Link to="/pro/bookings" className="inline-flex items-center gap-1.5 text-sm font-semibold text-olive hover:underline">
        <ArrowLeft className="h-4 w-4" /> Back to Bookings
      </Link>

      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}

      <div className="ss-surface rounded-[2rem] p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-sand pb-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-terracotta">{booking.booking_code}</p>
            <h1 className="font-display text-2xl font-extrabold text-charcoal">{booking.service?.name}</h1>
            <p className="text-xs text-warm-muted mt-1">
              Customer: <b className="text-charcoal">{booking.customer?.full_name}</b> ·{' '}
              {formatDateTime(booking.scheduled_for || booking.created_at)}
            </p>
          </div>
          <StatusBadge status={booking.status} isEmergency={booking.booking_type === 'emergency'} />
        </div>

        {/* Action & GPS Bar */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Booking Workflow Controls */}
          <div className="rounded-3xl bg-cream/70 border border-sand p-5 space-y-3">
            <h2 className="font-display text-sm font-bold text-charcoal">Job Status Control</h2>

            {booking.status === 'Pending' && (
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={updating}
                  onClick={() => handleStatusChange('Accepted')}
                  className="ss-btn-olive py-2.5 px-5 text-xs"
                >
                  <CheckCircle2 className="h-4 w-4" /> Accept Booking
                </button>
                <button
                  type="button"
                  disabled={updating}
                  onClick={() => handleStatusChange('Rejected')}
                  className="ss-btn-emergency py-2.5 px-5 text-xs"
                >
                  <XCircle className="h-4 w-4" /> Reject
                </button>
              </div>
            )}

            {nextAction && (
              <div className="space-y-3">
                {nextAction.requiresOtp && (
                  <div>
                    <label className="block text-xs font-semibold text-warm-muted mb-1 flex items-center gap-1">
                      <KeyRound className="h-3.5 w-3.5 text-terracotta-bright" />
                      Customer Service OTP
                    </label>
                    <input
                      type="text"
                      maxLength={4}
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value)}
                      placeholder="Enter 4-digit OTP"
                      className="ss-input max-w-[180px]"
                    />
                  </div>
                )}
                <button
                  type="button"
                  disabled={updating}
                  onClick={() => handleStatusChange(nextAction.nextStatus, nextAction.requiresOtp)}
                  className="ss-btn-olive py-2.5 px-5 text-xs"
                >
                  {updating ? 'Updating...' : nextAction.label}
                </button>
              </div>
            )}

            {['Completed', 'Rejected', 'Cancelled'].includes(booking.status) && (
              <p className="text-xs text-warm-muted">This booking is in a closed state ({booking.status}).</p>
            )}
          </div>

          {/* Permission-Based Real GPS Sharing */}
          <div className="rounded-3xl bg-ivory/90 border border-sand p-5 space-y-3">
            <h2 className="font-display text-sm font-bold text-charcoal flex items-center gap-2">
              <Navigation className="h-4 w-4 text-olive" />
              Real-Time GPS Location Sharing
            </h2>
            <p className="text-xs text-warm-muted leading-relaxed">
              {gpsInfo ||
                'Location sharing is strictly permission-based. Start sharing when travelling so the assigned customer can track your arrival.'}
            </p>
            {canShareGps ? (
              <div className="flex flex-wrap gap-2.5">
                {!gpsSharing ? (
                  <button type="button" onClick={startGpsSharing} className="ss-btn-olive py-2 px-4 text-xs">
                    <Radio className="h-3.5 w-3.5" /> Start Sharing Location
                  </button>
                ) : (
                  <button type="button" onClick={() => stopGpsSharing(false)} className="ss-btn-emergency py-2 px-4 text-xs">
                    <Square className="h-3.5 w-3.5" /> Stop Sharing
                  </button>
                )}
              </div>
            ) : (
              <p className="text-xs text-warm-muted italic">
                Accept the booking first to enable GPS sharing.
              </p>
            )}
          </div>
        </div>

        {/* Customer Problem Requirements & Photos */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-3xl bg-ivory/90 border border-sand p-5 space-y-2">
              <h2 className="font-display text-sm font-bold text-charcoal">Customer Problem & Address</h2>
              <p className="text-sm text-charcoal leading-relaxed">{booking.problem_description}</p>
              <p className="text-xs text-warm-muted flex items-center gap-1.5 pt-2">
                <MapPin className="h-3.5 w-3.5 text-terracotta-bright" />
                {booking.address_text}
              </p>
              <p className="text-xs font-semibold text-olive pt-1">
                Estimated Job Value: {formatCurrency(booking.total_price)}
              </p>
            </div>

            <div className="rounded-3xl bg-ivory/90 border border-sand p-5 space-y-3">
              <h2 className="font-display text-sm font-bold text-charcoal">Customer Problem Images</h2>
              {booking.images?.length ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {booking.images.map((img) => (
                    <a
                      key={img.id}
                      href={img.signedUrl || '#'}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-2xl overflow-hidden border border-sand bg-cream h-32 block"
                    >
                      {img.signedUrl ? (
                        <img src={img.signedUrl} alt="Customer problem" className="h-full w-full object-cover" />
                      ) : (
                        <div className="h-full flex items-center justify-center text-xs text-warm-muted">
                          Photo attached
                        </div>
                      )}
                    </a>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-warm-muted">The customer did not attach photos to this booking.</p>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            {!['Rejected', 'Cancelled'].includes(booking.status) && <BookingChatPanel bookingId={booking.id} />}
          </div>
        </div>
      </div>
    </ProLayout>
  );
}
