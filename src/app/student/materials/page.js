'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Video, FileText, Download } from 'lucide-react';
import { apiRequest } from '../../../lib/api';

export default function StudentMaterialsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/learning-materials');
      setItems(res?.items || []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Learning Materials</h1>
          <p className="text-sm text-slate-600">Published study files and recorded video lessons for your assigned batch.</p>
        </div>
        <button type="button" onClick={loadData} className="inline-flex items-center gap-2 rounded-lg border bg-white px-3 py-2 text-sm"><RefreshCw className="h-4 w-4" /> Refresh</button>
      </div>

      <div className="rounded-xl border bg-white">
        {loading ? <p className="p-6 text-sm text-slate-500">Loading materials...</p> : items.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">No published learning materials for your batch yet.</p>
        ) : (
          <div className="divide-y">
            {items.map((m) => (
              <div key={m._id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="flex items-center gap-3">
                  {m.type === 'VIDEO' ? <Video className="h-5 w-5 text-[#2E3192]" /> : <FileText className="h-5 w-5 text-emerald-600" />}
                  <div>
                    <div className="font-semibold text-slate-900">{m.title}</div>
                    <div className="text-xs text-slate-500">{m.module} • {m.description || 'No description'}</div>
                  </div>
                </div>
                {m.type === 'VIDEO' && m.videoUrl ? (
                  <a href={m.videoUrl} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-[#2E3192] px-3 py-1.5 text-xs font-semibold text-white">Watch Video</a>
                ) : (
                  <a href={`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'}/learning-materials/${m._id}/download`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white">
                    <Download className="h-3.5 w-3.5" /> Download
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
