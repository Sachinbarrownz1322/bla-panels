'use client';

import React, { useEffect, useState } from 'react';
import {
  Search,
  Pencil,
  X,
  Eye,
  Download,
  CheckCircle2,
  Clock,
  XCircle,
  Users,
} from 'lucide-react';
import { apiRequest } from '../../../lib/api';

const STATUS_BADGE = {
  VERIFIED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  SUBMITTED: 'bg-amber-50 text-amber-700 border-amber-200',
  REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function AdminOTRPage() {
  const [profiles, setProfiles] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [trackFilter, setTrackFilter] = useState('ALL');
  const [collegeFilter, setCollegeFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [viewing, setViewing] = useState(null);
  const [feeHistory, setFeeHistory] = useState([]);
  const [feeStudent, setFeeStudent] = useState(null);
  const [mobileConfirm, setMobileConfirm] = useState(null); // { profile, nextVerified }
  const [mobileRemarks, setMobileRemarks] = useState('');
  const [editing, setEditing] = useState(null);
  const [reminderModal, setReminderModal] = useState({ open: false, type: 'success', message: '' });
  const [editForm, setEditForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    trainingTrack: '',
    collegeName: '',
  });
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const loadProfiles = () => {
    apiRequest('/admin/otr-profiles')
      .then((res) => setProfiles(res.profiles || []))
      .catch((err) => setError(err.message));
  };

  useEffect(() => {
    loadProfiles();
  }, []);

  const handleVerify = async (id, status) => {
    setError('');
    setMsg('');
    let rejectionReason = '';
    if (status === 'REJECTED') {
      rejectionReason = window.prompt('Enter rejection reason (optional):') || '';
    }
    try {
      const res = await apiRequest(`/admin/otr-profiles/${id}/verify`, {
        method: 'PATCH',
        body: JSON.stringify({ status, rejectionReason }),
      });
      setMsg(res.message);
      loadProfiles();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editing) return;
    setError('');
    setMsg('');
    try {
      const res = await apiRequest(`/admin/otr-profiles/${editing._id}`, {
        method: 'PATCH',
        body: JSON.stringify(editForm),
      });
      setMsg(res.message || 'OTR profile updated');
      setEditing(null);
      loadProfiles();
    } catch (err) {
      setError(err.message);
    }
  };

  const tracks = ['ALL', ...Array.from(new Set(profiles.map((p) => p.trainingTrack).filter(Boolean)))];
  const colleges = ['ALL', ...Array.from(new Set(profiles.map((p) => p.collegeName).filter(Boolean)))];

  const filteredProfiles = profiles.filter((p) => {
    if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
    if (trackFilter !== 'ALL' && p.trainingTrack !== trackFilter) return false;
    if (collegeFilter !== 'ALL' && p.collegeName !== collegeFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (p.fullName || '').toLowerCase().includes(q) ||
      (p.phone || '').toLowerCase().includes(q) ||
      (p.email || '').toLowerCase().includes(q) ||
      (p.otrNumber || '').toLowerCase().includes(q)
    );
  });

  const exportCsv = () => {
    const header = ['OTR Number', 'Full Name', 'Email', 'Phone', 'Track', 'College', 'Status', 'Registered On'];
    const rows = filteredProfiles.map((p) => [
      p.otrNumber,
      p.fullName,
      p.email,
      p.phone,
      p.trainingTrack,
      p.collegeName || '',
      p.status,
      p.createdAt ? new Date(p.createdAt).toLocaleDateString() : '',
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bla-otr-profiles-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const counts = {
    total: profiles.length,
    verified: profiles.filter((p) => p.status === 'VERIFIED').length,
    submitted: profiles.filter((p) => p.status === 'SUBMITTED').length,
    rejected: profiles.filter((p) => p.status === 'REJECTED').length,
  };

  return (
    <div className="p-6 sm:p-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#2E3192]">OTR Registrations & Verification</h1>
          <p className="text-xs text-slate-500">
            Search, inspect full student profiles, edit details, verify/reject, or export OTR records.
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2E3192] hover:bg-[#0071BC] text-white text-xs font-semibold transition shadow-sm"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export CSV ({filteredProfiles.length})</span>
        </button>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-slate-500">Total OTRs</p>
            <p className="text-xl font-extrabold text-[#2E3192] mt-0.5">{counts.total}</p>
          </div>
          <Users className="w-6 h-6 text-[#0071BC]" />
        </div>
        <div className="bg-white p-4 rounded-xl border border-emerald-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-emerald-700">Verified</p>
            <p className="text-xl font-extrabold text-emerald-700 mt-0.5">{counts.verified}</p>
          </div>
          <CheckCircle2 className="w-6 h-6 text-emerald-600" />
        </div>
        <div className="bg-white p-4 rounded-xl border border-amber-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-amber-700">Pending Review</p>
            <p className="text-xl font-extrabold text-amber-700 mt-0.5">{counts.submitted}</p>
          </div>
          <Clock className="w-6 h-6 text-amber-600" />
        </div>
        <div className="bg-white p-4 rounded-xl border border-rose-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-rose-700">Rejected</p>
            <p className="text-xl font-extrabold text-rose-700 mt-0.5">{counts.rejected}</p>
          </div>
          <XCircle className="w-6 h-6 text-rose-600" />
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={loadProfiles}
            className="px-3 py-1 rounded-md bg-red-600 hover:bg-red-700 text-white font-bold cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}
      {msg && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs">{msg}</div>}

      {/* Filter & Search Bar */}
      <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Name, Mobile, Email, or OTR Number..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-[#0071BC]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={trackFilter}
            onChange={(e) => setTrackFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold text-slate-700"
          >
            {tracks.map((t) => (
              <option key={t} value={t}>
                {t === 'ALL' ? 'All Tech / Tracks' : t}
              </option>
            ))}
          </select>
          <select
            value={collegeFilter}
            onChange={(e) => setCollegeFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold text-slate-700"
          >
            {colleges.map((c) => (
              <option key={c} value={c}>
                {c === 'ALL' ? 'All Colleges' : c}
              </option>
            ))}
          </select>
          {['ALL', 'VERIFIED', 'SUBMITTED', 'REJECTED'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg font-bold transition ${
                statusFilter === st ? 'bg-[#2E3192] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th className="p-3.5">OTR Number</th>
              <th className="p-3.5">Student Name</th>
              <th className="p-3.5">Track & College</th>
              <th className="p-3.5">Phone / Email</th>
              <th className="p-3.5">Registered</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredProfiles.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-6 text-center text-slate-500">
                  No OTR profiles found.
                </td>
              </tr>
            ) : (
              filteredProfiles.map((p) => (
                <tr key={p._id} className="border-b border-slate-100 hover:bg-slate-50/70 transition">
                  <td className="p-3.5 font-mono font-bold text-[#2E3192]">
                    <div>{p.otrNumber}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold font-sans ${
                          p.user?.registrationFeePaid ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {p.user?.registrationFeePaid ? 'OTR Fee: PAID' : 'OTR Fee: PENDING'}
                      </span>
                      {!p.user?.registrationFeePaid && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const res = await apiRequest(`/otr/${p._id}/payment-reminder`, { method: 'POST' });
                              setReminderModal({ open: true, type: 'success', message: res.message || 'Payment reminder email sent successfully.' });
                            } catch (err) {
                              setReminderModal({ open: true, type: 'error', message: err?.message || 'Failed to send reminder.' });
                            }
                          }}
                          className="font-sans text-[10px] font-bold text-[#0071BC] hover:underline cursor-pointer"
                        >
                          Send Reminder
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="p-3.5 font-semibold text-slate-900">{p.fullName}</td>
                  <td className="p-3.5">
                    <div className="font-medium text-slate-800">{p.trainingTrack}</div>
                    {p.collegeName && <div className="text-[11px] text-slate-500">{p.collegeName}</div>}
                  </td>
                  <td className="p-3.5 text-slate-600">
                    <div>
                      {p.phone}{' '}
                      <span
                        className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          p.mobileVerified ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {p.mobileVerified ? 'Mobile Verified' : 'Mobile Pending'}
                      </span>
                    </div>
                    <div className="mt-0.5">
                      {p.email}{' '}
                      <span
                        className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          p.emailVerified ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {p.emailVerified ? 'Email Verified' : 'Email Pending'}
                      </span>
                    </div>
                  </td>
                  <td className="p-3.5 text-slate-500 whitespace-nowrap">
                    {p.createdAt ? new Date(p.createdAt).toLocaleDateString() : '—'}
                  </td>
                  <td className="p-3.5">
                    <span
                      className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                        STATUS_BADGE[p.status] || 'bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td className="p-3.5">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        onClick={() => {
                          setViewing(p);
                          setFeeHistory([]);
                          setFeeStudent(null);
                          if (p.user) {
                            apiRequest(`/fees/student/${p.user}`)
                              .then((res) => {
                                setFeeStudent(res.student || null);
                                setFeeHistory(res.history || []);
                              })
                              .catch(() => {});
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-100 text-slate-700 font-semibold hover:bg-slate-200"
                      >
                        <Eye className="w-3 h-3" /> View
                      </button>
                      <button
                        onClick={() => {
                          setEditing(p);
                          setEditForm({
                            fullName: p.fullName || '',
                            phone: p.phone || '',
                            email: p.email || '',
                            trainingTrack: p.trainingTrack || '',
                            collegeName: p.collegeName || '',
                          });
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-sky-50 text-[#0071BC] font-semibold hover:bg-sky-100"
                      >
                        <Pencil className="w-3 h-3" /> Edit
                      </button>
                      {p.status !== 'VERIFIED' && (
                        <button
                          onClick={() => handleVerify(p._id, 'VERIFIED')}
                          className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold hover:bg-emerald-700"
                        >
                          Verify
                        </button>
                      )}
                      {p.status !== 'REJECTED' && (
                        <button
                          onClick={() => handleVerify(p._id, 'REJECTED')}
                          className="px-2.5 py-1 rounded bg-rose-600 text-white font-semibold hover:bg-rose-700"
                        >
                          Reject
                        </button>
                      )}
                      <button
                        onClick={() => {
                          setMobileConfirm({ profile: p, nextVerified: !p.mobileVerified });
                          setMobileRemarks('');
                        }}
                        className={`px-2.5 py-1 rounded font-semibold ${
                          p.mobileVerified
                            ? 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                            : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        }`}
                      >
                        {p.mobileVerified ? 'Set Mobile Pending' : 'Verify Mobile'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* View Full OTR Details Modal */}
      {viewing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-bold text-[#2E3192]">{viewing.fullName}</h2>
                <p className="text-[11px] font-mono text-[#0071BC]">{viewing.otrNumber}</p>
              </div>
              <button onClick={() => setViewing(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div><span className="text-slate-400 block">Email</span><strong>{viewing.email}</strong></div>
              <div><span className="text-slate-400 block">Mobile</span><strong>{viewing.phone}</strong></div>
              <div><span className="text-slate-400 block">Training Track</span><strong>{viewing.trainingTrack || '—'}</strong></div>
              <div><span className="text-slate-400 block">College</span><strong>{viewing.collegeName || '—'}</strong></div>
              <div><span className="text-slate-400 block">Qualification</span><strong>{viewing.qualification || '—'}</strong></div>
              <div><span className="text-slate-400 block">Status</span><strong>{viewing.status}</strong></div>
              <div><span className="text-slate-400 block">Registered On</span><strong>{viewing.createdAt ? new Date(viewing.createdAt).toLocaleString() : '—'}</strong></div>
              <div><span className="text-slate-400 block">Verified On</span><strong>{viewing.verifiedAt ? new Date(viewing.verifiedAt).toLocaleString() : '—'}</strong></div>
            </div>
            {viewing.rejectionReason && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                <strong>Rejection Reason:</strong> {viewing.rejectionReason}
              </div>
            )}

            {/* Student Registration Fee & Payment Ledger History */}
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#2E3192]">Fee &amp; Registration Ledger</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${feeStudent?.registrationFeePaid ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                  {feeStudent?.registrationFeePaid ? 'Reg. Fee Paid (One-Time)' : 'Reg. Fee Unpaid'}
                </span>
              </div>
              {feeHistory.length === 0 ? (
                <p className="text-[11px] text-slate-400">No payment ledger entries recorded yet.</p>
              ) : (
                <div className="max-h-40 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100 text-[11px]">
                  {feeHistory.map((h) => (
                    <div key={h._id} className="p-2.5 flex items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-slate-800">{h.courseTitle} · {h.paymentMode}</p>
                        <p className="text-slate-500">
                          Course: ₹{h.courseFee} | Reg: ₹{h.registrationFee} | Prev Reg: ₹{h.previouslyPaidRegistrationFee} | Tx: {h.transactionRef}
                        </p>
                        {h.refundDecision?.decision && (
                          <p className="text-rose-600 font-semibold">
                            Refund Decision: {h.refundDecision.decision} ({h.refundDecision.reason})
                          </p>
                        )}
                      </div>
                      <span className={`px-2 py-0.5 rounded font-bold ${h.status === 'PAID' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                        {h.status} (₹{h.amountPaid})
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Verification Confirmation Modal */}
      {mobileConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#2E3192]">
                Confirm Mobile Status Change
              </h2>
              <button onClick={() => setMobileConfirm(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Student: <strong>{mobileConfirm.profile.fullName}</strong> ({mobileConfirm.profile.phone})
              <br />
              Change mobile verification status to{' '}
              <strong>{mobileConfirm.nextVerified ? 'VERIFIED' : 'PENDING'}</strong>?
            </p>
            <div className="text-xs">
              <label className="block font-semibold mb-1">Remarks (Optional)</label>
              <input
                value={mobileRemarks}
                onChange={(e) => setMobileRemarks(e.target.value)}
                placeholder="e.g. Verified via call"
                className="w-full border border-slate-200 rounded-lg px-3 py-2"
              />
            </div>
            <div className="flex justify-end gap-2 text-xs pt-2">
              <button type="button" onClick={() => setMobileConfirm(null)} className="px-4 py-2 rounded-lg border border-slate-200 font-semibold">
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    const res = await apiRequest(`/admin/otr-profiles/${mobileConfirm.profile._id}/mobile-verify`, {
                      method: 'PATCH',
                      body: JSON.stringify({
                        mobileVerified: mobileConfirm.nextVerified,
                        remarks: mobileRemarks,
                      }),
                    });
                    setMsg(res.message);
                    setMobileConfirm(null);
                    loadProfiles();
                  } catch (err) {
                    setError(err.message);
                    setMobileConfirm(null);
                  }
                }}
                className="px-4 py-2 rounded-lg bg-[#2E3192] hover:bg-[#0071BC] text-white font-bold"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit OTR Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#2E3192]">Edit OTR Profile ({editing.otrNumber})</h2>
              <button onClick={() => setEditing(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Full Name</label>
                <input required value={editForm.fullName} onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })} className="w-full border border-slate-200 rounded-lg px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Mobile</label>
                <input required value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} className="w-full border border-slate-200 rounded-lg px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Email</label>
                <input required type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} className="w-full border border-slate-200 rounded-lg px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Training Track</label>
                <input value={editForm.trainingTrack} onChange={(e) => setEditForm({ ...editForm, trainingTrack: e.target.value })} className="w-full border border-slate-200 rounded-lg px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold mb-1">College Name</label>
                <input value={editForm.collegeName} onChange={(e) => setEditForm({ ...editForm, collegeName: e.target.value })} className="w-full border border-slate-200 rounded-lg px-3 py-2" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 rounded-lg border border-slate-200 font-semibold">Cancel</button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#2E3192] text-white font-semibold hover:bg-[#0071BC]">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {reminderModal.open && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 text-center space-y-4">
            <div className={`w-12 h-12 rounded-full mx-auto flex items-center justify-center text-lg font-bold ${
              reminderModal.type === 'success' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
            }`}>
              {reminderModal.type === 'success' ? '✓' : '!'}
            </div>
            <h3 className="text-base font-bold text-slate-900">
              {reminderModal.type === 'success' ? 'Reminder Sent' : 'Notice'}
            </h3>
            <p className="text-xs text-slate-600">{reminderModal.message}</p>
            <button
              type="button"
              onClick={() => setReminderModal({ open: false, type: 'success', message: '' })}
              className="w-full rounded-xl bg-[#2E3192] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#23267a] cursor-pointer"
            >
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
