'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ExternalLink, Eye, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import { EmptyState, ErrorState, LoadingState } from '../../../components/shared/StateFeedback';
import CertificatePreviewDialog from '../../../components/certificates/CertificatePreviewDialog';
import { certificatePresentation } from '../../../lib/certificatePresentation';

export default function StudentCertificatesPage() {
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [previewCert, setPreviewCert] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/certificates');
      setCertificates(data.certificates || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-xl font-bold text-[#2E3192]">My Certificates</h1>
        <p className="text-sm text-slate-600">Open an issued certificate to download its PDF or copy its verification link.</p>
      </div>

      {loading ? <LoadingState message="Loading your certificates..." /> : error ? (
        <ErrorState title="Could not load your certificates" message={error} onRetry={load} />
      ) : certificates.length === 0 ? (
        <EmptyState title="No certificates issued yet"
          description="Your certificates appear here when the academy issues them. If you expected one, contact support with your course or assessment name."
          action={<Link href="/student/support" className="text-sm font-semibold text-[#0071BC] underline">Contact support</Link>} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {certificates.map((certificate) => {
            const { data } = certificatePresentation(certificate);
            const event = data.eventData;
            const title = data.courseTitle || event.assessmentName || event.workshopName || event.seminarName || event.eventTopic || event.eventName;
            const type = String(data.certificateType || '').replaceAll('_', ' ');
            return (
              <article key={certificate._id} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 font-mono text-xs font-bold text-[#0071BC] break-all">{certificate.certificateId}</div>
                  <span className={certificate.isRevoked ? 'rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700' : 'rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700'}>
                    {certificate.isRevoked ? 'Revoked' : 'Issued'}
                  </span>
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-500">{type}</div>
                  {title && <h2 className="mt-1 text-base font-bold text-[#2E3192]">{title}</h2>}
                  <p className="mt-1 text-sm text-slate-600">{data.studentName}</p>
                  {data.issueDate && <p className="mt-1 text-xs text-slate-500">Issued {new Date(data.issueDate).toLocaleDateString('en-IN', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' })}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                  {certificate.isRevoked ? (
                    <p className="text-xs text-slate-600">Contact the academy if you need a correction or replacement.</p>
                  ) : (
                    <button type="button" onClick={() => setPreviewCert(certificate)} className="inline-flex items-center gap-1.5 rounded-xl bg-[#0071BC] px-3.5 py-2 text-xs font-semibold text-white">
                      <Eye className="h-4 w-4" /> Preview / Download PDF
                    </button>
                  )}
                  <a href={data.verificationUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold text-[#2E3192]">
                    {certificate.isRevoked ? <ExternalLink className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />} Verify
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
      {previewCert && <CertificatePreviewDialog key={previewCert.certificateId} certificate={previewCert} studentActions onClose={() => setPreviewCert(null)} />}
    </div>
  );
}
