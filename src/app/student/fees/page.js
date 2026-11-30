'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CreditCard,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
  Receipt,
  Info,
} from 'lucide-react';
import { apiRequest } from '../../../lib/api';

const formatINR = (value) => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '—';
  }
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
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const STATUS_STYLES = {
  PAID: {
    label: 'PAID',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: CheckCircle2,
  },
  PENDING: {
    label: 'PENDING',
    className: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: Clock,
  },
  FAILED: {
    label: 'FAILED',
    className: 'bg-red-50 text-red-700 border-red-200',
    icon: XCircle,
  },
  REFUNDED: {
    label: 'REFUNDED',
    className: 'bg-slate-100 text-slate-700 border-slate-200',
    icon: AlertCircle,
  },
  CANCELLED: {
    label: 'CANCELLED',
    className: 'bg-rose-50 text-rose-700 border-rose-200',
    icon: XCircle,
  },
};

const REFUND_DECISION_BADGES = {
  RETAIN_BENEFIT: {
    label: 'RETAIN BENEFIT',
    className: 'bg-indigo-50 text-[#2E3192] border-indigo-200',
  },
  REVERSE_BENEFIT: {
    label: 'REVERSE BENEFIT',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
  },
};

function StatusBadge({ status }) {
  const normalized = String(status || 'PENDING').toUpperCase();
  const cfg = STATUS_STYLES[normalized] || STATUS_STYLES.PENDING;
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${cfg.className}`}
    >
      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
      {cfg.label}
    </span>
  );
}

function RefundDecisionBadge({ decision, reason }) {
  if (!decision || decision === 'NONE') {
    return <span className="text-xs text-slate-400">—</span>;
  }
  const cfg = REFUND_DECISION_BADGES[decision];
  return (
    <div className="space-y-1">
      <span
        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold border ${
          cfg ? cfg.className : 'bg-slate-100 text-slate-700 border-slate-200'
        }`}
      >
        {cfg ? cfg.label : decision}
      </span>
      {reason && (
        <p className="text-[11px] text-slate-500 leading-snug max-w-[200px]">
          {reason}
        </p>
      )}
    </div>
  );
}

