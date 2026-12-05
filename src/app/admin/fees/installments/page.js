'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, RefreshCw, Search, Calendar, Bell } from 'lucide-react';
import { apiRequest } from '../../../../lib/api';

const formatINR = (v) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(v || 0));

const formatDate = (v) => {
  if (!v) return '—';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

export default function AdminInstallmentsPage() {
  const [installments, setInstallments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [alertModal, setAlertModal] = useState({ open: false, type: 'success', title: '', message: '' });
  const [resched, setResched] = useState({ open: false, id: '', newDueDate: '', reason: '', busy: false });

  const loadInstallments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/fees/history');
      setInstallments(res?.upcomingInstallments || []);
    } catch (err) {
      setError(err?.message || 'Failed to load installments.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInstallments();
  }, [loadInstallments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return installments.filter((u) => {
      if (statusFilter && String(u.status || '').toUpperCase() !== statusFilter) return false;
      if (!q) return true;
      return (
        String(u.student?.name || '').toLowerCase().includes(q) ||
        String(u.student?.email || '').toLowerCase().includes(q) ||
        String(u.enrollmentFee?.courseTitle || '').toLowerCase().includes(q) ||
        String(u.enrollmentFee?.enrollmentCode || '').toLowerCase().includes(q)
      );
    });
  }, [installments, search, statusFilter]);

  const stats = useMemo(() => {
    const totalDue = filtered.reduce((s, u) => s + Number(u.amountDue || 0), 0);
    const overdue = filtered
      .filter((u) => String(u.status || '').toUpperCase() === 'OVERDUE' || (u.dueDate && new Date(u.dueDate) < new Date()))
      .reduce((s, u) => s + Number(u.amountDue || 0), 0);
    return { count: filtered.length, totalDue, overdue };
  }, [filtered]);

  const countByEnrollment = useMemo(() => {
    const map = {};
    installments.forEach((u) => {
      const k = u.enrollmentFee?._id || u.student?._id || 'unknown';
      map[k] = (map[k] || 0) + 1;
    });
    return map;
  }, [installments]);

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/admin/fees" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
            <ArrowLeft className="h-4 w-4" />
            Back to Fees
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">All Scheduled Installments</h1>
            <p className="text-xs text-slate-500">Track upcoming &amp; overdue student installments and send payment reminders.</p>
          </div>
        </div>
        <button type="button" onClick={loadInstallments} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Scheduled Installments</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{stats.count}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Total Amount Due</p>
          <p className="mt-1 text-2xl font-bold text-[#2E3192]">{formatINR(stats.totalDue)}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Overdue Amount</p>
          <p className="mt-1 text-2xl font-bold text-rose-600">{formatINR(stats.overdue)}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student, email, course, or code..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="PENDING">PENDING</option>
          <option value="DUE">DUE</option>
          <option value="OVERDUE">OVERDUE</option>
          <option value="UPCOMING">UPCOMING</option>
        </select>
      </div>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Due Date</th>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Course</th>
                <th className="px-4 py-3">Installment</th>
                <th className="px-4 py-3">Amount Due</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-500">No installments found.</td></tr>
              ) : (
                filtered.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-slate-600 flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      {formatDate(u.dueDate)}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">{u.student?.name || '—'}</td>
                    <td className="px-4 py-3 text-slate-600">{u.enrollmentFee?.courseTitle || '—'}</td>
                    <td className="px-4 py-3 text-slate-600">
                      #{u.installmentNumber || 1} of {countByEnrollment[u.enrollmentFee?._id || u.student?._id || 'unknown'] || 1}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#2E3192]">{formatINR(u.amountDue)}</td>
                    <td className="px-4 py-3 text-xs font-semibold">{u.status}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setResched({ open: true, id: u._id, newDueDate: u.dueDate ? new Date(u.dueDate).toISOString().slice(0, 10) : '', reason: '', busy: false })}
                          className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-[#2E3192] hover:bg-slate-50"
                        >
                          <Calendar className="h-3 w-3" />
                          Change Date
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const res = await apiRequest(`/fees/installments/${u._id}/remind`, { method: 'POST' });
                              setAlertModal({ open: true, type: 'success', title: 'Reminder Sent!', message: res.message || 'Installment reminder email sent.' });
                            } catch (err) {
                              setAlertModal({ open: true, type: 'error', title: 'Notice', message: err?.message || 'Failed to send reminder.' });
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded bg-[#0071BC] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#005a96]"
                        >
                          <Bell className="h-3 w-3" />
                          Send Reminder
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {resched.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setResched((r) => ({ ...r, busy: true }));
              try {
                await apiRequest(`/fees/installments/${resched.id}/reschedule`, {
                  method: 'PATCH',
                  body: JSON.stringify({ newDueDate: resched.newDueDate, reason: resched.reason }),
                });
                setResched({ open: false, id: '', newDueDate: '', reason: '', busy: false });
                setAlertModal({ open: true, type: 'success', title: 'Due Date Updated!', message: 'Installment due date has been updated.' });
                await loadInstallments();
              } catch (err) {
                setResched((r) => ({ ...r, busy: false }));
                setAlertModal({ open: true, type: 'error', title: 'Notice', message: err?.message || 'Failed to update due date.' });
              }
            }}
            className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-3"
          >
            <h3 className="text-base font-bold text-slate-900">Change Installment Due Date</h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">New Due Date *</label>
              <input
                type="date"
                required
                value={resched.newDueDate}
                onChange={(e) => setResched((r) => ({ ...r, newDueDate: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Reason (optional)</label>
              <input
                type="text"
                value={resched.reason}
                onChange={(e) => setResched((r) => ({ ...r, reason: e.target.value }))}
                placeholder="e.g. Student requested extension"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setResched({ open: false, id: '', newDueDate: '', reason: '', busy: false })} className="rounded-lg border px-3 py-1.5 text-xs font-semibold text-slate-600">
                Cancel
              </button>
              <button type="submit" disabled={resched.busy} className="rounded-lg bg-[#2E3192] px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50">
                {resched.busy ? 'Saving...' : 'Save Date'}
              </button>
            </div>
          </form>
        </div>
      )}

      {alertModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-2xl space-y-3">
            <div className={`mx-auto flex h-12 w-12 items-center justify-center rounded-full text-lg font-bold ${
              alertModal.type === 'success' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
            }`}>
              {alertModal.type === 'success' ? '✓' : '!'}
            </div>
            <h3 className="text-base font-bold text-slate-900">{alertModal.title}</h3>
            <p className="text-xs text-slate-600">{alertModal.message}</p>
            <button
              type="button"
              onClick={() => setAlertModal({ open: false, type: 'success', title: '', message: '' })}
              className="w-full rounded-xl bg-[#2E3192] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#23267a]"
            >
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
