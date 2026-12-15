'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, RefreshCw, Search, Calendar, IndianRupee, Clock } from 'lucide-react';
import { apiRequest } from '../../../../lib/api';

const formatINR = (v) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(v || 0));

const formatDate = (v) => {
  if (!v) return '—';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

export default function AdminPaymentHistoryPage() {
  const [transactions, setTransactions] = useState([]);
  const [upcoming, setUpcoming] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [monthFilter, setMonthFilter] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [modeFilter, setModeFilter] = useState('');

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/fees/history');
      setTransactions(res?.transactions || []);
      setUpcoming(res?.upcomingInstallments || []);
    } catch (err) {
      setError(err?.message || 'Failed to load payment history.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const matchesDateFilters = useCallback(
    (rawDate) => {
      if (!rawDate) return !dateFilter && !monthFilter && !yearFilter;
      const d = new Date(rawDate);
      if (Number.isNaN(d.getTime())) return false;
      const iso = d.toISOString().slice(0, 10);
      if (dateFilter && iso !== dateFilter) return false;
      if (monthFilter && iso.slice(0, 7) !== monthFilter) return false;
      if (yearFilter && iso.slice(0, 4) !== yearFilter) return false;
      return true;
    },
    [dateFilter, monthFilter, yearFilter]
  );

  const filteredTx = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((t) => {
      if (modeFilter && String(t.paymentMode || '').toUpperCase() !== modeFilter) return false;
      if (!matchesDateFilters(t.paidAt || t.createdAt)) return false;
      if (!q) return true;
      return (
        String(t.student?.name || '').toLowerCase().includes(q) ||
        String(t.student?.email || '').toLowerCase().includes(q) ||
        String(t.enrollmentFee?.courseTitle || '').toLowerCase().includes(q) ||
        String(t.transactionRef || '').toLowerCase().includes(q)
      );
    });
  }, [transactions, search, modeFilter, matchesDateFilters]);

  const filteredUpcoming = useMemo(() => {
    const q = search.trim().toLowerCase();
    return upcoming.filter((u) => {
      if (!matchesDateFilters(u.dueDate)) return false;
      if (!q) return true;
      return (
        String(u.student?.name || '').toLowerCase().includes(q) ||
        String(u.student?.email || '').toLowerCase().includes(q) ||
        String(u.enrollmentFee?.courseTitle || '').toLowerCase().includes(q)
      );
    });
  }, [upcoming, search, matchesDateFilters]);

  const stats = useMemo(() => {
    const paidTx = filteredTx.filter((t) => String(t.status || '').toUpperCase() === 'PAID');
    const collected = paidTx.reduce((sum, t) => sum + Number(t.amountPaid || 0), 0);
    const dueTotal = filteredUpcoming.reduce((sum, u) => sum + Number(u.amountDue || 0), 0);
    const overdueTotal = filteredUpcoming
      .filter((u) => String(u.status || '').toUpperCase() === 'OVERDUE' || (u.dueDate && new Date(u.dueDate) < new Date()))
      .reduce((sum, u) => sum + Number(u.amountDue || 0), 0);
    return { collected, txCount: paidTx.length, dueTotal, overdueTotal };
  }, [filteredTx, filteredUpcoming]);

  const years = useMemo(() => {
    const set = new Set();
    [...transactions, ...upcoming].forEach((item) => {
      const d = item.paidAt || item.createdAt || item.dueDate;
      if (d) {
        const y = new Date(d).getFullYear();
        if (!Number.isNaN(y)) set.add(String(y));
      }
    });
    return [...set].sort().reverse();
  }, [transactions, upcoming]);

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/admin/fees" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
            <ArrowLeft className="h-4 w-4" />
            Back to Fees
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Payment History &amp; Due Schedule</h1>
            <p className="text-xs text-slate-500">Filter by date, month, year, or student — cards update dynamically.</p>
          </div>
        </div>
        <button type="button" onClick={loadHistory} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Dynamic KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Total Collected (Filtered)</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">{formatINR(stats.collected)}</p>
          <p className="mt-1 text-xs text-slate-500">{stats.txCount} successful transactions</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Upcoming / Due (Filtered)</p>
          <p className="mt-1 text-2xl font-bold text-[#2E3192]">{formatINR(stats.dueTotal)}</p>
          <p className="mt-1 text-xs text-slate-500">{filteredUpcoming.length} scheduled installments</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Overdue Amount</p>
          <p className="mt-1 text-2xl font-bold text-rose-600">{formatINR(stats.overdueTotal)}</p>
          <p className="mt-1 text-xs text-slate-500">Past due date</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Active Filter</p>
          <p className="mt-1 text-sm font-bold text-slate-800">
            {dateFilter || monthFilter || yearFilter || 'All Time'}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setDateFilter('');
              setMonthFilter('');
              setYearFilter('');
              setModeFilter('');
            }}
            className="mt-1 text-xs font-semibold text-[#0071BC] hover:underline"
          >
            Clear All Filters
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student, email, course, or ref..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => {
            setDateFilter(e.target.value);
            if (e.target.value) {
              setMonthFilter('');
              setYearFilter('');
            }
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          title="Filter by exact date"
        />
        <input
          type="month"
          value={monthFilter}
          onChange={(e) => {
            setMonthFilter(e.target.value);
            if (e.target.value) {
              setDateFilter('');
              setYearFilter('');
            }
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          title="Filter by month"
        />
        <select
          value={yearFilter}
          onChange={(e) => {
            setYearFilter(e.target.value);
            if (e.target.value) {
              setDateFilter('');
              setMonthFilter('');
            }
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All Years</option>
          {years.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
        <select
          value={modeFilter}
          onChange={(e) => setModeFilter(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All Modes</option>
          <option value="RAZORPAY">RAZORPAY</option>
          <option value="UPI">UPI</option>
          <option value="CASH">CASH</option>
          <option value="BANK_TRANSFER">BANK_TRANSFER</option>
        </select>
      </div>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      {/* Transactions Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-4 py-3 flex items-center gap-2">
          <IndianRupee className="h-4 w-4 text-emerald-600" />
          <h2 className="text-sm font-bold text-slate-900">Received Payments ({filteredTx.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Course</th>
                <th className="px-4 py-3">Mode</th>
                <th className="px-4 py-3">Ref</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTx.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-slate-500">No payment transactions match the current filter.</td></tr>
              ) : (
                filteredTx.map((t) => (
                  <tr key={t._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-slate-600">{formatDate(t.paidAt || t.createdAt)}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">{t.student?.name || '—'}</td>
                    <td className="px-4 py-3 text-slate-600">{t.enrollmentFee?.courseTitle || 'Registration / OTR'}</td>
                    <td className="px-4 py-3 text-slate-600">{t.paymentMode || '—'}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">{t.transactionRef || '—'}</td>
                    <td className="px-4 py-3 font-semibold text-emerald-700">{formatINR(t.amountPaid)}</td>
                    <td className="px-4 py-3 text-xs font-semibold">{t.status}</td>
                    <td className="px-4 py-3 text-right">
                      {t.status === 'PAID' && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const res = await apiRequest(`/fees/receipt/${t._id}`);
                              const r = res?.receipt;
                              if (!r) return;
                              const win = window.open('', '_blank', 'width=700,height=600');
                              if (win) {
                                win.document.write(`
                                  <html><head><title>Fee Receipt ${r.receiptNumber || t.transactionRef}</title>
                                  <style>body{font-family:Arial,sans-serif;padding:32px;color:#1e293b}h1{color:#2E3192;margin-bottom:4px}table{width:100%;border-collapse:collapse;margin-top:20px}td{padding:10px;border-bottom:1px solid #e2e8f0}</style>
                                  </head><body>
                                  <h1>Barrownz Learning Academy</h1><p>Official Fee Payment Receipt</p><hr/>
                                  <table>
                                    <tr><td><strong>Receipt No</strong></td><td>${r.receiptNumber || t.transactionRef || ''}</td></tr>
                                    <tr><td><strong>Student</strong></td><td>${r.studentName || t.student?.name || ''}</td></tr>
                                    <tr><td><strong>Course</strong></td><td>${r.courseTitle || t.enrollmentFee?.courseTitle || 'Registration / OTR'}</td></tr>
                                    <tr><td><strong>Amount Paid</strong></td><td>₹${Number(r.amountPaid ?? t.amountPaid ?? 0).toLocaleString('en-IN')}</td></tr>
                                    <tr><td><strong>Payment Mode</strong></td><td>${r.paymentMode || t.paymentMode || ''}</td></tr>
                                    <tr><td><strong>Reference</strong></td><td>${r.transactionRef || t.transactionRef || ''}</td></tr>
                                    <tr><td><strong>Date</strong></td><td>${formatDate(r.paidAt || t.createdAt)}</td></tr>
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
                          className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          Receipt
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Upcoming / Due Schedule */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-4 py-3 flex items-center gap-2">
          <Clock className="h-4 w-4 text-[#2E3192]" />
          <h2 className="text-sm font-bold text-slate-900">Upcoming &amp; Due Schedule ({filteredUpcoming.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Due Date</th>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Course</th>
                <th className="px-4 py-3">Amount Due</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUpcoming.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">No upcoming or due installments match the current filter.</td></tr>
              ) : (
                filteredUpcoming.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-slate-600 flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      {formatDate(u.dueDate)}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">{u.student?.name || '—'}</td>
                    <td className="px-4 py-3 text-slate-600">{u.enrollmentFee?.courseTitle || '—'}</td>
                    <td className="px-4 py-3 font-semibold text-[#2E3192]">{formatINR(u.amountDue)}</td>
                    <td className="px-4 py-3 text-xs font-semibold">{u.status}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
