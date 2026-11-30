'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, AlertCircle, Users } from 'lucide-react';
import { apiRequest } from '../../../lib/api';

export default function TrainerStudentsPage() {
  const [batches, setBatches] = useState([]);
  const [selectedBatch, setSelectedBatch] = useState('');
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchBatches = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/trainer/batches');
      const list = res.batches || [];
      setBatches(list);
      if (list[0]?._id) {
        setSelectedBatch((prev) => prev || list[0]._id);
      } else {
        setLoading(false);
      }
    } catch (err) {
      setError(err.message || 'Failed to load batches.');
      setLoading(false);
    }
  }, []);

  const fetchStudents = useCallback(async (batchId) => {
    if (!batchId) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest(`/trainer/batches/${batchId}/students`);
      setStudents(res.students || []);
    } catch (err) {
      setError(err.message || 'Failed to load batch students.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBatches();
  }, [fetchBatches]);

  useEffect(() => {
    if (selectedBatch) {
      fetchStudents(selectedBatch);
    }
  }, [selectedBatch, fetchStudents]);

  return (
    <div className="p-6 sm:p-8 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-[#2E3192]">Assigned Batch Students</h1>
        <select
          value={selectedBatch}
          onChange={(e) => setSelectedBatch(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold"
        >
          {batches.map((b) => (
            <option key={b._id} value={b._id}>{b.code} — {b.name}</option>
          ))}
        </select>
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
            onClick={() => (selectedBatch ? fetchStudents(selectedBatch) : fetchBatches())}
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
      ) : students.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-10 text-center space-y-2">
          <Users className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-700">No students enrolled in this batch</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="p-3.5">OTR ID</th>
                  <th className="p-3.5">Student Name</th>
                  <th className="p-3.5">Email</th>
                  <th className="p-3.5">Phone</th>
                  <th className="p-3.5">Status</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s, idx) => (
                  <tr key={s.student?._id || idx} className="border-b border-slate-100">
                    <td className="p-3.5 font-mono font-bold text-[#2E3192]">
                      {s.otrProfile?.otrNumber || '—'}
                    </td>
                    <td className="p-3.5 font-semibold">{s.student?.name || '—'}</td>
                    <td className="p-3.5">{s.student?.email || '—'}</td>
                    <td className="p-3.5">{s.student?.phone || '—'}</td>
                    <td className="p-3.5 font-bold">{s.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:hidden divide-y divide-slate-200">
            {students.map((s, idx) => (
              <div key={s.student?._id || idx} className="p-4 space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-[#2E3192]">
                    {s.otrProfile?.otrNumber || '—'}
                  </span>
                  <span className="font-bold text-slate-700">{s.status}</span>
                </div>
                <p className="text-sm font-bold text-slate-900">{s.student?.name || '—'}</p>
                <p className="text-slate-600">{s.student?.email || '—'}</p>
                <p className="text-slate-500">{s.student?.phone || '—'}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
