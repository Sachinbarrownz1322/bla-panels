'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  FileText,
  Upload,
  Download,
  Trash2,
  CheckCircle2,
  Clock,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { apiRequest } from '../../../lib/api';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

const DOC_TYPES = [
  { value: 'MARKSHEET', label: 'Marksheet' },
  { value: 'COLLEGE_ID', label: 'College ID Card' },
  { value: 'PHOTO', label: 'Passport Photo' },
  { value: 'SIGNATURE', label: 'Signature' },
  { value: 'CERTIFICATE', label: 'Certificate' },
  { value: 'OTHER', label: 'Other Document' },
];

const formatBytes = (bytes) => {
  if (!bytes || Number.isNaN(Number(bytes))) return '—';
  const num = Number(bytes);
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${(num / (1024 * 1024)).toFixed(2)} MB`;
};

const formatDate = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export default function StudentDocumentsPage() {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [docType, setDocType] = useState('MARKSHEET');
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState('');

  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/student/documents');
      setDocs(res.documents || []);
    } catch (err) {
      setError(err.message || 'Unable to load your documents.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const handleUpload = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', message: '' });

    if (!selectedFile) {
      setFeedback({ type: 'error', message: 'Please select a file to upload.' });
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setFeedback({ type: 'error', message: 'File size must be 5 MB or less.' });
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('docType', docType);
      formData.append('file', selectedFile);

      const response = await fetch(`${API_BASE_URL}/student/documents`, {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });

      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(data?.message || `Upload failed (${response.status})`);
      }

      setSelectedFile(null);
      const fileInput = document.getElementById('student-doc-file');
      if (fileInput) fileInput.value = '';

      setFeedback({ type: 'success', message: 'Document uploaded successfully.' });
      await fetchDocuments();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Upload failed.' });
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    setFeedback({ type: '', message: '' });
    setDeletingId(id);
    try {
      await apiRequest(`/student/documents/${id}`, { method: 'DELETE' });
      setFeedback({ type: 'success', message: 'Document deleted successfully.' });
      setDocs((prev) => prev.filter((d) => d._id !== id));
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to delete document.' });
    } finally {
      setDeletingId('');
    }
  };

  return (
    <div className="p-6 sm:p-8 space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#2E3192] to-[#0071BC] rounded-2xl p-6 text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-sky-200">
            Student Records
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight mt-0.5">
            My Documents
          </h1>
          <p className="text-sky-100 text-xs mt-1">
            Upload, view, and download your academic and identity documents.
          </p>
        </div>
        <div className="px-4 py-2.5 bg-white/15 backdrop-blur-sm border border-white/25 rounded-xl">
          <span className="text-[10px] font-bold text-sky-200 block uppercase">
            Uploaded Files
          </span>
          <span className="text-base font-extrabold text-white">
            {docs.length}
          </span>
        </div>
      </div>

      {/* Feedback */}
      {feedback.message && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Upload Form */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <h2 className="text-base font-bold text-slate-900 mb-1">
          Upload Document
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          Accepted formats: PDF, JPG, JPEG, PNG (Max size: 5 MB).
        </p>

        <form onSubmit={handleUpload} className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Document Type
            </label>
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#0071BC] focus:bg-white focus:outline-none"
            >
              {DOC_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Select File
            </label>
            <input
              id="student-doc-file"
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-[#2E3192] hover:file:bg-indigo-100"
            />
          </div>

          <div>
            <button
              type="submit"
              disabled={uploading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#2E3192] hover:bg-[#232678] disabled:opacity-60 text-white font-bold text-xs py-2.5 px-4 transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              {uploading ? 'Uploading...' : 'Upload Document'}
            </button>
          </div>
        </form>
      </div>

      {/* Document List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-bold text-slate-900">
            Uploaded Documents
          </h2>
        </div>

        {loading ? (
          <div className="p-6 space-y-3" aria-busy="true">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 rounded-xl bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-red-50/50">
            <div className="flex items-center gap-2 text-xs text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={fetchDocuments}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-600 text-white text-xs font-bold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        ) : docs.length === 0 ? (
          <div className="p-10 text-center">
            <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <FileText className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-800">
              No documents uploaded yet
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Use the upload form above to submit your documents.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {docs.map((d) => (
              <div
                key={d._id}
                className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold px-2 py-0.5 rounded bg-indigo-50 text-[#2E3192] border border-indigo-200">
                      {d.docType}
                    </span>
                    <span className="text-sm font-semibold text-slate-900 break-all">
                      {d.fileName}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Uploaded: {formatDate(d.createdAt)} • Size: {formatBytes(d.fileSize)}
                  </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  {d.isVerified ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Verified
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                      <Clock className="w-3.5 h-3.5" />
                      Pending
                    </span>
                  )}

                  <a
                    href={`${API_BASE_URL}/student/documents/${d._id}/download`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download
                  </a>

                  {!d.isVerified && (
                    <button
                      type="button"
                      disabled={deletingId === d._id}
                      onClick={() => handleDelete(d._id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {deletingId === d._id ? '...' : 'Delete'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
