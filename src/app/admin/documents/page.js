'use client';

import React, { useEffect, useState } from 'react';
import { apiRequest } from '../../../lib/api';
import { FileText, CheckCircle2, XCircle, RefreshCw, AlertCircle } from 'lucide-react';

const STATUS_BADGE = {
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  APPROVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  REJECTED: 'bg-red-50 text-red-700 border-red-200',
  RESUBMISSION_REQUIRED: 'bg-purple-50 text-purple-700 border-purple-200',
};

export default function AdminDocumentsPage() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [remarksMap, setRemarksMap] = useState({});
  const [busyId, setBusyId] = useState('');

  const loadDocuments = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/admin/documents');
      setDocuments(res.documents || []);
    } catch (err) {
      setError(err.message || 'Unable to load student documents.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocuments();
  }, []);

  const handleReview = async (docId, status) => {
    setToast('');
    setError('');
    const remarks = String(remarksMap[docId] || '').trim();
    if ((status === 'REJECTED' || status === 'RESUBMISSION_REQUIRED') && !remarks) {
      setError('Remarks are required when rejecting or requesting resubmission.');
      return;
    }
    setBusyId(docId);
    try {
      await apiRequest(`/admin/documents/${docId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, remarks }),
      });
      setToast(`Document marked as ${status.replace(/_/g, ' ')}.`);
      await loadDocuments();
    } catch (err) {
      setError(err.message || 'Failed to update document status.');
    } finally {
      setBusyId('');
    }
  };

  const handlePreview = async (doc) => {
    setToast('');
    setError('');
    try {
      const blob = await apiRequest(`/admin/documents/${doc._id}/download`, { responseType: 'blob' });
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener,noreferrer');
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      setError(err.message || 'Failed to open document.');
    }
  };

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#2E3192]">Student Documents</h1>
          <p className="text-sm text-slate-600">Review and verify documents submitted by students.</p>
        </div>
        <button type="button" onClick={loadDocuments} className="inline-flex items-center gap-2 rounded-xl border bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" /> {error}
        </div>
      )}
      {toast && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {toast}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Loading student documents...</p>
      ) : documents.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          <FileText className="mx-auto mb-2 h-8 w-8 text-slate-300" />
          No student documents submitted yet.
        </div>
      ) : (
        <div className="space-y-3">
          {documents.map((doc) => (
            <div key={doc._id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-bold text-slate-900">{doc.student?.name || 'Student'} <span className="text-xs font-normal text-slate-500">({doc.student?.email || ''})</span></p>
                  <p className="text-xs text-slate-600">{doc.documentName || doc.title || 'Document'} • {doc.documentType || 'General'}</p>
                </div>
                <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE[doc.status] || STATUS_BADGE.PENDING}`}>
                  {doc.status || 'PENDING'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePreview(doc)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#2E3192] hover:bg-slate-50"
                >
                  Preview / Download
                </button>
                <input
                  type="text"
                  placeholder="Review remarks (required for Reject / Resubmit)"
                  value={remarksMap[doc._id] ?? doc.remarks ?? ''}
                  onChange={(e) => setRemarksMap((m) => ({ ...m, [doc._id]: e.target.value }))}
                  className="flex-1 min-w-[220px] rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
                />
                <button type="button" disabled={busyId === doc._id} onClick={() => handleReview(doc._id, 'APPROVED')} className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 text-xs font-semibold disabled:opacity-50">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                </button>
                <button type="button" disabled={busyId === doc._id} onClick={() => handleReview(doc._id, 'RESUBMISSION_REQUIRED')} className="rounded-xl bg-amber-600 hover:bg-amber-700 text-white px-3 py-1.5 text-xs font-semibold disabled:opacity-50">
                  Resubmit
                </button>
                <button type="button" disabled={busyId === doc._id} onClick={() => handleReview(doc._id, 'REJECTED')} className="inline-flex items-center gap-1 rounded-xl bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 text-xs font-semibold disabled:opacity-50">
                  <XCircle className="h-3.5 w-3.5" /> Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
