'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Send } from 'lucide-react';
import { apiRequest } from '../../../lib/api';

export default function StudentAssignmentsPage() {
  const [assignments, setAssignments] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [toast, setToast] = useState({ type: '', text: '' });

  const loadData = useCallback(async () => {
    try {
      const [aRes, sRes] = await Promise.all([apiRequest('/assignments'), apiRequest('/assignments/my-submissions')]);
      setAssignments(aRes?.items || []);
      setSubmissions(sRes?.items || []);
    } catch {
      setAssignments([]);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const handleSubmit = async (assignmentId) => {
    const textAnswer = String(answers[assignmentId] || '').trim();
    if (!textAnswer) {
      setToast({ type: 'error', text: 'Please enter your answer before submitting.' });
      return;
    }
    try {
      const fd = new FormData();
      fd.append('textAnswer', textAnswer);
      const base = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
      const r = await fetch(`${base}/assignments/${assignmentId}/submit`, { method: 'POST', credentials: 'include', body: fd });
      const j = await r.json();
      if (!r.ok) throw new Error(j.message || 'Submission failed');
      setToast({ type: 'success', text: 'Assignment submitted.' });
      setAnswers((p) => ({ ...p, [assignmentId]: '' }));
      await loadData();
    } catch (err) {
      setToast({ type: 'error', text: err?.message || 'Submission failed.' });
    }
  };

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Assignments</h1>
          <p className="text-sm text-slate-600">View assignments for your batch, submit answers, and check trainer feedback.</p>
        </div>
        <button type="button" onClick={loadData} className="inline-flex items-center gap-2 rounded-lg border bg-white px-3 py-2 text-sm"><RefreshCw className="h-4 w-4" /> Refresh</button>
      </div>

      {toast.text && <div className={`rounded-xl border p-3 text-sm ${toast.type === 'error' ? 'border-red-200 bg-red-50 text-red-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>{toast.text}</div>}

      <div className="space-y-4">
        {assignments.length === 0 ? <p className="rounded-xl border bg-white p-6 text-sm text-slate-500">No assignments available for your batch.</p> : assignments.map((a) => (
          <div key={a._id} className="rounded-xl border bg-white p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-semibold text-slate-900">{a.title}</h2>
                <p className="text-xs text-slate-500">Max Marks: {a.maximumMarks} • Status: {a.status}</p>
              </div>
            </div>
            {a.instructions && <p className="text-sm text-slate-700">{a.instructions}</p>}
            {a.status === 'PUBLISHED' && (
              <div className="flex gap-2">
                <input type="text" placeholder="Write your answer..." value={answers[a._id] || ''} onChange={(e) => setAnswers((p) => ({ ...p, [a._id]: e.target.value }))} className="flex-1 rounded border px-3 py-2 text-sm" />
                <button type="button" onClick={() => handleSubmit(a._id)} className="inline-flex items-center gap-1 rounded-lg bg-[#2E3192] px-4 py-2 text-xs font-semibold text-white">
                  <Send className="h-3.5 w-3.5" /> Submit
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="rounded-xl border bg-white p-4 space-y-2">
        <h2 className="font-semibold text-slate-900">My Submissions</h2>
        {submissions.length === 0 ? <p className="text-sm text-slate-500">No submissions yet.</p> : submissions.map((s) => (
          <div key={s._id} className="rounded-lg border p-3 text-sm">
            <div className="font-semibold">{s.assignment?.title} • Attempt #{s.attemptNumber} ({s.submissionStatus})</div>
            <div className="text-xs text-slate-600">Marks: {s.marksAwarded !== null ? `${s.marksAwarded} / ${s.assignment?.maximumMarks}` : 'Pending'} {s.trainerFeedback ? `• Feedback: ${s.trainerFeedback}` : ''}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
