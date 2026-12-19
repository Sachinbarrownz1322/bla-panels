'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, AlertCircle, ClipboardCheck } from 'lucide-react';
import { apiRequest } from '../../../lib/api';

export default function TrainerAttendancePage() {
  const [batches, setBatches] = useState([]);
  const [selectedBatch, setSelectedBatch] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [sessionKey, setSessionKey] = useState('MORNING');
  const [students, setStudents] = useState([]);
  const [statuses, setStatuses] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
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
        setSelectedBatch('');
        setStudents([]);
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
    setStudents([]);
    setStatuses({});
    try {
      const res = await apiRequest(`/trainer/batches/${batchId}/students`);
      const list = (res.students || []).filter((entry) => entry.student?._id);
      setStudents(list);
      const init = {};
      for (const s of list) {
        if (s.student?._id) init[s.student._id] = 'PRESENT';
      }
      setStatuses(init);
    } catch (err) {
      setError(err.message || 'Failed to load students.');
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving || students.length === 0) return;
    setMsg('');
    setError('');
    setSaving(true);
    try {
      const records = Object.entries(statuses).map(([studentId, status]) => ({
        studentId,
        status,
      }));
      const res = await apiRequest('/attendance', {
        method: 'POST',
        body: JSON.stringify({ batchId: selectedBatch, date, sessionKey, records }),
      });
      setMsg(res.message || 'Attendance saved successfully.');
    } catch (err) {
      setError(err.message || 'Failed to save attendance.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 sm:p-8 space-y-5">
      <h1 className="text-xl font-bold text-[#2E3192]">Mark Batch Attendance</h1>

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

      {msg && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs">{msg}</div>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <select value={selectedBatch} disabled={loading || saving || batches.length === 0} onChange={(e) => setSelectedBatch(e.target.value)} className="px-3 py-2 rounded-lg border border-slate-200">
            {batches.length === 0 && <option value="">{loading ? 'Loading batches...' : 'No batches available'}</option>}
            {batches.map((b) => <option key={b._id} value={b._id}>{b.code} — {b.name}</option>)}
          </select>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="px-3 py-2 rounded-lg border border-slate-200" />
          <select value={sessionKey} onChange={(e) => setSessionKey(e.target.value)} className="px-3 py-2 rounded-lg border border-slate-200">
            <option value="MORNING">MORNING</option>
            <option value="AFTERNOON">AFTERNOON</option>
            <option value="EVENING">EVENING</option>
            <option value="DEFAULT">DEFAULT</option>
          </select>
        </div>

        {loading ? (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-3" aria-busy="true">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 rounded-lg bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : error && students.length === 0 ? null : students.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-10 text-center space-y-2">
            <ClipboardCheck className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-700">{selectedBatch ? 'No students enrolled in this batch' : 'No assigned batches'}</p>
            <p className="text-xs text-slate-500">{selectedBatch ? 'Ask an admin to enroll students in this batch using their OTR numbers.' : 'Ask an admin to assign you to a batch before marking attendance.'}</p>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="p-3.5">OTR ID</th>
                    <th className="p-3.5">Student Name</th>
                    <th className="p-3.5">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((s) => {
                    const id = s.student?._id;
                    if (!id) return null;
                    return (
                      <tr key={id} className="border-b border-slate-100">
                        <td className="p-3.5 font-mono font-bold text-[#2E3192]">{s.otrProfile?.otrNumber || '—'}</td>
                        <td className="p-3.5 font-semibold">{s.student?.name}</td>
                        <td className="p-3.5">
                          <select
                            value={statuses[id] || 'PRESENT'}
                            onChange={(e) => setStatuses((prev) => ({ ...prev, [id]: e.target.value }))}
                            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold"
                          >
                            <option value="PRESENT">PRESENT</option>
                            <option value="ABSENT">ABSENT</option>
                            <option value="LATE">LATE</option>
                            <option value="EXCUSED">EXCUSED</option>
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="md:hidden divide-y divide-slate-200">
              {students.map((s) => {
                const id = s.student?._id;
                if (!id) return null;
                return (
                  <div key={id} className="p-4 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="font-mono font-bold text-[#2E3192]">{s.otrProfile?.otrNumber || '—'}</p>
                      <p className="text-sm font-bold text-slate-900">{s.student?.name}</p>
                    </div>
                    <select
                      value={statuses[id] || 'PRESENT'}
                      onChange={(e) => setStatuses((prev) => ({ ...prev, [id]: e.target.value }))}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold"
                    >
                      <option value="PRESENT">PRESENT</option>
                      <option value="ABSENT">ABSENT</option>
                      <option value="LATE">LATE</option>
                      <option value="EXCUSED">EXCUSED</option>
                    </select>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={saving || loading || students.length === 0}
          className="px-6 py-2.5 rounded-xl bg-[#2E3192] hover:bg-[#0071BC] disabled:opacity-60 text-white text-xs font-bold transition-colors cursor-pointer"
        >
          {saving ? 'Saving...' : 'Save Attendance'}
        </button>
      </form>
    </div>
  );
}
