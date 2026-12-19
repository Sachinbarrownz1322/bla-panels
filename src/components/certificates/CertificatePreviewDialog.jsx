'use client';

import { useRef, useState } from 'react';
import { Copy, Download, ExternalLink, X } from 'lucide-react';
import CertificateTemplate, { ScaledCertificatePreview } from './CertificateTemplate';
import { certificatePresentation } from '../../lib/certificatePresentation';
import { buildCertificateFilename, downloadCertificatePdf, downloadCertificatePng } from '../../lib/certificatePdf';

export default function CertificatePreviewDialog({ certificate, onClose, studentActions = false }) {
  const exportRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const presentation = certificatePresentation(certificate);
  const canExport = !presentation.data.statusLabel;

  async function download(format) {
    setBusy(true);
    setError('');
    try {
      const exportFile = format === 'png' ? downloadCertificatePng : downloadCertificatePdf;
      await exportFile(exportRef.current.firstElementChild, buildCertificateFilename(certificate, certificate.user));
    } catch (err) {
      setError(err.message || 'Could not prepare the certificate download. Try again.');
    } finally {
      setBusy(false);
    }
  }

  async function copyLink() {
    setError('');
    try {
      await navigator.clipboard.writeText(presentation.data.verificationUrl);
      setCopied(true);
    } catch {
      setError('Could not copy the link. Open Verify Certificate to copy it from your browser.');
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-3 backdrop-blur-sm">
      <section role="dialog" aria-modal="true" aria-labelledby="certificate-preview-heading" className="max-h-full w-full max-w-5xl space-y-3 overflow-auto rounded-2xl bg-white p-4 shadow-2xl sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="certificate-preview-heading" className="break-all text-sm font-bold text-[#2E3192]">
            {certificate.isDraft ? 'Draft preview' : certificate.certificateId}
          </h2>
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            {canExport && <>
              <button type="button" disabled={busy} onClick={() => download('pdf')} className="inline-flex items-center gap-1.5 rounded-xl bg-[#2E3192] px-4 py-2 text-white disabled:opacity-60">
                <Download className="h-4 w-4" /> {busy ? 'Preparing download...' : 'Download PDF'}
              </button>
              <a href={presentation.data.verificationUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-[#2E3192]">
                <ExternalLink className="h-4 w-4" /> Verify certificate
              </a>
              <button type="button" onClick={copyLink} className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-slate-700">
                <Copy className="h-4 w-4" /> {copied ? 'Link copied' : 'Copy verification link'}
              </button>
              {studentActions && (
                <button type="button" disabled={busy} onClick={() => download('png')} className="rounded-xl border px-3 py-2 text-slate-700 disabled:opacity-60">Download PNG</button>
              )}
            </>}
            <button type="button" disabled={busy} aria-label="Close certificate preview" onClick={onClose} className="rounded-lg p-2 text-slate-600">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
        {canExport && studentActions && <div className="flex flex-wrap gap-4 text-xs font-semibold text-[#0071BC]">
          <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(presentation.data.verificationUrl)}`} target="_blank" rel="noreferrer">Share on LinkedIn</a>
          <a href={`https://wa.me/?text=${encodeURIComponent(presentation.data.verificationUrl)}`} target="_blank" rel="noreferrer">Share on WhatsApp</a>
        </div>}
        {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-xs text-rose-800">{error}</p>}
        <ScaledCertificatePreview {...presentation} />
        {canExport && <div ref={exportRef} aria-hidden="true" className="pointer-events-none fixed -left-[9999px] top-0">
          <CertificateTemplate {...presentation} />
        </div>}
      </section>
    </div>
  );
}
