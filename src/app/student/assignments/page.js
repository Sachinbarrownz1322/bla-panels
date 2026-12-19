'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { RefreshCw, Send, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import { EmptyState, ErrorState } from '../../../components/shared/StateFeedback';

// Auto-dismiss toast after 5 seconds
function useToast() {
  const [toast, setToast] = useState({ type: '', text: '' });
  const timerRef = useRef(null);
  const showToast = useCallback((type, text) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setToast({ type, text });
    timerRef.current = setTimeout(() => setToast({ type: '', text: '' }), 5000);
  }, []);
  return [toast, showToast];
}

export default function StudentAssignmentsPage() {
  const [assignments, setAssignments] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  // Per-assignment answer state: { [assignmentId]: { text: '', busy: false } }
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [toast, showToast] = useToast();

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [aRes, sRes] = await Promise.all([
        apiRequest('/assignments'),
        apiRequest('/assignments/my-submissions'),
      ]);
      setAssignments(aRes?.items || []);
      setSubmissions(sRes?.items || []);
    } catch (err) {
      setLoadError(err?.message || 'Failed to load assignments.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  // Build a quick lookup: assignmentId → latest submission
  const submissionByAssignment = {};
  for (const s of submissions) {
    const aid = String(s.assignment?._id || s.assignment || '');
    if (!aid) continue;
    if (
      !submissionByAssignment[aid] ||
      s.attemptNumber > submissionByAssignment[aid].attemptNumber
    ) {
      submissionByAssignment[aid] = s;
    }
  }

  const setAnswerText = (assignmentId, text) => {
    setAnswers((prev) => ({ ...prev, [assignmentId]: { ...(prev[assignmentId] || {}), text } }));
  };

  const handleSubmit = async (e, assignmentId) => {
    e.preventDefault();
    const state = answers[assignmentId] || {};
    if (state.busy) return;

    const textAnswer = String(state.text || '').trim();
    if (!textAnswer) {
      showToast('error', 'Please write your answer before submitting.');
      return;
    }
    if (textAnswer.length < 5) {
      showToast('error', 'Answer is too short. Please provide a meaningful response.');
      return;
    }

    setAnswers((prev) => ({
      ...prev,
      [assignmentId]: { ...prev[assignmentId], busy: true },
    }));

    try {
      const fd = new FormData();
      fd.append('textAnswer', textAnswer);
      await apiRequest(`/assignments/${assignmentId}/submit`, {
        method: 'POST',
        body: fd,
      });
      showToast('success', 'Assignment submitted successfully.');
      // Clear the answer input after successful submission
      setAnswers((prev) => ({ ...prev, [assignmentId]: { text: '', busy: false } }));
      await loadData();
    } catch (err) {
      showToast('error', err?.message || 'Submission failed. Please try again.');
      setAnswers((prev) => ({
        ...prev,
        [assignmentId]: { ...prev[assignmentId], busy: false },
      }));
    }
  };

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Assignments</h1>
          <p className="text-sm text-slate-600">
            View assignments for your batch, submit answers, and check trainer feedback.
          </p>
        </div>
        <button
          type="button"
          onClick={loadData}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border bg-white px-3 py-2 text-sm disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {/* Toast */}
      {toast.text && (
        <div
          role="alert"
          className={`rounded-xl border p-3 text-sm flex items-center gap-2 ${
            toast.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}
        >
          {toast.type === 'error'
            ? <AlertCircle className="h-4 w-4 shrink-0" />
            : <CheckCircle2 className="h-4 w-4 shrink-0" />}
          {toast.text}
        </div>
      )}

      {/* Loading state */}
      {loading ? (
        <div className="rounded-xl border bg-white p-6 space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="h-24 rounded-lg bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : loadError ? (
        <ErrorState title="Couldn't load assignments" message={loadError} onRetry={loadData} />
      ) : assignments.length === 0 ? (
        <EmptyState title="No assignments available yet" description="Assignments appear after your trainer publishes them for your batch. If you recently enrolled, check your batch assignment." action={<Link href="/student/batches" className="text-sm font-semibold text-[#0071BC] underline">Check my batches</Link>} />
      ) : (
        <div className="space-y-4">
          {assignments.map((a) => {
            const myLatest = submissionByAssignment[String(a._id)];
            const state = answers[a._id] || { text: '', busy: false };
            const isOpen = a.status === 'PUBLISHED';

            return (
              <div key={a._id} className="rounded-xl border bg-white p-4 space-y-3">
                {/* Assignment header */}
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="font-semibold text-slate-900">{a.title}</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Max Marks: {a.maximumMarks}
                      {a.dueDate && (
                        <> &bull; Due: {new Date(a.dueDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</>
                      )}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                      isOpen
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}
                  >
                    {a.status}
                  </span>
                </div>

                {/* Instructions */}
                {a.instructions && (
                  <p className="text-sm text-slate-700 bg-slate-50 rounded-lg px-3 py-2">
                    {a.instructions}
                  </p>
                )}

                {/* Previous submission summary */}
                {myLatest && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs space-y-0.5">
                    <div className="flex items-center gap-1.5 font-semibold text-slate-700">
                      {myLatest.marksAwarded !== null && myLatest.marksAwarded !== undefined
                        ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        : <Clock className="h-3.5 w-3.5 text-amber-600" />}
                      Attempt #{myLatest.attemptNumber} &bull; {myLatest.submissionStatus}
                    </div>
                    <div className="text-slate-600">
                      {myLatest.marksAwarded !== null && myLatest.marksAwarded !== undefined
                        ? `Marks: ${myLatest.marksAwarded} / ${a.maximumMarks}`
                        : 'Awaiting evaluation'}
                      {myLatest.trainerFeedback && (
                        <> &bull; Feedback: <em>{myLatest.trainerFeedback}</em></>
                      )}
                    </div>
                  </div>
                )}

                {/* Answer submission form — only shown when assignment is PUBLISHED */}
                {isOpen && (
                  <form onSubmit={(e) => handleSubmit(e, a._id)} className="space-y-2">
                    <label
                      htmlFor={`answer-${a._id}`}
                      className="block text-xs font-semibold text-slate-700"
                    >
                      {myLatest ? 'Resubmit your answer' : 'Your answer'}
                      <span className="text-slate-400 font-normal ml-1">(required)</span>
                    </label>
                    <textarea
                      id={`answer-${a._id}`}
                      rows={5}
                      required
                      minLength={5}
                      placeholder="Write your detailed answer here…"
                      value={state.text}
                      onChange={(e) => setAnswerText(a._id, e.target.value)}
                      disabled={state.busy}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#2E3192] resize-y disabled:opacity-60"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-slate-400">
                        {state.text.trim().length} character{state.text.trim().length !== 1 ? 's' : ''}
                      </span>
                      <button
                        type="submit"
                        disabled={state.busy || !state.text.trim()}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#2E3192] hover:bg-[#232675] disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white transition"
                      >
                        <Send className="h-3.5 w-3.5" />
                        {state.busy ? 'Submitting…' : myLatest ? 'Resubmit' : 'Submit Answer'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* All submissions history */}
      {submissions.length > 0 && (
        <div className="rounded-xl border bg-white p-4 space-y-2">
          <h2 className="font-semibold text-slate-900">All Submissions</h2>
          <div className="space-y-2">
            {submissions.map((s) => (
              <div key={s._id} className="rounded-lg border p-3 text-sm">
                <div className="font-semibold text-slate-900">
                  {s.assignment?.title} &bull;{' '}
                  <span className="font-normal text-slate-500">
                    Attempt #{s.attemptNumber} ({s.submissionStatus})
                  </span>
                </div>
                <div className="text-xs text-slate-600 mt-0.5">
                  {s.marksAwarded !== null && s.marksAwarded !== undefined
                    ? `Marks: ${s.marksAwarded} / ${s.assignment?.maximumMarks}`
                    : 'Marks: Pending'}
                  {s.trainerFeedback && <> &bull; Feedback: <em>{s.trainerFeedback}</em></>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
