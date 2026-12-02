'use client';

import React, { useEffect, useState } from 'react';
import {
  BadgeCheck,
  Plus,
  ShieldOff,
  RotateCcw,
  ExternalLink,
  Printer,
  Eye,
  X,
  Palette,
} from 'lucide-react';
import { apiRequest, WEBSITE_BASE_URL } from '../../../lib/api';
import BrandLoader from '../../../components/shared/BrandLoader';
import CertificateTemplate, {
  CERTIFICATE_CATEGORIES,
  ScaledCertificatePreview,
} from '../../../components/certificates/CertificateTemplate';

export default function AdminCertificatesPage() {
  const [certificates, setCertificates] = useState([]);
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [showDesigner, setShowDesigner] = useState(false);
  const [previewCert, setPreviewCert] = useState(null);
  const [issuing, setIssuing] = useState(false);

  const defaultCat = CERTIFICATE_CATEGORIES[6]; // General Academic
  const [category, setCategory] = useState(defaultCat.id);
  const [theme, setTheme] = useState(defaultCat.theme);

  const [form, setForm] = useState({
    studentId: '',
    courseId: '',
    batchId: '',
    certificateType: 'TRAINING_COMPLETION',
    gradeOrScore: 'A',
    title: 'CERTIFICATE',
    subtitle: 'OF COMPLETION',
    institutionName: 'BARROWNZ LEARNING',
    slogan: 'Educate-Innovate-Connect-Inspire',
    collegeName: '',
    duration: '45 Days',
    startDate: '',
    endDate: '',
    issueDate: new Date().toISOString().slice(0, 10),
    signatoryName: 'Authorized Signatory',
    trainingHeadName: 'Training Head',
    websiteUrl: 'www.barrownz.com',
    signatureUrl: '',
    sealUrl: '',
  });

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [certRes, userRes, courseRes, batchRes] = await Promise.all([
        apiRequest('/certificates'),
        apiRequest('/admin/users?role=STUDENT'),
        apiRequest('/courses'),
        apiRequest('/batches'),
      ]);
      setCertificates(certRes.certificates || []);
      setStudents(userRes.users || []);
      setCourses(courseRes.courses || []);
      setBatches(batchRes.batches || []);
    } catch (err) {
      setError(err.message || 'Failed to load certificates.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCategoryChange = (catId) => {
    setCategory(catId);
    const found = CERTIFICATE_CATEGORIES.find((c) => c.id === catId);
    if (found) setTheme({ ...found.theme });
  };

  const selectedStudent = students.find((s) => s._id === form.studentId);
  const selectedCourse = courses.find((c) => c._id === form.courseId);

  const handleIssue = async (e) => {
    e.preventDefault();
    if (issuing) return;
    setError('');
    setMessage('');
    setIssuing(true);
    try {
      const res = await apiRequest('/certificates', {
        method: 'POST',
        body: JSON.stringify({
          studentId: form.studentId,
          courseId: form.courseId,
          batchId: form.batchId || null,
          certificateType: form.certificateType,
          gradeOrScore: form.gradeOrScore,
          issueDate: form.issueDate || undefined,
          category,
          themeConfig: theme,
          templateConfig: {
            title: form.title,
            subtitle: form.subtitle,
            institutionName: form.institutionName,
            slogan: form.slogan,
            collegeName: form.collegeName,
            duration: form.duration,
            startDate: form.startDate,
            endDate: form.endDate,
            signatoryName: form.signatoryName,
            trainingHeadName: form.trainingHeadName,
            websiteUrl: form.websiteUrl,
            signatureUrl: form.signatureUrl,
            sealUrl: form.sealUrl,
          },
        }),
      });
      setMessage(`Certificate ${res.certificate?.certificateId} issued successfully.`);
      setShowDesigner(false);
      setPreviewCert(res.certificate);
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to issue certificate.');
    } finally {
      setIssuing(false);
    }
  };

  const handleRevokeToggle = async (cert) => {
    setError('');
    setMessage('');
    try {
      const res = await apiRequest(`/certificates/${cert._id}/revoke`, {
        method: 'PATCH',
        body: JSON.stringify({
          isRevoked: !cert.isRevoked,
          revocationReason: !cert.isRevoked ? 'Revoked by Admin' : '',
        }),
      });
      setMessage(res.message || 'Certificate status updated.');
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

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
          #bla-cert-print-area,
          #bla-cert-print-area * {
            visibility: visible;
          }
          #bla-cert-print-area {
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

      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-xl font-bold text-[#2E3192]">
            Certificate Designer &amp; Registry
          </h1>
          <p className="text-xs text-slate-500">
            Design themed BLA certificates, preview live A4 Landscape layouts, and issue QR-verified credentials.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowDesigner((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2E3192] hover:bg-[#0071BC] text-white text-xs font-bold transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {showDesigner ? 'Close Designer' : 'Design & Issue Certificate'}
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium print:hidden">
          {error}
        </div>
      )}
      {message && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium print:hidden">
          {message}
        </div>
      )}

      {/* Certificate Designer */}
      {showDesigner && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 print:hidden">
          {/* Left Controls */}
          <form
            onSubmit={handleIssue}
            className="xl:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h2 className="font-bold text-sm text-[#2E3192] flex items-center gap-2">
                <Palette className="w-4 h-4" />
                Certificate Configuration
              </h2>
              <button
                type="button"
                onClick={() => handleCategoryChange(category)}
                className="text-[11px] font-semibold text-[#0071BC] hover:underline cursor-pointer"
              >
                Reset Theme
              </button>
            </div>

            <div>
              <label className="block font-bold mb-1">Category *</label>
              <select
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50"
              >
                {CERTIFICATE_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {[
                { key: 'primary', label: 'Primary' },
                { key: 'secondary', label: 'Secondary' },
                { key: 'accent', label: 'Accent' },
                { key: 'background', label: 'Bg' },
              ].map((c) => (
                <div key={c.key}>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">
                    {c.label}
                  </label>
                  <input
                    type="color"
                    value={theme[c.key] || '#004AAD'}
                    onChange={(e) =>
                      setTheme((prev) => ({ ...prev, [c.key]: e.target.value }))
                    }
                    className="w-full h-8 rounded cursor-pointer border border-slate-200"
                  />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold mb-1">Student *</label>
                <select
                  required
                  value={form.studentId}
                  onChange={(e) => setForm({ ...form, studentId: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                >
                  <option value="">Select Student</option>
                  {students.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name} ({s.email})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">Course *</label>
                <select
                  required
                  value={form.courseId}
                  onChange={(e) => setForm({ ...form, courseId: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                >
                  <option value="">Select Course</option>
                  {courses.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold mb-1">College / Institute</label>
                <input
                  value={form.collegeName}
                  onChange={(e) => setForm({ ...form, collegeName: e.target.value })}
                  placeholder="Student's college"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Duration</label>
                <input
                  value={form.duration}
                  onChange={(e) => setForm({ ...form, duration: e.target.value })}
                  placeholder="e.g. 45 Days"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block font-bold mb-1">Start Date</label>
                <input
                  type="date"
                  value={form.startDate}
                  onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                  className="w-full px-2 py-2 rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">End Date</label>
                <input
                  type="date"
                  value={form.endDate}
                  onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                  className="w-full px-2 py-2 rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Issue Date</label>
                <input
                  type="date"
                  value={form.issueDate}
                  onChange={(e) => setForm({ ...form, issueDate: e.target.value })}
                  className="w-full px-2 py-2 rounded-lg border border-slate-200"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold mb-1">Signatory Name</label>
                <input
                  value={form.signatoryName}
                  onChange={(e) => setForm({ ...form, signatoryName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Grade / Score</label>
                <input
                  value={form.gradeOrScore}
                  onChange={(e) => setForm({ ...form, gradeOrScore: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={issuing}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold cursor-pointer"
            >
              {issuing ? 'Issuing Certificate...' : 'Issue Certificate'}
            </button>
          </form>

          {/* Right Live Preview */}
          <div className="xl:col-span-7 bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-600 uppercase">
                Live A4 Landscape Preview ({category})
              </span>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0071BC] text-white text-xs font-bold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print / Save PDF
              </button>
            </div>
            <div id="bla-cert-print-area">
              <CertificateTemplate
                theme={theme}
                data={{
                  title: form.title,
                  subtitle: form.subtitle,
                  institutionName: form.institutionName,
                  slogan: form.slogan,
                  studentName: selectedStudent?.name || 'Student Name',
                  collegeName: form.collegeName || 'College / Institute',
                  courseName: selectedCourse?.title || 'Course / Program',
                  duration: form.duration,
                  startDate: form.startDate || 'DD-MM-YYYY',
                  endDate: form.endDate || 'DD-MM-YYYY',
                  issueDate: form.issueDate || 'DD-MM-YYYY',
                  signatoryName: form.signatoryName,
                  trainingHeadName: form.trainingHeadName,
                  websiteUrl: form.websiteUrl,
                  certificateId: 'BLA-2026-PREVIEW',
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Issued Certificates Table */}
      {loading ? (
        <div className="py-10 flex justify-center print:hidden">
          <BrandLoader size="md" label="Loading certificates..." />
        </div>
      ) : certificates.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2 print:hidden">
          <BadgeCheck className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-700">No certificates issued yet</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto print:hidden">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b text-slate-600">
              <tr>
                <th className="py-3 px-4">Certificate ID</th>
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">Course</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {certificates.map((c) => (
                <tr key={c._id}>
                  <td className="py-3 px-4 font-mono font-bold text-[#0071BC]">
                    {c.certificateId}
                  </td>
                  <td className="py-3 px-4 font-semibold">{c.studentName}</td>
                  <td className="py-3 px-4">{c.course?.title || c.courseTitle || '—'}</td>
                  <td className="py-3 px-4">
                    {c.isRevoked ? (
                      <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-bold text-[10px]">
                        REVOKED
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold text-[10px]">
                        VALID
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => setPreviewCert(c)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-[#2E3192] font-semibold cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Preview / PDF
                    </button>
                    <a
                      href={`${WEBSITE_BASE_URL}/Home/VerifyCertificate?id=${encodeURIComponent(c.certificateId)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Verify
                    </a>
                    <button
                      type="button"
                      onClick={() => handleRevokeToggle(c)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                        c.isRevoked
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {c.isRevoked ? (
                        <>
                          <RotateCcw className="w-3.5 h-3.5" /> Restore
                        </>
                      ) : (
                        <>
                          <ShieldOff className="w-3.5 h-3.5" /> Revoke
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Preview & Print Modal */}
      {previewCert && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-5xl w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between print:hidden">
              <h3 className="text-sm font-bold text-[#2E3192]">
                Certificate Preview — {previewCert.certificateId}
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2E3192] text-white text-xs font-bold cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  Download PDF / Print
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
            <div id="bla-cert-print-area">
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
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
