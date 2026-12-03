'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Search,
  RefreshCw,
  CreditCard,
  Calendar,
  Percent,
  CheckCircle2,
  XCircle,
  Clock,
  AlertCircle,
  Plus,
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
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

function StatusBadge({ status }) {
  const s = String(status || 'PENDING').toUpperCase();
  const styles = {
    PAID: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    APPROVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    PARTIAL: 'bg-blue-50 text-blue-700 border-blue-200',
    PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
    PENDING_SECOND_APPROVAL: 'bg-amber-50 text-amber-700 border-amber-200',
    DUE: 'bg-amber-50 text-amber-700 border-amber-200',
    OVERDUE: 'bg-red-50 text-red-700 border-red-200',
    FAILED: 'bg-red-50 text-red-700 border-red-200',
    REJECTED: 'bg-red-50 text-red-700 border-red-200',
    CANCELLED: 'bg-rose-50 text-rose-700 border-rose-200',
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${styles[s] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
      {s}
    </span>
  );
}

export default function AdminFeesPage() {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [financialFilter, setFinancialFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState({ type: '', text: '' });

  const [selectedId, setSelectedId] = useState('');
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [discounts, setDiscounts] = useState([]);
  const [overview, setOverview] = useState(null);
  const [overviewError, setOverviewError] = useState('');
  const [refunds, setRefunds] = useState([]);
  const [refundPagination, setRefundPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [refundSearch, setRefundSearch] = useState('');
  const [refundStatus, setRefundStatus] = useState('');
  const [tab, setTab] = useState('enrollments'); // enrollments | discounts | refunds

  // Modals / forms
  const [payForm, setPayForm] = useState({ open: false, amountPaid: '', paymentMode: 'UPI', transactionRef: '', remarks: '', busy: false });
  const [reschedForm, setReschedForm] = useState({ open: false, installmentId: '', newDueDate: '', reason: '', busy: false });
  const [schedForm, setSchedForm] = useState({ open: false, rows: [{ amountDue: '', dueDate: '' }], busy: false });

  const loadEnrollments = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter) params.set('status', statusFilter);
      if (financialFilter) params.set('financialStatus', financialFilter);
      const res = await apiRequest(`/fees/enrollments?${params.toString()}`);
      setItems(res?.items || []);
      setPagination(res?.pagination || { page: 1, limit: 20, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err?.message || 'Failed to load enrollments.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, financialFilter]);

  const loadOverview = useCallback(async () => {
    setOverviewError('');
    try {
      const res = await apiRequest('/fees/overview');
      setOverview(res?.overview || null);
    } catch (err) {
      setOverview(null);
      setOverviewError(err?.message || 'Failed to load financial overview.');
    }
  }, []);

  const loadRefunds = useCallback(async (page = 1) => {
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (refundSearch.trim()) params.set('search', refundSearch.trim());
      if (refundStatus) params.set('status', refundStatus);
      const res = await apiRequest(`/fees/refunds?${params.toString()}`);
      setRefunds(res?.items || []);
      setRefundPagination(res?.pagination || { page: 1, limit: 20, total: 0, totalPages: 1 });
    } catch {
      setRefunds([]);
    }
  }, [refundSearch, refundStatus]);

  const loadDiscounts = useCallback(async () => {
    try {
      const res = await apiRequest('/fees/discounts');
      setDiscounts(res?.requests || res?.discounts || []);
    } catch {
      setDiscounts([]);
    }
  }, []);

  const loadDetail = useCallback(async (id) => {
    if (!id) return;
    setDetailLoading(true);
    try {
      const res = await apiRequest(`/fees/enrollments/${id}/summary`);
      setDetail(res);
    } catch (err) {
      setToast({ type: 'error', text: err?.message || 'Failed to load enrollment summary.' });
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
    loadEnrollments(1);
    loadDiscounts();
    loadRefunds(1);
  }, [loadOverview, loadEnrollments, loadDiscounts, loadRefunds]);

  useEffect(() => {
    if (selectedId) loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (payForm.busy || !detail?.summary?.enrollmentFee) return;
    const snap = detail.summary.enrollmentFee;
    setPayForm((p) => ({ ...p, busy: true }));
    setToast({ type: '', text: '' });
    try {
      await apiRequest('/fees/record', {
        method: 'POST',
        body: JSON.stringify({
          studentId: snap.student?._id || snap.student,
          courseId: snap.course?._id || snap.course,
          enrollmentFeeId: snap._id,
          amountPaid: Number(payForm.amountPaid),
          paymentMode: payForm.paymentMode,
          transactionRef: payForm.transactionRef.trim(),
          remarks: payForm.remarks.trim(),
        }),
      });
      setToast({ type: 'success', text: 'Payment recorded successfully.' });
      setPayForm({ open: false, amountPaid: '', paymentMode: 'UPI', transactionRef: '', remarks: '', busy: false });
      await Promise.all([loadEnrollments(pagination.page), loadDetail(snap._id)]);
    } catch (err) {
      setToast({ type: 'error', text: err?.message || 'Failed to record payment.' });
      setPayForm((p) => ({ ...p, busy: false }));
    }
  };

  const handleReschedule = async (e) => {
    e.preventDefault();
    if (reschedForm.busy) return;
    setReschedForm((p) => ({ ...p, busy: true }));
    try {
      await apiRequest(`/fees/installments/${reschedForm.installmentId}/reschedule`, {
        method: 'PATCH',
        body: JSON.stringify({ newDueDate: reschedForm.newDueDate, reason: reschedForm.reason }),
      });
      setToast({ type: 'success', text: 'Installment rescheduled.' });
      setReschedForm({ open: false, installmentId: '', newDueDate: '', reason: '', busy: false });
      await loadDetail(selectedId);
    } catch (err) {
      setToast({ type: 'error', text: err?.message || 'Failed to reschedule installment.' });
      setReschedForm((p) => ({ ...p, busy: false }));
    }
  };

  const handleCreateSchedule = async (e) => {
    e.preventDefault();
    if (schedForm.busy || !selectedId) return;
    setSchedForm((p) => ({ ...p, busy: true }));
    try {
      await apiRequest(`/fees/enrollments/${selectedId}/installments`, {
        method: 'POST',
        body: JSON.stringify({
          installments: schedForm.rows.map((r) => ({ amountDue: Number(r.amountDue), dueDate: r.dueDate })),
        }),
      });
      setToast({ type: 'success', text: 'Installment schedule created.' });
      setSchedForm({ open: false, rows: [{ amountDue: '', dueDate: '' }], busy: false });
      await loadDetail(selectedId);
    } catch (err) {
      setToast({ type: 'error', text: err?.message || 'Failed to create schedule.' });
      setSchedForm((p) => ({ ...p, busy: false }));
    }
  };

  const handleDiscountDecision = async (ledgerId, decision) => {
    try {
      await apiRequest(`/fees/discounts/${ledgerId}/decide`, {
        method: 'POST',
        body: JSON.stringify({ decision }),
      });
      setToast({ type: 'success', text: `Discount request ${decision.toLowerCase()}.` });
      await Promise.all([loadDiscounts(), loadOverview()]);
    } catch (err) {
      setToast({ type: 'error', text: err?.message || 'Failed to process discount decision.' });
    }
  };

  const handleRefundDecision = async (ledgerId, decision) => {
    try {
      await apiRequest(`/fees/${ledgerId}/refund-decision`, {
        method: 'POST',
        body: JSON.stringify({ decision }),
      });
      setToast({ type: 'success', text: `Refund decision (${decision}) recorded.` });
      await Promise.all([loadRefunds(refundPagination.page), loadOverview()]);
    } catch (err) {
      setToast({ type: 'error', text: err?.message || 'Failed to process refund decision.' });
    }
  };

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Financial Management</h1>
          <p className="text-sm text-slate-600">Manage enrollment fee snapshots, installment schedules, collections, and approvals.</p>
        </div>
        <button
          type="button"
          onClick={() => { loadEnrollments(pagination.page); loadDiscounts(); }}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </div>

      {toast.text && (
        <div className={`rounded-xl border p-3 text-sm ${toast.type === 'error' ? 'border-red-200 bg-red-50 text-red-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>
          {toast.text}
        </div>
      )}

      {/* Global Overview Cards */}
      {overviewError ? (
        <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <span>{overviewError}</span>
          <button type="button" onClick={loadOverview} className="font-semibold underline">Retry</button>
        </div>
      ) : overview ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-slate-500">Total Enrollments</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{overview.totalEnrollments}</p>
            <p className="mt-1 text-xs text-slate-500">Active {overview.activeEnrollments} • Completed {overview.completedEnrollments} • Cancelled {overview.cancelledEnrollments}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-slate-500">Net Payable</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{formatINR(overview.netPayable)}</p>
            <p className="mt-1 text-xs text-slate-500">Orig {formatINR(overview.originalTotalPayable)} • Disc {formatINR(overview.approvedDiscounts)} • Late {formatINR(overview.approvedLateFees)}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-slate-500">Total Collected</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">{formatINR(overview.totalSuccessfulPayments)}</p>
            <p className="mt-1 text-xs text-slate-500">Refunded: {formatINR(overview.totalRefunded)}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-slate-500">Outstanding Balance</p>
            <p className="mt-1 text-2xl font-bold text-[#2E3192]">{formatINR(overview.outstandingBalance)}</p>
            <p className="mt-1 text-xs text-slate-500">Pending: {overview.pendingDiscountRequests} disc • {overview.pendingRefundRequests} ref</p>
          </div>
        </div>
      ) : null}

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setTab('enrollments')}
          className={`px-4 py-2 text-sm font-semibold ${tab === 'enrollments' ? 'border-b-2 border-[#2E3192] text-[#2E3192]' : 'text-slate-600'}`}
        >
          Enrollments ({pagination.total})
        </button>
        <button
          type="button"
          onClick={() => setTab('discounts')}
          className={`px-4 py-2 text-sm font-semibold ${tab === 'discounts' ? 'border-b-2 border-[#2E3192] text-[#2E3192]' : 'text-slate-600'}`}
        >
          Discount Requests ({discounts.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('refunds')}
          className={`px-4 py-2 text-sm font-semibold ${tab === 'refunds' ? 'border-b-2 border-[#2E3192] text-[#2E3192]' : 'text-slate-600'}`}
        >
          Refund Queue ({refundPagination.total})
        </button>
      </div>

      {tab === 'enrollments' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Left: Search + Table */}
          <div className="space-y-4 lg:col-span-2">
            <div className="flex flex-wrap gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search student, email, or enrollment code..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">All Statuses</option>
                <option value="ACTIVE">ACTIVE</option>
                <option value="CANCELLED">CANCELLED</option>
                <option value="COMPLETED">COMPLETED</option>
              </select>
              <select
                value={financialFilter}
                onChange={(e) => setFinancialFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">All Balances</option>
                <option value="OUTSTANDING">OUTSTANDING</option>
                <option value="PAID">PAID</option>
              </select>
            </div>

            {error && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Course</th>
                    <th className="px-4 py-3">Payable</th>
                    <th className="px-4 py-3">Paid</th>
                    <th className="px-4 py-3">Outstanding</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr><td colSpan={6} className="p-6 text-center text-slate-500">Loading enrollments...</td></tr>
                  ) : items.length === 0 ? (
                    <tr><td colSpan={6} className="p-6 text-center text-slate-500">No enrollments found.</td></tr>
                  ) : (
                    items.map((item) => (
                      <tr
                        key={item.id}
                        onClick={() => setSelectedId(String(item.id))}
                        className={`cursor-pointer hover:bg-slate-50 ${String(selectedId) === String(item.id) ? 'bg-indigo-50/50' : ''}`}
                      >
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-900">{item.student?.name || '—'}</div>
                          <div className="text-xs text-slate-500">{item.enrollmentCode}</div>
                        </td>
                        <td className="px-4 py-3 text-slate-700">{item.courseTitle}</td>
                        <td className="px-4 py-3 font-medium">{formatINR(item.netPayable)}</td>
                        <td className="px-4 py-3 text-emerald-700">{formatINR(item.totalSuccessfulPayments)}</td>
                        <td className="px-4 py-3 font-semibold text-[#2E3192]">{formatINR(item.outstandingBalance)}</td>
                        <td className="px-4 py-3"><StatusBadge status={item.status} /></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-between text-sm text-slate-600">
                <span>Page {pagination.page} of {pagination.totalPages}</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={pagination.page <= 1}
                    onClick={() => loadEnrollments(pagination.page - 1)}
                    className="rounded border px-3 py-1 disabled:opacity-50"
                  >
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => loadEnrollments(pagination.page + 1)}
                    className="rounded border px-3 py-1 disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right: Detail Panel */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            {!selectedId ? (
              <p className="text-sm text-slate-500">Select an enrollment to view its financial summary and installments.</p>
            ) : detailLoading ? (
              <p className="text-sm text-slate-500">Loading summary...</p>
            ) : detail?.summary ? (
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="font-semibold text-slate-900">{detail.summary.enrollmentFee?.courseTitle}</h2>
                    <p className="text-xs text-slate-500">{detail.summary.enrollmentFee?.enrollmentCode}</p>
                  </div>
                  <StatusBadge status={detail.summary.enrollmentFee?.status} />
                </div>

                <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-50 p-3 text-xs">
                  <div>Original: <span className="font-semibold">{formatINR(detail.summary.originalTotalPayable)}</span></div>
                  <div>Discounts: <span className="font-semibold">{formatINR(detail.summary.approvedDiscounts)}</span></div>
                  <div>Net Payable: <span className="font-semibold">{formatINR(detail.summary.netPayable)}</span></div>
                  <div>Paid: <span className="font-semibold text-emerald-700">{formatINR(detail.summary.totalSuccessfulPayments)}</span></div>
                  <div className="col-span-2 text-sm">
                    Outstanding: <span className="font-bold text-[#2E3192]">{formatINR(detail.summary.outstandingBalance)}</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {detail.summary.outstandingBalance > 0 && (
                    <button
                      type="button"
                      onClick={() => setPayForm({ open: true, amountPaid: String(detail.summary.outstandingBalance), paymentMode: 'UPI', transactionRef: '', remarks: '', busy: false })}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#2E3192] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      <CreditCard className="h-3.5 w-3.5" />
                      Record Payment
                    </button>
                  )}
                  {(detail.installments || []).length === 0 && (
                    <button
                      type="button"
                      onClick={() => setSchedForm({ open: true, rows: [{ amountDue: String(detail.summary.netPayable), dueDate: '' }], busy: false })}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Create Schedule
                    </button>
                  )}
                </div>

                {/* Installments */}
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase text-slate-500">Installments</h3>
                  {(detail.installments || []).map((inst) => (
                    <div key={inst._id} className="flex items-center justify-between rounded-lg border border-slate-100 p-2 text-xs">
                      <div>
                        <span className="font-semibold">#{inst.installmentNumber}</span> • {formatDate(inst.dueDate)}
                        <div className="text-slate-500">Due {formatINR(inst.amountDue)} • Paid {formatINR(inst.amountPaid)}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={inst.status} />
                        {!['PAID', 'CANCELLED'].includes(inst.status) && (
                          <button
                            type="button"
                            onClick={() => setReschedForm({ open: true, installmentId: inst._id, newDueDate: '', reason: '', busy: false })}
                            className="text-[#2E3192] underline"
                          >
                            Reschedule
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Student / Course</th>
                <th className="px-4 py-3">Requested</th>
                <th className="px-4 py-3">Reason</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {discounts.length === 0 ? (
                <tr><td colSpan={5} className="p-6 text-center text-slate-500">No discount requests found.</td></tr>
              ) : (
                discounts.map((d) => (
                  <tr key={d._id}>
                    <td className="px-4 py-3">{d.courseTitle || '—'}</td>
                    <td className="px-4 py-3 font-medium">{formatINR(d.discountRequest?.requestedDiscountAmount || d.amountPaid)}</td>
                    <td className="px-4 py-3 text-slate-600">{d.discountRequest?.reason || d.remarks || '—'}</td>
                    <td className="px-4 py-3"><StatusBadge status={d.discountRequest?.status || d.status} /></td>
                    <td className="px-4 py-3 text-right">
                      {String(d.discountRequest?.status || '').includes('PENDING') && (
                        <div className="inline-flex gap-2">
                          <button type="button" onClick={() => handleDiscountDecision(d._id, 'APPROVED')} className="rounded bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white">Approve</button>
                          <button type="button" onClick={() => handleDiscountDecision(d._id, 'REJECTED')} className="rounded bg-red-600 px-2.5 py-1 text-xs font-semibold text-white">Reject</button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'refunds' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              placeholder="Search transactionRef..."
              value={refundSearch}
              onChange={(e) => setRefundSearch(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />
            <select
              value={refundStatus}
              onChange={(e) => setRefundStatus(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">All Statuses</option>
              <option value="PENDING">PENDING</option>
              <option value="PENDING_SECOND_APPROVAL">PENDING_SECOND_APPROVAL</option>
              <option value="APPROVED">APPROVED</option>
              <option value="REJECTED">REJECTED</option>
              <option value="PAID">PAID</option>
            </select>
          </div>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {refunds.length === 0 ? (
                  <tr><td colSpan={5} className="p-6 text-center text-slate-500">No refund requests found.</td></tr>
                ) : (
                  refunds.map((rf) => (
                    <tr key={rf.id}>
                      <td className="px-4 py-3">{rf.student?.name || '—'}</td>
                      <td className="px-4 py-3 font-mono text-xs">{rf.transactionRef}</td>
                      <td className="px-4 py-3 font-medium">{formatINR(rf.amount)}</td>
                      <td className="px-4 py-3"><StatusBadge status={rf.status} /></td>
                      <td className="px-4 py-3 text-right">
                        {String(rf.status || '').includes('PENDING') && (
                          <div className="inline-flex gap-2">
                            <button type="button" onClick={() => handleRefundDecision(rf.id, 'RETAIN_BENEFIT')} className="rounded bg-[#2E3192] px-2.5 py-1 text-xs font-semibold text-white">Retain</button>
                            <button type="button" onClick={() => handleRefundDecision(rf.id, 'REVERSE_BENEFIT')} className="rounded bg-amber-600 px-2.5 py-1 text-xs font-semibold text-white">Reverse</button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      {payForm.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form onSubmit={handleRecordPayment} className="w-full max-w-md space-y-3 rounded-xl bg-white p-5">
            <h3 className="text-lg font-semibold">Record Manual Payment</h3>
            <input type="number" required min="1" placeholder="Amount" value={payForm.amountPaid} onChange={(e) => setPayForm((p) => ({ ...p, amountPaid: e.target.value }))} className="w-full rounded border px-3 py-2 text-sm" />
            <select value={payForm.paymentMode} onChange={(e) => setPayForm((p) => ({ ...p, paymentMode: e.target.value }))} className="w-full rounded border px-3 py-2 text-sm">
              <option value="UPI">UPI</option>
              <option value="CASH">CASH</option>
              <option value="BANK_TRANSFER">BANK_TRANSFER</option>
              <option value="CARD">CARD</option>
            </select>
            <input type="text" required placeholder="Transaction Reference" value={payForm.transactionRef} onChange={(e) => setPayForm((p) => ({ ...p, transactionRef: e.target.value }))} className="w-full rounded border px-3 py-2 text-sm" />
            <input type="text" placeholder="Remarks" value={payForm.remarks} onChange={(e) => setPayForm((p) => ({ ...p, remarks: e.target.value }))} className="w-full rounded border px-3 py-2 text-sm" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPayForm((p) => ({ ...p, open: false }))} className="rounded border px-3 py-1.5 text-sm">Cancel</button>
              <button type="submit" disabled={payForm.busy} className="rounded bg-[#2E3192] px-4 py-1.5 text-sm font-semibold text-white">{payForm.busy ? 'Saving...' : 'Save Payment'}</button>
            </div>
          </form>
        </div>
      )}

      {/* Reschedule Modal */}
      {reschedForm.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form onSubmit={handleReschedule} className="w-full max-w-md space-y-3 rounded-xl bg-white p-5">
            <h3 className="text-lg font-semibold">Reschedule Installment</h3>
            <input type="date" required value={reschedForm.newDueDate} onChange={(e) => setReschedForm((p) => ({ ...p, newDueDate: e.target.value }))} className="w-full rounded border px-3 py-2 text-sm" />
            <input type="text" required placeholder="Reason" value={reschedForm.reason} onChange={(e) => setReschedForm((p) => ({ ...p, reason: e.target.value }))} className="w-full rounded border px-3 py-2 text-sm" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setReschedForm((p) => ({ ...p, open: false }))} className="rounded border px-3 py-1.5 text-sm">Cancel</button>
              <button type="submit" disabled={reschedForm.busy} className="rounded bg-[#2E3192] px-4 py-1.5 text-sm font-semibold text-white">{reschedForm.busy ? 'Saving...' : 'Reschedule'}</button>
            </div>
          </form>
        </div>
      )}

      {/* Create Schedule Modal */}
      {schedForm.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form onSubmit={handleCreateSchedule} className="w-full max-w-md space-y-3 rounded-xl bg-white p-5">
            <h3 className="text-lg font-semibold">Create Installment Schedule</h3>
            {schedForm.rows.map((row, idx) => (
              <div key={idx} className="flex gap-2">
                <input type="number" required min="1" placeholder="Amount" value={row.amountDue} onChange={(e) => {
                  const next = [...schedForm.rows];
                  next[idx].amountDue = e.target.value;
                  setSchedForm((p) => ({ ...p, rows: next }));
                }} className="w-1/2 rounded border px-3 py-2 text-sm" />
                <input type="date" required value={row.dueDate} onChange={(e) => {
                  const next = [...schedForm.rows];
                  next[idx].dueDate = e.target.value;
                  setSchedForm((p) => ({ ...p, rows: next }));
                }} className="w-1/2 rounded border px-3 py-2 text-sm" />
              </div>
            ))}
            <button type="button" onClick={() => setSchedForm((p) => ({ ...p, rows: [...p.rows, { amountDue: '', dueDate: '' }] }))} className="text-xs font-semibold text-[#2E3192] underline">+ Add Installment</button>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setSchedForm((p) => ({ ...p, open: false }))} className="rounded border px-3 py-1.5 text-sm">Cancel</button>
              <button type="submit" disabled={schedForm.busy} className="rounded bg-[#2E3192] px-4 py-1.5 text-sm font-semibold text-white">{schedForm.busy ? 'Creating...' : 'Create'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
