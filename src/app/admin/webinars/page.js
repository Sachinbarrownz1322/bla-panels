'use client';

import React, { useEffect, useState } from 'react';
import { apiRequest } from '../../../lib/api';
import { Calendar, Plus, Trash2, RefreshCw, AlertCircle, CheckCircle2 } from 'lucide-react';

export default function AdminWebinarsPage() {
  const [webinars, setWebinars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    date: '',
    startTime: '',
    endTime: '',
    registrationUrl: '',
    status: 'upcoming',
  });

  const loadWebinars = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/admin/webinars');
      setWebinars(res.webinars || []);
    } catch (err) {
      setError(err.message || 'Failed to load webinars.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWebinars();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    setToast('');
    try {
      await apiRequest('/admin/webinars', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setForm({ title: '', description: '', date: '', startTime: '', endTime: '', registrationUrl: '', status: 'upcoming' });
      setToast('Webinar created successfully.');
      await loadWebinars();
    } catch (err) {
      setError(err.message || 'Failed to create webinar.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleActive = async (w) => {
    setError('');
    try {
      await apiRequest(`/admin/webinars/${w._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !w.isActive }),
      });
      await loadWebinars();
    } catch (err) {
      setError(err.message || 'Failed to update webinar.');
    }
  };

  const handleDelete = async (w) => {
    if (!window.confirm(`Delete webinar "${w.title}"?`)) return;
    setError('');
    try {
      await apiRequest(`/admin/webinars/${w._id}`, { method: 'DELETE' });
      setToast('Webinar deleted.');
      await loadWebinars();
    } catch (err) {
      setError(err.message || 'Failed to delete webinar.');
    }
  };

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#2E3192]">Webinar Management</h1>
          <p className="text-sm text-slate-600">Create, schedule, activate/deactivate, and manage live webinars.</p>
        </div>
        <button type="button" onClick={loadWebinars} className="inline-flex items-center gap-2 rounded-xl border bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" /> {error}
        </div>
      )}
      {toast && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {toast}
        </div>
      )}

      <form onSubmit={handleCreate} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Webinar Title <span className="text-red-500">*</span></label>
          <input required type="text" placeholder="e.g. Full Stack Career Roadmap" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Date <span className="text-red-500">*</span></label>
          <input required type="date" value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Start Time <span className="text-red-500">*</span></label>
          <input required type="time" value={form.startTime} onChange={(e) => setForm((p) => ({ ...p, startTime: e.target.value }))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">End Time</label>
          <input type="time" value={form.endTime} onChange={(e) => setForm((p) => ({ ...p, endTime: e.target.value }))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Registration URL</label>
          <input type="url" placeholder="https://..." value={form.registrationUrl} onChange={(e) => setForm((p) => ({ ...p, registrationUrl: e.target.value }))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
          <select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white">
            <option value="upcoming">Upcoming</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
          <textarea rows={2} placeholder="Brief overview of the webinar..." value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <div className="md:col-span-2 flex justify-end">
          <button type="submit" disabled={busy} className="inline-flex items-center gap-1.5 rounded-xl bg-[#2E3192] hover:bg-[#0071BC] text-white px-5 py-2.5 text-xs font-bold disabled:opacity-50">
            <Plus className="h-4 w-4" /> {busy ? 'Creating...' : 'Create Webinar'}
          </button>
        </div>
      </form>

      {loading ? (
        <p className="text-sm text-slate-500">Loading webinars...</p>
      ) : webinars.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          <Calendar className="mx-auto mb-2 h-8 w-8 text-slate-300" />
          No webinars scheduled yet.
        </div>
      ) : (
        <div className="space-y-3">
          {webinars.map((w) => (
            <div key={w._id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-bold text-slate-900">{w.title}</p>
                <p className="text-xs text-slate-500">
                  {new Date(w.date).toLocaleDateString('en-IN')} • {w.startTime}{w.endTime ? ` – ${w.endTime}` : ''} • {w.status.toUpperCase()}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => handleToggleActive(w)} className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${w.isActive ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-slate-100 text-slate-600'}`}>
                  {w.isActive ? 'Active' : 'Inactive'}
                </button>
                <button type="button" onClick={() => handleDelete(w)} className="rounded-xl border border-red-200 bg-red-50 text-red-700 p-2 hover:bg-red-100">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
