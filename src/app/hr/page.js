'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Award, CheckCircle2, XCircle, PlusCircle, FileText } from 'lucide-react';
import { apiRequest } from '../../lib/api';

export default function HRDashboardPage() {
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/certificates')
      .then((res) => setCertificates(res.certificates || []))
      .catch(() => setCertificates([]))
      .finally(() => setLoading(false));
  }, []);

  const total = certificates.length;
  const active = certificates.filter((c) => !c.isRevoked).length;
  const revoked = certificates.filter((c) => c.isRevoked).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#2E3192]">HR Dashboard</h1>
          <p className="text-sm text-slate-600 mt-1">
            Issue, preview, download, and manage official Barrownz Learning Academy certificates.
          </p>
        </div>
        <Link
          href="/hr/certificates"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0071BC] hover:bg-[#005a96] text-white text-sm font-bold shadow-sm transition"
        >
          <PlusCircle className="w-4 h-4" />
          Issue New Certificate
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Issued</span>
            <Award className="w-5 h-5 text-[#0071BC]" />
          </div>
          <div className="text-3xl font-bold text-slate-900 mt-2">{loading ? '...' : total}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Active & Valid</span>
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="text-3xl font-bold text-emerald-700 mt-2">{loading ? '...' : active}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Revoked</span>
            <XCircle className="w-5 h-5 text-rose-600" />
          </div>
          <div className="text-3xl font-bold text-rose-700 mt-2">{loading ? '...' : revoked}</div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#0071BC]" />
            Recent Certificates
          </h2>
          <Link href="/hr/certificates" className="text-xs font-bold text-[#0071BC] hover:underline">
            View All →
          </Link>
        </div>

        {loading ? (
          <p className="text-sm text-slate-500">Loading certificates...</p>
        ) : certificates.length === 0 ? (
          <p className="text-sm text-slate-500">No certificates issued yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2.5 pr-4">Certificate ID</th>
                  <th className="py-2.5 pr-4">Student</th>
                  <th className="py-2.5 pr-4">Course</th>
                  <th className="py-2.5 pr-4">Type</th>
                  <th className="py-2.5 pr-4">Issue Date</th>
                  <th className="py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {certificates.slice(0, 8).map((cert) => (
                  <tr key={cert._id} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-4 font-mono text-xs font-bold text-[#2E3192]">{cert.certificateId}</td>
                    <td className="py-2.5 pr-4 font-medium text-slate-800">{cert.studentName}</td>
                    <td className="py-2.5 pr-4 text-slate-600">{cert.course?.title || cert.courseTitle || '—'}</td>
                    <td className="py-2.5 pr-4 text-xs text-slate-600">{cert.certificateType}</td>
                    <td className="py-2.5 pr-4 text-xs text-slate-500">
                      {cert.issueDate ? new Date(cert.issueDate).toLocaleDateString('en-IN') : '—'}
                    </td>
                    <td className="py-2.5">
                      {cert.isRevoked ? (
                        <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-rose-100 text-rose-700">Revoked</span>
                      ) : (
                        <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-emerald-100 text-emerald-700">Valid</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
