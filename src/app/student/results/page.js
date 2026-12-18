'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { BarChart3, CheckCircle2, AlertTriangle, RefreshCw } from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import BrandLoader from '../../../components/shared/BrandLoader';

export default function StudentResultsPage() {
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
        <h1 className="text-xl font-bold text-[#2E3192]">My Test Results</h1>
        <p className="text-xs text-slate-500">Detailed scorecards for your completed online assessments.</p>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center justify-between gap-3">
          <span>{error}</span>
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
          <BrandLoader size="md" label="Loading your results..." />
        </div>
      ) : results.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
          <BarChart3 className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-700">No completed assessments yet</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {results.map((r) => (
            <div key={r._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-mono font-bold text-[#0071BC] bg-sky-50 px-2 py-0.5 rounded">
                    {r.assessment?.code}
                  </span>
                  <h3 className="font-bold text-sm text-slate-900 mt-1">{r.assessment?.title}</h3>
                  <p className="text-xs text-slate-500">{r.assessment?.course?.title}</p>
                </div>
                {r.isPassed ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" /> PASSED
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 text-[10px] font-bold">
                    <AlertTriangle className="w-3.5 h-3.5" /> NOT PASSED
                  </span>
                )}
              </div>

              <div className="grid grid-cols-4 gap-2 text-center text-xs pt-2 border-t border-slate-100">
                <div className="bg-slate-50 rounded-lg p-2">
                  <span className="block text-[10px] text-slate-400">Score</span>
                  <span className="font-bold text-slate-900">{r.scoreObtained}</span>
                </div>
                <div className="bg-slate-50 rounded-lg p-2">
                  <span className="block text-[10px] text-slate-400">Percent</span>
                  <span
                    className={`inline-block px-2 py-0.5 rounded font-bold border ${
                      Number(r.percentage) >= 75
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : Number(r.percentage) >= 40
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-red-50 text-red-700 border-red-200'
                    }`}
                  >
                    {r.percentage}%
                  </span>
                </div>
                <div className="bg-slate-50 rounded-lg p-2">
                  <span className="block text-[10px] text-slate-400">Correct</span>
                  <span className="font-bold text-emerald-700">{r.correctCount}</span>
                </div>
                <div className="bg-slate-50 rounded-lg p-2">
                  <span className="block text-[10px] text-slate-400">Wrong</span>
                  <span className="font-bold text-rose-600">{r.wrongCount}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
