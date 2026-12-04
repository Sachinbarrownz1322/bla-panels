'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, Clock, RefreshCw, AlertCircle } from 'lucide-react';
import { apiRequest } from '../../../lib/api';

export default function StudentCoursesPage() {
  const [courses, setCourses] = useState([]);
  const [enrolledCourseIds, setEnrolledCourseIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchCourses = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [res, enrRes] = await Promise.all([
        apiRequest('/courses'),
        apiRequest('/fees/enrollments').catch(() => ({ items: [] })),
      ]);
      setCourses((res.courses || []).filter((c) => c.isActive !== false));
      const ids = new Set(
        (enrRes?.items || [])
          .filter((e) => e.status === 'ACTIVE' && e.course?.id)
          .map((e) => String(e.course.id))
      );
      setEnrolledCourseIds(ids);
    } catch (err) {
      setError(err.message || 'Failed to load courses.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  return (
    <div className="p-6 sm:p-8 space-y-6">
      <div className="bg-gradient-to-r from-[#2E3192] to-[#0071BC] rounded-2xl p-6 text-white shadow-md">
        <p className="text-[11px] font-bold uppercase tracking-wider text-sky-200">
          Course Catalog
        </p>
        <h1 className="text-2xl font-extrabold tracking-tight mt-0.5">
          Available Courses
        </h1>
        <p className="text-sky-100 text-xs mt-1">
          Explore active training programs offered by Barrownz Learning Academy.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </span>
          <button
            type="button"
            disabled={loading}
            onClick={fetchCourses}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5" aria-busy="true">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 rounded-2xl bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
          <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-700">No active courses available</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {courses.map((c) => {
            const amount = Number(c.fee?.amount || 0);
            const discount = Number(c.fee?.discountPercent || 0);
            const finalFee =
              discount > 0 ? Math.round(amount - (amount * discount) / 100) : amount;

            return (
              <div
                key={c._id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="h-40 bg-slate-100 relative overflow-hidden">
                    {c.imageUrl ? (
                      <img
                        src={c.imageUrl}
                        alt={c.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-indigo-50 text-[#2E3192]">
                        <BookOpen className="w-8 h-8" />
                      </div>
                    )}
                    {discount > 0 && (
                      <span className="absolute top-3 right-3 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold">
                        {discount}% OFF
                      </span>
                    )}
                  </div>
                  <div className="p-4 space-y-1.5">
                    <span className="text-[10px] font-bold text-[#0071BC] bg-sky-50 px-2 py-0.5 rounded-full">
                      {c.category}
                    </span>
                    <h2 className="text-sm font-bold text-slate-900">{c.title}</h2>
                    <p className="text-xs text-slate-500 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#0071BC]" />
                      {c.durationDays} Days
                    </p>
                  </div>
                </div>
                <div className="px-4 pb-4 pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-extrabold text-[#2E3192] text-sm">
                      ₹{finalFee.toLocaleString('en-IN')}
                    </span>
                    {discount > 0 && (
                      <span className="ml-1.5 text-slate-400 line-through">
                        ₹{amount.toLocaleString('en-IN')}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold text-slate-500">
                      {c.fee?.feeType || 'ONE_TIME'}
                    </span>
                    {enrolledCourseIds.has(String(c._id)) ? (
                      <Link
                        href="/student/fees"
                        className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        Open
                      </Link>
                    ) : (
                      <Link
                        href="/student/batches"
                        className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200"
                      >
                        Batch Allotment Pending
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
