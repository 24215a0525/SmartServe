export const BOOKING_TIMELINE_STEPS = [
  'Pending',
  'Accepted',
  'On the Way',
  'Arrived',
  'In Progress',
  'Completed',
];

export const TERMINAL_STATUSES = ['Completed', 'Rejected', 'Cancelled'];

export const PRO_ALLOWED_TRANSITIONS = {
  Pending: ['Accepted', 'Rejected'],
  Accepted: ['On the Way'],
  'On the Way': ['Arrived'],
  Arrived: ['In Progress'],
  'In Progress': ['Completed'],
};

export const CUSTOMER_CANCELLABLE_STATUSES = ['Pending', 'Accepted', 'On the Way', 'Arrived'];

export function getNextProAction(status) {
  const map = {
    Accepted: { nextStatus: 'On the Way', label: 'Start Travel & Share GPS' },
    'On the Way': { nextStatus: 'Arrived', label: 'Mark as Arrived' },
    Arrived: { nextStatus: 'In Progress', label: 'Verify OTP & Start Service', requiresOtp: true },
    'In Progress': { nextStatus: 'Completed', label: 'Complete Service' },
  };
  return map[status] || null;
}

export function canCustomerCancel(status) {
  return CUSTOMER_CANCELLABLE_STATUSES.includes(status);
}

export function calculateBookingPrice(basePrice = 0, isEmergency = false, emergencySurchargePct = 40) {
  const quoted = Math.max(0, Number(basePrice) || 0);
  const surcharge = isEmergency ? Math.round((quoted * (Number(emergencySurchargePct) || 40)) / 100) : 0;
  return {
    quotedPrice: quoted,
    emergencySurcharge: surcharge,
    totalPrice: quoted + surcharge,
  };
}

export function getStatusBadgeStyle(status) {
  switch (status) {
    case 'Completed':
      return 'bg-sage-soft text-olive-dark border-sage';
    case 'In Progress':
    case 'On the Way':
    case 'Arrived':
      return 'bg-peach/50 text-charcoal border-terracotta/40';
    case 'Accepted':
      return 'bg-olive text-ivory border-olive';
    case 'Pending':
      return 'bg-cream text-charcoal border-sand';
    case 'Rejected':
    case 'Cancelled':
      return 'bg-terracotta-bright/15 text-terracotta-bright border-terracotta-bright/30';
    default:
      return 'bg-cream text-charcoal border-sand';
  }
}
