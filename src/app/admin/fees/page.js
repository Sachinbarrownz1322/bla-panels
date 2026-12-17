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
    SHIFTED_BATCH: 'bg-purple-50 text-purple-700 border-purple-200',
    DISABLED: 'bg-slate-200 text-slate-700 border-slate-300',
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${styles[s] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
      {s}
    </span>
  );
}

export default function AdminFeesPage() {
  const [regFeeModal, setRegFeeModal] = useState({ open: false, student: null, newFee: '500', reason: '', busy: false, error: '' });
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
  const [regPayments, setRegPayments] = useState([]);
  const [otrStudents, setOtrStudents] = useState([]);
  const [batches, setBatches] = useState([]);
  const [offers, setOffers] = useState([]);
  const [offerForm, setOfferForm] = useState({
    name: '',
    description: '',
    offerType: 'FLAT',
    discountValue: '',
    minPayableAmount: '0',
    expiryDate: '',
    maxUsage: '0',
    allowStackingWithDiscount: false,
    busy: false,
  });
  const [admitModal, setAdmitModal] = useState(null);
  const [admitForm, setAdmitForm] = useState({
    courseId: '',
    batchId: '',
    manualCourseFee: '',
    admissionRemarks: '',
    paymentMode: 'UPI',
    initialAmount: '',
    transactionReference: '',
    busy: false,
  });
  const [refunds, setRefunds] = useState([]);
  const [refundPagination, setRefundPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [refundSearch, setRefundSearch] = useState('');
  const [refundStatus, setRefundStatus] = useState('');
  const [tab, setTab] = useState('enrollments'); // enrollments | discounts | refunds

  // Modals / forms
  const [payForm, setPayForm] = useState({ open: false, amountPaid: '', paymentMode: 'UPI', transactionRef: '', remarks: '', busy: false });
  const [reschedForm, setReschedForm] = useState({ open: false, installmentId: '', newDueDate: '', reason: '', busy: false });
  const [cancelForm, setCancelForm] = useState({ open: false, reason: '', busy: false });
  const [courseFilter, setCourseFilter] = useState('');
  const [statusUpdateForm, setStatusUpdateForm] = useState({ status: 'ACTIVE', reason: '', busy: false });
  const [kpiModal, setKpiModal] = useState(null);
  const [alertModal, setAlertModal] = useState({ open: false, type: 'success', title: '', message: '', hint: '' });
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
      const [res, regRes] = await Promise.all([
        apiRequest('/fees/overview'),
        apiRequest('/fees/registration-payments').catch(() => ({ payments: [] })),
      ]);
      setOverview(res?.overview || null);
      setRegPayments(regRes?.payments || []);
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
      setAlertModal({
        open: true,
        type: 'success',
        title: 'Installment Schedule Created!',
        message: 'The installment schedule has been saved.',
        hint: 'You can now view, reschedule, or send payment reminders for each installment.',
      });
      setSchedForm({ open: false, rows: [{ amountDue: '', dueDate: '' }], busy: false, error: '' });
      await loadDetail(selectedId);
    } catch (err) {
      setSchedForm((p) => ({ ...p, busy: false, error: err?.message || 'Failed to create schedule.' }));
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
        <div className="flex items-center gap-2">
          <a
            href="/admin/fees/installments"
            className="inline-flex items-center gap-2 rounded-lg bg-[#0071BC] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#005a96]"
          >
            Installments
          </a>
          <a
            href="/admin/fees/history"
            className="inline-flex items-center gap-2 rounded-lg bg-[#2E3192] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#23267a]"
          >
            Payment History
          </a>
          <button
            type="button"
            onClick={() => { loadEnrollments(pagination.page); loadDiscounts(); }}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        </div>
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
          <button type="button" onClick={() => setKpiModal('enrollments')} className="text-left rounded-xl border border-slate-200 bg-white p-4 hover:border-[#2E3192] hover:shadow-sm transition cursor-pointer">
            <p className="text-xs font-medium text-slate-500">Total Enrollments</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{overview.totalEnrollments}</p>
            <p className="mt-1 text-xs text-slate-500">Active {overview.activeEnrollments} • Completed {overview.completedEnrollments} • Cancelled {overview.cancelledEnrollments}</p>
          </button>
          <button type="button" onClick={() => setKpiModal('payable')} className="text-left rounded-xl border border-slate-200 bg-white p-4 hover:border-[#2E3192] hover:shadow-sm transition cursor-pointer">
            <p className="text-xs font-medium text-slate-500">Net Payable</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{formatINR(overview.netPayable)}</p>
            <p className="mt-1 text-xs text-slate-500">Orig {formatINR(overview.originalTotalPayable)} • Disc {formatINR(overview.approvedDiscounts)} • Late {formatINR(overview.approvedLateFees)}</p>
          </button>
          <button type="button" onClick={() => setKpiModal('collected')} className="text-left rounded-xl border border-slate-200 bg-white p-4 hover:border-emerald-600 hover:shadow-sm transition cursor-pointer">
            <p className="text-xs font-medium text-slate-500">Total Collected</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">{formatINR(overview.totalSuccessfulPayments)}</p>
            <p className="mt-1 text-xs text-slate-500">Refunded: {formatINR(overview.totalRefunded)}</p>
          </button>
          <button type="button" onClick={() => setKpiModal('outstanding')} className="text-left rounded-xl border border-slate-200 bg-white p-4 hover:border-[#2E3192] hover:shadow-sm transition cursor-pointer">
            <p className="text-xs font-medium text-slate-500">Outstanding Balance</p>
            <p className="mt-1 text-2xl font-bold text-[#2E3192]">{formatINR(overview.outstandingBalance)}</p>
            <p className="mt-1 text-xs text-slate-500">Pending: {overview.pendingDiscountRequests} disc • {overview.pendingRefundRequests} ref</p>
          </button>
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
        <button
          type="button"
          onClick={() => setTab('registration')}
          className={`px-4 py-2 text-sm font-semibold ${tab === 'registration' ? 'border-b-2 border-[#2E3192] text-[#2E3192]' : 'text-slate-600'}`}
        >
          OTR / Registration Payments ({regPayments.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('otr');
            Promise.all([
              apiRequest('/fees/otr-students').catch(() => ({ students: [] })),
              apiRequest('/batches').catch(() => ({ batches: [] })),
            ]).then(([otrRes, bRes]) => {
              setOtrStudents(otrRes.students || []);
              setBatches(bRes.batches || bRes.items || []);
            });
          }}
          className={`px-4 py-2 text-sm font-semibold ${tab === 'otr' ? 'border-b-2 border-[#2E3192] text-[#2E3192]' : 'text-slate-600'}`}
        >
          OTR / New Admissions ({otrStudents.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('offers');
            apiRequest('/fees/offers').then((r) => setOffers(r.offers || [])).catch(() => {});
          }}
          className={`px-4 py-2 text-sm font-semibold ${tab === 'offers' ? 'border-b-2 border-[#2E3192] text-[#2E3192]' : 'text-slate-600'}`}
        >
          One-Time Offers ({offers.length})
        </button>
      </div>

      {tab === 'offers' && (
        <div className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setOfferForm((p) => ({ ...p, busy: true }));
              try {
                const res = await apiRequest('/fees/offers', {
                  method: 'POST',
                  body: JSON.stringify({
                    name: offerForm.name,
                    description: offerForm.description,
                    offerType: offerForm.offerType,
                    discountValue: Number(offerForm.discountValue),
                    minPayableAmount: Number(offerForm.minPayableAmount || 0),
                    expiryDate: offerForm.expiryDate,
                    maxUsage: Number(offerForm.maxUsage || 0),
                    allowStackingWithDiscount: offerForm.allowStackingWithDiscount,
                  }),
                });
                setToast({ type: 'success', text: res.message || 'Offer created!' });
                setOfferForm({ name: '', description: '', offerType: 'FLAT', discountValue: '', minPayableAmount: '0', expiryDate: '', maxUsage: '0', allowStackingWithDiscount: false, busy: false });
                const r = await apiRequest('/fees/offers');
                setOffers(r.offers || []);
              } catch (err) {
                setToast({ type: 'error', text: err.message });
                setOfferForm((p) => ({ ...p, busy: false }));
              }
            }}
            className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 text-xs"
          >
            <h3 className="text-sm font-bold text-[#2E3192]">Create One-Time Payment Offer</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <input required placeholder="Offer Name *" value={offerForm.name} onChange={(e) => setOfferForm((p) => ({ ...p, name: e.target.value }))} className="px-3 py-2 border rounded-lg" />
              <select value={offerForm.offerType} onChange={(e) => setOfferForm((p) => ({ ...p, offerType: e.target.value }))} className="px-3 py-2 border rounded-lg bg-white">
                <option value="FLAT">Flat (₹)</option>
                <option value="PERCENTAGE">Percentage (%)</option>
              </select>
              <input type="number" min={1} required placeholder="Discount Value *" value={offerForm.discountValue} onChange={(e) => setOfferForm((p) => ({ ...p, discountValue: e.target.value }))} className="px-3 py-2 border rounded-lg" />
              <input type="number" min={0} placeholder="Min Payable (₹)" value={offerForm.minPayableAmount} onChange={(e) => setOfferForm((p) => ({ ...p, minPayableAmount: e.target.value }))} className="px-3 py-2 border rounded-lg" />
              <input type="date" required value={offerForm.expiryDate} onChange={(e) => setOfferForm((p) => ({ ...p, expiryDate: e.target.value }))} className="px-3 py-2 border rounded-lg" />
              <button type="submit" disabled={offerForm.busy} className="px-4 py-2 rounded-lg bg-[#2E3192] text-white font-bold disabled:opacity-50 cursor-pointer">
                {offerForm.busy ? 'Saving...' : '+ Add Offer'}
              </button>
            </div>
          </form>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 border-b">
                <tr>
                  <th className="py-3 px-4">Offer Name</th>
                  <th className="py-3 px-4">Discount</th>
                  <th className="py-3 px-4">Min Payable</th>
                  <th className="py-3 px-4">Expiry</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {offers.length === 0 ? (
                  <tr><td colSpan={6} className="p-6 text-center text-slate-500">No one-time offers configured yet.</td></tr>
                ) : (
                  offers.map((o) => (
                    <tr key={o._id}>
                      <td className="py-3 px-4 font-bold text-slate-900">{o.name}</td>
                      <td className="py-3 px-4 font-semibold text-emerald-700">
                        {o.offerType === 'PERCENTAGE' ? `${o.discountValue}%` : formatINR(o.discountValue)}
                      </td>
                      <td className="py-3 px-4">{formatINR(o.minPayableAmount)}</td>
                      <td className="py-3 px-4">{formatDate(o.expiryDate)}</td>
                      <td className="py-3 px-4"><StatusBadge status={o.isActive ? 'ACTIVE' : 'CANCELLED'} /></td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={async () => {
                            await apiRequest(`/fees/offers/${o._id}/toggle`, { method: 'PATCH' });
                            const r = await apiRequest('/fees/offers');
                            setOffers(r.offers || []);
                          }}
                          className="px-3 py-1 rounded-lg border text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                        >
                          {o.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'otr' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 border-b">
                <tr>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">OTR No</th>
                  <th className="py-3 px-4">Stream / College</th>
                  <th className="py-3 px-4">OTR Fee</th>
                  <th className="py-3 px-4">Admission Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {otrStudents.length === 0 ? (
                  <tr><td colSpan={6} className="p-6 text-center text-slate-500">No OTR-registered students found.</td></tr>
                ) : (
                  otrStudents.map((s) => (
                    <tr key={s._id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <p className="font-bold text-slate-900">{s.name}</p>
                        <p className="text-[11px] text-slate-500">{s.phone} • {s.email}</p>
                      </td>
                      <td className="py-3 px-4 font-mono text-[#0071BC] font-semibold">{s.otrNumber}</td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-800">{s.courseStream || '—'}</p>
                        <p className="text-[11px] text-slate-500">{s.collegeName || '—'}</p>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold ${s.registrationFeeStatus === 'PAID' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                          ₹{s.registrationFeeAmount} {s.registrationFeeStatus}
                        </span>
                      </td>
                      <td className="py-3 px-4"><StatusBadge status={s.admissionStatus} /></td>
                      <td className="py-3 px-4 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => {
                            setRegFeeModal({
                              open: true,
                              student: s,
                              newFee: String(s.registrationFeeAmount ?? 500),
                              reason: '',
                              busy: false,
                              error: '',
                            });
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                        >
                          Edit Reg Fee
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAdmitModal(s);
                            setAdmitForm({ courseId: '', batchId: '', manualCourseFee: '', admissionRemarks: '', paymentMode: 'UPI', initialAmount: '', transactionReference: '', busy: false });
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#2E3192] hover:bg-[#0071BC] text-white px-3 py-1.5 text-xs font-semibold cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" /> Enroll & Collect Fee
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {admitModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setAdmitForm((p) => ({ ...p, busy: true }));
              try {
                const payload = {
                  studentId: admitModal.studentId,
                  otrProfileId: admitModal._id,
                  courseId: admitForm.courseId,
                  batchId: admitForm.batchId || null,
                  manualCourseFee: Number(admitForm.manualCourseFee),
                  admissionRemarks: admitForm.admissionRemarks,
                  ...(Number(admitForm.initialAmount) > 0
                    ? {
                        initialPayment: {
                          paymentMode: admitForm.paymentMode,
                          amount: Number(admitForm.initialAmount),
                          transactionReference: admitForm.transactionReference,
                        },
                      }
                    : {}),
                };
                const res = await apiRequest('/fees/admissions', { method: 'POST', body: JSON.stringify(payload) });
                setToast({ type: 'success', text: res.message || 'Student enrolled!' });
                setAdmitModal(null);
                loadEnrollments(1);
              } catch (err) {
                setToast({ type: 'error', text: err.message });
                setAdmitForm((p) => ({ ...p, busy: false }));
              }
            }}
            className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl text-xs"
          >
            <h3 className="text-base font-bold text-[#2E3192]">Enroll & Collect Fee — {admitModal.name} ({admitModal.otrNumber})</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Course *</label>
                <select
                  required
                  value={admitForm.courseId}
                  onChange={(e) => {
                    const cid = e.target.value;
                    const found = courses.find((c) => String(c._id) === String(cid));
                    const suggested = found?.fee || found?.baseFee || found?.price || '';
                    setAdmitForm((p) => ({
                      ...p,
                      courseId: cid,
                      manualCourseFee: suggested ? String(suggested) : p.manualCourseFee,
                    }));
                  }}
                  className="w-full px-3 py-2 border rounded-lg bg-white"
                >
                  <option value="">-- Select Course --</option>
                  {courses.map((c) => <option key={c._id} value={c._id}>{c.title}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Batch (Optional — WAITING_FOR_BATCH if empty)</label>
                <select value={admitForm.batchId} onChange={(e) => setAdmitForm((p) => ({ ...p, batchId: e.target.value }))} className="w-full px-3 py-2 border rounded-lg bg-white">
                  <option value="">-- Waiting for Batch --</option>
                  {batches.map((b) => <option key={b._id} value={b._id}>{b.name} ({b.code})</option>)}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Manual Course Fee (₹) *</label>
                <input type="number" min={1} required value={admitForm.manualCourseFee} onChange={(e) => setAdmitForm((p) => ({ ...p, manualCourseFee: e.target.value }))} className="w-full px-3 py-2 border rounded-lg" placeholder="e.g. 12000" />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Initial Payment (₹, Optional)</label>
                <input type="number" min={0} value={admitForm.initialAmount} onChange={(e) => setAdmitForm((p) => ({ ...p, initialAmount: e.target.value }))} className="w-full px-3 py-2 border rounded-lg" placeholder="e.g. 5000" />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Payment Mode</label>
                <select value={admitForm.paymentMode} onChange={(e) => setAdmitForm((p) => ({ ...p, paymentMode: e.target.value }))} className="w-full px-3 py-2 border rounded-lg bg-white">
                  <option value="UPI">UPI</option>
                  <option value="CASH">CASH</option>
                  <option value="BANK_TRANSFER">BANK_TRANSFER</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Transaction Reference</label>
                <input type="text" value={admitForm.transactionReference} onChange={(e) => setAdmitForm((p) => ({ ...p, transactionReference: e.target.value }))} className="w-full px-3 py-2 border rounded-lg" placeholder="UPI / Bank Ref" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setAdmitModal(null)} className="px-4 py-2 rounded-lg border text-slate-700 font-semibold">Cancel</button>
              <button type="submit" disabled={admitForm.busy} className="px-4 py-2 rounded-lg bg-[#2E3192] text-white font-semibold disabled:opacity-50">
                {admitForm.busy ? 'Saving...' : 'Confirm Admission'}
              </button>
            </div>
          </form>
        </div>
      )}

      {tab === 'registration' ? (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Paid On</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {regPayments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    No OTR / Registration payments recorded yet.
                  </td>
                </tr>
              ) : (
                regPayments.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">{p.name || '—'}</td>
                    <td className="px-4 py-3 text-slate-600">{p.email || '—'}</td>
                    <td className="px-4 py-3 text-slate-600">{p.phone || '—'}</td>
                    <td className="px-4 py-3 font-semibold text-emerald-700">{formatINR(p.amount || 500)}</td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(p.paidAt)}</td>
                    <td className="px-4 py-3"><StatusBadge status="PAID" /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : tab === 'enrollments' ? (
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
                <option value="SHIFTED_BATCH">SHIFTED BATCH</option>
                <option value="DISABLED">DISABLED</option>
                <option value="COMPLETED">COMPLETED</option>
              </select>
              <select
                value={courseFilter}
                onChange={(e) => setCourseFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">All Courses</option>
                {[...new Set(items.map((e) => e.courseTitle).filter(Boolean))].map((course) => (
                  <option key={course} value={course}>{course}</option>
                ))}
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
                  {detail.enrollmentFee?.status !== 'CANCELLED' ? (
                    <button
                      type="button"
                      onClick={() => setCancelForm({ open: true, reason: '', busy: false })}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      Mark Left / Cancel
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await apiRequest(`/fees/${selectedId}/restore`, { method: 'POST' });
                          await Promise.all([loadEnrollments(), loadOverview(), loadDetail(selectedId)]);
                        } catch (err) {
                          setError(err?.message || 'Failed to restore enrollment fee.');
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                    >
                      Restore / Reactivate
                    </button>
                  )}
                </div>

                {detail.enrollmentFee?.status !== 'ACTIVE' && detail.enrollmentFee?.cancellationReason && (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                    <strong>Status Note ({detail.enrollmentFee.status}):</strong> {detail.enrollmentFee.cancellationReason}
                  </div>
                )}

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
                  <label className="block text-xs font-semibold text-slate-700">Change Enrollment Status</label>
                  <div className="flex flex-wrap gap-2">
                    <select
                      value={statusUpdateForm.status}
                      onChange={(e) => setStatusUpdateForm((f) => ({ ...f, status: e.target.value }))}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium"
                    >
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="CANCELLED">CANCELLED</option>
                      <option value="SHIFTED_BATCH">SHIFTED BATCH</option>
                      <option value="DISABLED">DISABLED</option>
                    </select>
                    <input
                      type="text"
                      value={statusUpdateForm.reason}
                      onChange={(e) => setStatusUpdateForm((f) => ({ ...f, reason: e.target.value }))}
                      placeholder="Reason / note (optional)"
                      className="flex-1 min-w-[140px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      disabled={statusUpdateForm.busy}
                      onClick={async () => {
                        setStatusUpdateForm((f) => ({ ...f, busy: true }));
                        try {
                          await apiRequest(`/fees/${selectedId}/status`, {
                            method: 'PATCH',
                            body: JSON.stringify({
                              status: statusUpdateForm.status,
                              reason: statusUpdateForm.reason.trim(),
                            }),
                          });
                          setStatusUpdateForm((f) => ({ ...f, reason: '', busy: false }));
                          await Promise.all([loadEnrollments(), loadOverview(), loadDetail(selectedId)]);
                        } catch (err) {
                          setError(err?.message || 'Failed to update status.');
                          setStatusUpdateForm((f) => ({ ...f, busy: false }));
                        }
                      }}
                      className="rounded-lg bg-[#2E3192] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#23267a] disabled:opacity-50"
                    >
                      {statusUpdateForm.busy ? 'Updating...' : 'Update Status'}
                    </button>
                  </div>
                </div>

                {cancelForm.open && (
                  <div className="space-y-2 rounded-lg border border-rose-200 bg-rose-50/60 p-3">
                    <label className="block text-xs font-semibold text-rose-900">
                      Reason / Note (e.g. Left training, Removed from batch, Fee unpaid)
                    </label>
                    <input
                      type="text"
                      value={cancelForm.reason}
                      onChange={(e) => setCancelForm((f) => ({ ...f, reason: e.target.value }))}
                      placeholder="Enter reason..."
                      className="w-full rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setCancelForm({ open: false, reason: '', busy: false })}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-600"
                      >
                        Close
                      </button>
                      <button
                        type="button"
                        disabled={cancelForm.busy || !cancelForm.reason.trim()}
                        onClick={async () => {
                          setCancelForm((f) => ({ ...f, busy: true }));
                          try {
                            await apiRequest(`/fees/${selectedId}/cancel`, {
                              method: 'POST',
                              body: JSON.stringify({ reason: cancelForm.reason.trim() }),
                            });
                            setCancelForm({ open: false, reason: '', busy: false });
                            await Promise.all([loadEnrollments(), loadOverview(), loadDetail(selectedId)]);
                          } catch (err) {
                            setError(err?.message || 'Failed to cancel enrollment fee.');
                            setCancelForm((f) => ({ ...f, busy: false }));
                          }
                        }}
                        className="rounded-lg bg-rose-600 px-3 py-1 text-xs font-semibold text-white disabled:opacity-50"
                      >
                        {cancelForm.busy ? 'Saving...' : 'Confirm Cancel'}
                      </button>
                    </div>
                  </div>
                )}

                {/* Installments */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold uppercase text-slate-500">Installments ({(detail.installments || []).length})</h3>
                    <a href="/admin/fees/installments" className="text-xs font-semibold text-[#0071BC] hover:underline">
                      View All Installments →
                    </a>
                  </div>
                  {(detail.installments || []).length === 0 ? (
                    detail.summary?.outstandingBalance <= 0 ? (
                      <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-center text-xs font-semibold text-emerald-700">
                        ✓ Full fee paid (₹0 outstanding). No installment schedule needed.
                      </p>
                    ) : (
                      <p className="rounded-lg border border-dashed border-slate-200 p-3 text-center text-xs text-slate-500">
                        No installments created yet. Click <strong>+ Create Schedule</strong> above to split the fee into installments.
                      </p>
                    )
                  ) : (
                    (detail.installments || []).map((inst) => (
                      <div key={inst._id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/50 p-2.5 text-xs">
                        <div>
                          <span className="font-bold text-slate-900">Installment #{inst.installmentNumber}</span> • Due {formatDate(inst.dueDate)}
                          <div className="text-slate-600">Due {formatINR(inst.amountDue)} • Paid {formatINR(inst.amountPaid)}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={inst.status} />
                          {!['PAID', 'CANCELLED'].includes(inst.status) && (
                            <>
                              <button
                                type="button"
                                onClick={() => setReschedForm({ open: true, installmentId: inst._id, newDueDate: '', reason: '', busy: false })}
                                className="rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-[#2E3192] hover:bg-slate-50"
                              >
                                Reschedule
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    const res = await apiRequest(`/fees/installments/${inst._id}/remind`, { method: 'POST' });
                                    setAlertModal({
                                      open: true,
                                      type: 'success',
                                      title: 'Reminder Sent!',
                                      message: res.message || 'Installment reminder email sent.',
                                      hint: 'Student can now pay this installment directly from Student Panel → Fees & Payments.',
                                    });
                                  } catch (err) {
                                    setAlertModal({
                                      open: true,
                                      type: 'error',
                                      title: 'Could Not Send Reminder',
                                      message: err?.message || 'Failed to send reminder.',
                                      hint: 'Please check if the student email is valid and the installment is still unpaid.',
                                    });
                                  }
                                }}
                                className="rounded bg-[#0071BC] px-2 py-1 text-[11px] font-semibold text-white hover:bg-[#005a96]"
                              >
                                Send Reminder
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : tab === 'discounts' ? (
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
      ) : null}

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
            {schedForm.error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs font-medium text-rose-700">
                {schedForm.error}
              </div>
            )}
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
      {kpiModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-3xl max-h-[80vh] flex flex-col rounded-xl bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <h2 className="text-base font-bold text-slate-900">
                {kpiModal === 'enrollments' && 'All Enrollments Breakdown'}
                {kpiModal === 'payable' && 'Net Payable Breakdown'}
                {kpiModal === 'collected' && 'Total Collected Breakdown'}
                {kpiModal === 'outstanding' && 'Outstanding Balance Breakdown'}
              </h2>
              <button type="button" onClick={() => setKpiModal(null)} className="rounded-lg border px-3 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50">
                Close
              </button>
            </div>
            <div className="overflow-y-auto p-5">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Student</th>
                    <th className="px-3 py-2">Course</th>
                    <th className="px-3 py-2">Payable</th>
                    <th className="px-3 py-2">Paid</th>
                    <th className="px-3 py-2">Outstanding</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items
                    .filter((r) => (kpiModal === 'outstanding' ? Number(r.outstandingBalance) > 0 && r.status === 'ACTIVE' : kpiModal === 'collected' ? Number(r.totalSuccessfulPayments) > 0 : true))
                    .map((r) => (
                      <tr key={r._id} className="hover:bg-slate-50">
                        <td className="px-3 py-2 font-medium text-slate-900">{r.student?.name || '—'}</td>
                        <td className="px-3 py-2 text-slate-600">{r.courseTitle || '—'}</td>
                        <td className="px-3 py-2">{formatINR(r.netPayable)}</td>
                        <td className="px-3 py-2 text-emerald-700 font-semibold">{formatINR(r.totalSuccessfulPayments)}</td>
                        <td className="px-3 py-2 text-[#2E3192] font-semibold">{formatINR(r.outstandingBalance)}</td>
                        <td className="px-3 py-2"><StatusBadge status={r.status} /></td>
                        <td className="px-3 py-2">
                          <button
                            type="button"
                            onClick={() => {
                              setTab('enrollments');
                              setSelectedId(r._id);
                              setKpiModal(null);
                            }}
                            className="text-xs font-semibold text-[#2E3192] hover:underline"
                          >
                            Manage
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
      {alertModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-2xl space-y-3">
            <div className={`mx-auto flex h-12 w-12 items-center justify-center rounded-full text-lg font-bold ${alertModal.type === 'success' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
              }`}>
              {alertModal.type === 'success' ? '✓' : '!'}
            </div>
            <h3 className="text-base font-bold text-slate-900">{alertModal.title}</h3>
            <p className="text-xs text-slate-600">{alertModal.message}</p>
            {alertModal.hint && (
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5 text-[11px] text-slate-600">
                <strong>Hint:</strong> {alertModal.hint}
              </div>
            )}
            <button
              type="button"
              onClick={() => setAlertModal({ open: false, type: 'success', title: '', message: '', hint: '' })}
              className="w-full rounded-xl bg-[#2E3192] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#23267a]"
            >
              OK
            </button>
          </div>
        </div>
      )}

      {regFeeModal.open && regFeeModal.student && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[#2E3192]">Edit Registration Fee</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {regFeeModal.student.name} • Current: ₹{Number(regFeeModal.student.registrationFeeAmount ?? 500).toLocaleString('en-IN')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRegFeeModal({ open: false, student: null, newFee: '500', reason: '', busy: false, error: '' })}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            {regFeeModal.error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {regFeeModal.error}
              </div>
            )}

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!regFeeModal.reason.trim()) {
                  setRegFeeModal((m) => ({ ...m, error: 'Reason is mandatory when changing registration fee.' }));
                  return;
                }
                setRegFeeModal((m) => ({ ...m, busy: true, error: '' }));
                try {
                  const res = await apiRequest(`/fees/otr-students/${regFeeModal.student._id}/registration-fee`, {
                    method: 'PATCH',
                    body: JSON.stringify({ newFee: Number(regFeeModal.newFee), reason: regFeeModal.reason.trim() }),
                  });
                  setToast({ type: 'success', text: res.message || 'Registration fee updated.' });
                  const otrRes = await apiRequest('/fees/otr-students');
                  setOtrStudents(otrRes.students || []);
                  setRegFeeModal({ open: false, student: null, newFee: '500', reason: '', busy: false, error: '' });
                } catch (err) {
                  setRegFeeModal((m) => ({ ...m, busy: false, error: err.message || 'Unable to update registration fee.' }));
                }
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Custom Registration Fee (INR) *</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={regFeeModal.newFee}
                  onChange={(e) => setRegFeeModal((m) => ({ ...m, newFee: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-[#0071BC] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Reason for Change *</label>
                <textarea
                  rows={2}
                  required
                  placeholder="e.g. Scholarship / Special discount approved"
                  value={regFeeModal.reason}
                  onChange={(e) => setRegFeeModal((m) => ({ ...m, reason: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-[#0071BC] focus:outline-none"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={regFeeModal.busy}
                  onClick={() => setRegFeeModal({ open: false, student: null, newFee: '500', reason: '', busy: false, error: '' })}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={regFeeModal.busy}
                  className="rounded-xl bg-[#2E3192] px-4 py-2 text-xs font-semibold text-white hover:bg-[#23267a] disabled:opacity-50"
                >
                  {regFeeModal.busy ? 'Saving...' : 'Update Fee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
