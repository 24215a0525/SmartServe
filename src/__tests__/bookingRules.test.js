import { describe, expect, it } from 'vitest';
import { calculateBookingPrice, canCustomerCancel, getNextProAction } from '../lib/bookingRules';

describe('Booking Workflow & Pricing Rules', () => {
  it('calculates normal and emergency booking totals accurately', () => {
    expect(calculateBookingPrice(400, false, 50)).toEqual({
      quotedPrice: 400,
      emergencySurcharge: 0,
      totalPrice: 400,
    });
    expect(calculateBookingPrice(400, true, 50)).toEqual({
      quotedPrice: 400,
      emergencySurcharge: 200,
      totalPrice: 600,
    });
  });

  it('enforces valid professional workflow transitions and OTP step', () => {
    expect(getNextProAction('Accepted')?.nextStatus).toBe('On the Way');
    expect(getNextProAction('On the Way')?.nextStatus).toBe('Arrived');
    expect(getNextProAction('Arrived')).toMatchObject({ nextStatus: 'In Progress', requiresOtp: true });
    expect(getNextProAction('In Progress')?.nextStatus).toBe('Completed');
    expect(getNextProAction('Completed')).toBeNull();
  });

  it('permits customer cancellation only before work starts', () => {
    expect(canCustomerCancel('Pending')).toBe(true);
    expect(canCustomerCancel('Accepted')).toBe(true);
    expect(canCustomerCancel('In Progress')).toBe(false);
    expect(canCustomerCancel('Completed')).toBe(false);
  });
});
