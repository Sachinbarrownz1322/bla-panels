'use client';

import { EmptyState, ErrorState } from '../../../../components/shared/StateFeedback';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Briefcase,
  Plus,
  Search,
  Edit3,
  ExternalLink,
  Archive,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { apiRequest, WEBSITE_BASE_URL } from '../../../../lib/api';

const EMPTY_FORM = {
  title: '',
  slug: '',
  department: 'Technical Faculty',
  location: 'Lucknow',
  employmentType: 'Full-Time',
  workplaceMode: 'On-site',
  experienceRange: '1-3 Years',
  shortDescription: '',
  description: '',
  externalApplyUrl: '',
  seoTitle: '',
  seoDescription: '',
  status: 'DRAFT',
  isFeatured: false,
};

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export default function AdminCmsJobsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [toast, setToast] = useState({ type: '', message: '' });

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [departmentFilter, setDepartmentFilter] = useState('ALL');

  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast({ type: '', message: '' }), 4500);
  };

  const loadJobs = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    setError('');
    try {
      const res = await apiRequest('/cms/jobs?limit=200');
      setItems(res?.items || []);
    } catch (err) {
      setLoadError(err.message || 'Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const departments = useMemo(() => {
    const set = new Set(items.map((i) => i.department).filter(Boolean));
    return ['ALL', ...Array.from(set)];
  }, [items]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (departmentFilter !== 'ALL' && item.department !== departmentFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${item.title} ${item.slug} ${item.department} ${item.location}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, statusFilter, departmentFilter, search]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  };

  const openEdit = (item) => {
    setEditingId(item._id);
    setForm({
      title: item.title || '',
      slug: item.slug || '',
      department: item.department || 'General',
      location: item.location || 'Lucknow',
      employmentType: item.employmentType || 'Full-Time',
      workplaceMode: item.workplaceMode || 'On-site',
      experienceRange: item.experienceRange || '0-2 Years',
      shortDescription: item.shortDescription || '',
      description: item.description || '',
      externalApplyUrl: item.externalApplyUrl || '',
      seoTitle: item.seoTitle || '',
      seoDescription: item.seoDescription || '',
      status: item.status || 'DRAFT',
      isFeatured: Boolean(item.isFeatured),
    });
    setShowForm(true);
  };

  const handleSave = async (overrideStatus = null) => {
    if (saving) return;
    if (!form.title.trim()) {
      showToast('error', 'Job title is required.');
      return;
    }
    const finalSlug = slugify(form.slug || form.title);
    if (!finalSlug) {
      showToast('error', 'Valid URL slug is required.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        title: form.title.trim(),
        slug: finalSlug,
        status: overrideStatus || form.status,
      };
      if (editingId) {
        await apiRequest(`/cms/jobs/${editingId}`, { method: 'PATCH', body: JSON.stringify(payload) });
        showToast('success', 'Job updated.');
      } else {
        await apiRequest('/cms/jobs', { method: 'POST', body: JSON.stringify(payload) });
        showToast('success', 'Job created.');
      }
      setShowForm(false);
      await loadJobs();
    } catch (err) {
      showToast('error', err.message || 'Failed to save job.');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusAction = async (item, nextStatus) => {
    if (nextStatus === 'ARCHIVED' && !window.confirm(`Archive "${item.title}"? It will be removed from /careers.`)) {
      return;
    }
    try {
      await apiRequest(`/cms/jobs/${item._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      showToast('success', `Job marked as ${nextStatus}.`);
      await loadJobs();
    } catch (err) {
      showToast('error', err.message || 'Failed to update job status.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link href="/admin/cms" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2E3192] hover:underline mb-1">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Website CMS
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Briefcase className="w-6 h-6 text-[#2E3192]" />
            Careers &amp; Job Openings (CMS)
          </h1>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2E3192] text-white text-xs font-bold hover:bg-[#23257a] cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Create Job
        </button>
      </div>

      {toast.message && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
            toast.type === 'error' ? 'bg-red-50 border-red-200 text-red-700' : 'bg-emerald-50 border-emerald-200 text-emerald-700'
          }`}
        >
          {toast.type === 'error' ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
          {toast.message}
        </div>
      )}

      {showForm ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-lg font-bold text-slate-900">{editingId ? 'Edit Job' : 'Create Job'}</h2>
            <button type="button" onClick={() => setShowForm(false)} className="text-xs font-semibold text-slate-500 cursor-pointer">
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Job Title *</label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => {
                  const title = e.target.value;
                  setForm((p) => ({ ...p, title, slug: editingId ? p.slug : slugify(title) }));
                }}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Slug *</label>
              <input
                type="text"
                value={form.slug}
                onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
              <input
                type="text"
                value={form.department}
                onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Location</label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Employment Type</label>
              <select
                value={form.employmentType}
                onChange={(e) => setForm((p) => ({ ...p, employmentType: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
              >
                <option value="Full-Time">Full-Time</option>
                <option value="Part-Time">Part-Time</option>
                <option value="Internship">Internship</option>
                <option value="Contract">Contract</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Workplace Mode</label>
              <select
                value={form.workplaceMode}
                onChange={(e) => setForm((p) => ({ ...p, workplaceMode: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
              >
                <option value="On-site">On-site</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Remote">Remote</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Experience Range</label>
              <input
                type="text"
                value={form.experienceRange}
                onChange={(e) => setForm((p) => ({ ...p, experienceRange: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
              >
                <option value="DRAFT">DRAFT</option>
                <option value="PUBLISHED">PUBLISHED</option>
                <option value="CLOSED">CLOSED</option>
                <option value="ARCHIVED">ARCHIVED</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Short Description</label>
            <textarea
              rows={2}
              value={form.shortDescription}
              onChange={(e) => setForm((p) => ({ ...p, shortDescription: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Description</label>
            <textarea
              rows={4}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('DRAFT')}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
            >
              Save Draft
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('PUBLISHED')}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#2E3192] text-white text-xs font-bold cursor-pointer"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Publish Job
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search jobs..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
            >
              <option value="ALL">All Statuses</option>
              <option value="DRAFT">Draft</option>
              <option value="PUBLISHED">Published</option>
              <option value="CLOSED">Closed</option>
              <option value="ARCHIVED">Archived</option>
            </select>
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
            >
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d === 'ALL' ? 'All Departments' : d}
                </option>
              ))}
            </select>
          </div>

          {error && <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">{error}</div>}

          {loading ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-500">Loading jobs...</div>
          ) : loadError ? (
            <ErrorState title="Unable to load this list" message={loadError} onRetry={() => loadJobs()} />
          ) : filtered.length === 0 ? (
            <EmptyState title="No jobs to display" description={items.length ? 'No jobs match your filters. Clear your search or choose All statuses and departments.' : 'Select Create Job and publish it when applications are ready to open.'} />
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                  <tr>
                    <th className="px-4 py-3">Job</th>
                    <th className="px-4 py-3">Department</th>
                    <th className="px-4 py-3">Source</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((item) => (
                    <tr key={item._id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">{item.title}</p>
                        <p className="text-[11px] text-slate-500">/careers/{item.slug}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{item.department}</td>
                      <td className="px-4 py-3 text-slate-500">{item.source || 'CMS'}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                          {item.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 font-semibold text-slate-700 cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" /> Edit
                        </button>
                        {item.status === 'PUBLISHED' && (
                          <a
                            href={`${WEBSITE_BASE_URL}/careers/${item.slug}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-blue-200 font-semibold text-[#2E3192]"
                          >
                            <ExternalLink className="w-3 h-3" /> Preview
                          </a>
                        )}
                        {item.status !== 'PUBLISHED' && (
                          <button
                            type="button"
                            onClick={() => handleStatusAction(item, 'PUBLISHED')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
                          >
                            Publish
                          </button>
                        )}
                        {item.status !== 'ARCHIVED' && (
                          <button
                            type="button"
                            onClick={() => handleStatusAction(item, 'ARCHIVED')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-red-200 text-red-600 font-semibold cursor-pointer"
                          >
                            <Archive className="w-3 h-3" /> Archive
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
