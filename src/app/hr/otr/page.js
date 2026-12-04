'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Search, PhoneCall, CheckCircle2, XCircle, AlertCircle } from 'lucide-react';
import { apiRequest } from '../../../lib/api';

export default function HrOtrPage() {
  const [profiles, setProfiles] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState({ type: '', text: '' });

  const loadProfiles = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/otr/profiles');
      setProfiles(res?.profiles || []);
    } catch (err) {
      setToast({ type: 'error', text: err?.message || 'Failed to load OTR profiles.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfiles();
  }, [loadProfiles]);

  const handleVerifyMobile = async (id) => {
    try {
      await apiRequest(`/otr/${id}/verify-mobile`, { method: 'PATCH' });
      setToast({ type: 'success', text: 'Mobile number verified.' });
      await loadProfiles();
    } catch (err) {
      setToast({ type: 'error', text: err?.message || 'Failed to verify mobile.' });
    }
  };

  const handleStatusUpdate = async (id, status) => {
    try {
      await apiRequest(`/otr/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setToast({ type: 'success', text: `OTR updated to ${status}.` });
      await loadProfiles();
    } catch (err) {
      setToast({ type: 'error', text: err?.message || 'Failed to update OTR status.' });
    }
  };

  const filtered = profiles.filter((p) => {
    const q = search.trim().toLowerCase();
    const matchSearch = !q || p.otrNumber?.toLowerCase().includes(q) || p.fullName?.toLowerCase().includes(q) || p.email?.toLowerCase().includes(q);
    const matchStatus = !statusFilter || p.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const stats = {
    total: profiles.length,
    pending: profiles.filter((p) => p.status === 'SUBMITTED' || p.status === 'PENDING').length,
    approved: profiles.filter((p) => p.status === 'APPROVED').length,
    mobilePending: profiles.filter((p) => !p.mobileVerified).length,
  };

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">HR OTR &amp; Admission Management</h1>
          <p className="text-sm text-slate-600">Review OTR applications, verify student mobile numbers, and approve admissions.</p>
        </div>
        <button type="button" onClick={loadProfiles} className="inline-flex items-center gap-2 rounded-lg border bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </div>

      {toast.text && (
        <div className={`rounded-xl border p-3 text-sm ${toast.type === 'error' ? 'border-red-200 bg-red-50 text-red-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>
          {toast.text}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="rounded-xl border bg-white p-4"><p className="text-xs text-slate-500">Total OTRs</p><p className="mt-1 text-2xl font-bold">{stats.total}</p></div>
        <div className="rounded-xl border bg-white p-4"><p className="text-xs text-slate-500">Pending Review</p><p className="mt-1 text-2xl font-bold text-amber-600">{stats.pending}</p></div>
        <div className="rounded-xl border bg-white p-4"><p className="text-xs text-slate-500">Approved</p><p className="mt-1 text-2xl font-bold text-emerald-700">{stats.approved}</p></div>
        <div className="rounded-xl border bg-white p-4"><p className="text-xs text-slate-500">Mobile Pending</p><p className="mt-1 text-2xl font-bold text-[#2E3192]">{stats.mobilePending}</p></div>
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input type="text" placeholder="Search OTR, name, or email..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full rounded-lg border bg-white py-2 pl-9 pr-3 text-sm" />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-lg border bg-white px-3 py-2 text-sm">
          <option value="">All Statuses</option>
          <option value="SUBMITTED">SUBMITTED</option>
          <option value="APPROVED">APPROVED</option>
          <option value="REJECTED">REJECTED</option>
          <option value="CORRECTION_REQUIRED">CORRECTION_REQUIRED</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">OTR / Student</th>
              <th className="px-4 py-3">Contact</th>
              <th className="px-4 py-3">Mobile Status</th>
              <th className="px-4 py-3">OTR Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={5} className="p-6 text-center text-slate-500">Loading OTR profiles...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={5} className="p-6 text-center text-slate-500">No OTR profiles found.</td></tr>
            ) : (
              filtered.map((p) => (
                <tr key={p._id}>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900">{p.fullName}</div>
                    <div className="font-mono text-xs text-slate-500">{p.otrNumber}</div>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    <div>{p.email}</div>
                    <div>{p.phone}</div>
                  </td>
                  <td className="px-4 py-3">
                    {p.mobileVerified ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">Verified</span>
                    ) : (
                      <button type="button" onClick={() => handleVerifyMobile(p._id)} className="inline-flex items-center gap-1 rounded bg-[#2E3192] px-2.5 py-1 text-xs font-semibold text-white">
                        <PhoneCall className="h-3 w-3" /> Verify Mobile
                      </button>
                    )}
                  </td>
                  <td className="px-4 py-3 font-medium">{p.status}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1.5">
                      <button type="button" onClick={() => handleStatusUpdate(p._id, 'APPROVED')} className="rounded bg-emerald-600 px-2 py-1 text-xs font-semibold text-white">Approve</button>
                      <button type="button" onClick={() => handleStatusUpdate(p._id, 'CORRECTION_REQUIRED')} className="rounded bg-amber-600 px-2 py-1 text-xs font-semibold text-white">Correction</button>
                      <button type="button" onClick={() => handleStatusUpdate(p._id, 'REJECTED')} className="rounded bg-red-600 px-2 py-1 text-xs font-semibold text-white">Reject</button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
