import { describe, expect, it } from 'vitest';
import {
  formatCurrency,
  formatPlanPrice,
  getServiceModerationActions,
  normalizeBookingRecord,
} from '../components/admin/dataFormatters';

describe('admin dataFormatters', () => {
  it('formats pricing plan prices accurately without falsely defaulting to ₹0', () => {
    expect(formatPlanPrice('₹2,999')).toBe('₹2,999');
    expect(formatPlanPrice('2999')).toBe('₹2,999');
    expect(formatPlanPrice('Free')).toBe('Free');
    expect(formatPlanPrice('0')).toBe('₹0');
    expect(formatPlanPrice(0)).toBe('₹0');
    expect(formatPlanPrice(undefined)).toBe('Price unavailable');
    expect(formatPlanPrice(null)).toBe('Price unavailable');
    expect(formatPlanPrice('   ')).toBe('Price unavailable');
  });

  it('formats currencies and handles missing amounts', () => {
    expect(formatCurrency(92794, 'INR')).toBe('₹92,794');
    expect(formatCurrency(0, 'INR')).toBe('₹0');
    expect(formatCurrency(500, 'USD')).toBe('USD 500');
    expect(formatCurrency(undefined, 'INR')).toBe('Unavailable');
  });

  it('normalizes populated booking records with customer, service, provider, and price', () => {
    const booking = normalizeBookingRecord({
      _id: '65f000000000000000000123',
      bookingCode: 'LP-BK-MXVIZGII-988E',
      status: 'in_progress',
      pricingModel: 'FIXED',
      agreedPrice: 15000,
      currency: 'INR',
      requirementsSummary: 'Draft commercial lease agreement',
      serviceId: { _id: 's1', title: 'Commercial Lease Drafting' },
      companyId: { _id: 'c1', name: 'Lexis Partners LLP' },
      customerId: { _id: 'u1', fullName: 'Aarav Sharma', email: 'aarav@example.com' },
      customerDetails: { phone: '+91-9876543210' },
      createdAt: '2026-10-01T10:00:00.000Z',
    });

    expect(booking.bookingCode).toBe('LP-BK-MXVIZGII-988E');
    expect(booking.status).toBe('IN_PROGRESS');
    expect(booking.serviceTitle).toBe('Commercial Lease Drafting');
    expect(booking.companyName).toBe('Lexis Partners LLP');
    expect(booking.customerName).toBe('Aarav Sharma');
    expect(booking.customerEmail).toBe('aarav@example.com');
    expect(booking.customerPhone).toBe('+91-9876543210');
    expect(booking.agreedPrice).toBe(15000);
    expect(booking.requirementsSummary).toBe('Draft commercial lease agreement');
  });

  it('gates service moderation actions by actual backend status', () => {
    expect(getServiceModerationActions('services', 'ACTIVE')).toEqual({
      canApprove: false,
      canReject: false,
      canPause: true,
      canReactivate: false,
    });
    expect(getServiceModerationActions('services', 'PENDING_APPROVAL')).toEqual({
      canApprove: true,
      canReject: true,
      canPause: false,
      canReactivate: false,
    });
    expect(getServiceModerationActions('services', 'PAUSED')).toEqual({
      canApprove: false,
      canReject: false,
      canPause: false,
      canReactivate: true,
    });
    expect(getServiceModerationActions('services', 'REJECTED')).toEqual({
      canApprove: false,
      canReject: false,
      canPause: false,
      canReactivate: false,
    });
    expect(getServiceModerationActions('categories', 'APPROVED')).toEqual({
      canApprove: false,
      canReject: false,
      canPause: false,
      canReactivate: false,
    });
    expect(getServiceModerationActions('jobs', 'PUBLISHED')).toEqual({
      canApprove: false,
      canReject: false,
      canPause: false,
      canReactivate: false,
    });
  });
});
