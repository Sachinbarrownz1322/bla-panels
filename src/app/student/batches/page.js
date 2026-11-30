'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, AlertCircle, Layers } from 'lucide-react';
import { apiRequest } from '../../../lib/api';

export default function StudentBatchesPage() {
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchBatches = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/student/batches');
      setBatches(res.batches || []);
    } catch (err) {
      setError(err.message || 'Failed to load batches.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBatches();
  }, [fetchBatches]);

  return (
    <div className="p-6 sm:p-8 space-y-5">
      <h1 className="text-xl font-bold text-[#2E3192]">My Batches &amp; Timetable</h1>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </span>
          <button
            type="button"
            disabled={loading}
            onClick={fetchBatches}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-3" aria-busy="true">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-12 rounded-lg bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : batches.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-10 text-center space-y-2">
          <Layers className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-700">No enrolled batches found</p>
          <p className="text-xs text-slate-500">Your assigned batches and class timings will appear here.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="p-3.5">Batch</th>
                  <th className="p-3.5">Course</th>
                  <th className="p-3.5">Trainer</th>
                  <th className="p-3.5">Days</th>
                  <th className="p-3.5">Timing</th>
                  <th className="p-3.5">Mode</th>
                </tr>
              </thead>
              <tbody>
                {batches.map((b) => (
                  <tr key={b._id} className="border-b border-slate-100">
                    <td className="p-3.5 font-mono font-bold text-[#2E3192]">{b.code}</td>
                    <td className="p-3.5 font-semibold">{b.course?.title}</td>
                    <td className="p-3.5">{b.trainer?.name || '—'}</td>
                    <td className="p-3.5">{b.timing?.days?.join(', ') || '—'}</td>
                    <td className="p-3.5">
                      {b.timing?.startTime ? `${b.timing.startTime} – ${b.timing.endTime}` : '—'}
                    </td>
                    <td className="p-3.5">{b.mode || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden divide-y divide-slate-200">
            {batches.map((b) => (
              <div key={b._id} className="p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-[#2E3192] bg-indigo-50 px-2 py-0.5 rounded">
                    {b.code}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-600">{b.mode || '—'}</span>
                </div>
                <p className="text-sm font-bold text-slate-900">{b.course?.title || 'Course'}</p>
                <div className="grid grid-cols-2 gap-2 pt-1 text-slate-600">
                  <div>
                    <span className="text-slate-400 block">Trainer</span>
                    <span className="font-medium text-slate-800">{b.trainer?.name || '—'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Timing</span>
                    <span className="font-medium text-slate-800">
                      {b.timing?.startTime ? `${b.timing.startTime} – ${b.timing.endTime}` : '—'}
                    </span>
                  </div>
                </div>
                <p className="text-slate-500">Days: {b.timing?.days?.join(', ') || '—'}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
