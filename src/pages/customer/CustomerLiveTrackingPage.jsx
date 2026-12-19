import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, MapPin, Phone, Star } from 'lucide-react';
import CustomerLayout from './CustomerLayout';
import LiveGpsMap from '../../components/tracking/LiveGpsMap';
import BookingChatPanel from '../../components/booking/BookingChatPanel';
import { EmptyState, LoadingState, StatusBadge } from '../../components/common/UiPrimitives';
import { useAuth } from '../../context/AuthContext';
import {
  fetchBookingDetails,
  fetchBookingLiveLocation,
  fetchCustomerBookings,
  subscribeToBookingLocation,
  subscribeToBookingRecord,
} from '../../services/smartserveApi';
import { BOOKING_TIMELINE_STEPS } from '../../lib/bookingRules';
import { getInitials } from '../../lib/formatters';

export default function CustomerLiveTrackingPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [booking, setBooking] = useState(null);
  const [proLocation, setProLocation] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        let targetId = id;
        if (!targetId && user?.id) {
          const all = await fetchCustomerBookings(user.id);
          const firstActive = all.find((b) => !['Completed', 'Rejected', 'Cancelled'].includes(b.status));
          targetId = firstActive?.id || all[0]?.id;
        }
        if (!targetId) {
          if (active) setLoading(false);
          return;
        }
        const [details, loc] = await Promise.all([
          fetchBookingDetails(targetId),
          fetchBookingLiveLocation(targetId),
        ]);
        if (!active) return;
        setBooking(details);
        setProLocation(loc);
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [id, user]);

  useEffect(() => {
    if (!booking?.id) return undefined;
    const unsubLoc = subscribeToBookingLocation(booking.id, (nextLoc) => {
      setProLocation(nextLoc);
    });
    const unsubBooking = subscribeToBookingRecord(booking.id, (updated) => {
      setBooking((prev) => (prev ? { ...prev, ...updated } : prev));
    });
    return () => {
      unsubLoc();
      unsubBooking();
    };
  }, [booking?.id]);

  if (loading) {
    return (
      <CustomerLayout>
        <LoadingState label="Connecting to live booking tracking..." />
      </CustomerLayout>
    );
  }

  if (!booking) {
    return (
      <CustomerLayout>
        <EmptyState
          icon={MapPin}
          title="No active booking to track"
          description="Create a booking first. Once a verified professional accepts and enables GPS sharing, live coordinates will appear here."
          action={
            <Link to="/customer/book" className="ss-btn-olive py-2.5 px-5 text-xs">
              Book a Service
            </Link>
          }
        />
      </CustomerLayout>
    );
  }

  const timelineSteps = BOOKING_TIMELINE_STEPS.slice(1); // Accepted -> Completed
  const stepIdx = timelineSteps.indexOf(booking.status);
  const proName = booking.professional?.profile?.full_name || 'Assigned Professional';
  const proPhone = booking.professional?.profile?.phone;

  return (
    <CustomerLayout>
      <div className="ss-surface rounded-[2rem] p-6 sm:p-8 space-y-6">
        {/* Header + Status Badge (matches Bottom-Center panel of SmartServe_Visual_Reference.png) */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-charcoal">Live Tracking</h1>
            <StatusBadge status={booking.status} isEmergency={booking.booking_type === 'emergency'} />
          </div>
          <Link to={`/customer/bookings/${booking.id}`} className="text-xs font-semibold text-olive hover:underline">
            Full Booking Details →
          </Link>
        </div>

        {/* 5-Stage Horizontal Timeline */}
        <div className="grid grid-cols-5 gap-2 items-center">
          {timelineSteps.map((label, idx) => {
            const done = stepIdx >= idx;
            return (
              <div key={label} className="flex flex-col items-center text-center gap-1.5">
                <div
                  className={`flex h-7 w-7 items-center justify-center rounded-full border text-xs font-bold ${
                    done ? 'bg-olive text-ivory border-olive' : 'bg-ivory text-warm-muted border-sand'
                  }`}
                >
                  {done ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                </div>
                <span className={`text-[11px] font-semibold ${done ? 'text-charcoal' : 'text-warm-muted'}`}>
                  {label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Real Leaflet Map */}
        <LiveGpsMap
          customerLat={booking.customer_lat}
          customerLng={booking.customer_lng}
          customerLabel={booking.address_text}
          proLocation={proLocation}
          proName={proName}
        />

        {/* Bottom Professional Card + Chat */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-6 rounded-3xl bg-ivory/95 border border-sand p-5 flex items-center justify-between gap-4 shadow-warm-sm">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-olive text-sm font-bold text-ivory">
                {getInitials(proName)}
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-charcoal">{proName}</h2>
                <p className="text-xs text-warm-muted flex items-center gap-1.5">
                  <span>{booking.service?.name}</span>
                  <span>·</span>
                  <Star className="h-3.5 w-3.5 text-terracotta-bright fill-current" />
                  <span>
                    {booking.professional?.total_reviews > 0
                      ? Number(booking.professional.avg_rating).toFixed(1)
                      : 'Verified'}
                  </span>
                </p>
                <p className="text-[11px] text-olive font-semibold mt-1">
                  Service OTP: <span className="tracking-widest">{booking.service_otp}</span>
                </p>
              </div>
            </div>

            {proPhone && (
              <a href={`tel:${proPhone}`} className="ss-btn-olive py-2.5 px-4 text-xs">
                <Phone className="h-3.5 w-3.5" /> Contact
              </a>
            )}
          </div>

          <div className="lg:col-span-6">
            <BookingChatPanel bookingId={booking.id} />
          </div>
        </div>
      </div>
    </CustomerLayout>
  );
}
