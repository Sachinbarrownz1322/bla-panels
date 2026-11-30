'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, AlertCircle, ClipboardCheck } from 'lucide-react';
import { apiRequest } from '../../../lib/api';

export default function StudentAttendancePage() {
  const [summary, setSummary] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAttendance = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/attendance/me');
      setSummary(res.summary);
      setHistory(res.history || []);
    } catch (err) {
      setError(err.message || 'Failed to load attendance.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  return (
    <div className="p-6 sm:p-8 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <h1 className="text-xl font-bold text-[#2E3192]">My Attendance</h1>
        {summary && (
          <span className="px-4 py-1.5 rounded-full bg-blue-50 text-[#2E3192] font-bold text-xs w-fit">
            Overall: {summary.percentage}% ({summary.presentCount}/{summary.totalSessions})
          </span>
        )}
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </span>
          <button
            type="button"
            disabled={loading}
            onClick={fetchAttendance}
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
      ) : history.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-10 text-center space-y-2">
          <ClipboardCheck className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-700">No attendance records yet</p>
          <p className="text-xs text-slate-500">Your session-wise attendance will appear here once marked.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="p-3.5">Date</th>
                  <th className="p-3.5">Batch</th>
                  <th className="p-3.5">Session</th>
                  <th className="p-3.5">Status</th>
                </tr>
              </thead>
              <tbody>
                {history.map((h) => (
                  <tr key={h._id} className="border-b border-slate-100">
                    <td className="p-3.5">{new Date(h.date).toLocaleDateString('en-IN')}</td>
                    <td className="p-3.5 font-mono">{h.batch?.code || '—'}</td>
                    <td className="p-3.5">{h.sessionKey || '—'}</td>
                    <td className="p-3.5 font-bold">{h.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden divide-y divide-slate-200">
            {history.map((h) => (
              <div key={h._id} className="p-4 flex items-center justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <p className="font-bold text-slate-900">
                    {new Date(h.date).toLocaleDateString('en-IN')}
                  </p>
                  <p className="text-slate-500 font-mono">
                    {h.batch?.code || '—'} {h.sessionKey ? `• ${h.sessionKey}` : ''}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-800 font-bold text-[11px]">
                  {h.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
