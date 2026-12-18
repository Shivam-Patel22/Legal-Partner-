'use client';

import { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { Printer, Scissors, RotateCcw, CheckCircle2 } from 'lucide-react';
import type { InvoiceRecord, PaymentRecord } from './InvoiceDetailModal';

interface ReceiptPrinterProps {
  invoice: InvoiceRecord;
  payments: PaymentRecord[];
}

export function ReceiptPrinter({ invoice, payments }: ReceiptPrinterProps) {
  const prefersReducedMotion = useReducedMotion();
  const [printKey, setPrintKey] = useState(1);
  const [torn, setTorn] = useState(false);

  const providerName =
    invoice.providerSnapshot?.name ||
    (typeof invoice.companyId === 'object' ? invoice.companyId?.name : undefined) ||
    'Legal Service Provider';
  const customerName =
    invoice.customerSnapshot?.name ||
    (typeof invoice.customerId === 'object' ? invoice.customerId?.fullName : undefined) ||
    'Customer';
  const bookingCode =
    typeof invoice.bookingId === 'object' ? invoice.bookingId?.bookingCode : invoice.bookingId || '—';
  const outstanding =
    invoice.outstandingAmount ?? Math.max(0, (invoice.totalAmount || 0) - (invoice.amountPaid || 0));
  const latestPaid = payments.find((p) => p.status === 'PAID') || payments[0];

  const handleReprint = () => {
    setTorn(false);
    setPrintKey((k) => k + 1);
  };

  const handleTearOff = () => {
    setTorn(true);
  };

  return (
    <div className="flex flex-col items-center py-4 px-2 select-none print:hidden">
      {/* Thermal Printer Housing */}
      <div className="relative w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-700/80 shadow-xl px-5 pt-4 pb-5 text-slate-100 z-10">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-slate-300">
                Legal Partner POS
              </p>
              <p className="text-[10px] text-slate-400">Thermal Receipt Printer · 80mm</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleReprint}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/80 px-2.5 py-1.5 text-[11px] font-semibold text-slate-100 transition-colors"
          >
            {torn ? <RotateCcw className="w-3.5 h-3.5" /> : <Printer className="w-3.5 h-3.5" />}
            {torn ? 'Print New' : 'Reprint'}
          </button>
        </div>

        {/* Paper Output Slot */}
        <div className="mt-4 h-3 rounded-full bg-slate-950 border-t border-slate-800 shadow-inner flex items-center justify-center">
          <div className="w-[88%] h-1 rounded-full bg-black/80" />
        </div>
      </div>

      {/* Feeding Receipt Paper */}
      <div className="relative w-full max-w-[340px] -mt-2.5 overflow-hidden pt-1 pb-6 flex flex-col items-center">
        <AnimatePresence mode="wait">
          {!torn ? (
            <motion.div
              key={printKey}
              initial={prefersReducedMotion ? { opacity: 0 } : { y: -260, opacity: 0.6 }}
              animate={{ y: 0, opacity: 1 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { y: 90, rotate: -2.5, opacity: 0, transition: { duration: 0.35, ease: 'easeIn' } }
              }
              transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
              className="w-full bg-[#FCFBF7] text-slate-800 font-mono text-[11px] leading-relaxed shadow-[0_14px_30px_-8px_rgba(15,23,42,0.28)] border-x border-slate-200/90"
            >
              {/* Perforated Tear Line */}
              <button
                type="button"
                onClick={handleTearOff}
                title="Click to tear off receipt"
                className="w-full flex items-center justify-center gap-1.5 py-1.5 border-b border-dashed border-slate-300 text-[10px] font-sans font-semibold text-slate-500 hover:text-slate-900 hover:bg-amber-50/70 transition-colors cursor-pointer"
              >
                <Scissors className="w-3 h-3" />
                Click here to tear off receipt
              </button>

              <div className="px-5 py-4 space-y-3">
                {/* Merchant / Provider Header */}
                <div className="text-center space-y-0.5 border-b border-dashed border-slate-300 pb-3">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-950">{providerName}</p>
                  {invoice.providerSnapshot?.address && (
                    <p className="text-[10px] text-slate-500">{invoice.providerSnapshot.address}</p>
                  )}
                  {invoice.providerSnapshot?.gstin && (
                    <p className="text-[10px] text-slate-600">GSTIN: {invoice.providerSnapshot.gstin}</p>
                  )}
                  <p className="text-[10px] font-bold tracking-widest text-slate-700 pt-1">
                    *** PAYMENT RECEIPT ***
                  </p>
                </div>

                {/* Meta */}
                <div className="space-y-0.5 text-[10.5px] border-b border-dashed border-slate-300 pb-2.5">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">INVOICE #</span>
                    <span className="font-bold text-slate-900">{invoice.invoiceNumber}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">BOOKING</span>
                    <span>{bookingCode}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">ISSUED</span>
                    <span>{new Date(invoice.issuedAt).toLocaleDateString()}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">CLIENT</span>
                    <span className="truncate max-w-[180px] text-right">{customerName}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">STATUS</span>
                    <span className="font-bold">{invoice.effectiveStatus || invoice.status}</span>
                  </div>
                </div>

                {/* Line Items */}
                <div className="space-y-1.5 border-b border-dashed border-slate-300 pb-2.5">
                  <div className="flex justify-between text-[10px] font-bold text-slate-500">
                    <span>ITEM</span>
                    <span>AMT ({invoice.currency})</span>
                  </div>
                  {invoice.lineItems.map((item, idx) => (
                    <div key={idx} className="space-y-0.5">
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-900 break-words">{item.description}</span>
                        <span className="shrink-0 font-semibold">{item.amount.toLocaleString()}</span>
                      </div>
                      {(item.quantity ?? 1) > 1 && (
                        <p className="text-[10px] text-slate-500">
                          {item.quantity} x {invoice.currency} {(item.unitPrice ?? item.amount).toLocaleString()}
                        </p>
                      )}
                    </div>
                  ))}
                </div>

                {/* Totals */}
                <div className="space-y-1 border-b border-dashed border-slate-300 pb-2.5">
                  <div className="flex justify-between text-slate-600">
                    <span>SUBTOTAL</span>
                    <span>{invoice.currency} {invoice.subtotal.toLocaleString()}</span>
                  </div>
                  {(invoice.discountAmount ?? 0) > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>DISCOUNT</span>
                      <span>-{invoice.currency} {(invoice.discountAmount ?? 0).toLocaleString()}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-600">
                    <span>TAX{invoice.taxRate ? ` (${invoice.taxRate}%)` : ''}</span>
                    <span>{invoice.currency} {invoice.taxAmount.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-xs font-bold text-slate-950 pt-1 border-t border-slate-300">
                    <span>TOTAL</span>
                    <span>{invoice.currency} {invoice.totalAmount.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>PAID</span>
                    <span>{invoice.currency} {(invoice.amountPaid ?? 0).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between font-bold text-slate-900">
                    <span>BALANCE DUE</span>
                    <span>{invoice.currency} {outstanding.toLocaleString()}</span>
                  </div>
                </div>

                {/* Latest Payment Receipt Info */}
                {latestPaid && (
                  <div className="space-y-0.5 text-[10px] text-slate-600 border-b border-dashed border-slate-300 pb-2.5">
                    <p className="font-bold text-slate-800">LAST PAYMENT</p>
                    <p>
                      {latestPaid.currency} {latestPaid.amount.toLocaleString()} via{' '}
                      {latestPaid.paymentMethod || latestPaid.gateway || 'MANUAL'} ({latestPaid.status})
                    </p>
                    {latestPaid.receiptNumber && <p>RCPT: {latestPaid.receiptNumber}</p>}
                    {latestPaid.externalReference && <p>REF: {latestPaid.externalReference}</p>}
                  </div>
                )}

                <div className="text-center text-[10px] text-slate-500 pt-0.5 space-y-0.5">
                  <p>THANK YOU FOR USING LEGAL PARTNER</p>
                  <p className="tracking-widest text-slate-400">||||| |||| ||||| || |||| |||||</p>
                </div>
              </div>

              {/* Serrated Thermal Bottom Edge */}
              <div
                aria-hidden="true"
                className="h-3 w-full"
                style={{
                  backgroundImage:
                    'linear-gradient(135deg, #FCFBF7 50%, transparent 50%), linear-gradient(225deg, #FCFBF7 50%, transparent 50%)',
                  backgroundPosition: 'bottom left, bottom left',
                  backgroundSize: '12px 12px',
                  backgroundRepeat: 'repeat-x',
                  backgroundColor: 'transparent',
                }}
              />
            </motion.div>
          ) : (
            <motion.div
              key="torn-state"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-5 px-4 py-3 rounded-xl border border-dashed border-[var(--lp-border)] bg-[var(--lp-surface)] text-center space-y-2"
            >
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="w-4 h-4" />
                Receipt torn off
              </p>
              <p className="text-[11px] text-[var(--lp-muted)]">
                Click &ldquo;Print New&rdquo; above to feed another copy of {invoice.invoiceNumber}.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
