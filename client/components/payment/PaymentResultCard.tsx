'use client';

import React from 'react';
import { CheckCircle2, XCircle, Clock, Ban } from 'lucide-react';
import { CustomNavbar } from '@/components/home/lawtrades/CustomNavbar';
import { CustomFooter } from '@/components/home/lawtrades/CustomFooter';

export type PaymentUiStatus = 'SUCCESS' | 'FAILED' | 'PENDING' | 'CANCELLED';

export interface SubscriptionTransactionView {
  transactionId: string;
  planId?: string;
  planKey?: string;
  planName: string;
  billingCycle: 'monthly' | 'yearly';
  amount: number;
  taxRate?: number;
  taxAmount?: number;
  totalAmount: number;
  currency: string;
  gateway?: string;
  gatewayOrderId?: string | null;
  gatewayPaymentId?: string | null;
  invoiceNumber?: string | null;
  status: 'CREATED' | 'PENDING' | 'SUCCESS' | 'FAILED' | 'CANCELLED';
  paymentMethod?: string | null;
  failureReason?: string | null;
  subscriptionStartDate?: string | null;
  subscriptionEndDate?: string | null;
  verifiedAt?: string | null;
  paidAt?: string | null;
  cancelledAt?: string | null;
  createdAt?: string;
}

export function formatCurrencyAmount(amount: number | undefined, currency = 'INR'): string {
  if (typeof amount !== 'number' || Number.isNaN(amount)) return '—';
  const symbol = currency.toUpperCase() === 'INR' ? '₹' : `${currency.toUpperCase()} `;
  return `${symbol}${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatPaymentDateTime(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const STATUS_META: Record<
  PaymentUiStatus,
  {
    badgeLabel: string;
    badgeClasses: string;
    iconBg: string;
    iconColor: string;
    borderAccent: string;
  }
> = {
  SUCCESS: {
    badgeLabel: 'PAID',
    badgeClasses: 'bg-[#E4F0E8] text-[#1A5E3A] border-[#B6DEC5]',
    iconBg: 'bg-[#E4F0E8]',
    iconColor: 'text-[#1F7A4C]',
    borderAccent: 'border-[#B6DEC5]',
  },
  FAILED: {
    badgeLabel: 'FAILED',
    badgeClasses: 'bg-[#FDECEC] text-[#A62626] border-[#F5C2C2]',
    iconBg: 'bg-[#FDECEC]',
    iconColor: 'text-[#C62828]',
    borderAccent: 'border-[#F5C2C2]',
  },
  PENDING: {
    badgeLabel: 'PENDING',
    badgeClasses: 'bg-[#FFF4E0] text-[#8F5B00] border-[#F3D8A4]',
    iconBg: 'bg-[#FFF4E0]',
    iconColor: 'text-[#B47000]',
    borderAccent: 'border-[#F3D8A4]',
  },
  CANCELLED: {
    badgeLabel: 'CANCELLED',
    badgeClasses: 'bg-[#EFEBE5] text-[#414141] border-[#DCD8D1]',
    iconBg: 'bg-[#EFEBE5]',
    iconColor: 'text-[#5C5A55]',
    borderAccent: 'border-[#DCD8D1]',
  },
};

function StatusIcon({ status }: { status: PaymentUiStatus }) {
  const meta = STATUS_META[status];
  return (
    <div
      className={`mx-auto w-16 h-16 rounded-full ${meta.iconBg} flex items-center justify-center transition-transform duration-500 ease-out`}
      aria-hidden="true"
    >
      {status === 'SUCCESS' && (
        <CheckCircle2 className={`w-9 h-9 ${meta.iconColor} animate-[pulse_2.4s_ease-in-out_1]`} />
      )}
      {status === 'FAILED' && <XCircle className={`w-9 h-9 ${meta.iconColor}`} />}
      {status === 'PENDING' && (
        <Clock className={`w-9 h-9 ${meta.iconColor} animate-pulse`} />
      )}
      {status === 'CANCELLED' && <Ban className={`w-9 h-9 ${meta.iconColor}`} />}
    </div>
  );
}

interface PaymentResultCardProps {
  status: PaymentUiStatus;
  heading: string;
  description: string;
  details: Array<{ label: string; value: string }>;
  notice?: React.ReactNode;
  actions: React.ReactNode;
}

export function PaymentResultCard({
  status,
  heading,
  description,
  details,
  notice,
  actions,
}: PaymentResultCardProps) {
  const meta = STATUS_META[status];

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F4EF] text-[#080808] antialiased">
      <CustomNavbar />

      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-12 sm:py-16">
        <div
          className={`w-full max-w-[620px] rounded-2xl bg-[#FFFFFF] border ${meta.borderAccent} shadow-[0_14px_34px_-20px_rgba(8,8,8,0.16)] p-6 sm:p-10 space-y-7`}
        >
          <div className="text-center space-y-3">
            <StatusIcon status={status} />
            <div className="flex justify-center">
              <span
                className={`inline-flex items-center rounded-full border px-3 py-0.5 text-[11px] font-bold tracking-[0.12em] uppercase ${meta.badgeClasses}`}
              >
                {meta.badgeLabel}
              </span>
            </div>
            <h1 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.025em] text-[#080808]">
              {heading}
            </h1>
            <p className="text-[15px] text-[#414141] leading-relaxed max-w-md mx-auto">
              {description}
            </p>
          </div>

          {notice}

          {details.length > 0 && (
            <div className="rounded-xl bg-[#F7F4EF] border border-[#DCD8D1] divide-y divide-[#DCD8D1]/80">
              {details.map((row) => (
                <div
                  key={row.label}
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 px-4 py-3 text-[14px]"
                >
                  <span className="text-[#5C5A55] font-medium">{row.label}</span>
                  <span className="text-[#080808] font-semibold break-all sm:text-right">
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center gap-3 pt-1">
            {actions}
          </div>
        </div>
      </main>

      <CustomFooter />
    </div>
  );
}
