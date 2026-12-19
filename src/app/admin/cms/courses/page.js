'use client';

import { EmptyState, ErrorState } from '../../../../components/shared/StateFeedback';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  BookOpen,
  Plus,
  Search,
  Edit3,
  ExternalLink,
  Archive,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Trash2,
  Upload,
} from 'lucide-react';
import { apiRequest, WEBSITE_BASE_URL } from '../../../../lib/api';

const EMPTY_FORM = {
  title: '',
  slug: '',
  shortDescription: '',
  description: '',
  imageUrl: '',
  bannerUrl: '',
  category: 'Web Development',
  durationLabel: '',
  publicPriceLabel: '',
  seoTitle: '',
  seoDescription: '',
  status: 'DRAFT',
  displayOrder: 0,
  isFeatured: false,
  highlights: [''],
  outcomes: [''],
  careerOpportunities: [''],
  syllabus: [{ moduleTitle: '', topicsText: '' }],
  faqs: [{ question: '', answer: '' }],
};

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export default function AdminCmsCoursesPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [toast, setToast] = useState({ type: '', message: '' });

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState('');

  const handleImageUpload = (field, file) => {
    if (!file) return;
    setUploadingField(field);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await apiRequest('/cms/media/upload', {
          method: 'POST',
          body: JSON.stringify({
            originalName: file.name,
            mimeType: file.type,
            base64Data: reader.result,
            altText: form.title || file.name.replace(/\.[^.]+$/, ''),
          }),
        });
        const uploadedUrl = res?.asset?.url || res?.url || '';
        if (!uploadedUrl) throw new Error('Upload succeeded but no URL returned.');
        setForm((p) => ({ ...p, [field]: uploadedUrl }));
        showToast('success', 'Image uploaded.');
      } catch (err) {
        showToast('error', err.message || 'Image upload failed.');
      } finally {
        setUploadingField('');
      }
    };
    reader.readAsDataURL(file);
  };

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast({ type: '', message: '' }), 4500);
  };

  const loadCourses = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    setError('');
    try {
      const res = await apiRequest('/cms/courses?limit=200');
      setItems(res?.items || []);
    } catch (err) {
      setLoadError(err.message || 'Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const categories = useMemo(() => {
    const set = new Set(items.map((i) => i.category).filter(Boolean));
    return ['ALL', ...Array.from(set)];
  }, [items]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (categoryFilter !== 'ALL' && item.category !== categoryFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${item.title} ${item.slug} ${item.category} ${item.shortDescription}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, statusFilter, categoryFilter, search]);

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
      shortDescription: item.shortDescription || '',
      description: item.description || '',
      imageUrl: item.imageUrl || '',
      bannerUrl: item.bannerUrl || '',
      category: item.category || 'Web Development',
      durationLabel: item.durationLabel || '',
      publicPriceLabel: item.publicPriceLabel || '',
      seoTitle: item.seoTitle || '',
      seoDescription: item.seoDescription || '',
      status: item.status || 'DRAFT',
      displayOrder: Number(item.displayOrder || 0),
      isFeatured: Boolean(item.isFeatured),
      highlights: item.highlights?.length ? item.highlights : [''],
      outcomes: item.outcomes?.length ? item.outcomes : [''],
      careerOpportunities: item.careerOpportunities?.length ? item.careerOpportunities : [''],
      syllabus: item.syllabus?.length
        ? item.syllabus.map((m) => ({
            moduleTitle: m.moduleTitle || '',
            topicsText: Array.isArray(m.topics) ? m.topics.join(', ') : '',
          }))
        : [{ moduleTitle: '', topicsText: '' }],
      faqs: item.faqs?.length ? item.faqs : [{ question: '', answer: '' }],
    });
    setShowForm(true);
  };

  const handleSave = async (overrideStatus = null) => {
    if (saving) return;
    if (!form.title.trim()) {
      showToast('error', 'Course title is required.');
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
        title: form.title.trim(),
        slug: finalSlug,
        shortDescription: form.shortDescription.trim(),
        description: form.description.trim(),
        imageUrl: form.imageUrl.trim(),
        bannerUrl: form.bannerUrl.trim(),
        category: form.category.trim() || 'General',
        durationLabel: form.durationLabel.trim(),
        publicPriceLabel: form.publicPriceLabel.trim(),
        seoTitle: form.seoTitle.trim(),
        seoDescription: form.seoDescription.trim(),
        status: overrideStatus || form.status,
        displayOrder: Number(form.displayOrder || 0),
        isFeatured: Boolean(form.isFeatured),
        highlights: form.highlights.map((s) => s.trim()).filter(Boolean),
        outcomes: form.outcomes.map((s) => s.trim()).filter(Boolean),
        careerOpportunities: form.careerOpportunities.map((s) => s.trim()).filter(Boolean),
        syllabus: form.syllabus
          .filter((m) => m.moduleTitle.trim())
          .map((m) => ({
            moduleTitle: m.moduleTitle.trim(),
            topics: m.topicsText
              .split(',')
              .map((t) => t.trim())
              .filter(Boolean),
          })),
        faqs: form.faqs
          .filter((f) => f.question.trim() && f.answer.trim())
          .map((f) => ({ question: f.question.trim(), answer: f.answer.trim() })),
      };

      if (editingId) {
        await apiRequest(`/cms/courses/${editingId}`, { method: 'PATCH', body: JSON.stringify(payload) });
        showToast('success', 'CMS course updated.');
      } else {
        await apiRequest('/cms/courses', { method: 'POST', body: JSON.stringify(payload) });
        showToast('success', 'CMS course created.');
      }
      setShowForm(false);
      await loadCourses();
    } catch (err) {
      showToast('error', err.message || 'Failed to save CMS course.');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusAction = async (item, nextStatus) => {
    if (nextStatus === 'ARCHIVED' && !window.confirm(`Archive "${item.title}"? It will be removed from the public website.`)) {
      return;
    }
    try {
      await apiRequest(`/cms/courses/${item._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      showToast('success', `Course marked as ${nextStatus}.`);
      await loadCourses();
    } catch (err) {
      showToast('error', err.message || 'Failed to update status.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/admin/cms"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2E3192] hover:underline mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Website CMS
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-[#2E3192]" />
            Public Website Courses (CMS)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Controls public website course pages only. Does not modify internal LMS Course records.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2E3192] text-white text-xs font-bold hover:bg-[#23257a] cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Create CMS Course
        </button>
      </div>

      {toast.message && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
            toast.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-700'
              : 'bg-emerald-50 border-emerald-200 text-emerald-700'
          }`}
        >
          {toast.type === 'error' ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
          {toast.message}
        </div>
      )}

      {showForm ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="text-lg font-bold text-slate-900">
              {editingId ? 'Edit CMS Course' : 'Create CMS Course'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Course Title *</label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => {
                  const title = e.target.value;
                  setForm((p) => ({
                    ...p,
                    title,
                    slug: editingId ? p.slug : slugify(title),
                  }));
                }}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                placeholder="e.g. Full Stack MERN Development"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">URL Slug *</label>
              <input
                type="text"
                value={form.slug}
                onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                placeholder="full-stack-mern-development"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <input
                type="text"
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Public Duration</label>
              <input
                type="text"
                value={form.durationLabel}
                onChange={(e) => setForm((p) => ({ ...p, durationLabel: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                placeholder="e.g. 12 Weeks"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Offer / Price Badge</label>
              <input
                type="text"
                value={form.publicPriceLabel}
                onChange={(e) => setForm((p) => ({ ...p, publicPriceLabel: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                placeholder="e.g. 20% OFF or ₹4,999"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Thumbnail Image URL</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={form.imageUrl}
                  onChange={(e) => setForm((p) => ({ ...p, imageUrl: e.target.value }))}
                  className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-sm"
                  placeholder="https://... or upload"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingField === 'imageUrl' ? 'Uploading...' : 'Upload'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={uploadingField === 'imageUrl'}
                    onChange={(e) => handleImageUpload('imageUrl', e.target.files?.[0])}
                  />
                </label>
              </div>
              {form.imageUrl && (
                <img src={form.imageUrl} alt="Thumbnail preview" className="mt-2 h-16 w-28 object-cover rounded-lg border border-slate-200" />
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Banner Image URL</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={form.bannerUrl}
                  onChange={(e) => setForm((p) => ({ ...p, bannerUrl: e.target.value }))}
                  className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-sm"
                  placeholder="https://... or upload"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingField === 'bannerUrl' ? 'Uploading...' : 'Upload'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={uploadingField === 'bannerUrl'}
                    onChange={(e) => handleImageUpload('bannerUrl', e.target.files?.[0])}
                  />
                </label>
              </div>
              {form.bannerUrl && (
                <img src={form.bannerUrl} alt="Banner preview" className="mt-2 h-16 w-28 object-cover rounded-lg border border-slate-200" />
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">SEO Title</label>
              <input
                type="text"
                value={form.seoTitle}
                onChange={(e) => setForm((p) => ({ ...p, seoTitle: e.target.value }))}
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

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">SEO Description</label>
            <textarea
              rows={2}
              value={form.seoDescription}
              onChange={(e) => setForm((p) => ({ ...p, seoDescription: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
            />
          </div>

          {/* Highlights */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">Course Highlights</label>
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, highlights: [...p.highlights, ''] }))}
                className="text-xs font-bold text-[#2E3192] cursor-pointer"
              >
                + Add Highlight
              </button>
            </div>
            {form.highlights.map((h, idx) => (
              <div key={idx} className="flex gap-2">
                <input
                  type="text"
                  value={h}
                  onChange={(e) => {
                    const next = [...form.highlights];
                    next[idx] = e.target.value;
                    setForm((p) => ({ ...p, highlights: next }));
                  }}
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 text-sm"
                />
                <button
                  type="button"
                  onClick={() =>
                    setForm((p) => ({
                      ...p,
                      highlights: p.highlights.filter((_, i) => i !== idx),
                    }))
                  }
                  className="p-2 text-slate-400 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Syllabus */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">Syllabus Modules (comma-separated topics)</label>
              <button
                type="button"
                onClick={() =>
                  setForm((p) => ({
                    ...p,
                    syllabus: [...p.syllabus, { moduleTitle: '', topicsText: '' }],
                  }))
                }
                className="text-xs font-bold text-[#2E3192] cursor-pointer"
              >
                + Add Module
              </button>
            </div>
            {form.syllabus.map((m, idx) => (
              <div key={idx} className="grid grid-cols-1 md:grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Module title"
                  value={m.moduleTitle}
                  onChange={(e) => {
                    const next = [...form.syllabus];
                    next[idx] = { ...next[idx], moduleTitle: e.target.value };
                    setForm((p) => ({ ...p, syllabus: next }));
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm"
                />
                <input
                  type="text"
                  placeholder="Topics (comma-separated)"
                  value={m.topicsText}
                  onChange={(e) => {
                    const next = [...form.syllabus];
                    next[idx] = { ...next[idx], topicsText: e.target.value };
                    setForm((p) => ({ ...p, syllabus: next }));
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm"
                />
              </div>
            ))}
          </div>

          {/* FAQs */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">FAQs</label>
              <button
                type="button"
                onClick={() =>
                  setForm((p) => ({ ...p, faqs: [...p.faqs, { question: '', answer: '' }] }))
                }
                className="text-xs font-bold text-[#2E3192] cursor-pointer"
              >
                + Add FAQ
              </button>
            </div>
            {form.faqs.map((f, idx) => (
              <div key={idx} className="grid grid-cols-1 md:grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Question"
                  value={f.question}
                  onChange={(e) => {
                    const next = [...form.faqs];
                    next[idx] = { ...next[idx], question: e.target.value };
                    setForm((p) => ({ ...p, faqs: next }));
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm"
                />
                <input
                  type="text"
                  placeholder="Answer"
                  value={f.answer}
                  onChange={(e) => {
                    const next = [...form.faqs];
                    next[idx] = { ...next[idx], answer: e.target.value };
                    setForm((p) => ({ ...p, faqs: next }));
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm"
                />
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('DRAFT')}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
            >
              Save Draft
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('PUBLISHED')}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#2E3192] text-white text-xs font-bold hover:bg-[#23257a] cursor-pointer disabled:opacity-50"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Publish Course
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
                placeholder="Search CMS courses..."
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
              <option value="ARCHIVED">Archived</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c === 'ALL' ? 'All Categories' : c}
                </option>
              ))}
            </select>
          </div>

          {error && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
              {error}
            </div>
          )}

          {loading ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-500">
              Loading CMS courses...
            </div>
          ) : loadError ? (
            <ErrorState title="Unable to load this list" message={loadError} onRetry={() => loadCourses()} />
          ) : filtered.length === 0 ? (
            <EmptyState title="No CMS courses to display" description={items.length ? 'No courses match your filters. Clear your search or choose All categories and statuses.' : 'Select Create CMS Course, add the course details and publish it to list it on the website.'} />
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                  <tr>
                    <th className="px-4 py-3">Course</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Duration</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Updated</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((item) => (
                    <tr key={item._id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">{item.title}</p>
                        <p className="text-[11px] text-slate-500">/{item.slug}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{item.category || '-'}</td>
                      <td className="px-4 py-3 text-slate-700">{item.durationLabel || '-'}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            item.status === 'PUBLISHED'
                              ? 'bg-emerald-50 text-emerald-700'
                              : item.status === 'ARCHIVED'
                              ? 'bg-slate-100 text-slate-600'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {item.updatedAt ? new Date(item.updatedAt).toLocaleDateString() : '-'}
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                          Edit
                        </button>
                        {item.status === 'PUBLISHED' && (
                          <a
                            href={`${WEBSITE_BASE_URL}/courses/${item.slug}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-blue-200 font-semibold text-[#2E3192] hover:bg-blue-50"
                          >
                            <ExternalLink className="w-3 h-3" />
                            Preview
                          </a>
                        )}
                        {item.status !== 'PUBLISHED' && (
                          <button
                            type="button"
                            onClick={() => handleStatusAction(item, 'PUBLISHED')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 cursor-pointer"
                          >
                            Publish
                          </button>
                        )}
                        {item.status !== 'ARCHIVED' && (
                          <button
                            type="button"
                            onClick={() => handleStatusAction(item, 'ARCHIVED')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-red-200 text-red-600 font-semibold hover:bg-red-50 cursor-pointer"
                          >
                            <Archive className="w-3 h-3" />
                            Archive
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
