'use client';

import React, { useEffect, useState } from 'react';
import { BarChart3, CheckCircle2, AlertTriangle, BadgeCheck } from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import BrandLoader from '../../../components/shared/BrandLoader';

export default function AdminResultsPage() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [quickIssueType, setQuickIssueType] = useState('MERIT');
  const [search, setSearch] = useState('');
  const [assessmentFilter, setAssessmentFilter] = useState('ALL');
  const [resultFilter, setResultFilter] = useState('ALL');
  const [attemptFilter, setAttemptFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('TIME_DESC');

  const loadResults = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/certificates/results');
      setResults(res.results || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadResults();
  }, []);

  const handleQuickIssue = async (r) => {
    setError('');
    setMessage('');
    try {
      const res = await apiRequest('/certificates', {
        method: 'POST',
        body: JSON.stringify({
          studentId: r.student?._id,
          courseId: r.assessment?.course?._id,
          batchId: r.assessment?.batch?._id || null,
          assessmentId: r.assessment?._id,
          submissionId: r._id,
          certificateType: quickIssueType,
          gradeOrScore: `${r.percentage}%`,
          eventData: {
            assessmentName: r.assessment?.title || r.assessment?.course?.title || 'Assessment',
            eventDate: r.submittedAt ? new Date(r.submittedAt).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
            score: `${r.percentage}%`,
            achievement: 'Passed assessment',
          },
        }),
      });
      setMessage(res.message);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#2E3192]">Assessment Results Ledger</h1>
        <p className="text-xs text-slate-500">
          Review all student exam submissions and issue official certificates for passed candidates.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <label className="font-semibold text-slate-700">Quick-issue category</label>
          <select
            value={quickIssueType}
            onChange={(e) => setQuickIssueType(e.target.value)}
            className="border border-slate-200 rounded-lg px-3 py-2 bg-white"
          >
            <option value="MERIT">Merit</option>
            <option value="ACHIEVEMENT">Achievement</option>
          </select>
        </div>
        {results.length > 0 && (
          <button
            type="button"
            onClick={() => {
              const q = search.trim().toLowerCase();
              const filtered = results
                .filter((r) => {
                  if (q) {
                    const hay = [r.student?.name, r.student?.phone, r.student?.email, r.college, r.course, r.assessment?.title, r.assessment?.code]
                      .filter(Boolean).join(' ').toLowerCase();
                    if (!hay.includes(q)) return false;
                  }
                  const passed = Boolean(r.isPassed || r.passed);
                  if (resultFilter === 'PASS' && !passed) return false;
                  if (resultFilter === 'FAIL' && passed) return false;
                  const restarts = Number(r.restartCount || 0);
                  if (attemptFilter === 'ONE' && restarts !== 0) return false;
                  if (attemptFilter === 'TWO' && restarts !== 1) return false;
                  if (attemptFilter === 'THREE_PLUS' && restarts < 2) return false;
                  return true;
                })
                .sort((a, b) => {
                  if (sortBy === 'SCORE_DESC') return Number(b.scoreObtained ?? 0) - Number(a.scoreObtained ?? 0);
                  if (sortBy === 'SCORE_ASC') return Number(a.scoreObtained ?? 0) - Number(b.scoreObtained ?? 0);
                  if (sortBy === 'NAME_ASC') return String(a.student?.name || '').localeCompare(String(b.student?.name || ''));
                  if (sortBy === 'NAME_DESC') return String(b.student?.name || '').localeCompare(String(a.student?.name || ''));
                  const tA = new Date(a.submittedAt || a.createdAt || 0).getTime();
                  const tB = new Date(b.submittedAt || b.createdAt || 0).getTime();
                  return sortBy === 'TIME_ASC' ? tA - tB : tB - tA;
                });
              const headers = ['S.No', 'Student Name', 'Mobile', 'Email', 'College', 'Year', 'Course', 'Assessment', 'Score', 'Percentage', 'Result', 'Restarts', 'Submitted At'];
              const esc = (v) => {
                const s = String(v ?? '');
                const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
                return `"${safe.replace(/"/g, '""')}"`;
              };
              const lines = [
                headers.map(esc).join(','),
                ...filtered.map((r, i) => [
                  i + 1,
                  r.student?.name || '',
                  r.student?.phone || '',
                  r.student?.email || '',
                  r.college || r.otrProfile?.otrNumber || '',
                  r.currentYear || '',
                  r.course || '',
                  r.assessment?.title || '',
                  r.scoreObtained ?? 0,
                  `${r.percentage ?? 0}%`,
                  r.isPassed || r.passed ? 'PASS' : 'FAIL',
                  r.restartCount || 0,
                  r.submittedAt || r.createdAt ? new Date(r.submittedAt || r.createdAt).toLocaleString('en-IN') : '',
                ].map(esc).join(',')),
              ];
              const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = 'bla-all-assessment-results.csv';
              a.click();
              URL.revokeObjectURL(url);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 text-xs font-bold transition cursor-pointer"
          >
            Export CSV (Excel)
          </button>
        )}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, mobile, email, college..."
          className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:border-[#0071BC] focus:outline-none"
        />
        <select value={assessmentFilter} onChange={(e) => setAssessmentFilter(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white">
          <option value="ALL">All Assessments</option>
          {Array.from(new Map(results.filter((r) => r.assessment?._id).map((r) => [r.assessment._id, r.assessment])).values()).map((a) => (
            <option key={a._id} value={a._id}>
              {a.title} ({a.code})
            </option>
          ))}
        </select>
        <select value={resultFilter} onChange={(e) => setResultFilter(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white">
          <option value="ALL">All Results (Pass & Fail)</option>
          <option value="PASS">PASS Only</option>
          <option value="FAIL">FAIL Only</option>
        </select>
        <select value={attemptFilter} onChange={(e) => setAttemptFilter(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white">
          <option value="ALL">All Attempts</option>
          <option value="ONE">1st Attempt (0 Restarts)</option>
          <option value="TWO">2 Attempts (1 Restart)</option>
          <option value="THREE_PLUS">3+ Attempts (2+ Restarts)</option>
        </select>
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white">
          <option value="TIME_DESC">Time: Latest First</option>
          <option value="TIME_ASC">Time: Earliest First</option>
          <option value="SCORE_DESC">Marks: High to Low</option>
          <option value="SCORE_ASC">Marks: Low to High</option>
          <option value="NAME_ASC">Name: A to Z</option>
          <option value="NAME_DESC">Name: Z to A</option>
        </select>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
          {error}
        </div>
      )}
      {message && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium">
          {message}
        </div>
      )}

      {loading ? (
        <div className="py-10 flex justify-center">
          <BrandLoader size="md" label="Loading results..." />
        </div>
      ) : results.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
          <BarChart3 className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-700">No submitted results yet</p>
        </div>
      ) : (() => {
        const q = search.trim().toLowerCase();
        const filteredResults = results
          .filter((r) => {
            if (assessmentFilter !== 'ALL' && String(r.assessment?._id) !== String(assessmentFilter)) return false;
            if (q) {
              const hay = [r.student?.name, r.student?.phone, r.student?.email, r.college, r.course, r.assessment?.title, r.assessment?.code]
                .filter(Boolean).join(' ').toLowerCase();
              if (!hay.includes(q)) return false;
            }
            const passed = Boolean(r.isPassed || r.passed);
            if (resultFilter === 'PASS' && !passed) return false;
            if (resultFilter === 'FAIL' && passed) return false;
            const restarts = Number(r.restartCount || 0);
            if (attemptFilter === 'ONE' && restarts !== 0) return false;
            if (attemptFilter === 'TWO' && restarts !== 1) return false;
            if (attemptFilter === 'THREE_PLUS' && restarts < 2) return false;
            return true;
          })
          .sort((a, b) => {
            if (sortBy === 'SCORE_DESC') return Number(b.scoreObtained ?? 0) - Number(a.scoreObtained ?? 0);
            if (sortBy === 'SCORE_ASC') return Number(a.scoreObtained ?? 0) - Number(b.scoreObtained ?? 0);
            if (sortBy === 'NAME_ASC') return String(a.student?.name || '').localeCompare(String(b.student?.name || ''));
            if (sortBy === 'NAME_DESC') return String(b.student?.name || '').localeCompare(String(a.student?.name || ''));
            const tA = new Date(a.submittedAt || a.createdAt || 0).getTime();
            const tB = new Date(b.submittedAt || b.createdAt || 0).getTime();
            return sortBy === 'TIME_ASC' ? tA - tB : tB - tA;
          });

        if (filteredResults.length === 0) {
          return (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
              <BarChart3 className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-700">No matching results found</p>
            </div>
          );
        }

        return (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 text-slate-700 border-b uppercase text-[11px]">
              <tr>
                <th className="py-3 px-4">#</th>
                <th className="py-3 px-4">Student & Contact</th>
                <th className="py-3 px-4">College / Course / Year</th>
                <th className="py-3 px-4">Assessment</th>
                <th className="py-3 px-4">Score</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Restarts</th>
                <th className="py-3 px-4">Submitted At</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredResults.map((r, idx) => {
                const passed = Boolean(r.isPassed || r.passed);
                return (
                <tr key={r._id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 text-slate-500 font-medium">{idx + 1}</td>
                  <td className="py-3 px-4">
                    <p className="font-bold text-slate-900">{r.student?.name || '—'}</p>
                    <p className="text-[11px] text-slate-500">{r.student?.phone || '—'} • {r.student?.email || '—'}</p>
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-medium text-[#0071BC]">{r.college || r.otrProfile?.otrNumber || '—'}</p>
                    <p className="text-[11px] text-slate-500">{[r.course, r.currentYear].filter(Boolean).join(' • ') || '—'}</p>
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-semibold text-slate-800">{r.assessment?.title || '—'}</p>
                    <p className="text-[11px] text-slate-500">
                      {r.assessment?.code || ''} • {r.isPublicAttempt ? 'Public Portal' : 'Student Portal'}
                    </p>
                  </td>
                  <td className="py-3 px-4 font-bold text-slate-900">
                    {r.scoreObtained ?? 0} / {r.assessment?.totalMarks ?? 0} ({r.percentage ?? 0}%)
                  </td>
                  <td className="py-3 px-4">
                    {passed ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> PASS
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-rose-600 font-bold">
                        <AlertTriangle className="w-3.5 h-3.5" /> FAIL
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    {(r.restartCount || 0) > 0 ? (
                      <span className="inline-flex items-center rounded-full bg-rose-50 border border-rose-200 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                        {r.restartCount} Restart(s)
                      </span>
                    ) : (
                      <span className="text-emerald-700 font-medium">Clean</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                    {r.submittedAt || r.createdAt ? new Date(r.submittedAt || r.createdAt).toLocaleString('en-IN') : '—'}
                  </td>
                  <td className="py-3 px-4 text-right">
                    {passed && !r.isPublicAttempt ? (
                      <button
                        onClick={() => handleQuickIssue(r)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#2E3192] hover:bg-[#0071BC] text-white font-semibold cursor-pointer"
                      >
                        <BadgeCheck className="w-3.5 h-3.5" />
                        <span>Issue Cert</span>
                      </button>
                    ) : (
                      <span className="text-[11px] font-semibold text-slate-400">
                        {r.isPublicAttempt ? 'Portal Cert' : '—'}
                      </span>
                    )}
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        );
      })()}
    </div>
  );
}
