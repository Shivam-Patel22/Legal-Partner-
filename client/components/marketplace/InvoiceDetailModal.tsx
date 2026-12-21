'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X, CheckCircle2, CreditCard, FileText } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { loadRazorpayScript } from '@/lib/loadRazorpay';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Card';
import { ReceiptPrinter } from './ReceiptPrinter';

export interface InvoiceRecord {
  _id: string;
  invoiceNumber: string;
  bookingId?: { _id?: string; bookingCode?: string; status?: string } | string;
  serviceName?: string;
  companyId?: { _id?: string; name?: string; slug?: string; logoUrl?: string } | string;
  customerId?: { _id?: string; fullName?: string; email?: string } | string;
  lineItems: Array<{ description: string; quantity?: number; unitPrice?: number; amount: number }>;
  subtotal: number;
  discountAmount?: number;
  taxRate?: number;
  taxableAmount?: number;
  taxAmount: number;
  totalAmount: number;
  amountPaid?: number;
  outstandingAmount?: number;
  currency: string;
  status: string;
  effectiveStatus?: string;
  paymentStatus?: string;
  issuedAt: string;
  dueDate?: string;
  paidAt?: string;
  paymentTerms?: string;
  notes?: string;
  providerSnapshot?: {
    name?: string;
    logoUrl?: string;
    address?: string;
    email?: string;
    phone?: string;
    gstin?: string;
    taxId?: string;
  };
  customerSnapshot?: {
    name?: string;
    companyName?: string;
    billingAddress?: string;
    email?: string;
    phone?: string;
    gstin?: string;
  };
}

export interface PaymentRecord {
  _id: string;
  amount: number;
  currency: string;
  status: string;
  paymentMethod?: string;
  gateway?: string;
  externalReference?: string;
  receiptNumber?: string;
  notes?: string;
  paidAt?: string;
  createdAt: string;
}

interface InvoiceDetailModalProps {
  invoiceId: string | null;
  initialInvoice?: InvoiceRecord | null;
  role: 'customer' | 'provider';
  onClose: () => void;
  onUpdated?: () => void;
}

export function getDisplayPaymentStatus(
  inv: Pick<InvoiceRecord, 'status' | 'effectiveStatus' | 'paymentStatus' | 'totalAmount' | 'amountPaid' | 'outstandingAmount'>
): string {
  if (inv.paymentStatus) return inv.paymentStatus;
  if (inv.status === 'VOID') return 'VOID';
  if (inv.status === 'REFUNDED') return 'REFUNDED';
  if (inv.status === 'DRAFT') return 'DRAFT';
  const outstanding = inv.outstandingAmount ?? Math.max(0, (inv.totalAmount || 0) - (inv.amountPaid || 0));
  if (inv.status === 'PAID' && outstanding === 0) return 'PAID';
  return 'PENDING';
}

export function getInvoiceStatusTone(status: string): 'accent' | 'highlight' | 'inverse' | 'neutral' {
  switch (status) {
    case 'PAID':
      return 'accent';
    case 'PENDING':
    case 'PARTIALLY_PAID':
    case 'ISSUED':
    case 'UNPAID':
      return 'highlight';
    case 'OVERDUE':
    case 'VOID':
      return 'inverse';
    default:
      return 'neutral';
  }
}

