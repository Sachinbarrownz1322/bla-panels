'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  CreditCard,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
  Receipt,
  Calendar,
} from 'lucide-react';
import { apiRequest } from '../../../lib/api';

const formatINR = (value) => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(value));
};

const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const STATUS_STYLES = {
  PAID: { label: 'PAID', className: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2 },
  PARTIAL: { label: 'PARTIAL', className: 'bg-blue-50 text-blue-700 border-blue-200', icon: Clock },
  DUE: { label: 'DUE', className: 'bg-amber-50 text-amber-700 border-amber-200', icon: AlertCircle },
  UPCOMING: { label: 'UPCOMING', className: 'bg-slate-50 text-slate-700 border-slate-200', icon: Calendar },
  OVERDUE: { label: 'OVERDUE', className: 'bg-red-50 text-red-700 border-red-200', icon: XCircle },
  PENDING: { label: 'PENDING', className: 'bg-amber-50 text-amber-700 border-amber-200', icon: Clock },
  FAILED: { label: 'FAILED', className: 'bg-red-50 text-red-700 border-red-200', icon: XCircle },
  REFUNDED: { label: 'REFUNDED', className: 'bg-slate-100 text-slate-700 border-slate-200', icon: AlertCircle },
  CANCELLED: { label: 'CANCELLED', className: 'bg-rose-50 text-rose-700 border-rose-200', icon: XCircle },
  ACTIVE: { label: 'ACTIVE', className: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2 },
  COMPLETED: { label: 'COMPLETED', className: 'bg-indigo-50 text-[#2E3192] border-indigo-200', icon: CheckCircle2 },
};

