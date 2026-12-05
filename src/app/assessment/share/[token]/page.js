'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { AlertTriangle, ArrowLeft, Clock, PlayCircle, ShieldCheck } from 'lucide-react';
import BrandLoader from '../../../../components/shared/BrandLoader';
import { apiRequest, WEBSITE_BASE_URL } from '../../../../lib/api';

export default function SharedAssessmentPage() {
  const { token } = useParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [assessment, setAssessment] = useState(null);
  const [questionCount, setQuestionCount] = useState(0);
  const [authenticated, setAuthenticated] = useState(false);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const res = await apiRequest(`/assessments/share/${encodeURIComponent(token)}`, { headers: undefined });
        if (!active) return;
        setAssessment(res.assessment);
        setQuestionCount(res.questions?.length || 0);

        try {
          const auth = await apiRequest('/auth/me');
          if (!active) return;
          setAuthenticated(auth.user?.roleName === 'STUDENT');
        } catch {
          setAuthenticated(false);
        }
      } catch (err) {
        if (err.data?.code === 'ASSESSMENT_DISABLED') {
          try {
            const auth = await apiRequest('/auth/me');
            if (auth.user?.roleName === 'STUDENT') {
              const resumed = await apiRequest(`/assessments/share/${encodeURIComponent(token)}/start`, { method: 'POST' });
              if (active) {
                window.location.href = `/assessment/${resumed.assessment._id}?shareToken=${encodeURIComponent(token)}`;
              }
              return;
            }
          } catch (resumeError) {
            if (active) setError(resumeError.message || err.message || 'This assessment link is unavailable');
            return;
          }
        }
        if (active) setError(err.message || 'This assessment link is unavailable');
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [token]);

  if (loading) {
    return (
      <BrandLoader fullScreen size="lg" label="Barrownz Learning Academy" sublabel="Validating secure assessment link..." />
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <AlertTriangle className="mx-auto h-10 w-10 text-rose-500" />
          <h1 className="mt-4 text-xl font-bold text-[#2E3192]">Assessment Unavailable</h1>
          <p className="mt-2 text-sm text-slate-600">{error}</p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#2E3192] px-5 py-2.5 text-xs font-bold text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Return to Portals
          </Link>
        </div>
      </div>
    );
  }

  const continueToAssessment = async () => {
    setStarting(true);
    setError('');
    try {
      await apiRequest(`/assessments/share/${encodeURIComponent(token)}/start`, { method: 'POST' });
      window.location.href = `/assessment/${assessment._id}?shareToken=${encodeURIComponent(token)}`;
    } catch (err) {
      setError(err.message || 'Could not start this assessment');
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-5 sm:p-8 shadow-sm">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-2.5 py-1 text-[10px] font-bold text-[#0071BC]">
              <ShieldCheck className="h-3.5 w-3.5" />
              SECURE ASSESSMENT LINK
            </span>
            <h1 className="mt-3 text-xl font-bold text-[#2E3192]">{assessment.title}</h1>
            <p className="mt-1 text-xs text-slate-500">{assessment.code}</p>
          </div>
        </div>

        {assessment.description && (
          <p className="mt-5 text-sm leading-relaxed text-slate-600">{assessment.description}</p>
        )}

        {assessment.instructions?.length > 0 && (
          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h2 className="text-xs font-bold text-slate-800">Instructions</h2>
            <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
              {assessment.instructions.map((instruction, index) => (
                <li key={`${instruction}-${index}`}>• {instruction}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-5 grid grid-cols-3 gap-3">
          <div className="rounded-xl bg-slate-50 p-3 text-center">
            <Clock className="mx-auto h-4 w-4 text-[#0071BC]" />
            <span className="mt-1 block text-[10px] text-slate-400">Duration</span>
            <strong className="text-xs text-slate-800">{assessment.durationMinutes} min</strong>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 text-center">
            <span className="block text-[10px] text-slate-400">Questions</span>
            <strong className="text-xs text-slate-800">{questionCount}</strong>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 text-center">
            <span className="block text-[10px] text-slate-400">Passing</span>
            <strong className="text-xs text-slate-800">{assessment.passingPercentage}%</strong>
          </div>
        </div>

        {authenticated ? (
          <button
            type="button"
            onClick={continueToAssessment}
            disabled={starting}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2E3192] px-5 py-3 text-xs font-bold text-white hover:bg-[#0071BC]"
          >
            <PlayCircle className="h-4 w-4" />
            {starting ? 'Starting...' : 'Continue to Assessment'}
          </button>
        ) : (
          <a
            href={`${WEBSITE_BASE_URL}/login?mode=student&next=${encodeURIComponent(`/assessment/${assessment._id}?shareToken=${token}`)}`}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2E3192] px-5 py-3 text-xs font-bold text-white hover:bg-[#0071BC]"
          >
            <ShieldCheck className="h-4 w-4" />
            Sign in to Start
          </a>
        )}
      </div>
    </div>
  );
}
