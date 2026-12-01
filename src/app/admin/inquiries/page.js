'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  MessageSquare,
  Search,
  Download,
  RefreshCw,
  Phone,
  Mail,
  Eye,
  Trash2,
  X,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  UserCheck,
  Clock,
  ExternalLink,
} from 'lucide-react';
import { apiRequest } from '../../../lib/api';

const STATUS_META = {
  NEW: { label: 'New', badge: 'bg-sky-50 text-[#0071BC] border-sky-200' },
  IN_PROGRESS: { label: 'In Progress', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
  CONVERTED: { label: 'Converted', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  RESOLVED: { label: 'Resolved', badge: 'bg-indigo-50 text-[#2E3192] border-indigo-200' },
  SPAM: { label: 'Spam', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
};

const SOURCE_META = {
  CONTACT_FORM: { label: 'Contact Us', badge: 'bg-[#EEF6FC] text-[#2E3192] border-blue-200' },
  QUICK_CALLBACK: { label: 'Quick Callback', badge: 'bg-purple-50 text-purple-700 border-purple-200' },
  NEWSLETTER: { label: 'Newsletter', badge: 'bg-slate-100 text-slate-700 border-slate-200' },
};

function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function escapeCsvCell(val) {
  const s = String(val ?? '').replace(/\r?\n/g, ' ');
  return `"${s.replace(/"/g, '""')}"`;
}

export default function AdminInquiriesPage() {
  const [inquiries, setInquiries] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    NEW: 0,
    IN_PROGRESS: 0,
    CONVERTED: 0,
    RESOLVED: 0,
    SPAM: 0,
    CONTACT_FORM: 0,
    QUICK_CALLBACK: 0,
    NEWSLETTER: 0,
  });
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [updatingId, setUpdatingId] = useState('');
  const [deletingId, setDeletingId] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  // Detail / Follow-up modal state
  const [selected, setSelected] = useState(null);
  const [modalForm, setModalForm] = useState({
    status: 'NEW',
    assignedTo: '',
    adminNotes: '',
  });
  const [savingModal, setSavingModal] = useState(false);

  const fetchInquiries = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/inquiries');
      setInquiries(res.inquiries || []);
      if (res.summary) setSummary(res.summary);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to load inquiries.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInquiries();
    apiRequest('/admin/users')
      .then((res) => {
        const staff = (res.users || []).filter((u) =>
          ['SUPER_ADMIN', 'ADMIN', 'TRAINER'].includes(u.roleName) && u.isActive !== false
        );
        setStaffList(staff);
      })
      .catch(() => {});
  }, [fetchInquiries]);

  const filteredInquiries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inquiries.filter((item) => {
      if (sourceFilter !== 'ALL' && item.source !== sourceFilter) return false;
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        String(item.name || '').toLowerCase().includes(q) ||
        String(item.email || '').toLowerCase().includes(q) ||
        String(item.phone || '').toLowerCase().includes(q) ||
        String(item.course || '').toLowerCase().includes(q) ||
        String(item.subject || '').toLowerCase().includes(q) ||
        String(item.message || '').toLowerCase().includes(q)
      );
    });
  }, [inquiries, sourceFilter, statusFilter, search]);

  const handleQuickStatusChange = async (id, nextStatus) => {
    setFeedback({ type: '', message: '' });
    setUpdatingId(id);
    try {
      const res = await apiRequest(`/inquiries/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setFeedback({ type: 'success', message: res.message || 'Inquiry status updated.' });
      await fetchInquiries();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Could not update status.' });
    } finally {
      setUpdatingId('');
    }
  };

  const openModal = (item) => {
    setSelected(item);
    setModalForm({
      status: item.status || 'NEW',
      assignedTo: item.assignedTo?._id || '',
      adminNotes: item.adminNotes || '',
    });
  };

  const handleSaveModal = async (e) => {
    e.preventDefault();
    if (!selected || savingModal) return;
    setFeedback({ type: '', message: '' });
    setSavingModal(true);
    try {
      const res = await apiRequest(`/inquiries/${selected._id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: modalForm.status,
          assignedTo: modalForm.assignedTo || null,
          adminNotes: modalForm.adminNotes,
        }),
      });
      setSelected(res.inquiry || null);
      setFeedback({ type: 'success', message: res.message || 'Follow-up details saved.' });
      await fetchInquiries();
      setSelected(null);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to save changes.' });
    } finally {
      setSavingModal(false);
    }
  };

  const handleDelete = async (item) => {
    const label = item.name || item.email || 'this inquiry';
    if (!window.confirm(`Delete inquiry from "${label}" permanently?`)) return;
    setFeedback({ type: '', message: '' });
    setDeletingId(item._id);
    try {
      const res = await apiRequest(`/inquiries/${item._id}`, { method: 'DELETE' });
      setFeedback({ type: 'success', message: res.message || 'Inquiry deleted.' });
      if (selected?._id === item._id) setSelected(null);
      await fetchInquiries();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to delete inquiry.' });
    } finally {
      setDeletingId('');
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Submitted At',
      'Source',
      'Status',
      'Name',
      'Email',
      'Phone',
      'Course / Subject',
      'Message',
      'Assigned To',
      'Admin Notes',
    ];
    const rows = filteredInquiries.map((item) => [
      formatDateTime(item.createdAt),
      SOURCE_META[item.source]?.label || item.source,
      STATUS_META[item.status]?.label || item.status,
      item.name || '',
      item.email || '',
      item.phone || '',
      item.course || item.subject || '',
      item.message || '',
      item.assignedTo?.name || '',
      item.adminNotes || '',
    ]);
    const csv = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bla-inquiries-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const kpiCards = [
    { label: 'Total Inquiries', value: summary.total, tone: 'bg-slate-100 text-slate-800 border-slate-200' },
    { label: 'New / Unread', value: summary.NEW, tone: 'bg-sky-50 text-[#0071BC] border-sky-200' },
    { label: 'In Progress', value: summary.IN_PROGRESS, tone: 'bg-amber-50 text-amber-700 border-amber-200' },
    { label: 'Converted', value: summary.CONVERTED, tone: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    { label: 'Newsletter', value: summary.NEWSLETTER, tone: 'bg-indigo-50 text-[#2E3192] border-indigo-200' },
  ];

  return (
    <div className="p-6 sm:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0071BC]">
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Admissions &amp; Counselling Desk</span>
          </div>
          <h1 className="text-2xl font-extrabold text-[#2E3192] tracking-tight mt-0.5">
            Inquiries &amp; Lead Management
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage Contact Us form submissions, Homepage callback requests, and Newsletter subscribers.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredInquiries.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 text-xs font-bold text-slate-700 transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#0071BC]" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={fetchInquiries}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2E3192] hover:bg-[#0071BC] disabled:opacity-60 text-white text-xs font-bold transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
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
            {feedback.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </span>
          <button
            type="button"
            onClick={() => setFeedback({ type: '', message: '' })}
            className="p-1 hover:opacity-75 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {kpiCards.map((k) => (
          <div key={k.label} className={`p-4 rounded-2xl border shadow-sm ${k.tone}`}>
            <p className="text-[11px] font-bold uppercase tracking-wider opacity-80">{k.label}</p>
            <p className="text-2xl font-extrabold mt-1">{k.value}</p>
          </div>
        ))}
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Source Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { key: 'ALL', label: `All Sources (${summary.total})` },
              { key: 'CONTACT_FORM', label: `Contact Us (${summary.CONTACT_FORM})` },
              { key: 'QUICK_CALLBACK', label: `Quick Callback (${summary.QUICK_CALLBACK})` },
              { key: 'NEWSLETTER', label: `Newsletter (${summary.NEWSLETTER})` },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSourceFilter(tab.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  sourceFilter === tab.key
                    ? 'bg-[#2E3192] text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search name, email, phone, course..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0071BC]"
            />
          </div>
        </div>

        {/* Status Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">
            Status:
          </span>
          {['ALL', 'NEW', 'IN_PROGRESS', 'CONVERTED', 'RESOLVED', 'SPAM'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#0071BC] text-white'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {st === 'ALL' ? 'All' : STATUS_META[st].label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-4">Student / Contact</th>
                <th className="py-3.5 px-4">Course &amp; Message</th>
                <th className="py-3.5 px-4">Source</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Follow-Up</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading && inquiries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 font-medium">
                    Loading inquiries...
                  </td>
                </tr>
              ) : filteredInquiries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 font-medium">
                    No inquiries found matching your filters.
                  </td>
                </tr>
              ) : (
                filteredInquiries.map((item) => {
                  const statusInfo = STATUS_META[item.status] || STATUS_META.NEW;
                  const sourceInfo = SOURCE_META[item.source] || SOURCE_META.CONTACT_FORM;
                  const waDigits = String(item.phone || '').replace(/\D/g, '');
                  const waPhone = waDigits.length === 10 ? `91${waDigits}` : waDigits;

                  return (
                    <tr key={item._id} className="hover:bg-slate-50/70 transition-colors align-top">
                      <td className="py-3.5 px-4 space-y-1">
                        <p className="font-bold text-slate-900">{item.name || 'Unnamed Lead'}</p>
                        {item.phone && (
                          <div className="flex items-center gap-2 text-[11px] text-slate-600">
                            <a
                              href={`tel:${item.phone}`}
                              className="inline-flex items-center gap-1 hover:text-[#0071BC] font-semibold"
                            >
                              <Phone className="w-3 h-3 text-[#0071BC]" />
                              <span>{item.phone}</span>
                            </a>
                            {waPhone && (
                              <a
                                href={`https://wa.me/${waPhone}`}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded hover:bg-emerald-100"
                              >
                                WhatsApp
                              </a>
                            )}
                          </div>
                        )}
                        {item.email && (
                          <a
                            href={`mailto:${item.email}`}
                            className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-[#2E3192]"
                          >
                            <Mail className="w-3 h-3" />
                            <span>{item.email}</span>
                          </a>
                        )}
                      </td>

                      <td className="py-3.5 px-4 max-w-xs space-y-1">
                        <p className="font-bold text-[#2E3192] flex items-center gap-1">
                          <BookOpen className="w-3.5 h-3.5 text-[#0071BC] shrink-0" />
                          <span className="truncate">{item.course || item.subject || 'General Inquiry'}</span>
                        </p>
                        {item.message && (
                          <p className="text-[11px] text-slate-600 line-clamp-2">{item.message}</p>
                        )}
                        {item.adminNotes && (
                          <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-0.5 line-clamp-1">
                            Note: {item.adminNotes}
                          </p>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full border ${sourceInfo.badge}`}>
                          {sourceInfo.label}
                        </span>
                        <p className="text-[10px] text-slate-400 mt-1">{formatDateTime(item.createdAt)}</p>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <select
                          value={item.status}
                          disabled={updatingId === item._id}
                          onChange={(e) => handleQuickStatusChange(item._id, e.target.value)}
                          className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border cursor-pointer focus:outline-none ${statusInfo.badge}`}
                        >
                          {Object.entries(STATUS_META).map(([k, v]) => (
                            <option key={k} value={k}>
                              {v.label}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="py-3.5 px-4 text-[11px] text-slate-600 whitespace-nowrap">
                        {item.assignedTo ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                            <UserCheck className="w-3.5 h-3.5 text-[#0071BC]" />
                            {item.assignedTo.name}
                          </span>
                        ) : (
                          <span className="text-slate-400">Unassigned</span>
                        )}
                        {item.followedUpAt && (
                          <p className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                            <Clock className="w-3 h-3" />
                            {formatDateTime(item.followedUpAt)}
                          </p>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openModal(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EEF6FC] hover:bg-[#0071BC] text-[#0071BC] hover:text-white text-[11px] font-bold transition cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View / Note</span>
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === item._id}
                            onClick={() => handleDelete(item)}
                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white disabled:opacity-50 transition cursor-pointer"
                            title="Delete Inquiry"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View & Follow-Up Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-[#2E3192] to-[#0071BC] text-white flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-wider font-bold text-sky-200">
                  {SOURCE_META[selected.source]?.label || selected.source} · {formatDateTime(selected.createdAt)}
                </p>
                <h2 className="text-lg font-extrabold">{selected.name || selected.email}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="p-6 space-y-4 text-xs">
              {/* Contact & Course Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Phone</span>
                  <span className="font-bold text-slate-800">{selected.phone || '—'}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Email</span>
                  <span className="font-bold text-slate-800 break-all">{selected.email || '—'}</span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Selected Course / Subject</span>
                  <span className="font-bold text-[#2E3192]">{selected.course || selected.subject || '—'}</span>
                </div>
                {selected.message && (
                  <div className="sm:col-span-2">
                    <span className="text-[10px] font-bold uppercase text-slate-400 block">Student Message</span>
                    <p className="text-slate-700 mt-0.5 whitespace-pre-wrap">{selected.message}</p>
                  </div>
                )}
              </div>

              {/* Quick Contact Links */}
              <div className="flex flex-wrap gap-2">
                {selected.phone && (
                  <>
                    <a
                      href={`tel:${selected.phone}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2E3192] text-white font-bold text-[11px]"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      Call Student
                    </a>
                    <a
                      href={`https://wa.me/${String(selected.phone).replace(/\D/g, '').length === 10 ? `91${String(selected.phone).replace(/\D/g, '')}` : String(selected.phone).replace(/\D/g, '')}?text=${encodeURIComponent(`Hello ${selected.name || ''}, thank you for contacting Barrownz Learning Academy regarding ${selected.course || 'our training programs'}.`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-[11px]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Reply on WhatsApp
                    </a>
                  </>
                )}
                {selected.email && (
                  <a
                    href={`mailto:${selected.email}?subject=${encodeURIComponent(`Regarding your inquiry at Barrownz Learning Academy`)}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0071BC] text-white font-bold text-[11px]"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    Send Email
                  </a>
                )}
              </div>

              {/* Status & Staff Assignment */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Inquiry Status</label>
                  <select
                    value={modalForm.status}
                    onChange={(e) => setModalForm({ ...modalForm, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-[#0071BC]"
                  >
                    {Object.entries(STATUS_META).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Assign Counsellor / Staff</label>
                  <select
                    value={modalForm.assignedTo}
                    onChange={(e) => setModalForm({ ...modalForm, assignedTo: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-[#0071BC]"
                  >
                    <option value="">-- Unassigned --</option>
                    {staffList.map((u) => (
                      <option key={u._id} value={u._id}>
                        {u.name} ({u.roleName})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Counsellor Notes */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Counsellor / Admin Follow-up Notes</label>
                <textarea
                  rows={3}
                  value={modalForm.adminNotes}
                  onChange={(e) => setModalForm({ ...modalForm, adminNotes: e.target.value })}
                  placeholder="Call summary, demo batch date, fee quote, or next follow-up reminder..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:border-[#0071BC] resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingModal}
                  className="px-5 py-2 rounded-xl bg-[#2E3192] hover:bg-[#0071BC] disabled:opacity-60 text-white font-bold cursor-pointer"
                >
                  {savingModal ? 'Saving...' : 'Save Follow-Up'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
