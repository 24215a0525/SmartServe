import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, KeyRound, MapPin, Star } from 'lucide-react';
import CustomerLayout from './CustomerLayout';
import BookingChatPanel from '../../components/booking/BookingChatPanel';
import { AlertBanner, ConfirmModal, LoadingState, StatusBadge } from '../../components/common/UiPrimitives';
import { useAuth } from '../../context/AuthContext';
import {
  fetchBookingDetails,
  submitReview,
  updateBookingStatus,
} from '../../services/smartserveApi';
import { BOOKING_TIMELINE_STEPS, canCustomerCancel } from '../../lib/bookingRules';
import { formatCurrency, formatDateTime, getReadableError } from '../../lib/formatters';

export default function CustomerBookingDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewSaving, setReviewSaving] = useState(false);
  const [reviewSuccess, setReviewSuccess] = useState('');

  const load = useCallback(() => {
    fetchBookingDetails(id)
      .then(setBooking)
      .catch((err) => setError(getReadableError(err)))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCancel = async () => {
    setCancelling(true);
    try {
      await updateBookingStatus(
        booking.id,
        'Cancelled',
        booking.professional_id,
        `Booking ${booking.booking_code} was cancelled by the customer.`
      );
      setConfirmCancel(false);
      load();
    } catch (err) {
      setError(getReadableError(err));
    } finally {
      setCancelling(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setReviewSaving(true);
    setError('');
    try {
      await submitReview({
        booking_id: booking.id,
        customer_id: user.id,
        professional_id: booking.professional_id,
        rating,
        comment: comment.trim(),
      });
      setReviewSuccess('Thank you! Your review has been saved and updated the professional rating.');
      load();
    } catch (err) {
      setError(getReadableError(err));
    } finally {
      setReviewSaving(false);
    }
  };

  if (loading) {
    return (
      <CustomerLayout>
        <LoadingState label="Loading booking details..." />
      </CustomerLayout>
    );
  }

  if (!booking) {
    return (
      <CustomerLayout>
        <AlertBanner type="error" title="Booking not found" message={error || 'Unable to load booking.'} />
      </CustomerLayout>
    );
  }

  const currentIdx = BOOKING_TIMELINE_STEPS.indexOf(booking.status);
  const existingReview = Array.isArray(booking.review) ? booking.review[0] : booking.review;

  return (
    <CustomerLayout>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/customer/bookings" className="inline-flex items-center gap-1.5 text-sm font-semibold text-olive hover:underline">
          <ArrowLeft className="h-4 w-4" /> Back to My Bookings
        </Link>
        {['Accepted', 'On the Way', 'Arrived', 'In Progress'].includes(booking.status) && (
          <Link to={`/customer/tracking/${booking.id}`} className="ss-btn-olive py-2 px-4 text-xs">
            <MapPin className="h-3.5 w-3.5" /> Open Live GPS Tracking
          </Link>
        )}
      </div>

      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}
      {reviewSuccess && <AlertBanner type="success" message={reviewSuccess} />}

      <div className="ss-surface rounded-[2rem] p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-sand pb-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-terracotta">{booking.booking_code}</p>
            <h1 className="font-display text-2xl font-extrabold text-charcoal">{booking.service?.name}</h1>
            <p className="text-xs text-warm-muted mt-1">
              Scheduled: {formatDateTime(booking.scheduled_for || booking.created_at)} · Address: {booking.address_text}
            </p>
          </div>
          <StatusBadge status={booking.status} isEmergency={booking.booking_type === 'emergency'} />
        </div>

        {/* Status Timeline */}
        {!['Cancelled', 'Rejected'].includes(booking.status) && (
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {BOOKING_TIMELINE_STEPS.map((st, idx) => {
              const reached = idx <= currentIdx;
              return (
                <div
                  key={st}
                  className={`rounded-2xl p-3 text-center border text-xs font-semibold ${
                    reached ? 'bg-olive text-ivory border-olive' : 'bg-ivory border-sand text-warm-muted'
                  }`}
                >
                  {st}
                </div>
              );
            })}
          </div>
        )}

        {/* Service OTP Banner when Arrived */}
        {['Accepted', 'On the Way', 'Arrived'].includes(booking.status) && (
          <div className="rounded-3xl bg-peach/35 border border-terracotta/40 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <KeyRound className="h-5 w-5 text-terracotta-bright" />
              <div>
                <p className="text-xs font-bold text-charcoal">Service Verification OTP</p>
                <p className="text-xs text-warm-muted">
                  Share this 4-digit OTP with your professional only when they arrive at your doorstep.
                </p>
              </div>
            </div>
            <span className="font-display text-2xl font-extrabold tracking-[0.25em] text-charcoal bg-ivory px-4 py-1.5 rounded-2xl border border-sand">
              {booking.service_otp}
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-3xl bg-ivory/90 border border-sand p-5 space-y-2">
              <h2 className="font-display text-sm font-bold text-charcoal">Problem Description</h2>
              <p className="text-sm text-warm-muted leading-relaxed">{booking.problem_description}</p>
            </div>

            {booking.images?.length > 0 && (
              <div className="rounded-3xl bg-ivory/90 border border-sand p-5 space-y-3">
                <h2 className="font-display text-sm font-bold text-charcoal">Problem Photos</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {booking.images.map((img) => (
                    <a
                      key={img.id}
                      href={img.signedUrl || '#'}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-2xl overflow-hidden border border-sand bg-cream h-28 block"
                    >
                      {img.signedUrl ? (
                        <img src={img.signedUrl} alt="Problem attachment" className="h-full w-full object-cover" />
                      ) : (
                        <div className="h-full flex items-center justify-center text-xs text-warm-muted">Image stored</div>
                      )}
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Review Section (Completed Only) */}
            {booking.status === 'Completed' && (
              <div className="rounded-3xl bg-cream/70 border border-sand p-5 space-y-3">
                <h2 className="font-display text-base font-bold text-charcoal">Rating & Feedback</h2>
                {existingReview ? (
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-olive">{'★'.repeat(existingReview.rating)} ({existingReview.rating}/5)</p>
                    <p className="text-sm text-warm-muted">{existingReview.comment || 'No written comment.'}</p>
                  </div>
                ) : (
                  <form onSubmit={handleReviewSubmit} className="space-y-3">
                    <div className="flex items-center gap-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          className={`rounded-xl p-2 border ${
                            star <= rating
                              ? 'bg-peach/50 border-terracotta text-terracotta-bright'
                              : 'bg-ivory border-sand text-warm-muted'
                          }`}
                        >
                          <Star className="h-4 w-4 fill-current" />
                        </button>
                      ))}
                    </div>
                    <textarea
                      rows={3}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Share your honest feedback on punctuality and work quality..."
                      className="ss-input"
                    />
                    <button type="submit" disabled={reviewSaving} className="ss-btn-olive py-2.5 px-5 text-xs">
                      {reviewSaving ? 'Submitting...' : 'Submit Rating'}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-3xl bg-ivory/90 border border-sand p-5 space-y-2 text-sm">
              <h2 className="font-display text-sm font-bold text-charcoal">Assigned Professional & Estimate</h2>
              <p className="font-semibold text-charcoal">
                {booking.professional?.profile?.full_name || 'Pending assignment'}
              </p>
              {booking.ai_match_score != null && (
                <p className="text-xs text-olive font-semibold">AI Match Score: {booking.ai_match_score} / 100</p>
              )}
              <div className="pt-2 border-t border-sand text-xs space-y-1 text-warm-muted">
                <div className="flex justify-between">
                  <span>Quoted visit / service base</span>
                  <span>{formatCurrency(booking.quoted_price)}</span>
                </div>
                {Number(booking.emergency_surcharge) > 0 && (
                  <div className="flex justify-between text-terracotta-bright">
                    <span>Emergency priority surcharge</span>
                    <span>{formatCurrency(booking.emergency_surcharge)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-charcoal pt-1">
                  <span>Estimated Total</span>
                  <span>{formatCurrency(booking.total_price)}</span>
                </div>
              </div>

              <div className="pt-3 flex flex-wrap gap-2">
                {canCustomerCancel(booking.status) && (
                  <button
                    type="button"
                    onClick={() => setConfirmCancel(true)}
                    className="ss-btn-emergency py-2 px-4 text-xs"
                  >
                    Cancel Booking
                  </button>
                )}
                <Link to={`/customer/complaints?booking=${booking.id}`} className="ss-btn-cream py-2 px-4 text-xs">
                  Report an Issue
                </Link>
              </div>
            </div>

            {!['Rejected', 'Cancelled'].includes(booking.status) && <BookingChatPanel bookingId={booking.id} />}
          </div>
        </div>
      </div>

      <ConfirmModal
        open={confirmCancel}
        title="Cancel this booking?"
        message="Are you sure you want to cancel this service booking? The assigned professional will be notified immediately."
        confirmLabel="Yes, Cancel Booking"
        danger
        loading={cancelling}
        onCancel={() => setConfirmCancel(false)}
        onConfirm={handleCancel}
      />
    </CustomerLayout>
  );
}
