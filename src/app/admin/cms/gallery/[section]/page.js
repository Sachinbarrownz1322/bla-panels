'use client';

import { EmptyState, ErrorState } from '../../../../../components/shared/StateFeedback';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  Plus,
  Search,
  Edit3,
  Archive,
  Upload,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { apiRequest } from '../../../../../lib/api';

const SECTION_LABELS = {
  CAMPUS_LABS: 'Campus & Practical Labs (/gallery)',
  SEMINARS_EVENTS: 'Seminars & Corporate Events (/gallery/seminars-events)',
  PROJECTS_AWARDS: 'Student Projects & Awards (/gallery/projects-awards)',
};

export default function AdminCmsGallerySectionPage() {
  const params = useParams();
  const section = String(params?.section || 'CAMPUS_LABS').toUpperCase();

  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [toast, setToast] = useState({ type: '', message: '' });

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  const [showItemForm, setShowItemForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '',
    categoryName: '',
    location: '',
    description: '',
    imageUrl: '',
    displayOrder: 1,
    status: 'DRAFT',
  });

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast({ type: '', message: '' }), 4000);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [catRes, itemRes] = await Promise.all([
        apiRequest('/cms/gallery-categories?limit=200'),
        apiRequest('/cms/gallery?limit=500'),
      ]);
      setCategories((catRes?.items || []).filter((c) => (c.section || 'CAMPUS_LABS') === section));
      setItems((itemRes?.items || []).filter((i) => (i.section || 'CAMPUS_LABS') === section));
    } catch (err) {
      setLoadError(err.message || 'Please try again.');
    } finally {
      setLoading(false);
    }
  }, [section]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (categoryFilter !== 'ALL' && item.categoryName !== categoryFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${item.title} ${item.categoryName} ${item.location} ${item.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, statusFilter, categoryFilter, search]);

  const handleImageUpload = (file) => {
    if (!file) return;
    setUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await apiRequest('/cms/media/upload', {
          method: 'POST',
          body: JSON.stringify({
            originalName: file.name,
            mimeType: file.type,
            base64Data: reader.result,
            altText: form.title || file.name,
          }),
        });
        const url = res?.asset?.url || res?.url || '';
        if (!url) throw new Error('No URL returned');
        setForm((p) => ({ ...p, imageUrl: url }));
        showToast('success', 'Image uploaded.');
      } catch (err) {
        showToast('error', err.message || 'Upload failed.');
      } finally {
        setUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveItem = async (overrideStatus = null) => {
    if (saving) return;
    if (!form.title.trim()) {
      showToast('error', 'Title is required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        section,
        title: form.title.trim(),
        displayOrder: Number(form.displayOrder || 1),
        status: overrideStatus || form.status,
      };
      if (editingId) {
        await apiRequest(`/cms/gallery/${editingId}`, { method: 'PATCH', body: JSON.stringify(payload) });
        showToast('success', 'Gallery item updated.');
      } else {
        await apiRequest('/cms/gallery', { method: 'POST', body: JSON.stringify(payload) });
        showToast('success', 'Gallery item created.');
      }
      setShowItemForm(false);
      await loadData();
    } catch (err) {
      showToast('error', err.message || 'Failed to save item.');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (item, nextStatus) => {
    if (nextStatus === 'ARCHIVED' && !window.confirm(`Archive "${item.title}"?`)) return;
    try {
      await apiRequest(`/cms/gallery/${item._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      showToast('success', `Marked as ${nextStatus}.`);
      await loadData();
    } catch (err) {
      showToast('error', err.message || 'Failed to update status.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link href="/admin/cms/gallery" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2E3192] hover:underline mb-1">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Gallery Hub
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">{SECTION_LABELS[section] || section}</h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingId(null);
            setForm({
              title: '',
              categoryName: categories[0]?.name || '',
              location: '',
              description: '',
              imageUrl: '',
              displayOrder: items.length + 1,
              status: 'DRAFT',
            });
            setShowItemForm(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2E3192] text-white text-xs font-bold cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add Gallery Item
        </button>
      </div>

      {toast.message && (
        <div className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${toast.type === 'error' ? 'bg-red-50 border-red-200 text-red-700' : 'bg-emerald-50 border-emerald-200 text-emerald-700'}`}>
          {toast.type === 'error' ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
          {toast.message}
        </div>
      )}

      {showItemForm ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex justify-between border-b border-slate-100 pb-3">
            <h2 className="text-lg font-bold text-slate-900">{editingId ? 'Edit Gallery Item' : 'Add Gallery Item'}</h2>
            <button type="button" onClick={() => setShowItemForm(false)} className="text-xs font-semibold text-slate-500 cursor-pointer">
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Title *</label>
              <input type="text" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <input type="text" value={form.categoryName} onChange={(e) => setForm((p) => ({ ...p, categoryName: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm" placeholder="e.g. Classroom Labs" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Location / Venue</label>
              <input type="text" value={form.location} onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Display Order</label>
              <input type="number" value={form.displayOrder} onChange={(e) => setForm((p) => ({ ...p, displayOrder: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Image URL</label>
              <div className="flex gap-2">
                <input type="text" value={form.imageUrl} onChange={(e) => setForm((p) => ({ ...p, imageUrl: e.target.value }))} className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-sm" />
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  {uploading ? 'Uploading...' : 'Upload'}
                  <input type="file" accept="image/*" className="hidden" disabled={uploading} onChange={(e) => handleImageUpload(e.target.files?.[0])} />
                </label>
              </div>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
              <textarea rows={3} value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm" />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button type="button" disabled={saving} onClick={() => handleSaveItem('DRAFT')} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold cursor-pointer">
              Save Draft
            </button>
            <button type="button" disabled={saving} onClick={() => handleSaveItem('PUBLISHED')} className="px-5 py-2 rounded-xl bg-[#2E3192] text-white text-xs font-bold cursor-pointer">
              Publish
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search items..." className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs" />
            </div>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold">
              <option value="ALL">All Statuses</option>
              <option value="PUBLISHED">Published</option>
              <option value="DRAFT">Draft</option>
              <option value="ARCHIVED">Archived</option>
            </select>
            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold">
              <option value="ALL">All Categories</option>
              {categories.map((c) => (
                <option key={c._id} value={c.name}>{c.name}</option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-500">Loading...</div>
          ) : loadError ? (
            <ErrorState title="Unable to load this list" message={loadError} onRetry={() => loadData()} />
          ) : filtered.length === 0 ? (
            <EmptyState title="No gallery items to display" description={items.length ? 'No photos match your filters. Clear your search or choose All categories and statuses.' : 'Select Add Gallery Item, upload a photo and publish it to show it in this section.'} />
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                  <tr>
                    <th className="px-4 py-3">Item</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Order</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((item) => (
                    <tr key={item._id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3 font-bold text-slate-900">{item.title}</td>
                      <td className="px-4 py-3 text-slate-600">{item.categoryName || '-'}</td>
                      <td className="px-4 py-3 text-slate-600">{item.displayOrder ?? 1}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">{item.status}</span>
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(item._id);
                            setForm({
                              title: item.title || '',
                              categoryName: item.categoryName || '',
                              location: item.location || '',
                              description: item.description || '',
                              imageUrl: item.imageUrl || '',
                              displayOrder: item.displayOrder ?? 1,
                              status: item.status || 'DRAFT',
                            });
                            setShowItemForm(true);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 font-semibold cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" /> Edit
                        </button>
                        {item.status !== 'PUBLISHED' && (
                          <button type="button" onClick={() => handleStatusChange(item, 'PUBLISHED')} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer">
                            Publish
                          </button>
                        )}
                        {item.status !== 'ARCHIVED' && (
                          <button type="button" onClick={() => handleStatusChange(item, 'ARCHIVED')} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-red-200 text-red-600 font-semibold cursor-pointer">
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
