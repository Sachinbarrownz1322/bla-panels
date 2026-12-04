'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Upload, Video, FileText } from 'lucide-react';
import { apiRequest } from '../../../lib/api';

export default function TrainerMaterialsPage() {
  const [items, setItems] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState({ type: '', text: '' });
  const [form, setForm] = useState({ title: '', description: '', batchId: '', module: 'General', type: 'VIDEO', videoUrl: '', status: 'PUBLISHED', file: null, busy: false });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [mRes, bRes] = await Promise.all([apiRequest('/learning-materials'), apiRequest('/batches')]);
      setItems(mRes?.items || []);
      setBatches(bRes?.batches || []);
    } catch (err) {
      setToast({ type: 'error', text: err?.message || 'Failed to load materials.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (form.busy) return;
    const batch = batches.find((b) => String(b._id) === String(form.batchId));
    if (!batch) {
      setToast({ type: 'error', text: 'Please select an assigned batch.' });
      return;
    }
    setForm((p) => ({ ...p, busy: true }));
    setToast({ type: '', text: '' });
    try {
      const fd = new FormData();
      fd.append('title', form.title);
      fd.append('description', form.description);
      fd.append('batchId', batch._id);
      fd.append('courseId', batch.course?._id || batch.course);
      fd.append('module', form.module);
      fd.append('type', form.type);
      fd.append('status', form.status);
      if (form.type === 'VIDEO') fd.append('videoUrl', form.videoUrl);
      else if (form.file) fd.append('file', form.file);

      const base = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
      const r = await fetch(`${base}/learning-materials`, { method: 'POST', credentials: 'include', body: fd });
      const j = await r.json();
      if (!r.ok) throw new Error(j.message || 'Upload failed');
      setToast({ type: 'success', text: 'Learning material saved.' });
      setForm({ title: '', description: '', batchId: '', module: 'General', type: 'VIDEO', videoUrl: '', status: 'PUBLISHED', file: null, busy: false });
      await loadData();
    } catch (err) {
      setToast({ type: 'error', text: err?.message || 'Failed to create material.' });
      setForm((p) => ({ ...p, busy: false }));
    }
  };

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Learning Materials</h1>
          <p className="text-sm text-slate-600">Upload files or add YouTube/Vimeo video lessons for your assigned batches.</p>
        </div>
        <button type="button" onClick={loadData} className="inline-flex items-center gap-2 rounded-lg border bg-white px-3 py-2 text-sm"><RefreshCw className="h-4 w-4" /> Refresh</button>
      </div>

      {toast.text && <div className={`rounded-xl border p-3 text-sm ${toast.type === 'error' ? 'border-red-200 bg-red-50 text-red-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>{toast.text}</div>}

      <form onSubmit={handleCreate} className="grid grid-cols-1 gap-3 rounded-xl border bg-white p-4 md:grid-cols-2">
        <input type="text" required placeholder="Material Title" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} className="rounded border px-3 py-2 text-sm" />
        <select required value={form.batchId} onChange={(e) => setForm((p) => ({ ...p, batchId: e.target.value }))} className="rounded border px-3 py-2 text-sm">
          <option value="">Select Batch</option>
          {batches.map((b) => <option key={b._id} value={b._id}>{b.name || b.code}</option>)}
        </select>
        <input type="text" placeholder="Module" value={form.module} onChange={(e) => setForm((p) => ({ ...p, module: e.target.value }))} className="rounded border px-3 py-2 text-sm" />
        <select value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))} className="rounded border px-3 py-2 text-sm">
          <option value="VIDEO">VIDEO (YouTube / Vimeo)</option>
          <option value="FILE">FILE (PDF / DOC / PPT / ZIP)</option>
        </select>
        {form.type === 'VIDEO' ? (
          <input type="url" required placeholder="https://youtube.com/..." value={form.videoUrl} onChange={(e) => setForm((p) => ({ ...p, videoUrl: e.target.value }))} className="rounded border px-3 py-2 text-sm md:col-span-2" />
        ) : (
          <input type="file" required onChange={(e) => setForm((p) => ({ ...p, file: e.target.files?.[0] || null }))} className="rounded border px-3 py-2 text-sm md:col-span-2" />
        )}
        <textarea placeholder="Description" value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="rounded border px-3 py-2 text-sm md:col-span-2" />
        <div className="flex items-center justify-between md:col-span-2">
          <select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className="rounded border px-3 py-2 text-sm">
            <option value="PUBLISHED">PUBLISHED</option>
            <option value="DRAFT">DRAFT</option>
          </select>
          <button type="submit" disabled={form.busy} className="inline-flex items-center gap-2 rounded-lg bg-[#2E3192] px-4 py-2 text-sm font-semibold text-white">
            <Upload className="h-4 w-4" /> {form.busy ? 'Saving...' : 'Save Material'}
          </button>
        </div>
      </form>

      <div className="rounded-xl border bg-white">
        {loading ? <p className="p-6 text-sm text-slate-500">Loading...</p> : items.length === 0 ? <p className="p-6 text-sm text-slate-500">No materials yet.</p> : (
          <div className="divide-y">
            {items.map((m) => (
              <div key={m._id} className="flex items-center justify-between p-4 text-sm">
                <div className="flex items-center gap-3">
                  {m.type === 'VIDEO' ? <Video className="h-5 w-5 text-[#2E3192]" /> : <FileText className="h-5 w-5 text-emerald-600" />}
                  <div>
                    <div className="font-semibold text-slate-900">{m.title}</div>
                    <div className="text-xs text-slate-500">{m.module} • {m.batch?.name || m.batch?.code} • {m.status}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
