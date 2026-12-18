'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X, CheckCircle2, CreditCard, FileText, Receipt } from 'lucide-react';
import { apiClient } from '@/lib/api';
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

export function InvoiceDetailModal({ invoiceId, role, onClose, onUpdated }: InvoiceDetailModalProps) {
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
  const [showThermalReceipt, setShowThermalReceipt] = useState(false);

  const loadDetail = async (id: string) => {
    setLoading(true);
    setError(null);
    const res = await apiClient<{ invoice: InvoiceRecord; payments: PaymentRecord[] }>(`/invoices/${id}`);
    if (res.success && res.data) {
      setInvoice(res.data.invoice);
      setPayments(res.data.payments || []);
      const out = res.data.invoice.outstandingAmount ?? res.data.invoice.totalAmount;
      setPayAmount(String(out > 0 ? out : res.data.invoice.totalAmount));
    } else {
      setError(res.error?.message || 'Unable to load invoice details');
    }
    setLoading(false);
  };

  useEffect(() => {
    if (invoiceId) {
      setShowThermalReceipt(false);
      loadDetail(invoiceId);
    }
  }, [invoiceId]);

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
    if (!invoice) return;
    setSubmitting(true);
    setError(null);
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
    setSubmitting(false);
    if (res.success) {
      setShowPayForm(false);
      setPayRef('');
      setPayNotes('');
      await loadDetail(invoice._id);
      onUpdated?.();
    } else {
      setError(res.error?.message || 'Failed to record payment');
    }
  };

  const handleConfirmPendingPayment = async (paymentId: string) => {
    if (!invoice) return;
    setSubmitting(true);
    const res = await apiClient(`/invoices/${invoice._id}/payments/${paymentId}/confirm`, {
      method: 'PATCH',
    });
    setSubmitting(false);
    if (res.success) {
      await loadDetail(invoice._id);
      onUpdated?.();
    }
  };

  const handleStatusChange = async (nextStatus: 'ISSUED' | 'VOID') => {
    if (!invoice) return;
    setSubmitting(true);
    const res = await apiClient(`/invoices/${invoice._id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    setSubmitting(false);
    if (res.success) {
      await loadDetail(invoice._id);
      onUpdated?.();
    }
  };

  const statusLabel = invoice ? getDisplayPaymentStatus(invoice) : 'PENDING';
  const bookingCode =
    typeof invoice?.bookingId === 'object' ? invoice.bookingId?.bookingCode : invoice?.bookingId || '—';
  const providerName =
    invoice?.providerSnapshot?.name ||
    (typeof invoice?.companyId === 'object' ? invoice.companyId?.name : undefined) ||
    'Legal Service Provider';
  const customerName =
    invoice?.customerSnapshot?.name ||
    (typeof invoice?.customerId === 'object' ? invoice.customerId?.fullName : undefined) ||
    'Customer';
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
              <>
                <Button variant="outline" onClick={() => setShowThermalReceipt((v) => !v)}>
                  {showThermalReceipt ? <FileText className="w-3.5 h-3.5" /> : <Receipt className="w-3.5 h-3.5" />}
                  {showThermalReceipt ? 'Full Invoice' : 'Thermal Receipt'}
                </Button>
                <Button variant="outline" onClick={() => window.print()}>
                  <Printer className="w-3.5 h-3.5" />
                  Download PDF / Print
                </Button>
              </>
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
            showThermalReceipt ? (
              <ReceiptPrinter invoice={invoice} payments={payments} />
            ) : (
            <>
              {error && <p className="text-xs text-rose-700 bg-rose-50 p-2.5 rounded-lg">{error}</p>}

              {/* Header: Provider & Invoice Meta */}
              <div className="flex flex-col sm:flex-row print:flex-row justify-between gap-6 print:gap-4 pb-6 print:pb-3 border-b border-[var(--lp-border)] print:break-inside-avoid">
                <div className="space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--lp-muted)]">From</p>
                  <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">{providerName}</h2>
                  {invoice.providerSnapshot?.address && (
                    <p className="text-xs text-[var(--lp-muted)]">{invoice.providerSnapshot.address}</p>
                  )}
                  <p className="text-xs text-[var(--lp-muted)]">
                    {[invoice.providerSnapshot?.email, invoice.providerSnapshot?.phone].filter(Boolean).join(' · ')}
                  </p>
                  {invoice.providerSnapshot?.gstin && (
                    <p className="text-xs font-mono text-[var(--lp-text)]">GSTIN: {invoice.providerSnapshot.gstin}</p>
                  )}
                </div>
                <div className="sm:text-right space-y-1 text-xs">
                  <p className="text-lg font-bold font-mono text-[var(--lp-inverse)]">{invoice.invoiceNumber}</p>
                  <p className="text-[var(--lp-muted)]">Booking: <span className="font-mono text-[var(--lp-text)]">{bookingCode}</span></p>
                  <p className="text-[var(--lp-muted)]">
                    Issued: {new Date(invoice.issuedAt).toLocaleDateString()}
                  </p>
                  {invoice.dueDate && (
                    <p className="text-[var(--lp-muted)]">
                      Due Date: {new Date(invoice.dueDate).toLocaleDateString()}
                    </p>
                  )}
                  <div className="pt-1">
                    <StatusBadge tone={getInvoiceStatusTone(statusLabel)}>{statusLabel}</StatusBadge>
                  </div>
                </div>
              </div>

              {/* Billed To & Service Info */}
              <div className="grid sm:grid-cols-2 print:grid-cols-2 gap-6 print:gap-3 text-xs print:break-inside-avoid">
                <div className="p-4 print:p-3 rounded-xl bg-[var(--lp-surface)] border border-[var(--lp-border)] space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--lp-muted)]">Billed To</p>
                  <p className="font-bold text-sm text-[var(--lp-inverse)]">{customerName}</p>
                  {invoice.customerSnapshot?.companyName && (
                    <p className="text-[var(--lp-text)]">{invoice.customerSnapshot.companyName}</p>
                  )}
                  {invoice.customerSnapshot?.billingAddress && (
                    <p className="text-[var(--lp-muted)]">{invoice.customerSnapshot.billingAddress}</p>
                  )}
                  <p className="text-[var(--lp-muted)]">
                    {[invoice.customerSnapshot?.email, invoice.customerSnapshot?.phone].filter(Boolean).join(' · ')}
                  </p>
                  {invoice.customerSnapshot?.gstin && (
                    <p className="font-mono text-[var(--lp-text)]">GSTIN: {invoice.customerSnapshot.gstin}</p>
                  )}
                </div>
                <div className="p-4 print:p-3 rounded-xl bg-[var(--lp-surface)] border border-[var(--lp-border)] space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--lp-muted)]">Service & Payment Terms</p>
                  <p className="font-bold text-sm text-[var(--lp-inverse)]">{invoice.serviceName || 'Legal Service'}</p>
                  <p className="text-[var(--lp-muted)]">{invoice.paymentTerms || 'Due within 14 days of issue'}</p>
                  {invoice.notes && <p className="text-[var(--lp-text)] pt-1">{invoice.notes}</p>}
                </div>
              </div>

              {/* Line Items Table */}
              <div className="overflow-x-auto print:overflow-visible border border-[var(--lp-border)] rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--lp-surface)] text-[var(--lp-muted)] border-b border-[var(--lp-border)]">
                    <tr>
                      <th className="py-2.5 px-4 print:py-2 print:px-3">Description</th>
                      <th className="py-2.5 px-3 print:py-2 text-right">Qty</th>
                      <th className="py-2.5 px-3 print:py-2 text-right">Unit Price</th>
                      <th className="py-2.5 px-4 print:py-2 print:px-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoice.lineItems.map((item, idx) => (
                      <tr key={idx} className="border-b border-[var(--lp-border)]/60 last:border-b-0 print:break-inside-avoid">
                        <td className="py-3 px-4 print:py-2 print:px-3 font-medium text-[var(--lp-inverse)]">{item.description}</td>
                        <td className="py-3 px-3 print:py-2 text-right">{item.quantity ?? 1}</td>
                        <td className="py-3 px-3 print:py-2 text-right">
                          {invoice.currency} {(item.unitPrice ?? item.amount).toLocaleString()}
                        </td>
                        <td className="py-3 px-4 print:py-2 print:px-3 text-right font-semibold text-[var(--lp-inverse)]">
                          {invoice.currency} {item.amount.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals Summary */}
              <div className="flex flex-col sm:flex-row print:flex-row justify-between gap-6 print:gap-4 print:break-inside-avoid">
                <div className="space-y-1 text-xs">
                  <p className="font-bold text-[var(--lp-inverse)]">Payment Summary</p>
                  <p className="text-[var(--lp-muted)]">
                    Amount Paid: <span className="font-semibold text-emerald-700">{invoice.currency} {(invoice.amountPaid ?? 0).toLocaleString()}</span>
                  </p>
                  <p className="text-[var(--lp-muted)]">
                    Outstanding Balance: <span className="font-semibold text-[var(--lp-inverse)]">{invoice.currency} {outstanding.toLocaleString()}</span>
                  </p>
                </div>
                <div className="w-full sm:w-64 space-y-1.5 text-xs">
                  <div className="flex justify-between text-[var(--lp-muted)]">
                    <span>Subtotal</span>
                    <span>{invoice.currency} {invoice.subtotal.toLocaleString()}</span>
                  </div>
                  {(invoice.discountAmount ?? 0) > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Discount</span>
                      <span>-{invoice.currency} {(invoice.discountAmount ?? 0).toLocaleString()}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[var(--lp-muted)]">
                    <span>Tax {invoice.taxRate ? `(${invoice.taxRate}%)` : ''}</span>
                    <span>{invoice.currency} {invoice.taxAmount.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-[var(--lp-border)] text-sm font-bold text-[var(--lp-inverse)]">
                    <span>Total Payable</span>
                    <span>{invoice.currency} {invoice.totalAmount.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* Payment History */}
              <div className="space-y-2 print:space-y-1.5 pt-2 border-t border-[var(--lp-border)]">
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
                  {!['PAID', 'VOID', 'DRAFT'].includes(invoice.status) && outstanding > 0 && (
                    <Button variant="primary" onClick={() => setShowPayForm((v) => !v)}>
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
            )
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
