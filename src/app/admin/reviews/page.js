'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Star,
  CheckCircle2,
  XCircle,
  Trash2,
  RefreshCw,
  Search,
  MapPin,
  ExternalLink,
  AlertCircle,
  X,
  Pencil,
  Info,
  Clock,
} from 'lucide-react';
import { apiRequest } from '../../../lib/api';

const GOOGLE_MAPS_PLACE_URL =
  'https://www.google.com/maps/place/Barrownz+Learning+Academy/@26.8682572,81.0255006,19z';

const MOD_BADGE = {
  PENDING: { label: 'Pending Approval', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  APPROVED: { label: 'Approved & Live', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  REJECTED: { label: 'Rejected / Hidden', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
};

function formatDate(val) {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    PENDING: 0,
    APPROVED: 0,
    REJECTED: 0,
    mapVisible: 0,
    averageRating: 0,
  });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  // Edit & Approve Modal
  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({
    studentName: '',
    companyOrCollege: '',
    courseName: '',
    rating: 5,
    review: '',
    showOnCampusMap: true,
  });
  const [savingEdit, setSavingEdit] = useState(false);

  const fetchReviews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/cms/reviews/moderation');
      setReviews(res.reviews || []);
      if (res.summary) setSummary(res.summary);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to load reviews.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const filteredReviews = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reviews.filter((item) => {
      if (statusFilter !== 'ALL' && item.moderationStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        String(item.studentName || '').toLowerCase().includes(q) ||
        String(item.courseName || '').toLowerCase().includes(q) ||
        String(item.companyOrCollege || '').toLowerCase().includes(q) ||
        String(item.review || '').toLowerCase().includes(q) ||
        String(item.email || '').toLowerCase().includes(q)
      );
    });
  }, [reviews, statusFilter, search]);

  const handleModerate = async (id, action, extra = {}) => {
    setFeedback({ type: '', message: '' });
    setBusyId(id);
    try {
      const res = await apiRequest(`/cms/reviews/${id}/moderate`, {
        method: 'PATCH',
        body: JSON.stringify({ action, ...extra }),
      });
      setFeedback({ type: 'success', message: res.message || 'Review updated.' });
      await fetchReviews();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Action failed.' });
    } finally {
      setBusyId('');
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete review by "${item.studentName}"?`)) return;
    setFeedback({ type: '', message: '' });
    setBusyId(item._id);
    try {
      const res = await apiRequest(`/cms/reviews/${item._id}`, { method: 'DELETE' });
      setFeedback({ type: 'success', message: res.message || 'Review removed.' });
      await fetchReviews();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Could not delete review.' });
    } finally {
      setBusyId('');
    }
  };

  const openEditModal = (item) => {
    setEditing(item);
    setEditForm({
      studentName: item.studentName || '',
      companyOrCollege: item.companyOrCollege || '',
      courseName: item.courseName || '',
      rating: Number(item.rating || 5),
      review: item.review || '',
      showOnCampusMap: item.showOnCampusMap !== false,
    });
  };

  const handleSaveModal = async (actionType = 'APPROVE') => {
    if (!editing || savingEdit) return;
    setSavingEdit(true);
    setFeedback({ type: '', message: '' });
    try {
      const res = await apiRequest(`/cms/reviews/${editing._id}/moderate`, {
        method: 'PATCH',
        body: JSON.stringify({
          action: actionType,
          studentName: editForm.studentName,
          companyOrCollege: editForm.companyOrCollege,
          courseName: editForm.courseName,
          rating: Number(editForm.rating),
          review: editForm.review,
          showOnCampusMap: editForm.showOnCampusMap,
        }),
      });
      setFeedback({ type: 'success', message: res.message || 'Review updated!' });
      setEditing(null);
      await fetchReviews();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to update review.' });
    } finally {
      setSavingEdit(false);
    }
  };

  const kpis = [
    { label: 'Total Reviews', value: summary.total, cls: 'bg-slate-100 text-slate-800 border-slate-200' },
    { label: 'Pending Approval', value: summary.PENDING, cls: 'bg-amber-50 text-amber-700 border-amber-200' },
    { label: 'Approved & Live', value: summary.APPROVED, cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    { label: 'Map Section Live', value: summary.mapVisible, cls: 'bg-sky-50 text-[#0071BC] border-sky-200' },
    {
      label: 'Live Avg Rating',
      value: summary.APPROVED > 0 ? `${summary.averageRating} ★` : '—',
      cls: 'bg-indigo-50 text-[#2E3192] border-indigo-200',
    },
  ];

  return (
    <div className="p-6 sm:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0071BC]">
            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
            <span>Student Feedback &amp; Reputation</span>
          </div>
          <h1 className="text-2xl font-extrabold text-[#2E3192] tracking-tight mt-0.5">
            Reviews &amp; Ratings Approval
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Only reviews approved here appear live on your Website &amp; Campus Map Showcase.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={GOOGLE_MAPS_PLACE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-[#2E3192] transition"
          >
            <MapPin className="w-3.5 h-3.5 text-[#0071BC]" />
            <span>Open Google Maps Listing</span>
            <ExternalLink className="w-3 h-3" />
          </a>
          <button
            type="button"
            onClick={fetchReviews}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2E3192] hover:bg-[#0071BC] disabled:opacity-60 text-white text-xs font-bold transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Transparency Note regarding Google Maps */}
      <div className="p-4 rounded-2xl bg-[#EEF6FC] border border-blue-200 text-xs text-slate-700 flex items-start gap-3">
        <Info className="w-4 h-4 text-[#0071BC] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-[#2E3192]">How Publishing Works:</strong> Clicking{' '}
          <strong>Approve &amp; Publish</strong> immediately publishes the student&apos;s rating and comment onto the
          BLA Website (Homepage + Contact Us Google Map &amp; Reviews section). Google does not allow external websites
          to push reviews into Google&apos;s public Google Maps database via API, so website visitors also receive a
          one-click <em>&ldquo;Copy Review &amp; Open Google Maps&rdquo;</em> prompt after submitting.
        </p>
      </div>

      {/* Feedback Banner */}
      {feedback.message && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-3 ${
            feedback.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-700'
              : 'bg-emerald-50 border-emerald-200 text-emerald-700'
          }`}
        >
          <span className="flex items-center gap-2">
            {feedback.type === 'error' ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
            <span>{feedback.message}</span>
          </span>
          <button type="button" onClick={() => setFeedback({ type: '', message: '' })} className="p-1 cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {kpis.map((k) => (
          <div key={k.label} className={`p-4 rounded-2xl border shadow-sm ${k.cls}`}>
            <p className="text-[11px] font-bold uppercase tracking-wider opacity-80">{k.label}</p>
            <p className="text-2xl font-extrabold mt-1">{k.value}</p>
          </div>
        ))}
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { key: 'ALL', label: `All (${summary.total})` },
            { key: 'PENDING', label: `Pending (${summary.PENDING})` },
            { key: 'APPROVED', label: `Approved (${summary.APPROVED})` },
            { key: 'REJECTED', label: `Rejected (${summary.REJECTED})` },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                statusFilter === tab.key
                  ? 'bg-[#2E3192] text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search student, course, review..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0071BC]"
          />
        </div>
      </div>

      {/* Reviews List */}
      {loading && reviews.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-400">
          Loading student reviews...
        </div>
      ) : filteredReviews.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-400">
          No reviews found matching your filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredReviews.map((item) => {
            const modInfo = MOD_BADGE[item.moderationStatus] || MOD_BADGE.PENDING;
            const isBusy = busyId === item._id;

            return (
              <div
                key={item._id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-extrabold text-[#2E3192]">{item.studentName}</h3>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${modInfo.cls}`}>
                          {modInfo.label}
                        </span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                          {item.source === 'WEBSITE_REVIEW' ? 'Website Form' : 'Admin CMS'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {item.courseName || 'General Training'}
                        {item.companyOrCollege ? ` · ${item.companyOrCollege}` : ''}
                        {item.email ? ` · ${item.email}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-4 h-4 ${
                            s <= Number(item.rating || 5)
                              ? 'text-amber-400 fill-amber-400'
                              : 'text-slate-200 fill-slate-200'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                    &ldquo;{item.review}&rdquo;
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-2 text-slate-400">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{formatDate(item.reviewDate || item.createdAt)}</span>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleModerate(item._id, 'TOGGLE_MAP')}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-bold cursor-pointer ${
                        item.showOnCampusMap !== false
                          ? 'bg-sky-50 text-[#0071BC] border-sky-200'
                          : 'bg-slate-50 text-slate-400 border-slate-200'
                      }`}
                      title="Toggle visibility in Contact Us Map Reviews"
                    >
                      <MapPin className="w-3 h-3" />
                      <span>{item.showOnCampusMap !== false ? 'Map Section ON' : 'Map Section OFF'}</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {item.moderationStatus !== 'APPROVED' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleModerate(item._id, 'APPROVE')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Approve &amp; Publish</span>
                      </button>
                    )}

                    {item.moderationStatus !== 'REJECTED' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleModerate(item._id, 'REJECT')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 disabled:opacity-50 font-bold cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Hide / Reject</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => openEditModal(item)}
                      className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                      title="Edit & Approve"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDelete(item)}
                      className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white cursor-pointer"
                      title="Delete Review"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit & Approve Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-[#2E3192] to-[#0071BC] text-white flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-sky-200">Review Moderation</p>
                <h2 className="text-base font-extrabold">{editing.studentName}</h2>
              </div>
              <button type="button" onClick={() => setEditing(null)} className="p-1 rounded-lg bg-white/15 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSaveModal('APPROVE');
              }}
              className="p-6 space-y-4 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Student Name</label>
                  <input
                    type="text"
                    required
                    value={editForm.studentName}
                    onChange={(e) => setEditForm({ ...editForm, studentName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:border-[#0071BC]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">College / Company</label>
                  <input
                    type="text"
                    value={editForm.companyOrCollege}
                    onChange={(e) => setEditForm({ ...editForm, companyOrCollege: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:border-[#0071BC]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Course / Program</label>
                  <input
                    type="text"
                    value={editForm.courseName}
                    onChange={(e) => setEditForm({ ...editForm, courseName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:border-[#0071BC]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Star Rating</label>
                  <select
                    value={editForm.rating}
                    onChange={(e) => setEditForm({ ...editForm, rating: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-[#0071BC]"
                  >
                    {[5, 4, 3, 2, 1].map((r) => (
                      <option key={r} value={r}>
                        {r} Star{r > 1 ? 's' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Review Text</label>
                <textarea
                  rows={4}
                  required
                  value={editForm.review}
                  onChange={(e) => setEditForm({ ...editForm, review: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:border-[#0071BC] resize-none"
                />
              </div>

              <label className="flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editForm.showOnCampusMap}
                  onChange={(e) => setEditForm({ ...editForm, showOnCampusMap: e.target.checked })}
                  className="w-4 h-4 accent-[#2E3192]"
                />
                <span>Display in Contact Us Campus Map &amp; Reviews Showcase</span>
              </label>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={savingEdit}
                  onClick={() => handleSaveModal('EDIT')}
                  className="px-4 py-2 rounded-xl bg-[#2E3192] hover:bg-[#0071BC] disabled:opacity-60 text-white font-bold cursor-pointer"
                >
                  Save Changes
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold cursor-pointer"
                >
                  {savingEdit ? 'Saving...' : 'Save & Approve Live'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
