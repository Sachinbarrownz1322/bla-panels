'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Search,
  RefreshCw,
  CreditCard,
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

export default function HrFeesPage() {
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
  const [otrStudents, setOtrStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [batches, setBatches] = useState([]);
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
  const [tab, setTab] = useState('enrollments');

  const [payForm, setPayForm] = useState({ open: false, amountPaid: '', paymentMode: 'UPI', transactionRef: '', remarks: '', busy: false });
  const [reschedForm, setReschedForm] = useState({ open: false, installmentId: '', newDueDate: '', reason: '', busy: false });
  const [schedForm, setSchedForm] = useState({ open: false, rows: [{ amountDue: '', dueDate: '' }], busy: false });
  const [discForm, setDiscForm] = useState({ open: false, requestedDiscountAmount: '', reason: '', busy: false });

  const loadEnrollments = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter) params.set('status', statusFilter);
      if (financialFilter) params.set('financialStatus', financialFilter);
      const res = await apiRequest(`/fees/enrollments?${params.toString()}`);
      setItems(res.items || []);
      setPagination(res.pagination || { page: 1, limit: 20, total: 0, totalPages: 1 });
      Promise.all([
        apiRequest('/fees/otr-students').catch(() => ({ students: [] })),
        apiRequest('/courses').catch(() => ({ courses: [] })),
        apiRequest('/batches').catch(() => ({ batches: [] })),
      ]).then(([otrRes, cRes, bRes]) => {
        setOtrStudents(otrRes.students || []);
        setCourses(cRes.courses || cRes.items || []);
        setBatches(bRes.batches || bRes.items || []);
      });
      setItems(res?.items || []);
      setPagination(res?.pagination || { page: 1, limit: 20, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err?.message || 'Failed to load enrollments.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, financialFilter]);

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
    loadEnrollments(1);
    loadDiscounts();
  }, [loadEnrollments, loadDiscounts]);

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

  const handleRequestDiscount = async (e) => {
    e.preventDefault();
    if (discForm.busy || !detail?.summary?.enrollmentFee) return;
    const snap = detail.summary.enrollmentFee;
    const dtype = discForm.discountType || 'AMOUNT';
    const dval = Number(discForm.requestedDiscountAmount);
    setDiscForm((p) => ({ ...p, busy: true }));
    try {
      await apiRequest('/fees/discounts/request', {
        method: 'POST',
        body: JSON.stringify({
          ledgerId: snap._id,
          discountType: dtype,
          discountValue: dval,
          studentId: snap.student?._id || snap.student,
          courseId: snap.course?._id || snap.course,
          requestedDiscountAmount: dval,
          reason: discForm.reason.trim(),
        }),
      });
      setToast({ type: 'success', text: 'Discount request submitted for Admin approval.' });
      setDiscForm({ open: false, discountType: 'AMOUNT', requestedDiscountAmount: '', reason: '', busy: false });
      await loadDiscounts();
    } catch (err) {
      setToast({ type: 'error', text: err?.message || 'Failed to submit discount request.' });
      setDiscForm((p) => ({ ...p, busy: false }));
    }
  };

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">HR Fee Operations</h1>
          <p className="text-sm text-slate-600">Lookup student enrollments, manage installments, record payments, and initiate discount requests.</p>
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
          onClick={() => setTab('otr')}
          className={`px-4 py-2 text-sm font-semibold ${tab === 'otr' ? 'border-b-2 border-[#2E3192] text-[#2E3192]' : 'text-slate-600'}`}
        >
          OTR / New Admissions ({otrStudents.length})
        </button>
      </div>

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
                          onClick={async () => {
                            const newFeeStr = window.prompt(`Enter custom Registration Fee (Default: ₹500, Current: ₹${s.registrationFeeAmount}) for ${s.name}:`, String(s.registrationFeeAmount || 500));
                            if (newFeeStr === null) return;
                            const reason = window.prompt('Enter mandatory reason for changing Registration Fee:');
                            if (!reason || !reason.trim()) {
                              setToast({ type: 'error', text: 'Reason is mandatory when changing registration fee.' });
                              return;
                            }
                            try {
                              const res = await apiRequest(`/fees/otr-students/${s._id}/registration-fee`, {
                                method: 'PATCH',
                                body: JSON.stringify({ newFee: Number(newFeeStr), reason }),
                              });
                              setToast({ type: 'success', text: res.message || 'Registration fee updated.' });
                              const otrRes = await apiRequest('/fees/otr-students');
                              setOtrStudents(otrRes.students || []);
                            } catch (err) {
                              setToast({ type: 'error', text: err.message });
                            }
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

      {tab === 'enrollments' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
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
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
                <option value="">All Statuses</option>
                <option value="ACTIVE">ACTIVE</option>
                <option value="CANCELLED">CANCELLED</option>
                <option value="COMPLETED">COMPLETED</option>
              </select>
              <select value={financialFilter} onChange={(e) => setFinancialFilter(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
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
                  <button type="button" disabled={pagination.page <= 1} onClick={() => loadEnrollments(pagination.page - 1)} className="rounded border px-3 py-1 disabled:opacity-50">Prev</button>
                  <button type="button" disabled={pagination.page >= pagination.totalPages} onClick={() => loadEnrollments(pagination.page + 1)} className="rounded border px-3 py-1 disabled:opacity-50">Next</button>
                </div>
              </div>
            )}
          </div>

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
                  <button
                    type="button"
                    onClick={() => setDiscForm({ open: true, requestedDiscountAmount: '', reason: '', busy: false })}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700"
                  >
                    Request Discount
                  </button>
                </div>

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
                <th className="px-4 py-3">Course</th>
                <th className="px-4 py-3">Requested</th>
                <th className="px-4 py-3">Reason</th>
                <th className="px-4 py-3">Status (Read-Only)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {discounts.length === 0 ? (
                <tr><td colSpan={4} className="p-6 text-center text-slate-500">No discount requests found.</td></tr>
              ) : (
                discounts.map((d) => (
                  <tr key={d._id}>
                    <td className="px-4 py-3">{d.courseTitle || '—'}</td>
                    <td className="px-4 py-3 font-medium">{formatINR(d.discountRequest?.requestedDiscountAmount || d.amountPaid)}</td>
                    <td className="px-4 py-3 text-slate-600">{d.discountRequest?.reason || d.remarks || '—'}</td>
                    <td className="px-4 py-3"><StatusBadge status={d.discountRequest?.status || d.status} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Modals */}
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

      {discForm.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <form onSubmit={handleRequestDiscount} className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div>
              <h3 className="text-base font-bold text-[#2E3192]">Request Individual Discount</h3>
              <p className="text-xs text-slate-500 mt-0.5">Hint: Choose Fixed Amount (₹) or Percentage (%) — Admin approval is required.</p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Discount Type *</label>
              <select
                value={discForm.discountType || 'AMOUNT'}
                onChange={(e) => setDiscForm((p) => ({ ...p, discountType: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0071BC] focus:outline-none"
              >
                <option value="AMOUNT">Fixed Amount (₹)</option>
                <option value="PERCENT">Percentage (%)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {(discForm.discountType || 'AMOUNT') === 'PERCENT' ? 'Discount Percentage (%) *' : 'Discount Amount (INR) *'}
              </label>
              <input
                type="number"
                required
                min="1"
                max={(discForm.discountType || 'AMOUNT') === 'PERCENT' ? 100 : undefined}
                placeholder={(discForm.discountType || 'AMOUNT') === 'PERCENT' ? 'e.g. 15' : 'e.g. 2000'}
                value={discForm.requestedDiscountAmount}
                onChange={(e) => setDiscForm((p) => ({ ...p, requestedDiscountAmount: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0071BC] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Reason for Discount *</label>
              <input
                type="text"
                required
                placeholder="e.g. Family hardship / Merit scholarship"
                value={discForm.reason}
                onChange={(e) => setDiscForm((p) => ({ ...p, reason: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0071BC] focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setDiscForm((p) => ({ ...p, open: false }))} className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
              <button type="submit" disabled={discForm.busy} className="rounded-xl bg-[#2E3192] px-4 py-2 text-xs font-semibold text-white hover:bg-[#23267a] disabled:opacity-50">{discForm.busy ? 'Submitting...' : 'Submit Request'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
