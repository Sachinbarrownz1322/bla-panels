'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { BarChart3, CheckCircle2, AlertTriangle, RefreshCw, AlertCircle } from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import BrandLoader from '../../../components/shared/BrandLoader';

export default function TrainerResultsPage() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchResults = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/certificates/results');
      setResults(res.results || []);
    } catch (err) {
      setError(err.message || 'Failed to load results.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#2E3192]">Student Assessment Results</h1>
        <p className="text-xs text-slate-500">
          Review graded test submissions for assessments in your assigned batches.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </span>
          <button
            type="button"
            disabled={loading}
            onClick={fetchResults}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="py-10 flex justify-center">
          <BrandLoader size="md" label="Loading results..." />
        </div>
      ) : results.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
          <BarChart3 className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-700">No student submissions yet</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 border-b">
              <tr>
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">OTR No</th>
                <th className="py-3 px-4">Assessment</th>
                <th className="py-3 px-4">Score</th>
                <th className="py-3 px-4">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {results.map((r) => (
                <tr key={r._id}>
                  <td className="py-3 px-4 font-semibold text-slate-900">{r.student?.name}</td>
                  <td className="py-3 px-4 font-mono text-[#0071BC]">{r.otrProfile?.otrNumber}</td>
                  <td className="py-3 px-4">{r.assessment?.title}</td>
                  <td className="py-3 px-4 font-bold">
                    {r.scoreObtained} / {r.assessment?.totalMarks} ({r.percentage}%)
                  </td>
                  <td className="py-3 px-4">
                    {r.isPassed ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> PASS
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-rose-600 font-bold">
                        <AlertTriangle className="w-3.5 h-3.5" /> FAIL
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
