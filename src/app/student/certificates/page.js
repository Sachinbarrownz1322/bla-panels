'use client';

import React, { useEffect, useState } from 'react';
import { BadgeCheck, ExternalLink, ShieldCheck, Download, Eye, X, Share2, Copy } from 'lucide-react';
import html2canvas from 'html2canvas';
import { apiRequest, WEBSITE_BASE_URL } from '../../../lib/api';
import BrandLoader from '../../../components/shared/BrandLoader';
import CertificateTemplate, { ScaledCertificatePreview } from '../../../components/certificates/CertificateTemplate';
import { buildCertificateFilename } from '../../../lib/certificatePdf';

export default function StudentCertificatesPage() {
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [previewCert, setPreviewCert] = useState(null);

  useEffect(() => {
    apiRequest('/certificates')
      .then((res) => setCertificates(res.certificates || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="p-6 space-y-6">
      <style jsx global>{`
        @media print {
          @page {
            size: A4 landscape;
            margin: 0;
          }
          body * {
            visibility: hidden;
          }
          #bla-student-cert-print,
          #bla-student-cert-print * {
            visibility: visible;
          }
          #bla-student-cert-print {
            position: fixed;
            inset: 0;
            width: 100vw;
            height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            background: white;
          }
        }
      `}</style>

      <div className="print:hidden">
        <h1 className="text-xl font-bold text-[#2E3192]">My Official Certificates</h1>
        <p className="text-xs text-slate-500">
          Verified credentials issued by Barrownz Learning Academy. Preview, download PNG image, or share your verification link.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium print:hidden">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-10 flex justify-center print:hidden">
          <BrandLoader size="md" label="Loading your certificates..." />
        </div>
      ) : certificates.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2 print:hidden">
          <BadgeCheck className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-700">No certificates issued yet</p>
          <p className="text-xs text-slate-500">
            Completed courses and passed assessments will unlock certificates here.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 print:hidden">
          {certificates.map((c) => (
            <div
              key={c._id}
              className="bg-white rounded-2xl border-2 border-[#2E3192]/20 p-6 shadow-sm space-y-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-sky-50 text-[#0071BC] flex items-center justify-center">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-mono text-xs font-bold text-[#0071BC]">{c.certificateId}</p>
                    <p className="text-[11px] text-slate-500">{c.certificateType}</p>
                  </div>
                </div>
                {c.isRevoked ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-bold">
                    REVOKED
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                    VERIFIED
                  </span>
                )}
              </div>

              <div>
                <h3 className="text-base font-bold text-[#2E3192]">{c.course?.title || c.courseTitle || 'Training Program'}</h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Awarded to <strong>{c.studentName}</strong> • Grade: <strong>{c.gradeOrScore}</strong>
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Issued on{' '}
                  {new Date(c.issueDate).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewCert(c)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0071BC] hover:bg-[#005a96] text-white text-xs font-semibold transition cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Preview / Download PNG
                </button>
                <a
                  href={`${WEBSITE_BASE_URL}/Home/VerifyCertificate?id=${encodeURIComponent(c.certificateId)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2E3192] hover:bg-[#0071BC] text-white text-xs font-semibold transition"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Verify
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      {previewCert && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-5xl w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between print:hidden">
              <h3 className="text-sm font-bold text-[#2E3192]">
                My Certificate — {previewCert.certificateId}
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    const el = document.getElementById('bla-student-cert-print');
                    if (!el) return;
                    try {
                      const canvas = await html2canvas(el, { scale: 2, useCORS: true });
                      const link = document.createElement('a');
                      link.download = `${buildCertificateFilename(previewCert, previewCert.user).replace(/\.(pdf|png)$/i, '')}.png`;
                      link.href = canvas.toDataURL('image/png');
                      link.click();
                    } catch (err) {
                      setError(err.message || 'Failed to download certificate image');
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2E3192] text-white text-xs font-bold cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Download PNG
                </button>
                <a
                  href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
                    `${typeof window !== 'undefined' ? window.location.origin : ''}/verify/${previewCert.certificateId}`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0A66C2] text-white text-xs font-bold hover:bg-[#004182]"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  LinkedIn
                </a>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `Verify my Barrownz Learning Academy certificate: ${typeof window !== 'undefined' ? window.location.origin : ''}/verify/${previewCert.certificateId}`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#25D366] text-white text-xs font-bold hover:bg-[#1da851]"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => {
                    const url = `${window.location.origin}/verify/${previewCert.certificateId}`;
                    navigator.clipboard?.writeText(url);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy Link
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewCert(null)}
                  className="p-2 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <ScaledCertificatePreview
              theme={previewCert.themeConfig || {}}
              data={{
                ...(previewCert.templateConfig || {}),
                certificateId: previewCert.certificateId,
                studentName: previewCert.studentName,
                courseTitle: previewCert.course?.title || previewCert.courseTitle || 'Training Program',
                certificateType: previewCert.certificateType,
                trainingStartDate: previewCert.trainingStartDate,
                trainingEndDate: previewCert.trainingEndDate,
                duration: previewCert.duration,
                issueDate: previewCert.issueDate,
                verificationUrl: previewCert.verificationUrl,
              }}
            />
            <div className="fixed -left-[9999px] top-0 w-[1123px] h-[794px] bg-white pointer-events-none">
              <div id="bla-student-cert-print">
                <CertificateTemplate
                  theme={previewCert.themeConfig || {}}
                  data={{
                    ...(previewCert.templateConfig || {}),
                    certificateId: previewCert.certificateId,
                    studentName: previewCert.studentName,
                    courseTitle: previewCert.course?.title || previewCert.courseTitle || 'Training Program',
                    certificateType: previewCert.certificateType,
                    trainingStartDate: previewCert.trainingStartDate,
                    trainingEndDate: previewCert.trainingEndDate,
                    duration: previewCert.duration,
                    issueDate: previewCert.issueDate,
                    verificationUrl: previewCert.verificationUrl,
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
