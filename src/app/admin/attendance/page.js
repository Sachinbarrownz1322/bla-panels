'use client';

import React, { useEffect, useState } from 'react';
import { ClipboardCheck, Eye, Download, CheckCircle2, Calendar } from 'lucide-react';
import { apiRequest } from '../../../lib/api';

export default function AdminAttendancePage() {
  const [tab, setTab] = useState('MARK'); // 'MARK' | 'VIEW'
  const [batches, setBatches] = useState([]);
  const [selectedBatch, setSelectedBatch] = useState('');
  const [sessions, setSessions] = useState([]);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  // Mark Attendance state: tick = PRESENT, untick = ABSENT
  const [markDate, setMarkDate] = useState(new Date().toISOString().slice(0, 10));
  const [presentMap, setPresentMap] = useState({});
  const [savedModal, setSavedModal] = useState({ open: false, message: '' });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const loadBatches = () => {
    apiRequest('/batches')
      .then((res) => {
        const list = res.batches || [];
        setBatches(list);
        if (list[0]?._id && !selectedBatch) setSelectedBatch(list[0]._id);
      })
      .catch((err) => setError(err.message));
  };

  useEffect(() => {
    loadBatches();
  }, []);

  const loadSessions = () => {
    if (!selectedBatch) return;
    setError('');
    apiRequest(`/attendance/batch/${selectedBatch}`)
      .then((res) => setSessions(res.sessions || []))
      .catch((err) => {
        setSessions([]);
        setError(err.message);
      });
  };

  useEffect(() => {
    loadSessions();
  }, [selectedBatch]);

  const currentBatch = batches.find((b) => b._id === selectedBatch);
  const batchStudents = (currentBatch?.students || []).map((s) => s.student).filter(Boolean);
  const todayStr = new Date().toISOString().slice(0, 10);
  const endStr = currentBatch?.endDate ? new Date(currentBatch.endDate).toISOString().slice(0, 10) : null;
  const isBatchEnded = currentBatch && (currentBatch.isActive === false || (endStr && todayStr > endStr));

  // Sync checkboxes when batch or markDate changes (pre-fill if already marked for that date)
  useEffect(() => {
    const existing = sessions.find(
      (s) => s.date && new Date(s.date).toISOString().slice(0, 10) === markDate
    );
    const map = {};
    if (existing?.records) {
      existing.records.forEach((r) => {
        const sid = String(r.student?._id || r.student);
        map[sid] = r.status === 'LATE' ? 'LATE' : r.status === 'PRESENT' ? 'PRESENT' : 'ABSENT';
      });
    } else {
      batchStudents.forEach((st) => {
        map[st._id] = false;
      });
    }
    setPresentMap(map);
  }, [selectedBatch, markDate, sessions]);

  const handleMarkSubmit = async (e) => {
    e.preventDefault();
    if (!selectedBatch || batchStudents.length === 0) return;
    setError('');
    setMsg('');
    try {
      const records = batchStudents.map((st) => ({
        studentId: st._id,
        status: presentMap[st._id] === 'LATE' ? 'LATE' : presentMap[st._id] === 'PRESENT' ? 'PRESENT' : 'ABSENT',
      }));
      const res = await apiRequest('/attendance', {
        method: 'POST',
        body: JSON.stringify({
          batchId: selectedBatch,
          date: markDate,
          sessionKey: 'DEFAULT',
          records,
        }),
      });
      setMsg(res.message || 'Attendance submitted successfully');
      setSavedModal({ open: true, message: res.message || 'Attendance saved successfully!' });
      loadSessions();
    } catch (err) {
      setError(err.message);
    }
  };

  const filteredSessions = sessions.filter((s) => {
    const d = s.date ? new Date(s.date).toISOString().slice(0, 10) : '';
    if (fromDate && d < fromDate) return false;
    if (toDate && d > toDate) return false;
    return true;
  });

  // Flatten to student-wise rows for clean single Status column (PRESENT / ABSENT)
  const viewRows = filteredSessions.flatMap((s) =>
    (s.records || []).map((r, idx) => ({
      key: `${s._id}-${idx}`,
      date: s.date,
      studentName: r.student?.name || 'Student',
      studentEmail: r.student?.email || '',
      status: r.status,
    }))
  );

  const exportCsv = () => {
    const header = ['Batch', 'Date', 'Student Name', 'Email', 'Status'];
    const rows = viewRows.map((r) => [
      currentBatch?.code || '',
      r.date ? new Date(r.date).toLocaleDateString() : '',
      r.studentName,
      r.studentEmail,
      r.status,
    ]);
    const csv = [header, ...rows].map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bla-attendance-${currentBatch?.code || 'batch'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const alreadyMarkedForDate = sessions.some(
    (s) => s.date && new Date(s.date).toISOString().slice(0, 10) === markDate
  );

  return (
    <div className="p-6 sm:p-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#2E3192]">Attendance Management</h1>
          <p className="text-xs text-slate-500">Tick students who are Present (unticked = Absent) and click Submit Attendance.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex bg-white p-1 rounded-xl border border-slate-200 text-xs">
            <button
              type="button"
              onClick={() => setTab('MARK')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-bold transition ${
                tab === 'MARK' ? 'bg-[#0071BC] text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <ClipboardCheck className="w-3.5 h-3.5" /> Mark Attendance
            </button>
            <button
              type="button"
              onClick={() => setTab('VIEW')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-bold transition ${
                tab === 'VIEW' ? 'bg-[#2E3192] text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Eye className="w-3.5 h-3.5" /> View Attendance
            </button>
          </div>
          {tab === 'VIEW' && (
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2E3192] hover:bg-[#0071BC] text-white text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          )}
        </div>
      </div>

      {/* Batch & Date Filters */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Select Batch</label>
          <select
            value={selectedBatch}
            onChange={(e) => setSelectedBatch(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white font-semibold"
          >
            {batches.map((b) => (
              <option key={b._id} value={b._id}>
                {b.code} — {b.name}
              </option>
            ))}
          </select>
        </div>
        {tab === 'VIEW' ? (
          <>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">From Date</label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">To Date</label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200"
              />
            </div>
          </>
        ) : (
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Attendance Date (Today or Past)</label>
            <input
              type="date"
              max={todayStr}
              value={markDate}
              onChange={(e) => setMarkDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200"
            />
          </div>
        )}
      </div>

      {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">{error}</div>}
      {msg && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs">{msg}</div>}

      {tab === 'VIEW' ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="p-3.5">Date</th>
                <th className="p-3.5">Student Name</th>
                <th className="p-3.5">Status</th>
              </tr>
            </thead>
            <tbody>
              {viewRows.length === 0 ? (
                <tr>
                  <td colSpan={3} className="p-6 text-center text-slate-500">
                    No attendance records found for this batch / date range.
                  </td>
                </tr>
              ) : (
                viewRows.map((r) => (
                  <tr key={r.key} className="border-b border-slate-100">
                    <td className="p-3.5 font-semibold">{new Date(r.date).toLocaleDateString()}</td>
                    <td className="p-3.5">
                      <div className="font-semibold text-slate-900">{r.studentName}</div>
                      {r.studentEmail && <div className="text-[11px] text-slate-400">{r.studentEmail}</div>}
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          r.status === 'PRESENT'
                            ? 'bg-emerald-50 text-emerald-700'
                            : r.status === 'LATE'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <form onSubmit={handleMarkSubmit} className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4 text-xs">
          {isBatchEnded && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-semibold">
              This batch has ended or is disabled. Attendance cannot be marked.
            </div>
          )}
          {batchStudents.length === 0 ? (
            <p className="text-center text-slate-500 py-6">No students enrolled in this batch yet.</p>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-[#2E3192] flex items-center gap-1.5">
                  <Calendar className="w-4 h-4" /> {batchStudents.length} Student(s) · Tick = Present, Unticked = Absent
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={isBatchEnded}
                    onClick={() => {
                      const all = {};
                      batchStudents.forEach((st) => { all[st._id] = true; });
                      setPresentMap(all);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 font-bold hover:bg-emerald-100 disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Tick All Present
                  </button>
                  <button
                    type="button"
                    disabled={isBatchEnded}
                    onClick={() => setPresentMap({})}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-600 font-bold hover:bg-slate-200 disabled:opacity-50"
                  >
                    Clear All
                  </button>
                </div>
              </div>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                {batchStudents.map((st) => {
                  const stStatus = presentMap[st._id] || 'ABSENT';
                  return (
                    <div
                      key={st._id}
                      className="p-3 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50"
                    >
                      <div>
                        <p className="font-bold text-slate-900">{st.name}</p>
                        <p className="text-[11px] text-slate-500">{st.email}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {[
                          { code: 'P', val: 'PRESENT', active: 'bg-emerald-600 text-white border-emerald-600', idle: 'bg-white text-emerald-700 border-emerald-200 hover:bg-emerald-50' },
                          { code: 'A', val: 'ABSENT', active: 'bg-rose-600 text-white border-rose-600', idle: 'bg-white text-rose-700 border-rose-200 hover:bg-rose-50' },
                          { code: 'L', val: 'LATE', active: 'bg-amber-500 text-white border-amber-500', idle: 'bg-white text-amber-700 border-amber-200 hover:bg-amber-50' },
                        ].map((opt) => (
                          <button
                            key={opt.code}
                            type="button"
                            disabled={isBatchEnded}
                            onClick={() => setPresentMap((prev) => ({ ...prev, [st._id]: opt.val }))}
                            className={`w-8 h-8 rounded-lg border text-xs font-extrabold transition cursor-pointer disabled:opacity-50 ${
                              stStatus === opt.val ? opt.active : opt.idle
                            }`}
                            title={opt.val}
                          >
                            {opt.code}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isBatchEnded}
                  className="px-6 py-2.5 rounded-xl bg-[#2E3192] hover:bg-[#0071BC] text-white font-bold disabled:opacity-50"
                >
                  {alreadyMarkedForDate ? 'Update Attendance' : 'Submit Attendance'}
                </button>
              </div>
            </>
          )}
        </form>
      )}
      {savedModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-2xl space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-lg font-bold text-emerald-600">
              ✓
            </div>
            <h3 className="text-base font-bold text-slate-900">Attendance Saved!</h3>
            <p className="text-xs text-slate-600">{savedModal.message}</p>
            <button
              type="button"
              onClick={() => setSavedModal({ open: false, message: '' })}
              className="w-full rounded-xl bg-[#2E3192] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#23267a] cursor-pointer"
            >
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