export default function StudentFeesPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchFees = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/fees/me');
      setData(res);
    } catch (err) {
      setError(err.message || 'Unable to load your fee history.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFees();
  }, [fetchFees]);

  const student = data?.student || null;
  const history = useMemo(() => data?.history || [], [data]);

  const totalPaid = useMemo(() => {
    return history
      .filter((entry) => String(entry.status).toUpperCase() === 'PAID')
      .reduce((sum, entry) => sum + Number(entry.amountPaid || 0), 0);
  }, [history]);

  const regFeePaid = Boolean(student?.registrationFeePaid);

  if (loading) {
    return (
      <div className="p-6 sm:p-8 space-y-6" aria-busy="true" aria-label="Loading fees and payment history">
        <div className="h-28 rounded-2xl bg-slate-200/80 animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 rounded-2xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
        <div className="h-64 rounded-2xl bg-slate-200/70 animate-pulse" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 sm:p-8">
        <div className="bg-red-50 border border-red-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 shrink-0" />
            <div>
              <h2 className="text-sm font-bold text-red-900">
                Could not load Fees &amp; Payment History
              </h2>
              <p className="text-xs text-red-700 mt-1">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={fetchFees}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 sm:p-8 space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#2E3192] to-[#0071BC] rounded-2xl p-6 text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-sky-200">
            Student Fee Ledger
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight mt-0.5">
            Fees &amp; Payment History
          </h1>
          <p className="text-sky-100 text-xs mt-1">
            View your lifetime one-time registration fee status and course-wise payment records.
          </p>
        </div>
        <div className="px-4 py-2.5 bg-white/15 backdrop-blur-sm border border-white/25 rounded-xl">
          <span className="text-[10px] font-bold text-sky-200 block uppercase">
            Registration Fee Status
          </span>
          <span className="text-sm font-extrabold text-white">
            {regFeePaid ? 'PAID (LIFETIME)' : 'NOT PAID'}
          </span>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-indigo-100/80 backdrop-blur-sm p-5 rounded-2xl shadow-[0_4px_18px_rgba(46,49,146,0.08)] flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-700">Total Amount Paid</p>
            <p className="text-2xl font-extrabold text-[#2E3192] mt-2">
              {formatINR(totalPaid)}
            </p>
            <p className="text-[11px] text-slate-600 mt-1">Verified PAID entries</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-200/70 text-[#2E3192] flex items-center justify-center">
            <CreditCard className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-sky-100/80 backdrop-blur-sm p-5 rounded-2xl shadow-[0_4px_18px_rgba(46,49,146,0.08)] flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-700">Registration Fee</p>
            <p className="text-2xl font-extrabold text-[#2E3192] mt-2">
              {student?.registrationFeeAmount
                ? formatINR(student.registrationFeeAmount)
                : '—'}
            </p>
            <p className="text-[11px] text-slate-600 mt-1">One-time lifetime fee</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-sky-200/70 text-[#0071BC] flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>

        <div
          className={`${
            regFeePaid ? 'bg-emerald-100/80' : 'bg-amber-100/80'
          } backdrop-blur-sm p-5 rounded-2xl shadow-[0_4px_18px_rgba(46,49,146,0.08)] flex items-start justify-between`}
        >
          <div>
            <p className="text-xs font-semibold text-slate-700">Registration Status</p>
            <p
              className={`text-xl font-extrabold mt-2 ${
                regFeePaid ? 'text-emerald-800' : 'text-amber-800'
              }`}
            >
              {regFeePaid ? 'PAID' : 'NOT PAID'}
            </p>
            <p className="text-[11px] text-slate-600 mt-1">
              {regFeePaid && student?.registrationFeePaidAt
                ? `Paid on ${formatDate(student.registrationFeePaidAt)}`
                : 'Charged on first enrollment'}
            </p>
          </div>
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center ${
              regFeePaid
                ? 'bg-emerald-200/70 text-emerald-700'
                : 'bg-amber-200/70 text-amber-700'
            }`}
          >
            {regFeePaid ? (
              <CheckCircle2 className="w-5 h-5" />
            ) : (
              <Clock className="w-5 h-5" />
            )}
          </div>
        </div>

        <div className="bg-purple-100/80 backdrop-blur-sm p-5 rounded-2xl shadow-[0_4px_18px_rgba(46,49,146,0.08)] flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-700">Payment Records</p>
            <p className="text-2xl font-extrabold text-[#2E3192] mt-2">
              {history.length}
            </p>
            <p className="text-[11px] text-slate-600 mt-1">Course ledger entries</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-purple-200/70 text-purple-700 flex items-center justify-center">
            <Receipt className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* One-Time Registration Fee Policy Explanation */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 text-[#2E3192] flex items-center justify-center shrink-0">
            <Info className="w-5 h-5" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-sm font-bold text-slate-900">
              One-Time Registration Fee Policy
            </h2>
            <ul className="text-xs text-slate-600 space-y-1 list-disc list-inside">
              <li>
                The registration fee is charged{' '}
                <span className="font-semibold text-slate-800">
                  only once per student for their lifetime
                </span>
                .
              </li>
              <li>
                Once successfully paid, subsequent course enrollments do not include the registration fee again.
              </li>
              <li>
                Refund or cancellation benefit decisions (such as{' '}
                <span className="font-mono text-[11px]">RETAIN_BENEFIT</span> or{' '}
                <span className="font-mono text-[11px]">REVERSE_BENEFIT</span>) are controlled by authorized Admins. Students can view these decisions here but cannot modify them.
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Course-wise Payment History */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Course-wise Payment History
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Each course transaction is listed separately as recorded in your Fee Ledger.
            </p>
          </div>
        </div>

        {history.length === 0 ? (
          <div className="p-10 text-center">
            <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <Receipt className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-800">
              No payment records yet
            </h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              Your course fee transactions will appear here once recorded by the administration.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-5">Course</th>
                    <th className="py-3.5 px-4">Fee Breakdown</th>
                    <th className="py-3.5 px-4">Total Payable</th>
                    <th className="py-3.5 px-4">Amount Paid</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Date &amp; Mode</th>
                    <th className="py-3.5 px-4">Transaction Ref</th>
                    <th className="py-3.5 px-5">Refund / Decision</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {history.map((entry) => (
                    <tr key={entry._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-4 px-5 font-semibold text-slate-900">
                        {entry.courseTitle || 'Course'}
                      </td>
                      <td className="py-4 px-4 text-xs text-slate-600 space-y-0.5">
                        <div>Course: {formatINR(entry.courseFee)}</div>
                        <div>Reg. Fee: {formatINR(entry.registrationFee)}</div>
                      </td>
                      <td className="py-4 px-4 font-semibold text-slate-800">
                        {formatINR(entry.totalPayable)}
                      </td>
                      <td className="py-4 px-4 font-bold text-[#2E3192]">
                        {formatINR(entry.amountPaid)}
                      </td>
                      <td className="py-4 px-4">
                        <StatusBadge status={entry.status} />
                      </td>
                      <td className="py-4 px-4 text-xs text-slate-600">
                        <div className="font-medium text-slate-800">
                          {formatDate(entry.paidAt || entry.createdAt)}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {entry.paymentMode || '—'}
                        </div>
                      </td>
                      <td className="py-4 px-4 font-mono text-xs text-slate-700">
                        {entry.transactionRef || '—'}
                      </td>
                      <td className="py-4 px-5">
                        <RefundDecisionBadge
                          decision={entry.refundDecision}
                          reason={entry.refundReason}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-slate-200">
              {history.map((entry) => (
                <div key={entry._id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        {entry.courseTitle || 'Course'}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {formatDate(entry.paidAt || entry.createdAt)} •{' '}
                        {entry.paymentMode || '—'}
                      </p>
                    </div>
                    <StatusBadge status={entry.status} />
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 rounded-xl p-3 border border-slate-100">
                    <div>
                      <span className="text-slate-400 block">Course Fee</span>
                      <span className="font-semibold text-slate-700">
                        {formatINR(entry.courseFee)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Registration Fee</span>
                      <span className="font-semibold text-slate-700">
                        {formatINR(entry.registrationFee)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Total Payable</span>
                      <span className="font-semibold text-slate-800">
                        {formatINR(entry.totalPayable)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Amount Paid</span>
                      <span className="font-bold text-[#2E3192]">
                        {formatINR(entry.amountPaid)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <span className="text-slate-500">Ref:</span>
                    <span className="font-mono text-slate-700">
                      {entry.transactionRef || '—'}
                    </span>
                  </div>

                  {entry.refundDecision && entry.refundDecision !== 'NONE' && (
                    <div className="pt-1 border-t border-slate-100">
                      <RefundDecisionBadge
                        decision={entry.refundDecision}
                        reason={entry.refundReason}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