function StatusBadge({ status }) {
  const normalized = String(status || 'PENDING').toUpperCase();
  const cfg = STATUS_STYLES[normalized] || STATUS_STYLES.PENDING;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cfg.className}`}>
      <Icon className="h-3.5 w-3.5" />
      {cfg.label}
    </span>
  );
}

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function StudentFeesPage() {
  const [enrollments, setEnrollments] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [summary, setSummary] = useState(null);
  const [installments, setInstallments] = useState([]);
  const [history, setHistory] = useState([]);
  const [studentInfo, setStudentInfo] = useState(null);
  const [paymentPlan, setPaymentPlan] = useState('onetime');

  const [loading, setLoading] = useState(true);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [error, setError] = useState('');
  const [payState, setPayState] = useState({ busy: false, message: '', error: '' });
  const [customAmount, setCustomAmount] = useState('');

  const loadBaseData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [enrRes, meRes] = await Promise.all([
        apiRequest('/fees/enrollments'),
        apiRequest('/fees/me'),
      ]);
      const items = enrRes?.items || [];
      setEnrollments(items);
      setHistory(meRes?.history || []);
      setStudentInfo(meRes?.student || null);
      if (items.length > 0) {
        setSelectedId((prev) => (prev && items.some((i) => String(i.id) === String(prev)) ? prev : String(items[0].id)));
      } else {
        setSelectedId('');
        setSummary(null);
        setInstallments([]);
      }
    } catch (err) {
      setError(err?.message || 'Failed to load your fee details.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadSummary = useCallback(async (enrollmentId) => {
    if (!enrollmentId) return;
    setSummaryLoading(true);
    try {
      const res = await apiRequest(`/fees/enrollments/${enrollmentId}/summary`);
      setSummary(res?.summary || null);
      setInstallments(res?.installments || []);
      if (res?.summary?.outstandingBalance > 0) {
        setCustomAmount(String(res.summary.outstandingBalance));
      } else {
        setCustomAmount('');
      }
    } catch (err) {
      setError(err?.message || 'Failed to load enrollment summary.');
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBaseData();
  }, [loadBaseData]);

  useEffect(() => {
    if (selectedId) loadSummary(selectedId);
  }, [selectedId, loadSummary]);

  const handlePayRegistrationFee = async () => {
    if (payState.busy) return;
    setPayState({ busy: true, message: '', error: '' });
    try {
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        setPayState({ busy: false, message: '', error: 'Unable to load Razorpay Checkout.' });
        return;
      }
      const orderRes = await apiRequest('/fees/registration/razorpay/order', { method: 'POST' });
      const rzp = new window.Razorpay({
        key: orderRes.keyId,
        amount: orderRes.amount,
        currency: orderRes.currency || 'INR',
        name: 'BLA',
        description: 'Training Registration Fee (₹500)',
        order_id: orderRes.orderId,
        prefill: { name: studentInfo?.name || '', email: studentInfo?.email || '', contact: studentInfo?.phone || '' },
        handler: async (response) => {
          try {
            await apiRequest('/fees/registration/razorpay/verify', {
              method: 'POST',
              body: JSON.stringify({
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              }),
            });
            setPayState({ busy: false, message: 'Registration fee (₹500) verified and recorded.', error: '' });
            await loadBaseData();
          } catch (verifyErr) {
            setPayState({ busy: false, message: '', error: verifyErr?.message || 'Registration payment verification failed.' });
          }
        },
        modal: {
          ondismiss: () => setPayState((p) => (p.busy ? { busy: false, message: '', error: 'Payment checkout cancelled.' } : p)),
        },
      });
      rzp.on('payment.failed', (resp) => {
        setPayState({ busy: false, message: '', error: resp?.error?.description || 'Payment failed at gateway.' });
      });
      rzp.open();
    } catch (err) {
      setPayState({ busy: false, message: '', error: err?.message || 'Unable to initiate registration payment.' });
    }
  };

  const handlePayNow = async ({ installmentId = null, amount }) => {
    if (payState.busy || !selectedId) return;
    const numAmount = Number(amount);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      setPayState({ busy: false, message: '', error: 'Please enter a valid positive payment amount.' });
      return;
    }
    if (summary && numAmount > summary.outstandingBalance) {
      setPayState({ busy: false, message: '', error: `Amount cannot exceed outstanding balance (${formatINR(summary.outstandingBalance)}).` });
      return;
    }

    setPayState({ busy: true, message: '', error: '' });
    try {
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        setPayState({ busy: false, message: '', error: 'Unable to load Razorpay Checkout. Please check your connection and retry.' });
        return;
      }

      const orderRes = await apiRequest('/fees/payments/razorpay/order', {
        method: 'POST',
        body: JSON.stringify({
          enrollmentFeeId: selectedId,
          installmentId: installmentId || undefined,
          amount: numAmount,
        }),
      });

      const rzp = new window.Razorpay({
        key: orderRes.keyId,
        amount: orderRes.amount,
        currency: orderRes.currency || 'INR',
        name: 'BLA',
        description: summary?.enrollmentFee?.courseTitle || 'Course Fee Payment',
        order_id: orderRes.orderId,
        prefill: {
          name: studentInfo?.name || '',
          email: studentInfo?.email || '',
          contact: studentInfo?.phone || '',
        },
        handler: async (response) => {
          try {
            await apiRequest('/fees/payments/razorpay/verify', {
              method: 'POST',
              body: JSON.stringify({
                enrollmentFeeId: selectedId,
                installmentId: installmentId || undefined,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              }),
            });
            setPayState({ busy: false, message: 'Payment verified and recorded successfully.', error: '' });
            await Promise.all([loadBaseData(), loadSummary(selectedId)]);
          } catch (verifyErr) {
            setPayState({ busy: false, message: '', error: verifyErr?.message || 'Payment verification failed.' });
          }
        },
        modal: {
          ondismiss: () => {
            setPayState((prev) => (prev.busy ? { busy: false, message: '', error: 'Payment checkout was cancelled.' } : prev));
          },
        },
      });

      rzp.on('payment.failed', (resp) => {
        setPayState({
          busy: false,
          message: '',
          error: resp?.error?.description || 'Payment failed at gateway.',
        });
      });
      rzp.open();
    } catch (err) {
      setPayState({ busy: false, message: '', error: err?.message || 'Unable to initiate payment.' });
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 p-6">
        <div className="h-8 w-56 animate-pulse rounded bg-slate-200" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map((k) => (
            <div key={k} className="h-24 animate-pulse rounded-xl bg-slate-100" />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-xl bg-slate-100" />
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Fees &amp; Installments</h1>
          <p className="text-sm text-slate-600">View your enrollment fee summary, installment schedule, and payment history.</p>
        </div>
        <button
          type="button"
          onClick={loadBaseData}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <span>{error}</span>
          <button type="button" onClick={loadBaseData} className="font-semibold underline">
            Retry
          </button>
        </div>
      )}

      {payState.error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{payState.error}</div>
      )}
      {payState.message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">{payState.message}</div>
      )}

      {studentInfo && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className={`h-6 w-6 ${studentInfo.registrationFeePaid ? 'text-emerald-600' : 'text-amber-600'}`} />
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Training Registration Fee: {formatINR(studentInfo.registrationFeeAmount || 500)}
              </p>
              <p className="text-xs text-slate-500">
                {studentInfo.registrationFeePaid
                  ? `Paid on ${formatDate(studentInfo.registrationFeePaidAt)} (Lifetime valid)`
                  : 'Pending one-time registration fee'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <StatusBadge status={studentInfo.registrationFeePaid ? 'PAID' : 'PENDING'} />
            {!studentInfo.registrationFeePaid && (
              <button
                type="button"
                disabled={payState.busy}
                onClick={handlePayRegistrationFee}
                className="rounded-lg bg-[#2E3192] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#23267a] disabled:opacity-50 cursor-pointer"
              >
                Pay ₹500
              </button>
            )}
          </div>
        </div>
      )}

      {enrollments.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <Receipt className="mx-auto mb-3 h-10 w-10 text-slate-400" />
          <h2 className="text-lg font-semibold text-slate-800">No Course Enrollments Found</h2>
          <p className="mt-1 text-sm text-slate-500">Your enrollment fee snapshots will appear here once your batch allotment is confirmed.</p>
        </div>
      ) : (
        <>
          {/* Enrollment Selector */}
          <div className="flex flex-wrap gap-3">
            {enrollments.map((enr) => {
              const active = String(enr.id) === String(selectedId);
              return (
                <button
                  key={enr.id}
                  type="button"
                  onClick={() => setSelectedId(String(enr.id))}
                  className={`rounded-xl border p-3 text-left transition ${
                    active ? 'border-[#2E3192] bg-indigo-50/50 ring-1 ring-[#2E3192]' : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900">{enr.courseTitle}</span>
                    <StatusBadge status={enr.status} />
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    {enr.enrollmentCode} • Outstanding: <span className="font-semibold text-slate-800">{formatINR(enr.outstandingBalance)}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Summary Cards */}
          {summaryLoading ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
              {[1, 2, 3, 4].map((k) => (
                <div key={k} className="h-24 animate-pulse rounded-xl bg-slate-100" />
              ))}
            </div>
          ) : summary ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-medium text-slate-500">Original Course Fee</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">{formatINR(summary.originalTotalPayable)}</p>
                <p className="mt-1 text-xs text-slate-500">
                  Approved Discount: {formatINR(summary.approvedDiscounts)}
                  {summary.originalTotalPayable > 0 && summary.approvedDiscounts > 0
                    ? ` (${Math.round((summary.approvedDiscounts / summary.originalTotalPayable) * 100)}%)`
                    : ''}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-medium text-slate-500">Net Payable</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">{formatINR(summary.netPayable)}</p>
                <p className="mt-1 text-xs text-slate-500">Late Fees: {formatINR(summary.approvedLateFees)}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-medium text-slate-500">Total Paid (Verified)</p>
                <p className="mt-1 text-2xl font-bold text-emerald-700">{formatINR(summary.totalSuccessfulPayments)}</p>
                <p className="mt-1 text-xs text-slate-500">
                  Reg. Fee: {studentInfo?.registrationFeePaid ? 'Paid' : 'Pending'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-medium text-slate-500">Outstanding Balance</p>
                <p className="mt-1 text-2xl font-bold text-[#2E3192]">{formatINR(summary.outstandingBalance)}</p>
              </div>
            </div>
          ) : null}

          {/* Simple One-Time vs Installment Choice */}
          {summary && summary.outstandingBalance > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Choose Your Payment Option</h2>
                  <p className="text-xs text-slate-500">Pay in one go to save more, or continue with installments.</p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentPlan('onetime')}
                    className={`rounded-lg px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                      paymentPlan === 'onetime'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    One-Time Payment (Save 10%)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentPlan(paymentPlan === 'installments' ? 'installments' : 'installment_confirm')}
                    className={`rounded-lg px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                      paymentPlan !== 'onetime'
                        ? 'bg-[#2E3192] text-white shadow-sm'
                        : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Pay in Installments
                  </button>
                </div>
              </div>

              {paymentPlan === 'onetime' && (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-sky-200 bg-sky-50/70 p-4">
                  <div className="space-y-1">
                    <span className="inline-block rounded-full bg-[#2E3192] px-2.5 py-0.5 text-[11px] font-bold text-white">
                      ONE-TIME FULL PAYMENT
                    </span>
                    <p className="text-sm font-bold text-slate-900">
                      Pay full outstanding balance: {formatINR(summary.outstandingBalance)}
                    </p>
                    <p className="text-xs text-slate-600">
                      Clears your remaining course fee in a single transaction.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={payState.busy}
                    onClick={() => handlePayNow({ amount: summary.outstandingBalance })}
                    className="rounded-xl bg-[#2E3192] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#0071BC] disabled:opacity-50 cursor-pointer"
                  >
                    {payState.busy ? 'Processing...' : `Pay Full Amount (${formatINR(summary.outstandingBalance)})`}
                  </button>
                </div>
              )}

              {paymentPlan === 'installment_confirm' && (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-amber-900">Are you sure you want to pay in installments?</p>
                    <p className="text-xs text-amber-800">
                      Paying in installments follows the scheduled due dates configured for your enrollment.
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentPlan('onetime')}
                      className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                    >
                      Switch to One-Time Payment
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentPlan('installments')}
                      className="rounded-lg border border-amber-400 bg-white px-3.5 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
                    >
                      Yes, Show Installments
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Quick Payment Box */}
          {summary && summary.outstandingBalance > 0 && summary.enrollmentFee?.status === 'ACTIVE' && (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-indigo-200 bg-indigo-50/40 p-4">
              <div className="flex items-center gap-3">
                <ShieldCheck className="h-6 w-6 text-[#2E3192]" />
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Pay Course Fee Online</h3>
                  <p className="text-xs text-slate-600">Payments are verified server-side via Razorpay before updating your balance.</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="1"
                  max={summary.outstandingBalance}
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value)}
                  aria-label="Payment amount"
                  className="w-36 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  disabled={payState.busy}
                  onClick={() => handlePayNow({ amount: customAmount })}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#2E3192] px-4 py-2 text-sm font-semibold text-white hover:bg-[#23267a] disabled:opacity-50"
                >
                  <CreditCard className="h-4 w-4" />
                  {payState.busy ? 'Processing...' : 'Pay Now'}
                </button>
              </div>
            </div>
          )}

          {/* Installment Schedule */}
          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-4 py-3">
              <h2 className="text-base font-semibold text-slate-900">Installment Schedule</h2>
            </div>
            {installments.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">No installment schedule has been created for this enrollment.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">#</th>
                      <th className="px-4 py-3">Due Date</th>
                      <th className="px-4 py-3">Amount Due</th>
                      <th className="px-4 py-3">Paid</th>
                      <th className="px-4 py-3">Remaining</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {installments.map((inst) => {
                      const remaining = Math.max(0, Number(inst.amountDue || 0) - Number(inst.amountPaid || 0));
                      const canPay = remaining > 0 && !['PAID', 'CANCELLED'].includes(inst.status) && summary?.enrollmentFee?.status === 'ACTIVE';
                      return (
                        <tr key={inst._id}>
                          <td className="px-4 py-3 font-medium text-slate-900">#{inst.installmentNumber}</td>
                          <td className="px-4 py-3 text-slate-600">{formatDate(inst.dueDate)}</td>
                          <td className="px-4 py-3 font-medium text-slate-900">{formatINR(inst.amountDue)}</td>
                          <td className="px-4 py-3 text-emerald-700">{formatINR(inst.amountPaid)}</td>
                          <td className="px-4 py-3 text-slate-700">{formatINR(remaining)}</td>
                          <td className="px-4 py-3"><StatusBadge status={inst.status} /></td>
                          <td className="px-4 py-3 text-right">
                            {canPay && (
                              <button
                                type="button"
                                disabled={payState.busy}
                                onClick={() => handlePayNow({ installmentId: inst._id, amount: remaining })}
                                className="rounded-lg bg-[#2E3192] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#23267a] disabled:opacity-50"
                              >
                                Pay {formatINR(remaining)}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* Payment History */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-4 py-3">
          <h2 className="text-base font-semibold text-slate-900">Payment History</h2>
        </div>
        {history.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">No payment transactions recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Course</th>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Mode</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((row) => (
                  <tr key={row._id}>
                    <td className="px-4 py-3 text-slate-600">{formatDate(row.createdAt)}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {row.courseTitle || row.course?.title || row.enrollmentFee?.courseTitle || summary?.enrollmentFee?.courseTitle || 'Course Fee'}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{row.transactionRef}</td>
                    <td className="px-4 py-3 text-slate-600">{row.paymentMode}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{formatINR(row.amountPaid)}</td>
                    <td className="px-4 py-3"><StatusBadge status={row.status} /></td>
                    <td className="px-4 py-3 text-right">
                      {row.status === 'PAID' && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const res = await apiRequest(`/fees/receipt/${row._id}`);
                              const r = res?.receipt;
                              if (!r) return;
                              const win = window.open('', '_blank', 'width=700,height=600');
                              if (win) {
                                win.document.write(`
                                  <html><head><title>Fee Receipt ${r.receiptNumber || row.transactionRef}</title>
                                  <style>body{font-family:Arial,sans-serif;padding:32px;color:#1e293b}h1{color:#2E3192;margin-bottom:4px}table{width:100%;border-collapse:collapse;margin-top:20px}td{padding:10px;border-bottom:1px solid #e2e8f0}</style>
                                  </head><body>
                                  <h1>Barrownz Learning Academy</h1><p>Official Fee Payment Receipt</p><hr/>
                                  <table>
                                    <tr><td><strong>Receipt No</strong></td><td>${r.receiptNumber || row.transactionRef}</td></tr>
                                    <tr><td><strong>Student</strong></td><td>${r.studentName || ''}</td></tr>
                                    <tr><td><strong>Course</strong></td><td>${r.courseTitle || row.courseTitle || summary?.enrollmentFee?.courseTitle || 'Course Fee'}</td></tr>
                                    <tr><td><strong>Amount Paid</strong></td><td>₹${Number(r.amountPaid ?? row.amountPaid ?? 0).toLocaleString('en-IN')}</td></tr>
                                    <tr><td><strong>Payment Mode</strong></td><td>${r.paymentMode || row.paymentMode}</td></tr>
                                    <tr><td><strong>Reference</strong></td><td>${r.transactionRef || row.transactionRef}</td></tr>
                                    <tr><td><strong>Date</strong></td><td>${formatDate(r.paidAt || row.createdAt)}</td></tr>
                                  </table>
                                  <p style="margin-top:24px"><button onclick="window.print()">Print / Save PDF</button></p>
                                  </body></html>
                                `);
                                win.document.close();
                              }
                            } catch (err) {
                              setError(err.message || 'Unable to load receipt.');
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <Receipt className="h-3.5 w-3.5" /> Receipt
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
