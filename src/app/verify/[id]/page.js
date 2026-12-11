'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { CheckCircle2, XCircle, AlertTriangle, Award } from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import { ScaledCertificatePreview } from '../../../components/certificates/CertificateTemplate';

export default function PublicVerifyCertificatePage() {
  const params = useParams();
  const id = params?.id ? decodeURIComponent(String(params.id)) : '';
  const [status, setStatus] = useState('loading');
  const [cert, setCert] = useState(null);

  useEffect(() => {
    if (!id) {
      setStatus('invalid');
      return;
    }
    apiRequest(`/public/verify-certificate/${encodeURIComponent(id)}`)
      .then((data) => {
        if (data?.success && data?.certificate) {
          setCert(data.certificate);
          setStatus(data.certificate.isRevoked ? 'revoked' : 'valid');
        } else {
          setStatus('invalid');
        }
      })
      .catch(() => setStatus('invalid'));
  }, [id]);

  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="max-w-3xl w-full bg-white rounded-2xl border border-slate-200 shadow-lg p-6 space-y-5">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
          <Award className="w-7 h-7 text-[#004AAD]" />
          <div>
            <h1 className="text-lg font-bold text-slate-900">BLA Certificate Verification</h1>
            <p className="text-xs text-slate-500">Barrownz Learning Academy</p>
          </div>
        </div>

        {status === 'loading' && (
          <p className="text-sm text-slate-600 py-6 text-center">Verifying certificate...</p>
        )}

        {status === 'valid' && cert && (
          <div className="space-y-5">
            <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold text-sm">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              Valid & Authentic Certificate — Barrownz Learning Academy
            </div>
            <div className="border border-slate-200 rounded-xl p-2 bg-slate-50">
              <ScaledCertificatePreview
                theme={cert.themeConfig || {}}
                data={{
                  ...(cert.templateConfig || {}),
                  certificateId: cert.certificateId,
                  studentName: cert.studentName,
                  courseTitle: cert.courseTitle,
                  certificateType: cert.certificateType,
                  trainingStartDate: cert.trainingStartDate,
                  trainingEndDate: cert.trainingEndDate,
                  duration: cert.duration,
                  issueDate: cert.issueDate,
                }}
              />
            </div>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Certificate ID</dt>
                <dd className="font-mono font-bold text-[#2E3192]">{cert.certificateId}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Student Name</dt>
                <dd className="font-semibold text-slate-900">{cert.studentName}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Course / Program</dt>
                <dd className="font-medium text-slate-800">{cert.courseTitle}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Certificate Type</dt>
                <dd className="font-medium text-slate-800">{cert.certificateType}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Issue Date</dt>
                <dd className="text-slate-700">
                  {cert.issueDate ? new Date(cert.issueDate).toLocaleDateString('en-IN') : '—'}
                </dd>
              </div>
              {cert.duration && (
                <div>
                  <dt className="text-xs text-slate-500">Duration</dt>
                  <dd className="font-medium text-slate-800">{cert.duration}</dd>
                </div>
              )}
              {['MERIT', 'ACHIEVEMENT'].includes(cert.certificateType) && cert.gradeOrScore && (
                <div>
                  <dt className="text-xs text-slate-500">Grade / Score</dt>
                  <dd className="font-medium text-slate-800">{cert.gradeOrScore}</dd>
                </div>
              )}
              {(cert.trainingStartDate || cert.trainingEndDate) && (
                <div className="col-span-2">
                  <dt className="text-xs text-slate-500">Training Period</dt>
                  <dd className="font-medium text-slate-800">
                    {cert.trainingStartDate ? new Date(cert.trainingStartDate).toLocaleDateString('en-IN') : '—'} to{' '}
                    {cert.trainingEndDate ? new Date(cert.trainingEndDate).toLocaleDateString('en-IN') : '—'}
                  </dd>
                </div>
              )}
              {(cert.studentStream || cert.studentCollege) && (
                <div className="col-span-2">
                  <dt className="text-xs text-slate-500">Academic Details</dt>
                  <dd className="font-medium text-slate-800">
                    {[cert.studentStream, cert.studentCollege].filter(Boolean).join(' — ')}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        )}

        {status === 'revoked' && cert && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 font-semibold text-sm">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
              Certificate Revoked
            </div>
            <p className="text-sm text-slate-700">
              Certificate <span className="font-mono font-bold">{cert.certificateId}</span> has been revoked.
            </p>
            {cert.revocationReason && (
              <p className="text-xs text-slate-500">Reason: {cert.revocationReason}</p>
            )}
          </div>
        )}

        {status === 'invalid' && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-semibold text-sm">
            <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
            Invalid Certificate — No matching record found.
          </div>
        )}
      </div>
    </main>
  );
}