export function InvoiceDetailModal({ invoiceId, initialInvoice, role, onClose, onUpdated }: InvoiceDetailModalProps) {
  const [invoice, setInvoice] = useState<InvoiceRecord | null>(null);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showPayForm, setShowPayForm] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('BANK_TRANSFER');
  const [payRef, setPayRef] = useState('');
  const [payNotes, setPayNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [razorpayStatus, setRazorpayStatus] = useState<{ activeMode: 'test' | 'live'; activeConfigured: boolean } | null>(null);
  const [razorpayBusy, setRazorpayBusy] = useState(false);
  const actionLockRef = useRef(false);

  useEffect(() => {
    if (role !== 'customer') return;
    apiClient<{ activeMode: 'test' | 'live'; activeConfigured: boolean }>('/payments/razorpay/status').then((res) => {
      if (res.success && res.data) setRazorpayStatus(res.data);
    });
  }, [role]);

  const handleRazorpayPay = async () => {
    if (!invoice || razorpayBusy || actionLockRef.current) return;
    setError(null);
    setRazorpayBusy(true);
    actionLockRef.current = true;
    try {
      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        setError('Unable to load Razorpay Checkout. Please check your connection and try again.');
        return;
      }

      const orderRes = await apiClient<{
        orderId: string;
        amount: number;
        currency: string;
        keyId: string;
        mode: 'test' | 'live';
        invoiceId: string;
        invoiceNumber: string;
        prefill?: { name?: string; email?: string; contact?: string };
      }>('/payments/razorpay/orders', {
        method: 'POST',
        body: JSON.stringify({ invoiceId: invoice._id }),
      });

      if (!orderRes.success || !orderRes.data) {
        setError(orderRes.error?.message || 'Unable to initiate Razorpay payment.');
        return;
      }

      const ord = orderRes.data;
      const rzp = new window.Razorpay({
        key: ord.keyId,
        amount: ord.amount,
        currency: ord.currency,
        name: 'My Legal Team',
        description: `Invoice ${ord.invoiceNumber}${ord.mode === 'test' ? ' (Test Mode)' : ''}`,
        order_id: ord.orderId,
        prefill: ord.prefill,
        theme: { color: '#080808' },
        handler: async (response) => {
          const verifyRes = await apiClient('/payments/razorpay/verify', {
            method: 'POST',
            body: JSON.stringify({
              invoiceId: ord.invoiceId,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            }),
          });
          if (verifyRes.success) {
            await loadDetail(ord.invoiceId, { background: true });
            onUpdated?.();
          } else {
            setError(verifyRes.error?.message || 'Payment verification failed. Contact support.');
          }
          setRazorpayBusy(false);
          actionLockRef.current = false;
        },
        modal: {
          ondismiss: () => {
            setRazorpayBusy(false);
            actionLockRef.current = false;
          },
        },
      });
      rzp.open();
    } catch {
      setError('Unable to initiate online payment. Please try again.');
      setRazorpayBusy(false);
      actionLockRef.current = false;
    }
  };
  const initialInvoiceRef = useRef<InvoiceRecord | null | undefined>(initialInvoice);
  initialInvoiceRef.current = initialInvoice;

  const loadDetail = useCallback(async (id: string, options?: { signal?: AbortSignal; background?: boolean }) => {
    if (!options?.background) {
      setLoading(true);
    }
    setError(null);
    const res = await apiClient<{ invoice: InvoiceRecord; payments: PaymentRecord[] }>(`/invoices/${id}`, {
      signal: options?.signal,
    });
    if (options?.signal?.aborted) return;
    if (res.success && res.data) {
      setInvoice(res.data.invoice);
      setPayments(res.data.payments || []);
      const out = res.data.invoice.outstandingAmount ?? res.data.invoice.totalAmount;
      setPayAmount(String(out > 0 ? out : res.data.invoice.totalAmount));
    } else if (!options?.background) {
      setError(res.error?.message || 'Unable to load invoice details');
    }
    if (!options?.background) {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!invoiceId) {
      setInvoice(null);
      setPayments([]);
      setError(null);
      setLoading(false);
      setShowPayForm(false);
      return;
    }

    const controller = new AbortController();
    const seed = initialInvoiceRef.current;
    const hasSeed = Boolean(seed && seed._id === invoiceId);
    if (hasSeed && seed) {
      setInvoice(seed);
      setPayments([]);
      const out = seed.outstandingAmount ?? seed.totalAmount;
      setPayAmount(String(out > 0 ? out : seed.totalAmount));
      setLoading(false);
      setError(null);
    } else {
      setInvoice(null);
      setPayments([]);
    }

    loadDetail(invoiceId, { signal: controller.signal, background: hasSeed });
    return () => {
      controller.abort();
    };
  }, [invoiceId, loadDetail]);

  useEffect(() => {
    if (!invoiceId || typeof document === 'undefined') return;
    document.body.classList.add('lp-printing-invoice');
    return () => {
      document.body.classList.remove('lp-printing-invoice');
    };
  }, [invoiceId]);

  if (!invoiceId) return null;

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoice || submitting || actionLockRef.current) return;
    actionLockRef.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiClient<{ invoice: InvoiceRecord }>(`/invoices/${invoice._id}/payments`, {
        method: 'POST',
        body: JSON.stringify({
          amount: Number(payAmount),
          paymentMethod: payMethod,
          externalReference: payRef.trim() || undefined,
          notes: payNotes.trim() || undefined,
          confirmImmediately: role === 'provider',
        }),
      });
      if (res.success) {
        setShowPayForm(false);
        setPayRef('');
        setPayNotes('');
        await loadDetail(invoice._id, { background: true });
        onUpdated?.();
      } else {
        setError(res.error?.message || 'Failed to record payment');
      }
    } finally {
      actionLockRef.current = false;
      setSubmitting(false);
    }
  };

  const handleConfirmPendingPayment = async (paymentId: string) => {
    if (!invoice || submitting || actionLockRef.current) return;
    actionLockRef.current = true;
    setSubmitting(true);
    try {
      const res = await apiClient(`/invoices/${invoice._id}/payments/${paymentId}/confirm`, {
        method: 'PATCH',
      });
      if (res.success) {
        await loadDetail(invoice._id, { background: true });
        onUpdated?.();
      }
    } finally {
      actionLockRef.current = false;
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (nextStatus: 'ISSUED' | 'VOID') => {
    if (!invoice || submitting || actionLockRef.current) return;
    actionLockRef.current = true;
    setSubmitting(true);
    try {
      const res = await apiClient(`/invoices/${invoice._id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.success) {
        await loadDetail(invoice._id, { background: true });
        onUpdated?.();
      }
    } finally {
      actionLockRef.current = false;
      setSubmitting(false);
    }
  };

  const statusLabel = invoice ? getDisplayPaymentStatus(invoice) : 'PENDING';
  const outstanding = invoice?.outstandingAmount ?? Math.max(0, (invoice?.totalAmount || 0) - (invoice?.amountPaid || 0));

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      className="lp-invoice-print-overlay fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4 overflow-y-auto print:static print:bg-white print:p-0"
    >
      <div
        id="lp-invoice-print-root"
        className="w-full max-w-3xl bg-[var(--lp-background)] border border-[var(--lp-border)] rounded-2xl shadow-2xl overflow-hidden my-8 print:shadow-none print:border-0 print:my-0 print:max-w-none"
      >
        {/* Top Action Bar (hidden when printing PDF) */}
        <div className="px-6 py-4 bg-[var(--lp-surface)] border-b border-[var(--lp-border)] flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-[var(--lp-primary)]" />
            <span className="text-sm font-bold text-[var(--lp-inverse)]">
              {invoice ? `Invoice ${invoice.invoiceNumber}` : 'Invoice Details'}
            </span>
            {invoice && <StatusBadge tone={getInvoiceStatusTone(statusLabel)}>{statusLabel}</StatusBadge>}
          </div>
          <div className="flex items-center gap-2">
            {invoice && (
              <Button variant="outline" onClick={() => window.print()}>
                <Printer className="w-3.5 h-3.5" />
                Download PDF / Print
              </Button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice modal"
              className="p-1.5 rounded-lg text-[var(--lp-muted)] hover:text-[var(--lp-inverse)] hover:bg-[var(--lp-background)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6 max-h-[82vh] overflow-y-auto print:p-0 print:space-y-3.5 print:max-h-none print:overflow-visible">
          {loading ? (
            <p className="text-sm text-[var(--lp-muted)]">Loading invoice...</p>
          ) : error && !invoice ? (
            <p className="text-sm text-rose-700">{error}</p>
          ) : invoice ? (
            <>
              {error && <p className="text-xs text-rose-700 bg-rose-50 p-2.5 rounded-lg">{error}</p>}

              <ReceiptPrinter invoice={invoice} payments={payments} />

              {/* Payment History */}
              <div className="space-y-2 pt-2 border-t border-[var(--lp-border)] print:hidden">
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--lp-muted)]">Payment History & Receipts</p>
                {payments.length === 0 ? (
                  <p className="text-xs text-[var(--lp-muted)]">
                    No payments recorded yet. Gateway integration is pending; use manual payment reference below.
                  </p>
                ) : (
                  <div className="space-y-2 print:space-y-1.5">
                    {payments.map((p) => (
                      <div
                        key={p._id}
                        className="p-3 print:p-2 rounded-xl bg-[var(--lp-surface)] border border-[var(--lp-border)] flex flex-wrap items-center justify-between gap-2 text-xs print:break-inside-avoid"
                      >
                        <div>
                          <p className="font-semibold text-[var(--lp-inverse)]">
                            {p.currency} {p.amount.toLocaleString()} · {p.paymentMethod || p.gateway}
                            {p.receiptNumber && <span className="ml-2 font-mono text-emerald-700">({p.receiptNumber})</span>}
                          </p>
                          <p className="text-[var(--lp-muted)]">
                            {p.externalReference ? `Ref: ${p.externalReference} · ` : ''}
                            {new Date(p.paidAt || p.createdAt).toLocaleString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge tone={p.status === 'PAID' ? 'accent' : p.status === 'PENDING' ? 'highlight' : 'neutral'}>
                            {p.status}
                          </StatusBadge>
                          {role === 'provider' && p.status === 'PENDING' && (
                            <Button
                              variant="compact"
                              disabled={submitting}
                              onClick={() => handleConfirmPendingPayment(p._id)}
                              className="print:hidden"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Confirm Payment
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Interactive Payment / Status Actions (hidden in PDF print) */}
              <div className="pt-4 border-t border-[var(--lp-border)] space-y-3 print:hidden">
                <div className="flex flex-wrap gap-2">
                  {role === 'provider' && invoice.status === 'DRAFT' && (
                    <Button variant="primary" disabled={submitting} onClick={() => handleStatusChange('ISSUED')}>
                      Issue Invoice to Customer
                    </Button>
                  )}
                  {role === 'provider' && !['PAID', 'VOID'].includes(invoice.status) && (
                    <Button
                      variant="outline"
                      disabled={submitting}
                      onClick={() => handleStatusChange('VOID')}
                      className="text-rose-700 border-rose-200 hover:bg-rose-50"
                    >
                      Void Invoice
                    </Button>
                  )}
                  {role === 'customer' && !['PAID', 'VOID', 'DRAFT'].includes(invoice.status) && outstanding > 0 && razorpayStatus?.activeConfigured && (
                    <Button variant="primary" loading={razorpayBusy} disabled={razorpayBusy || submitting} onClick={handleRazorpayPay}>
                      <CreditCard className="w-3.5 h-3.5" />
                      {razorpayStatus.activeMode === 'test' ? 'Pay with Razorpay (Test Mode)' : 'Pay with Razorpay'}
                    </Button>
                  )}
                  {!['PAID', 'VOID', 'DRAFT'].includes(invoice.status) && outstanding > 0 && (
                    <Button variant={role === 'customer' && razorpayStatus?.activeConfigured ? 'outline' : 'primary'} onClick={() => setShowPayForm((v) => !v)}>
                      <CreditCard className="w-3.5 h-3.5" />
                      {role === 'provider' ? 'Record Confirmed Payment' : 'Submit Manual Payment Reference'}
                    </Button>
                  )}
                </div>

                {showPayForm && (
                  <form onSubmit={handleRecordPayment} className="p-4 rounded-xl bg-[var(--lp-surface)] border border-[var(--lp-border)] space-y-3">
                    <p className="text-xs font-bold text-[var(--lp-inverse)]">
                      {role === 'provider'
                        ? 'Record & Confirm Payment (generates customer receipt)'
                        : 'Submit Payment Reference (marked PENDING until provider verifies)'}
                    </p>
                    <div className="grid sm:grid-cols-3 gap-3">
                      <input
                        type="number"
                        min="1"
                        step="0.01"
                        required
                        value={payAmount}
                        onChange={(e) => setPayAmount(e.target.value)}
                        placeholder="Amount"
                        className="px-3 py-2 text-xs rounded-lg border border-[var(--lp-border)] bg-[var(--lp-background)]"
                      />
                      <select
                        value={payMethod}
                        onChange={(e) => setPayMethod(e.target.value)}
                        className="px-3 py-2 text-xs rounded-lg border border-[var(--lp-border)] bg-[var(--lp-background)]"
                      >
                        <option value="BANK_TRANSFER">Bank Transfer / NEFT / RTGS</option>
                        <option value="UPI">UPI</option>
                        <option value="CARD">Card</option>
                        <option value="CHEQUE">Cheque</option>
                        <option value="MANUAL">Manual</option>
                      </select>
                      <input
                        value={payRef}
                        onChange={(e) => setPayRef(e.target.value)}
                        placeholder="Transaction / UTR Reference"
                        required={role === 'customer'}
                        className="px-3 py-2 text-xs rounded-lg border border-[var(--lp-border)] bg-[var(--lp-background)]"
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button type="submit" variant="primary" loading={submitting}>
                        {role === 'provider' ? 'Confirm & Issue Receipt' : 'Submit for Verification'}
                      </Button>
                      <Button type="button" variant="ghost" onClick={() => setShowPayForm(false)}>
                        Cancel
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
}
