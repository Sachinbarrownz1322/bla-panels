'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Plus, CheckCircle2, Clock } from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import { EmptyState, ErrorState, LoadingState } from '../../../components/shared/StateFeedback';

// Auto-dismiss a toast after 5 seconds
function useToast() {
  const [toast, setToast] = useState({ type: '', text: '' });
  const showToast = useCallback((type, text) => {
    setToast({ type, text });
    setTimeout(() => setToast({ type: '', text: '' }), 5000);
  }, []);
  return [toast, showToast];
}

export default function TrainerAssignmentsPage() {
  const [items, setItems] = useState([]);
  const [batches, setBatches] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [selectedAssignment, setSelectedAssignment] = useState(null); // full assignment object
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [submissionsLoading, setSubmissionsLoading] = useState(false);
  const [submissionsError, setSubmissionsError] = useState('');
  const [toast, showToast] = useToast();

  // Per-submission evaluation state: { [submissionId]: { marks: '', feedback: '', busy: false } }
  const [evalState, setEvalState] = useState({});

  const [form, setForm] = useState({
    title: '',
    instructions: '',
    batchId: '',
    dueDate: '',
    maximumMarks: '100',
    allowLateSubmission: false,
    status: 'PUBLISHED',
    busy: false,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [aRes, bRes] = await Promise.all([
        apiRequest('/assignments'),
        apiRequest('/batches'),
      ]);
      setItems(aRes?.items || []);
      setBatches(bRes?.batches || []);
      setSelectedAssignment((previous) => (aRes?.items || []).find((item) => item._id === previous?._id) || null);
    } catch (err) {
      setLoadError(err?.message || 'Failed to load assignments.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);
  const availableBatches = batches.filter((batch) => batch.course);

  const loadSubmissions = useCallback(async (assignment) => {
    setSelectedAssignment(assignment);
    setSubmissionsLoading(true);
    setSubmissionsError('');
    setEvalState({});
    try {
      const res = await apiRequest(`/assignments/${assignment._id}/submissions`);
      const list = res?.items || [];
      setSubmissions(list);
      // Pre-fill evalState with existing marks/feedback so the trainer sees current values
      const initial = {};
      for (const s of list) {
        initial[s._id] = {
          marks: s.marksAwarded !== null && s.marksAwarded !== undefined ? String(s.marksAwarded) : '',
          feedback: s.trainerFeedback || '',
          busy: false,
        };
      }
      setEvalState(initial);
    } catch (err) {
      setSubmissionsError(err?.message || 'Failed to load submissions.');
    } finally {
      setSubmissionsLoading(false);
    }
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (form.busy) return;
    const batch = availableBatches.find((b) => String(b._id) === String(form.batchId));
    if (!batch) {
      showToast('error', 'Please select a batch.');
      return;
    }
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
      showToast('success', 'Assignment created.');
      setForm({
        title: '',
        instructions: '',
        batchId: '',
        dueDate: '',
        maximumMarks: '100',
        allowLateSubmission: false,
        status: 'PUBLISHED',
        busy: false,
      });
      await loadData();
    } catch (err) {
      showToast('error', err?.message || 'Failed to create assignment.');
      setForm((p) => ({ ...p, busy: false }));
    }
  };

  // Update a single submission's eval field
  const setEval = (subId, field, value) => {
    setEvalState((prev) => ({
      ...prev,
      [subId]: { ...prev[subId], [field]: value },
    }));
  };

  const handleEvaluate = async (e, subId) => {
    e.preventDefault();
    const ev = evalState[subId];
    if (!ev || ev.busy) return;

    const maxMarks = selectedAssignment?.maximumMarks ?? 0;
    const marksNum = Number(ev.marks);

    if (ev.marks === '' || ev.marks === null || ev.marks === undefined) {
      showToast('error', 'Please enter marks before submitting.');
      return;
    }
    if (!Number.isFinite(marksNum)) {
      showToast('error', 'Marks must be a number.');
      return;
    }
    if (marksNum < 0 || marksNum > maxMarks) {
      showToast('error', `Marks must be between 0 and ${maxMarks}.`);
      return;
    }

    setEvalState((prev) => ({ ...prev, [subId]: { ...prev[subId], busy: true } }));
    try {
      await apiRequest(`/submissions/${subId}/evaluate`, {
        method: 'PATCH',
        body: JSON.stringify({
          marksAwarded: marksNum,
          trainerFeedback: String(ev.feedback || '').trim(),
        }),
      });
      showToast('success', 'Submission evaluated successfully.');
      if (selectedAssignment) await loadSubmissions(selectedAssignment);
    } catch (err) {
      showToast('error', err?.message || 'Evaluation failed.');
      setEvalState((prev) => ({ ...prev, [subId]: { ...prev[subId], busy: false } }));
    }
  };

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Assignments &amp; Evaluation</h1>
          <p className="text-sm text-slate-600">
            Create assignments for your batches and evaluate student submissions.
          </p>
        </div>
        <button
          type="button"
          onClick={loadData}
          disabled={loading || form.busy || submissionsLoading}
          className="inline-flex items-center gap-2 rounded-lg border bg-white px-3 py-2 text-sm disabled:opacity-60"
        >
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </div>

      {/* Toast */}
      {toast.text && (
        <div
          className={`rounded-xl border p-3 text-sm ${
            toast.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Create Assignment Form */}
      {loading ? <LoadingState message="Loading assignments and batches..." /> : loadError ? (
        <ErrorState title="Couldn't load assignments" message={loadError} onRetry={loadData} />
      ) : availableBatches.length === 0 ? (
        <EmptyState title="A batch is required to create assignments" description={batches.length ? 'Ask an admin to link an LMS course to your batch, then refresh this page.' : 'Ask an admin to assign you to a batch, then refresh this page.'} />
      ) : (
      <form
        onSubmit={handleCreate}
        className="grid grid-cols-1 gap-3 rounded-xl border bg-white p-4 md:grid-cols-2"
      >
        <input
          type="text"
          required
          placeholder="Assignment Title"
          value={form.title}
          onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
          className="rounded border px-3 py-2 text-sm"
        />
        <select
          required
          value={form.batchId}
          onChange={(e) => setForm((p) => ({ ...p, batchId: e.target.value }))}
          className="rounded border px-3 py-2 text-sm"
        >
          <option value="">Select Batch</option>
          {availableBatches.map((b) => (
            <option key={b._id} value={b._id}>{b.name || b.code}</option>
          ))}
        </select>
        <input
          type="date"
          required
          value={form.dueDate}
          onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))}
          className="rounded border px-3 py-2 text-sm"
        />
        <input
          type="number"
          required
          min="1"
          placeholder="Max Marks"
          value={form.maximumMarks}
          onChange={(e) => setForm((p) => ({ ...p, maximumMarks: e.target.value }))}
          className="rounded border px-3 py-2 text-sm"
        />
        <textarea
          placeholder="Instructions"
          value={form.instructions}
          onChange={(e) => setForm((p) => ({ ...p, instructions: e.target.value }))}
          className="rounded border px-3 py-2 text-sm md:col-span-2"
        />
        <div className="flex items-center justify-between md:col-span-2">
          <label className="flex items-center gap-2 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={form.allowLateSubmission}
              onChange={(e) => setForm((p) => ({ ...p, allowLateSubmission: e.target.checked }))}
            />
            Allow Late Submission
          </label>
          <button
            type="submit"
            disabled={form.busy}
            className="inline-flex items-center gap-2 rounded-lg bg-[#2E3192] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            {form.busy ? 'Creating…' : 'Create Assignment'}
          </button>
        </div>
      </form>
      )}

      {/* Two-column: assignment list + submissions */}
      {!loading && !loadError && (items.length > 0 || availableBatches.length > 0) && (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">

        {/* Assignments list */}
        <div className="rounded-xl border bg-white p-4 space-y-2">
          <h2 className="font-semibold text-slate-900">Assignments</h2>
          {items.length === 0 ? (
            <p className="text-sm text-slate-500">Create an assignment above for your batch. Students can see it once it is published.</p>
          ) : (
            items.map((a) => (
              <div
                key={a._id}
                className={`flex items-center justify-between rounded-lg border p-3 text-sm transition ${
                  selectedAssignment?._id === a._id ? 'border-[#2E3192] bg-indigo-50' : ''
                }`}
              >
                <div>
                  <div className="font-semibold">{a.title}</div>
                  <div className="text-xs text-slate-500">
                    Max: {a.maximumMarks} &bull; {a.status}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => loadSubmissions(a)}
                  disabled={submissionsLoading || Object.values(evalState).some((evaluation) => evaluation.busy)}
                  className="text-xs font-semibold text-[#2E3192] underline disabled:opacity-60"
                >
                  View Submissions
                </button>
              </div>
            ))
          )}
        </div>

        {/* Submissions + per-submission evaluation forms */}
        <div className="rounded-xl border bg-white p-4 space-y-3">
          <h2 className="font-semibold text-slate-900">
            {selectedAssignment
              ? `Submissions — ${selectedAssignment.title} (Max: ${selectedAssignment.maximumMarks})`
              : 'Submissions'}
          </h2>

          {!selectedAssignment ? (
            <p className="text-sm text-slate-500">{items.length ? 'Select an assignment to view submissions.' : 'Student submissions will appear here once an assignment has been published and answered.'}</p>
          ) : submissionsLoading ? (
            <LoadingState message="Loading submissions..." />
          ) : submissionsError ? (
            <ErrorState title="Couldn't load submissions" message={submissionsError} onRetry={() => loadSubmissions(selectedAssignment)} />
          ) : submissions.length === 0 ? (
            <p className="text-sm text-slate-500">No submissions yet for this assignment.</p>
          ) : (
            submissions.map((s) => {
              const ev = evalState[s._id] || { marks: '', feedback: '', busy: false };
              const alreadyEvaluated = s.marksAwarded !== null && s.marksAwarded !== undefined;
              const maxMarks = selectedAssignment.maximumMarks;

              return (
                <div key={s._id} className="rounded-lg border bg-slate-50 p-3 space-y-3">
                  {/* Submission header */}
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-slate-900 text-sm">
                        {s.student?.name}
                      </span>
                      <span className="ml-2 text-xs text-slate-500">
                        Attempt #{s.attemptNumber} &bull; {s.submissionStatus}
                      </span>
                    </div>
                    {alreadyEvaluated ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-2.5 py-0.5">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {s.marksAwarded} / {maxMarks}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-2.5 py-0.5">
                        <Clock className="h-3.5 w-3.5" />
                        Pending
                      </span>
                    )}
                  </div>

                  {/* Student's text answer */}
                  {s.textAnswer && (
                    <div className="rounded bg-white border px-3 py-2 text-xs text-slate-700 max-h-28 overflow-y-auto whitespace-pre-wrap">
                      {s.textAnswer}
                    </div>
                  )}

                  {/* Existing feedback (read-only display) */}
                  {alreadyEvaluated && s.trainerFeedback && (
                    <p className="text-xs text-slate-500 italic">
                      Previous feedback: {s.trainerFeedback}
                    </p>
                  )}

                  {/* Evaluation form — always shown so trainer can re-evaluate */}
                  <form onSubmit={(e) => handleEvaluate(e, s._id)} className="space-y-2">
                    <div className="flex gap-2 items-start">
                      <div className="flex flex-col gap-1 w-28 shrink-0">
                        <label
                          htmlFor={`marks-${s._id}`}
                          className="text-xs font-semibold text-slate-600"
                        >
                          Marks (0–{maxMarks})
                        </label>
                        <input
                          id={`marks-${s._id}`}
                          type="number"
                          required
                          min="0"
                          max={maxMarks}
                          step="0.5"
                          placeholder="0"
                          value={ev.marks}
                          onChange={(e) => setEval(s._id, 'marks', e.target.value)}
                          className="rounded border px-2 py-1.5 text-sm w-full"
                          disabled={ev.busy}
                        />
                      </div>
                      <div className="flex flex-col gap-1 flex-1 min-w-0">
                        <label
                          htmlFor={`feedback-${s._id}`}
                          className="text-xs font-semibold text-slate-600"
                        >
                          Feedback (optional)
                        </label>
                        <textarea
                          id={`feedback-${s._id}`}
                          rows={2}
                          placeholder="Enter feedback for the student…"
                          value={ev.feedback}
                          onChange={(e) => setEval(s._id, 'feedback', e.target.value)}
                          className="rounded border px-2 py-1.5 text-sm w-full resize-none"
                          disabled={ev.busy}
                        />
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={ev.busy}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 px-3 py-1.5 text-xs font-semibold text-white transition"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {ev.busy ? 'Saving…' : alreadyEvaluated ? 'Update Evaluation' : 'Submit Evaluation'}
                      </button>
                    </div>
                  </form>
                </div>
              );
            })
          )}
        </div>
      </div>
      )}
    </div>
  );
}
