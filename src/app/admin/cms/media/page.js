'use client';

import { EmptyState, ErrorState } from '../../../../components/shared/StateFeedback';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Upload, RefreshCw, Trash2, Search } from 'lucide-react';
import { apiRequest, resolveCmsMediaUrl } from '../../../../lib/api';
import BrandLoader from '../../../../components/shared/BrandLoader';

export default function CmsMediaLibraryPage() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sizePreset, setSizePreset] = useState('ANY');

  const SIZE_PRESETS = {
    ANY: null,
    HERO: { w: 1920, h: 650, label: 'Hero Banner (1920 × 650 px)' },
    BATCH: { w: 800, h: 500, label: 'Batch Card (800 × 500 px)' },
    TECH: { w: 1376, h: 768, label: 'Tech Stack Card (1376 × 768 px)' },
    PROGRAM: { w: 1280, h: 720, label: 'Program Card (1280 × 720 px)' },
    PLACEMENT: { w: 800, h: 800, label: 'Placement Photo (800 × 800 px)' },
    FACULTY: { w: 600, h: 600, label: 'Faculty Photo (600 × 600 px)' },
    LOGO: { w: 250, h: 120, label: 'Company Logo (250 × 120 px)' },
  };
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const load = async (q = search) => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await apiRequest(`/cms/media?search=${encodeURIComponent(q)}`);
      setItems(res.items || []);
    } catch (err) {
      setLoadError(err.message || 'Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load('');
  }, []);

  const readFileAndSend = async (file, endpoint, method = 'POST') => {
    setError('');
    setMsg('');
    const preset = SIZE_PRESETS[sizePreset];
    if (preset && file.type.startsWith('image/')) {
      const checkOk = await new Promise((resolve) => {
        const img = new window.Image();
        const objUrl = URL.createObjectURL(file);
        img.onload = () => {
          URL.revokeObjectURL(objUrl);
          resolve({ ok: img.naturalWidth === preset.w && img.naturalHeight === preset.h, w: img.naturalWidth, h: img.naturalHeight });
        };
        img.onerror = () => {
          URL.revokeObjectURL(objUrl);
          resolve({ ok: false, w: 0, h: 0 });
        };
        img.src = objUrl;
      });
      if (!checkOk.ok) {
        setError(`Upload blocked: Selected image is ${checkOk.w} × ${checkOk.h} px, but ${preset.label} requires exact ${preset.w} × ${preset.h} px.`);
        return;
      }
    }

    setBusy(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await apiRequest(endpoint, {
          method,
          body: JSON.stringify({
            originalName: file.name,
            mimeType: file.type,
            base64Data: reader.result,
            altText: file.name.replace(/\.[^.]+$/, ''),
          }),
        });
        setMsg(res.message);
        await load(search);
      } catch (err) {
        setError(err.message);
      } finally {
        setBusy(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDelete = async (id) => {
    setError('');
    setMsg('');
    try {
      const res = await apiRequest(`/cms/media/${id}`, { method: 'DELETE' });
      setMsg(res.message);
      load(search);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/admin/cms" className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50">
            <ArrowLeft className="w-4 h-4 text-slate-600" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-[#2E3192]">Centralized Media Library</h1>
            <p className="text-xs text-slate-500">Upload, replace in-place without breaking links, and track asset usage.</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={sizePreset}
            onChange={(e) => setSizePreset(e.target.value)}
            className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
          >
            <option value="ANY">Any Image Size</option>
            <option value="HERO">Hero Banner (1920 × 650)</option>
            <option value="BATCH">Batch Card (800 × 500)</option>
            <option value="TECH">Tech Stack (1376 × 768)</option>
            <option value="PROGRAM">Program Card (1280 × 720)</option>
            <option value="PLACEMENT">Placement Photo (800 × 800)</option>
            <option value="FACULTY">Faculty Photo (600 × 600)</option>
            <option value="LOGO">Company Logo (250 × 120)</option>
          </select>
          <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2E3192] hover:bg-[#0071BC] text-white text-xs font-semibold">
          <Upload className="w-4 h-4" />
          <span>{busy ? 'Uploading...' : 'Upload Media'}</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,application/pdf"
            className="hidden"
            disabled={busy}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) readFileAndSend(f, '/cms/media/upload', 'POST');
            }}
          />
        </label>
        </div>
      </div>

      {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">{error}</div>}
      {msg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs">{msg}</div>}

      <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs max-w-md">
        <Search className="w-4 h-4 text-slate-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && load(search)}
          placeholder="Search uploaded files..."
          className="flex-1 outline-none"
        />
        <button onClick={() => load(search)} className="text-[#0071BC] font-bold">
          Filter
        </button>
      </div>

      {loading ? (
        <div className="py-10 flex justify-center">
          <BrandLoader size="md" label="Loading media library..." />
        </div>
      ) : loadError ? (
        <ErrorState title="Unable to load this list" message={loadError} onRetry={() => load()} />
      ) : items.length === 0 ? (
        <EmptyState title="No media assets to display" description={search.trim() ? 'No uploaded files match this search. Clear the search and select Filter.' : 'Select Upload Media to add a photo, logo or document for use in the CMS.'} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((item) => (
            <div key={item._id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col">
              <div className="aspect-video bg-slate-100 relative">
                {item.mimeType.startsWith('image/') ? (
                  <img
                    src={resolveCmsMediaUrl(item.url)}
                    alt={item.altText || item.originalName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs font-bold text-slate-600">PDF Document</div>
                )}
              </div>
              <div className="p-4 space-y-2 text-xs flex-1 flex flex-col justify-between">
                <div>
                  <p className="font-bold text-slate-900 truncate">{item.originalName}</p>
                  <p className="text-[11px] text-slate-500">
                    {(item.sizeBytes / 1024).toFixed(1)} KB • Used in {item.usedIn?.length || 0} item(s)
                  </p>
                </div>
                <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                  <label className="flex-1 cursor-pointer inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-50 text-[#0071BC] font-semibold hover:bg-sky-100">
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Replace</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif,application/pdf"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) readFileAndSend(f, `/cms/media/${item._id}/replace`, 'PUT');
                      }}
                    />
                  </label>
                  <button
                    onClick={() => handleDelete(item._id)}
                    className="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-700 font-semibold hover:bg-rose-100 inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
