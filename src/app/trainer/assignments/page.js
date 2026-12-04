'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Plus } from 'lucide-react';
import { apiRequest } from '../../../lib/api';

export default function TrainerAssignmentsPage() {
  const [items, setItems] = useState([]);
  const [batches, setBatches] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [selectedAssignment, setSelectedAssignment] = useState('');
  const [toast, setToast] = useState({ type: '', text: '' });
  const [form, setForm] = useState({ title: '', instructions: '', batchId: '', dueDate: '', maximumMarks: '100', allowLateSubmission: false, status: 'PUBLISHED', busy: false });

  const loadData = useCallback(async () => {
    try {
      const [aRes, bRes] = await Promise.all([apiRequest('/assignments'), apiRequest('/batches')]);
      setItems(aRes?.items || []);
      setBatches(bRes?.batches || []);
    } catch (err) {
      setToast({ type: 'error', text: err?.message || 'Failed to load assignments.' });
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const loadSubmissions = async (assignmentId) => {
    setSelectedAssignment(assignmentId);
    try {
      const res = await apiRequest(`/assignments/${assignmentId}/submissions`);
      setSubmissions(res?.items || []);
    } catch (err) {
      setToast({ type: 'error', text: err?.message || 'Failed to load submissions.' });
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (form.busy) return;
    const batch = batches.find((b) => String(b._id) === String(form.batchId));
    if (!batch) return;
    setForm((p) => ({ ...p, busy: true }));
    try {
      await apiRequest('/assignments', {
        method: 'POST',
        body: JSON.stringify({
          title: form.title,
          instructions: form.instructions,
          batchId: batch._id,
          courseId: batch.course?._id || batch.course,
          dueDate: form.dueDate,
          maximumMarks: Number(form.maximumMarks),
          allowLateSubmission: form.allowLateSubmission,
          status: form.status,
        }),
      });
      setToast({ type: 'success', text: 'Assignment created.' });
      setForm({ title: '', instructions: '', batchId: '', dueDate: '', maximumMarks: '100', allowLateSubmission: false, status: 'PUBLISHED', busy: false });
      await loadData();
    } catch (err) {
      setToast({ type: 'error', text: err?.message || 'Failed to create assignment.' });
      setForm((p) => ({ ...p, busy: false }));
    }
  };

  const handleEvaluate = async (subId, marksAwarded, trainerFeedback) => {
    try {
      await apiRequest(`/submissions/${subId}/evaluate`, {
        method: 'PATCH',
        body: JSON.stringify({ marksAwarded: Number(marksAwarded), trainerFeedback }),
      });
      setToast({ type: 'success', text: 'Submission evaluated.' });
      if (selectedAssignment) await loadSubmissions(selectedAssignment);
    } catch (err) {
      setToast({ type: 'error', text: err?.message || 'Evaluation failed.' });
    }
  };

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Assignments &amp; Evaluation</h1>
          <p className="text-sm text-slate-600">Create assignments for your batches and evaluate student submissions.</p>
        </div>
        <button type="button" onClick={loadData} className="inline-flex items-center gap-2 rounded-lg border bg-white px-3 py-2 text-sm"><RefreshCw className="h-4 w-4" /> Refresh</button>
      </div>

      {toast.text && <div className={`rounded-xl border p-3 text-sm ${toast.type === 'error' ? 'border-red-200 bg-red-50 text-red-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>{toast.text}</div>}

      <form onSubmit={handleCreate} className="grid grid-cols-1 gap-3 rounded-xl border bg-white p-4 md:grid-cols-2">
        <input type="text" required placeholder="Assignment Title" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} className="rounded border px-3 py-2 text-sm" />
        <select required value={form.batchId} onChange={(e) => setForm((p) => ({ ...p, batchId: e.target.value }))} className="rounded border px-3 py-2 text-sm">
          <option value="">Select Batch</option>
          {batches.map((b) => <option key={b._id} value={b._id}>{b.name || b.code}</option>)}
        </select>
        <input type="date" required value={form.dueDate} onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))} className="rounded border px-3 py-2 text-sm" />
        <input type="number" required min="1" placeholder="Max Marks" value={form.maximumMarks} onChange={(e) => setForm((p) => ({ ...p, maximumMarks: e.target.value }))} className="rounded border px-3 py-2 text-sm" />
        <textarea placeholder="Instructions" value={form.instructions} onChange={(e) => setForm((p) => ({ ...p, instructions: e.target.value }))} className="rounded border px-3 py-2 text-sm md:col-span-2" />
        <div className="flex items-center justify-between md:col-span-2">
          <label className="flex items-center gap-2 text-xs text-slate-600">
            <input type="checkbox" checked={form.allowLateSubmission} onChange={(e) => setForm((p) => ({ ...p, allowLateSubmission: e.target.checked }))} />
            Allow Late Submission
          </label>
          <button type="submit" disabled={form.busy} className="inline-flex items-center gap-2 rounded-lg bg-[#2E3192] px-4 py-2 text-sm font-semibold text-white">
            <Plus className="h-4 w-4" /> Create Assignment
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border bg-white p-4 space-y-2">
          <h2 className="font-semibold text-slate-900">Assignments</h2>
          {items.map((a) => (
            <div key={a._id} className="flex items-center justify-between rounded-lg border p-3 text-sm">
              <div>
                <div className="font-semibold">{a.title}</div>
                <div className="text-xs text-slate-500">Max: {a.maximumMarks} • {a.status}</div>
              </div>
              <button type="button" onClick={() => loadSubmissions(a._id)} className="text-xs font-semibold text-[#2E3192] underline">View Submissions</button>
            </div>
          ))}
        </div>

        <div className="rounded-xl border bg-white p-4 space-y-2">
          <h2 className="font-semibold text-slate-900">Submissions</h2>
          {submissions.length === 0 ? <p className="text-sm text-slate-500">Select an assignment to view submissions.</p> : submissions.map((s) => (
            <div key={s._id} className="rounded-lg border p-3 text-sm space-y-2">
              <div className="font-semibold">{s.student?.name} (Attempt #{s.attemptNumber} • {s.submissionStatus})</div>
              {s.textAnswer && <p className="text-xs text-slate-600">{s.textAnswer}</p>}
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => handleEvaluate(s._id, s.marksAwarded ?? 80, s.trainerFeedback || 'Reviewed')} className="rounded bg-emerald-600 px-3 py-1 text-xs font-semibold text-white">
                  {s.marksAwarded !== null ? `Evaluated: ${s.marksAwarded}` : 'Mark Evaluated (80)'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
