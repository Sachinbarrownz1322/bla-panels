'use client';

import React, { useEffect, useState } from 'react';
import { Award, Download, RotateCcw, Search, RefreshCw, Eye, Pencil, Trash2 } from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import CertificateTemplate, {
  CERTIFICATE_THEME_PRESETS,
  ScaledCertificatePreview,
} from '../../../components/certificates/CertificateTemplate';
import { buildCertificateFilename, downloadCertificatePdf } from '../../../lib/certificatePdf';

const CERTIFICATE_TYPES = [
  { value: 'TRAINING_COMPLETION', label: 'Training Completion' },
  { value: 'INTERNSHIP', label: 'Internship' },
  { value: 'WORKSHOP', label: 'Workshop' },
  { value: 'INDUSTRIAL_VISIT', label: 'Industrial Visit' },
  { value: 'MERIT', label: 'Merit' },
];

const DEFAULT_THEME = CERTIFICATE_THEME_PRESETS[0].theme;

function sanitizeFilenamePart(val) {
  return String(val || 'Unknown')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'Unknown';
}

export default function HRCertificatesPage() {
  const [students, setStudents] = useState([]);
  const [studentQuery, setStudentQuery] = useState('');
  const [courses, setCourses] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [manualModeEnabled, setManualModeEnabled] = useState(true);

  useEffect(() => {
    apiRequest('/certificates/admin-settings')
      .then((res) => {
        if (res?.settings && typeof res.settings.manualStudentCertificateEnabled === 'boolean') {
          setManualModeEnabled(res.settings.manualStudentCertificateEnabled);
        }
      })
      .catch(() => {});
  }, []);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const [entryMode, setEntryMode] = useState('manual'); // 'select' | 'manual'
  const [selectedPreset, setSelectedPreset] = useState(CERTIFICATE_THEME_PRESETS[0].id);
  const [theme, setTheme] = useState({ ...DEFAULT_THEME });
  const [otpSending, setOtpSending] = useState(false);
  const [otpSentMsg, setOtpSentMsg] = useState('');
  const [otpModalOpen, setOtpModalOpen] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpModalError, setOtpModalError] = useState('');
  const [duplicateModalMsg, setDuplicateModalMsg] = useState('');
  const [emailHistoryModal, setEmailHistoryModal] = useState(null);
  const [issuedSuccessModal, setIssuedSuccessModal] = useState(null);
  const [userRole, setUserRole] = useState('HR');
  const [showDeleted, setShowDeleted] = useState(false);
  const [viewCert, setViewCert] = useState(null);
  const [editCert, setEditCert] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [editSaving, setEditSaving] = useState(false);
  const [deleteConfirmCert, setDeleteConfirmCert] = useState(null);
  const [form, setForm] = useState({
    certificateId: '',
    studentId: '',
    studentName: '',
    studentEmail: '',
    studentCustomId: '',
    studentStream: '',
    studentCollege: '',
    courseId: '',
    courseTitle: '',
    otp: '',
    certificateType: 'TRAINING_COMPLETION',
    trainingStartDate: '',
    trainingEndDate: '',
    duration: '',
    gradeOrScore: 'A',
    issueDate: new Date().toISOString().slice(0, 10),
  });

  const [printCert, setPrintCert] = useState(null);
  const [printPdfJob, setPrintPdfJob] = useState(null);

  const isAdmin = userRole === 'ADMIN' || userRole === 'SUPER_ADMIN';

  const loadData = async (includeDel = showDeleted) => {
    setLoading(true);
    try {
      const [meRes, studRes, courseRes, certRes] = await Promise.all([
        apiRequest('/auth/me').catch(() => null),
        apiRequest('/certificates/students'),
        apiRequest('/courses'),
        apiRequest(`/certificates${includeDel ? '?includeDeleted=true' : ''}`),
      ]);
      if (meRes?.user?.roleName) setUserRole(meRes.user.roleName);
      setStudents(studRes.students || []);
      setCourses(courseRes.courses || []);
      setCertificates(certRes.certificates || []);
    } catch (err) {
      setError(err.message || 'Failed to load certificate data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(showDeleted);
  }, [showDeleted]);

  const searchStudents = async (q) => {
    setStudentQuery(q);
    try {
      const res = await apiRequest(`/certificates/students?q=${encodeURIComponent(q)}`);
      setStudents(res.students || []);
    } catch {
      // ignore transient search errors
    }
  };

  const selectedStudent = students.find((s) => s._id === form.studentId);
  const selectedCourse = courses.find((c) => c._id === form.courseId);

  const triggerLocalPdfDownload = async (cert, studentObj, courseObj) => {
    const filename = buildCertificateFilename(cert, studentObj);
    setPrintCert({
      ...(cert.templateConfig || {}),
      ...cert,
      courseTitle: courseObj?.title || cert.course?.title || cert.courseTitle || 'Course',
      theme: cert.themeConfig || theme,
    });
    setPrintPdfJob({ filename });
  };

  useEffect(() => {
    if (!printPdfJob) return;
    let active = true;
    const generate = async () => {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      if (!active) return;
      try {
        const el = document.getElementById('hr-print-certificate-inner');
        await downloadCertificatePdf(el, printPdfJob.filename);
      } catch (err) {
        setError(err.message || 'Failed to generate PDF');
      } finally {
        setPrintPdfJob(null);
      }
    };
    generate();
    return () => { active = false; };
  }, [printPdfJob]);

  const handleSendOtp = async () => {
    const targetEmail = entryMode === 'manual' ? form.studentEmail : selectedStudent?.email;
    const targetName = entryMode === 'manual' ? form.studentName : (selectedStudent?.otrProfile?.fullName || selectedStudent?.name);
    if (!targetEmail) {
      setError('Please enter or select a student email to send OTP.');
      return;
    }
    setError('');
    setOtpSentMsg('');
    setOtpModalError('');
    setOtpVerified(false);
    setOtpSending(true);
    try {
      const res = await apiRequest('/certificates/send-otp', {
        method: 'POST',
        body: JSON.stringify({ email: targetEmail, studentName: targetName || 'Student' }),
      });
      setOtpSentMsg(res.message || `OTP sent to ${targetEmail}`);
      setOtpModalOpen(true);
    } catch (err) {
      setError(err.message || 'Failed to send OTP');
    } finally {
      setOtpSending(false);
    }
  };

  const handleVerifyOtpModal = async (e) => {
    e.preventDefault();
    const targetEmail = entryMode === 'manual' ? form.studentEmail : selectedStudent?.email;
    if (!form.otp || form.otp.trim().length !== 6) {
      setOtpModalError('Please enter a valid 6-digit OTP.');
      return;
    }
    setOtpModalError('');
    setOtpVerifying(true);
    try {
      await apiRequest('/certificates/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ email: targetEmail, otp: form.otp.trim() }),
      });
      setOtpVerified(true);
      setOtpModalOpen(false);
      setMsg('Student OTP verified! You can now click Submit & Issue Certificate.');

      // Check existing certificate count for this email
      if (targetEmail) {
        try {
          const hist = await apiRequest(`/certificates/history-by-email?email=${encodeURIComponent(targetEmail)}`);
          if (hist?.count > 0) {
            setEmailHistoryModal({
              email: targetEmail,
              count: hist.count,
              nextNumber: hist.nextNumber,
              certificates: hist.certificates || [],
              pendingSubmit: false,
            });
          }
        } catch {
          // ignore non-blocking history check
        }
      }
    } catch (err) {
      setOtpModalError(err.message || 'Invalid or expired OTP');
    } finally {
      setOtpVerifying(false);
    }
  };

  const submitCertificatePayload = async (allowAdditional = false) => {
    setError('');
    setMsg('');

    const payload = {
      certificateId: form.certificateId.trim() || undefined,
      certificateType: form.certificateType,
      gradeOrScore: form.gradeOrScore,
      issueDate: form.issueDate,
      trainingStartDate: form.trainingStartDate || null,
      trainingEndDate: form.trainingEndDate || null,
      duration: form.duration,
      themeConfig: theme,
      templateConfig: {
        studentStream: form.studentStream.trim(),
        studentCollege: form.studentCollege.trim(),
      },
      otp: form.otp || undefined,
      allowAdditional,
    };

    if (entryMode === 'select') {
      if (!form.studentId || !form.courseId) {
        setError('Please select both a student and a course.');
        return;
      }
      payload.studentId = form.studentId;
      payload.courseId = form.courseId;
    } else {
      if (!form.studentName.trim() || !form.studentEmail.trim() || !form.courseTitle.trim()) {
        setError('Please enter Student Name, Student Email, and Course / Program Title.');
        return;
      }
      payload.studentName = form.studentName.trim();
      payload.studentEmail = form.studentEmail.trim();
      payload.studentCustomId = form.studentCustomId.trim();
      payload.courseTitle = form.courseTitle.trim();
    }

    setSubmitting(true);
    try {
      const res = await apiRequest('/certificates', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setMsg(res.message || 'Certificate issued and shared via email');
      setIssuedSuccessModal({
        certificateId: res.certificate?.certificateId,
        certificateNumber: res.certificateNumber || 1,
        totalForEmail: res.totalForEmail || 1,
        studentName: res.certificate?.studentName,
        certificateType: res.certificate?.certificateType,
        courseTitle: res.certificate?.courseTitle || selectedCourse?.title || form.courseTitle,
      });
      await loadData();
      if (res.certificate) {
        triggerLocalPdfDownload(
          res.certificate,
          entryMode === 'select' ? selectedStudent : { name: form.studentName, otrProfile: { otrNumber: form.studentCustomId } },
          entryMode === 'select' ? selectedCourse : { title: form.courseTitle }
        );
      }
    } catch (err) {
      const errMsg = err.message || 'Failed to issue certificate';
      if (/already|duplicate|exists/i.test(errMsg)) {
        setDuplicateModalMsg(errMsg);
      } else {
        setError(errMsg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleIssue = async (e) => {
    e.preventDefault();
    const targetEmail = entryMode === 'manual' ? form.studentEmail.trim() : selectedStudent?.email;
    if (targetEmail) {
      try {
        const hist = await apiRequest(`/certificates/history-by-email?email=${encodeURIComponent(targetEmail)}`);
        if (hist?.count > 0) {
          setEmailHistoryModal({
            email: targetEmail,
            count: hist.count,
            nextNumber: hist.nextNumber,
            certificates: hist.certificates || [],
            pendingSubmit: true,
          });
          return;
        }
      } catch {
        // proceed if check fails
      }
    }
    await submitCertificatePayload(false);
  };

  const handleRevokeToggle = async (cert) => {
    const nextRevoked = !cert.isRevoked;
    const reason = nextRevoked ? window.prompt('Enter revocation reason:', 'Administrative revocation') : '';
    if (nextRevoked && reason === null) return;
    try {
      await apiRequest(`/certificates/${cert._id}/revoke`, {
        method: 'PATCH',
        body: JSON.stringify({ isRevoked: nextRevoked, revocationReason: reason || '' }),
      });
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to update certificate status');
    }
  };

  const handleRetryNotification = async (certId) => {
    try {
      await apiRequest(`/certificates/${certId}/retry-notification`, { method: 'POST' });
      setMsg('Notification retry completed.');
      await loadData();
    } catch (err) {
      setError(err.message || 'Notification retry failed');
    }
  };

  const openEditModal = (cert) => {
    setEditCert(cert);
    setEditForm({
      studentName: cert.studentName || '',
      studentEmail: cert.studentEmail || cert.user?.email || '',
      studentCustomId: cert.studentCustomId || '',
      courseTitle: cert.course?.title || cert.courseTitle || '',
      certificateType: cert.certificateType || 'TRAINING_COMPLETION',
      gradeOrScore: cert.gradeOrScore || 'A',
      duration: cert.duration || '',
      trainingStartDate: cert.trainingStartDate ? new Date(cert.trainingStartDate).toISOString().slice(0, 10) : '',
      trainingEndDate: cert.trainingEndDate ? new Date(cert.trainingEndDate).toISOString().slice(0, 10) : '',
      issueDate: cert.issueDate ? new Date(cert.issueDate).toISOString().slice(0, 10) : '',
      studentStream: cert.templateConfig?.studentStream || '',
      studentCollege: cert.templateConfig?.studentCollege || '',
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editCert) return;
    setEditSaving(true);
    setError('');
    try {
      const res = await apiRequest(`/certificates/${editCert._id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          ...editForm,
          trainingStartDate: editForm.trainingStartDate || null,
          trainingEndDate: editForm.trainingEndDate || null,
        }),
      });
      setMsg(res.message || 'Certificate updated');
      setEditCert(null);
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to update certificate');
    } finally {
      setEditSaving(false);
    }
  };

  const handleSoftDelete = async () => {
    if (!deleteConfirmCert) return;
    setError('');
    try {
      const res = await apiRequest(`/certificates/${deleteConfirmCert._id}`, { method: 'DELETE' });
      setMsg(res.message || 'Certificate hidden from screen (retained in database)');
      setDeleteConfirmCert(null);
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to delete certificate');
    }
  };

  const handleRestoreDeleted = async (certId) => {
    try {
      const res = await apiRequest(`/certificates/${certId}/restore`, { method: 'PATCH' });
      setMsg(res.message || 'Certificate restored');
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to restore certificate');
    }
  };

  const previewData = {
    certificateId: form.certificateId.trim() || 'BLA-CERT-PREVIEW',
    studentName:
      entryMode === 'manual'
        ? form.studentName || 'Student Name'
        : selectedStudent?.otrProfile?.fullName || selectedStudent?.name || 'Student Name',
    studentStream: form.studentStream,
    studentCollege: form.studentCollege,
    courseTitle:
      entryMode === 'manual'
        ? form.courseTitle || 'Course / Program Title'
        : selectedCourse?.title || 'Course / Program Title',
    certificateType: form.certificateType,
    gradeOrScore: form.gradeOrScore,
    issueDate: form.issueDate,
    trainingStartDate: form.trainingStartDate,
    trainingEndDate: form.trainingEndDate,
    duration: form.duration,
  };

  return (
    <div className="space-y-6">
      <style jsx global>{`
        @media print {
          @page {
            size: A4 landscape;
            margin: 0;
          }
          body * {
            visibility: hidden;
          }
          #hr-print-certificate,
          #hr-print-certificate * {
            visibility: visible;
          }
          #hr-print-certificate {
            position: fixed;
            left: 0;
            top: 0;
            width: 100vw;
            height: 100vh;
          }
        }
      `}</style>

      {printCert && (
        <div className="fixed -left-[9999px] top-0 w-[1123px] bg-white pointer-events-none">
          <div id="hr-print-certificate-inner">
            <CertificateTemplate data={printCert} theme={printCert.theme || theme} />
          </div>
        </div>
      )}

      {/* OTP Verification Modal */}
      {otpModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-slate-200">
            <h3 className="text-lg font-bold text-[#2E3192]">Verify Student Email OTP</h3>
            <p className="text-xs text-slate-600">
              {otpSentMsg || 'Enter the 6-digit OTP sent to the student email to authorize certificate generation.'}
            </p>
            {otpModalError && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {otpModalError}
              </div>
            )}
            <form onSubmit={handleVerifyOtpModal} className="space-y-4">
              <input
                type="text"
                maxLength={6}
                autoFocus
                placeholder="Enter 6-digit OTP"
                value={form.otp}
                onChange={(e) => setForm({ ...form, otp: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-center text-lg font-mono tracking-[0.3em]"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOtpModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={otpVerifying}
                  className="px-5 py-2 rounded-xl bg-[#0071BC] hover:bg-[#005a96] disabled:opacity-50 text-white text-xs font-bold"
                >
                  {otpVerifying ? 'Verifying...' : 'Verify & Continue'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Duplicate / Already Issued Modal */}
      {duplicateModalMsg && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-amber-200">
            <h3 className="text-lg font-bold text-amber-700">Certificate Already Issued / Duplicate</h3>
            <p className="text-sm text-slate-700">{duplicateModalMsg}</p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setDuplicateModalMsg('')}
                className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold"
              >
                OK, Got It
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Email Certificate History & Multi-Certificate Confirmation Modal */}
      {emailHistoryModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 border border-indigo-200">
            <h3 className="text-lg font-bold text-[#2E3192]">
              Existing Certificates Found ({emailHistoryModal.count})
            </h3>
            <p className="text-sm text-slate-700">
              Email <span className="font-semibold">{emailHistoryModal.email}</span> already has{' '}
              <strong>{emailHistoryModal.count}</strong> certificate(s) issued.{' '}
              {emailHistoryModal.pendingSubmit
                ? `Issuing now will generate Certificate #${emailHistoryModal.nextNumber}.`
                : `Your next issuance will be Certificate #${emailHistoryModal.nextNumber}.`}
            </p>
            <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100 text-xs">
              {emailHistoryModal.certificates.map((c, idx) => (
                <div key={c._id || c.certificateId} className="p-2.5 flex items-center justify-between gap-2">
                  <div>
                    <span className="font-mono font-bold text-[#2E3192]">#{emailHistoryModal.count - idx} • {c.certificateId}</span>
                    <div className="text-slate-600">{c.course?.title || c.courseTitle || '—'}</div>
                  </div>
                  <div className="text-right">
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 font-semibold text-slate-700">{c.certificateType}</span>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {c.issueDate ? new Date(c.issueDate).toLocaleDateString('en-IN') : ''}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEmailHistoryModal(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              {emailHistoryModal.pendingSubmit ? (
                <button
                  type="button"
                  onClick={() => {
                    setEmailHistoryModal(null);
                    submitCertificatePayload(true);
                  }}
                  className="px-5 py-2 rounded-xl bg-[#0071BC] hover:bg-[#005a96] text-white text-xs font-bold"
                >
                  Proceed & Issue Certificate #{emailHistoryModal.nextNumber}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setEmailHistoryModal(null)}
                  className="px-5 py-2 rounded-xl bg-[#0071BC] hover:bg-[#005a96] text-white text-xs font-bold"
                >
                  OK, Continue
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Issued Success Popup */}
      {issuedSuccessModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-emerald-200">
            <h3 className="text-lg font-bold text-emerald-700">
              Certificate #{issuedSuccessModal.certificateNumber} Issued!
            </h3>
            <div className="text-sm text-slate-700 space-y-1">
              <p><strong>Certificate ID:</strong> <span className="font-mono">{issuedSuccessModal.certificateId}</span></p>
              <p><strong>Student:</strong> {issuedSuccessModal.studentName}</p>
              <p><strong>Type:</strong> {String(issuedSuccessModal.certificateType || '').replace(/_/g, ' ')}</p>
              <p><strong>Course:</strong> {issuedSuccessModal.courseTitle}</p>
              <p><strong>Total Certificates for This Email:</strong> {issuedSuccessModal.totalForEmail}</p>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setIssuedSuccessModal(null)}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-[#2E3192]">HR Certificate Management</h1>
            <p className="text-xs text-slate-500 mt-1">Issue official BLA certificates with live theme preview and automatic A4 landscape PDF download.</p>
          </div>
          <span
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold border ${
              manualModeEnabled
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-rose-50 text-rose-700 border-rose-200'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${manualModeEnabled ? 'bg-emerald-500' : 'bg-rose-500'}`} />
            Manual Mode: {manualModeEnabled ? 'Enabled' : 'Disabled by Admin'}
          </span>
        </div>
        <p className="text-sm text-slate-600 mt-1">
          Issue official BLA certificates with live theme preview and automatic A4 landscape PDF download.
        </p>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">{msg}</div>}
      {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium">{error}</div>}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <form onSubmit={handleIssue} className="xl:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <Award className="w-4 h-4 text-[#0071BC]" />
              Issue New Certificate
            </h2>
            <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setEntryMode('manual')}
                className={`px-2.5 py-1 rounded-md transition ${entryMode === 'manual' ? 'bg-[#0071BC] text-white' : 'text-slate-600'}`}
              >
                Manual Entry
              </button>
              <button
                type="button"
                onClick={() => setEntryMode('select')}
                className={`px-2.5 py-1 rounded-md transition ${entryMode === 'select' ? 'bg-[#0071BC] text-white' : 'text-slate-600'}`}
              >
                Select Existing
              </button>
            </div>
          </div>

          {entryMode === 'select' ? (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Search Student</label>
                <div className="relative mb-2">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={studentQuery}
                    onChange={(e) => searchStudents(e.target.value)}
                    placeholder="Search by name, email, or phone..."
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-sm"
                  />
                </div>
                <select
                  required
                  value={form.studentId}
                  onChange={(e) => {
                    const sid = e.target.value;
                    const found = students.find((s) => s._id === sid);
                    setForm({
                      ...form,
                      studentId: sid,
                      studentStream: found?.otrProfile?.stream || found?.otrProfile?.course || '',
                      studentCollege: found?.otrProfile?.collegeName || found?.otrProfile?.institutionName || '',
                    });
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                >
                  <option value="">-- Select Student --</option>
                  {students.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.otrProfile?.fullName || s.name} ({s.email})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Stream / Degree</label>
                  <input
                    type="text"
                    value={form.studentStream}
                    onChange={(e) => setForm({ ...form, studentStream: e.target.value })}
                    placeholder="e.g. BCA / B.Tech"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">College / Institution</label>
                  <input
                    type="text"
                    value={form.studentCollege}
                    onChange={(e) => setForm({ ...form, studentCollege: e.target.value })}
                    placeholder="Enter college or industry name"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Course / Program</label>
                <select
                  required
                  value={form.courseId}
                  onChange={(e) => setForm({ ...form, courseId: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                >
                  <option value="">-- Select Course --</option>
                  {courses.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.title} ({c.code})
                    </option>
                  ))}
                </select>
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Student Full Name *</label>
                <input
                  required
                  type="text"
                  placeholder="Enter student full name"
                  value={form.studentName}
                  onChange={(e) => setForm({ ...form, studentName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Student Email *</label>
                  <input
                    required
                    type="email"
                    placeholder="student@example.com"
                    value={form.studentEmail}
                    onChange={(e) => setForm({ ...form, studentEmail: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Student ID / OTR</label>
                  <input
                    type="text"
                    placeholder="e.g. BLA-2026-001"
                    value={form.studentCustomId}
                    onChange={(e) => setForm({ ...form, studentCustomId: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Stream / Degree</label>
                  <input
                    type="text"
                    placeholder="e.g. BCA / B.Tech"
                    value={form.studentStream}
                    onChange={(e) => setForm({ ...form, studentStream: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">College / Institution</label>
                  <input
                    type="text"
                    placeholder="e.g. M.L.K.(PG) College"
                    value={form.studentCollege}
                    onChange={(e) => setForm({ ...form, studentCollege: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Course / Program Title *</label>
                <input
                  required
                  type="text"
                  placeholder="e.g. Full Stack Web Development"
                  value={form.courseTitle}
                  onChange={(e) => setForm({ ...form, courseTitle: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                />
              </div>
            </div>
          )}

          {/* Student Email OTP Verification */}
          <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-200 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-700">Student Email OTP (Generation & Mail Share)</span>
              <button
                type="button"
                disabled={otpSending}
                onClick={handleSendOtp}
                className="px-3 py-1 rounded-lg bg-[#2E3192] hover:bg-[#0071BC] disabled:opacity-50 text-white text-xs font-bold"
              >
                {otpSending ? 'Sending...' : 'Send OTP'}
              </button>
            </div>
            {otpVerified && <p className="text-xs text-emerald-700 font-bold">✓ Student OTP Verified</p>}
            {!otpVerified && otpSentMsg && <p className="text-xs text-emerald-700 font-medium">{otpSentMsg}</p>}
            <input
              type="text"
              maxLength={6}
              placeholder="Enter 6-digit OTP sent to student email"
              value={form.otp}
              onChange={(e) => setForm({ ...form, otp: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm font-mono"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Certificate ID (Optional)</label>
              <input
                type="text"
                placeholder="Auto-generate if blank (e.g. BLA0609)"
                value={form.certificateId}
                onChange={(e) => setForm({ ...form, certificateId: e.target.value.toUpperCase() })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm font-mono uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Certificate Type</label>
              <select
                value={form.certificateType}
                onChange={(e) => setForm({ ...form, certificateType: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
              >
                {CERTIFICATE_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Grade / Score</label>
              <input
                type="text"
                value={form.gradeOrScore}
                onChange={(e) => setForm({ ...form, gradeOrScore: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Duration</label>
              <input
                type="text"
                placeholder="e.g. 6 Weeks / 45 Days"
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Training Start Date</label>
              <input
                type="date"
                value={form.trainingStartDate}
                onChange={(e) => setForm({ ...form, trainingStartDate: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Training End Date</label>
              <input
                type="date"
                value={form.trainingEndDate}
                onChange={(e) => setForm({ ...form, trainingEndDate: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Issue Date</label>
            <input
              type="date"
              value={form.issueDate}
              onChange={(e) => setForm({ ...form, issueDate: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
            />
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">Certificate Color Theme</label>
              <button
                type="button"
                onClick={() => {
                  setSelectedPreset(CERTIFICATE_THEME_PRESETS[0].id);
                  setTheme({ ...DEFAULT_THEME });
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0071BC] hover:underline"
              >
                <RotateCcw className="w-3 h-3" />
                Reset Theme
              </button>
            </div>
            <select
              value={selectedPreset}
              onChange={(e) => {
                const val = e.target.value;
                setSelectedPreset(val);
                const found = CERTIFICATE_THEME_PRESETS.find((p) => p.id === val);
                if (found) setTheme({ ...found.theme });
              }}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
            >
              {CERTIFICATE_THEME_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
              <option value="custom">Custom Colors</option>
            </select>

            <div className="grid grid-cols-4 gap-2">
              {['primary', 'secondary', 'accent', 'background'].map((key) => (
                <label key={key} className="flex flex-col items-center gap-1 text-[11px] text-slate-600 capitalize">
                  <input
                    type="color"
                    value={theme[key]}
                    onChange={(e) => {
                      setSelectedPreset('custom');
                      setTheme({ ...theme, [key]: e.target.value });
                    }}
                    className="w-full h-8 rounded cursor-pointer border border-slate-200"
                  />
                  {key}
                </label>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-[#0071BC] hover:bg-[#005a96] disabled:opacity-50 text-white font-bold text-sm transition"
          >
            {submitting ? 'Issuing Certificate...' : 'Submit & Issue Certificate'}
          </button>
        </form>

        <div className="xl:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h2 className="text-base font-bold text-slate-800 mb-3">Live Certificate Preview</h2>
          <div className="border border-slate-200 rounded-xl bg-slate-50 p-3">
            <ScaledCertificatePreview data={previewData} theme={theme} />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="text-base font-bold text-slate-800">Issued Certificates</h2>
          {isAdmin && (
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={showDeleted}
                onChange={(e) => setShowDeleted(e.target.checked)}
                className="rounded border-slate-300"
              />
              Show Hidden / Deleted (Admin)
            </label>
          )}
        </div>
        {loading ? (
          <p className="text-sm text-slate-500">Loading...</p>
        ) : certificates.length === 0 ? (
          <p className="text-sm text-slate-500">No certificates issued yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2.5 pr-4">ID</th>
                  <th className="py-2.5 pr-4">Student</th>
                  <th className="py-2.5 pr-4">Course</th>
                  <th className="py-2.5 pr-4">Type</th>
                  <th className="py-2.5 pr-4">Issued By</th>
                  <th className="py-2.5 pr-4">Notification</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {certificates.map((cert) => (
                  <tr key={cert._id} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-4 font-mono text-xs font-bold text-[#2E3192]">{cert.certificateId}</td>
                    <td className="py-2.5 pr-4 font-medium">{cert.studentName}</td>
                    <td className="py-2.5 pr-4 text-slate-600">{cert.course?.title || cert.courseTitle || '—'}</td>
                    <td className="py-2.5 pr-4 text-xs">{cert.certificateType}</td>
                    <td className="py-2.5 pr-4 text-xs text-slate-700">
                      {cert.issuedBy?.name ? (
                        <span>
                          {cert.issuedBy.name}{' '}
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 text-[10px] font-bold text-slate-600">
                            {cert.issuedBy.roleName || 'STAFF'}
                          </span>
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-2.5 pr-4 text-xs">
                      <span className="font-semibold">{cert.notificationStatus || 'SENT'}</span>
                      {(cert.notificationStatus === 'FAILED' || cert.emailStatus === 'FAILED') && (
                        <button
                          type="button"
                          onClick={() => handleRetryNotification(cert._id)}
                          className="ml-2 inline-flex items-center gap-1 text-[#0071BC] hover:underline font-bold"
                        >
                          <RefreshCw className="w-3 h-3" /> Retry
                        </button>
                      )}
                    </td>
                    <td className="py-2.5 pr-4">
                      {cert.isDeleted ? (
                        <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-slate-200 text-slate-700">Hidden</span>
                      ) : cert.isRevoked ? (
                        <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-rose-100 text-rose-700">Revoked</span>
                      ) : (
                        <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-emerald-100 text-emerald-700">Valid</span>
                      )}
                    </td>
                    <td className="py-2.5 flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setViewCert(cert)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-xs font-semibold text-[#0071BC]"
                        title="View Certificate"
                      >
                        <Eye className="w-3.5 h-3.5" /> View
                      </button>
                      {!cert.isDeleted && (
                        <button
                          type="button"
                          onClick={() => openEditModal(cert)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-xs font-semibold text-amber-700"
                          title="Edit Certificate"
                        >
                          <Pencil className="w-3.5 h-3.5" /> Edit
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => triggerLocalPdfDownload(cert, cert.user, cert.course)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
                        title="Download PDF"
                      >
                        <Download className="w-3.5 h-3.5" /> PDF
                      </button>
                      {!cert.isDeleted ? (
                        <button
                          type="button"
                          onClick={() => setDeleteConfirmCert(cert)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700"
                          title="Disable from screen (kept in DB)"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      ) : (
                        isAdmin && (
                          <button
                            type="button"
                            onClick={() => handleRestoreDeleted(cert._id)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-emerald-700"
                          >
                            Restore
                          </button>
                        )
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* View Certificate Modal */}
      {viewCert && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#2E3192]">
                Certificate Preview — {viewCert.certificateId}
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => triggerLocalPdfDownload(viewCert, viewCert.user, viewCert.course)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0071BC] text-white text-xs font-bold"
                >
                  <Download className="w-3.5 h-3.5" /> Download PDF
                </button>
                <button
                  type="button"
                  onClick={() => setViewCert(null)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600"
                >
                  Close
                </button>
              </div>
            </div>
            <ScaledCertificatePreview
              theme={viewCert.themeConfig || {}}
              data={{
                ...(viewCert.templateConfig || {}),
                certificateId: viewCert.certificateId,
                studentName: viewCert.studentName,
                courseTitle: viewCert.course?.title || viewCert.courseTitle || 'Training Program',
                certificateType: viewCert.certificateType,
                trainingStartDate: viewCert.trainingStartDate,
                trainingEndDate: viewCert.trainingEndDate,
                duration: viewCert.duration,
                issueDate: viewCert.issueDate,
              }}
            />
          </div>
        </div>
      )}

      {/* Edit Certificate Modal */}
      {editCert && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-[#2E3192]">
              Edit Certificate — <span className="font-mono">{editCert.certificateId}</span>
            </h3>
            <form onSubmit={handleSaveEdit} className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Student Name</label>
                  <input
                    required
                    value={editForm.studentName}
                    onChange={(e) => setEditForm({ ...editForm, studentName: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Student Email</label>
                  <input
                    type="email"
                    value={editForm.studentEmail}
                    onChange={(e) => setEditForm({ ...editForm, studentEmail: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Course / Program Title</label>
                <input
                  required
                  value={editForm.courseTitle}
                  onChange={(e) => setEditForm({ ...editForm, courseTitle: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Stream / Degree</label>
                  <input
                    value={editForm.studentStream}
                    onChange={(e) => setEditForm({ ...editForm, studentStream: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">College / Institution</label>
                  <input
                    value={editForm.studentCollege}
                    onChange={(e) => setEditForm({ ...editForm, studentCollege: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Type</label>
                  <select
                    value={editForm.certificateType}
                    onChange={(e) => setEditForm({ ...editForm, certificateType: e.target.value })}
                    className="w-full px-2 py-2 rounded-lg border border-slate-200 text-xs"
                  >
                    {CERTIFICATE_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Grade</label>
                  <input
                    value={editForm.gradeOrScore}
                    onChange={(e) => setEditForm({ ...editForm, gradeOrScore: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Duration</label>
                  <input
                    value={editForm.duration}
                    onChange={(e) => setEditForm({ ...editForm, duration: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Start Date</label>
                  <input
                    type="date"
                    value={editForm.trainingStartDate}
                    onChange={(e) => setEditForm({ ...editForm, trainingStartDate: e.target.value })}
                    className="w-full px-2 py-2 rounded-lg border border-slate-200 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">End Date</label>
                  <input
                    type="date"
                    value={editForm.trainingEndDate}
                    onChange={(e) => setEditForm({ ...editForm, trainingEndDate: e.target.value })}
                    className="w-full px-2 py-2 rounded-lg border border-slate-200 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Issue Date</label>
                  <input
                    type="date"
                    value={editForm.issueDate}
                    onChange={(e) => setEditForm({ ...editForm, issueDate: e.target.value })}
                    className="w-full px-2 py-2 rounded-lg border border-slate-200 text-xs"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditCert(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editSaving}
                  className="px-5 py-2 rounded-xl bg-[#0071BC] hover:bg-[#005a96] disabled:opacity-50 text-white text-xs font-bold"
                >
                  {editSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Soft Delete Confirmation Modal */}
      {deleteConfirmCert && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-rose-200">
            <h3 className="text-lg font-bold text-rose-700">Hide Certificate From Screen?</h3>
            <p className="text-sm text-slate-700">
              Certificate <span className="font-mono font-bold">{deleteConfirmCert.certificateId}</span> ({deleteConfirmCert.studentName}) will be disabled from the screen list, while its full record remains safely stored in MongoDB.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmCert(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSoftDelete}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
              >
                Confirm Disable
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
