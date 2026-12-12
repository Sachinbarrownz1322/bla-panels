'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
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

const certificateTypes = [
  ['TRAINING_COMPLETION', 'Training Completion'],
  ['INTERNSHIP', 'Internship'],
  ['WORKSHOP', 'Workshop'],
  ['INDUSTRIAL_VISIT', 'Industrial Visit'],
  ['MERIT', 'Merit'],
  ['ASSESSMENT_PARTICIPATION', 'Assessment / Quiz Participation'],
  ['ACHIEVEMENT', 'Achievement'],
  ['WORKSHOP_PARTICIPATION', 'Workshop Participation'],
  ['SEMINAR_PARTICIPATION', 'Seminar Participation'],
];
const typePlaceholders = {
  TRAINING_COMPLETION: '{{studentName}}, {{courseName}}, {{trainingDuration}}, {{startDate}}, {{endDate}}, {{issueDate}}, {{certificateId}}, {{qrCode}}',
  ASSESSMENT_PARTICIPATION: '{{studentName}}, {{assessmentName}}, {{eventDate}}, {{issueDate}}, {{certificateId}}, {{qrCode}}',
  ACHIEVEMENT: '{{studentName}}, {{assessmentName}}, {{eventDate}}, {{score}}, {{grade}}, {{rank}}, {{achievement}}, {{issueDate}}, {{certificateId}}, {{qrCode}}',
  WORKSHOP_PARTICIPATION: '{{studentName}}, {{workshopName}}, {{eventDate}}, {{eventVenue}}, {{eventTopic}}, {{trainerName}}, {{eventDuration}}, {{issueDate}}, {{certificateId}}, {{qrCode}}',
  SEMINAR_PARTICIPATION: '{{studentName}}, {{seminarName}}, {{eventDate}}, {{eventVenue}}, {{eventTopic}}, {{speakerName}}, {{eventDuration}}, {{issueDate}}, {{certificateId}}, {{qrCode}}',
  INTERNSHIP: '{{studentName}}, {{courseName}}, {{trainingDuration}}, {{startDate}}, {{endDate}}, {{issueDate}}, {{certificateId}}, {{qrCode}}',
  WORKSHOP: '{{studentName}}, {{workshopName}}, {{eventDate}}, {{eventVenue}}, {{eventTopic}}, {{trainerName}}, {{eventDuration}}, {{issueDate}}, {{certificateId}}, {{qrCode}}',
  INDUSTRIAL_VISIT: '{{studentName}}, {{eventTopic}}, {{eventDate}}, {{eventVenue}}, {{eventDuration}}, {{issueDate}}, {{certificateId}}, {{qrCode}}',
  MERIT: '{{studentName}}, {{assessmentName}}, {{eventDate}}, {{score}}, {{grade}}, {{rank}}, {{achievement}}, {{issueDate}}, {{certificateId}}, {{qrCode}}',
};

function resolveTemplatePreview(template, values) {
  const ev = values.eventData || {};
  const tokens = {
    studentName: values.studentName || 'Student Name',
    courseName: values.courseName || 'Course / Program',
    trainingDuration: values.trainingDuration || '—',
    startDate: values.startDate || 'DD-MM-YYYY',
    endDate: values.endDate || 'DD-MM-YYYY',
    issueDate: values.issueDate || 'DD-MM-YYYY',
    certificateId: values.certificateId || '',
    qrCode: values.qrCode || '',
    organizationName: template?.organizationName || values.organizationName || 'Barrownz Learning Academy',
    assessmentName: ev.assessmentName || values.assessmentName || 'Assessment',
    workshopName: ev.workshopName || values.workshopName || 'Workshop',
    seminarName: ev.seminarName || values.seminarName || 'Seminar',
    eventTopic: ev.eventTopic || values.eventTopic || 'Event',
    eventDate: ev.eventDate || values.eventDate || 'DD-MM-YYYY',
    eventVenue: ev.eventVenue || values.eventVenue || '',
    trainerName: ev.trainerName || values.trainerName || '',
    speakerName: ev.speakerName || values.speakerName || '',
    eventDuration: ev.eventDuration || values.eventDuration || '',
    score: ev.score || values.score || '',
    grade: ev.grade || values.grade || '',
    rank: ev.rank || values.rank || '',
    achievement: ev.achievement || values.achievement || '',
  };
  const resolve = (value) => {
    if (typeof value === 'string') return value.replace(/{{\s*([A-Za-z][A-Za-z0-9]*)\s*}}/g, (_match, key) => tokens[key] ?? '');
    if (Array.isArray(value)) return value.map(resolve);
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, resolve(child)]));
    return value;
  };
  const resolved = resolve(template);
  return { ...resolved, title: resolved.heading || resolved.title, institutionName: resolved.organizationName || resolved.institutionName, signatoryName: resolved.signatureDesignation || resolved.signatoryName, websiteUrl: resolved.websiteText || resolved.websiteUrl };
}

export default function AdminCertificatesPage() {
  const [certificates, setCertificates] = useState([]);
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [settings, setSettings] = useState(null);
  const [activeTab, setActiveTab] = useState('registered');
  const [query, setQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [pageNumber, setPageNumber] = useState(1);
  const [manualForm, setManualForm] = useState({ studentName: '', certificateType: 'TRAINING_COMPLETION', courseTitle: '', duration: '', trainingStartDate: '', trainingEndDate: '', issueDate: new Date().toISOString().slice(0, 10), eventData: {}, studentEmail: '', contactNumber: '', institutionName: '', remarks: '' });
  const [templateForm, setTemplateForm] = useState({});
  const [templateType, setTemplateType] = useState('TRAINING_COMPLETION');
  const [eventData, setEventData] = useState({});
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [showDesigner, setShowDesigner] = useState(false);
  const [previewCert, setPreviewCert] = useState(null);
  const [issuing, setIssuing] = useState(false);
  const [portalReady, setPortalReady] = useState(false);

  const defaultCat = CERTIFICATE_CATEGORIES[6]; // General Academic
  const [category, setCategory] = useState(defaultCat.id);
  const [theme, setTheme] = useState(defaultCat.theme);

  const [form, setForm] = useState({
    studentId: '',
    courseId: '',
    batchId: '',
    certificateType: 'TRAINING_COMPLETION',
    gradeOrScore: '',
    title: 'CERTIFICATE',
    subtitle: 'OF COMPLETION',
    institutionName: 'BARROWNZ LEARNING',
    slogan: 'Educate-Innovate-Connect-Inspire',
    collegeName: '',
    duration: '',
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
      const [certRes, userRes, courseRes, batchRes, settingsRes] = await Promise.all([
        apiRequest('/certificates'),
        apiRequest('/certificates/students'),
        apiRequest('/courses'),
        apiRequest('/batches'),
        apiRequest('/certificates/admin-settings'),
      ]);
      setCertificates(certRes.certificates || []);
      setStudents(userRes.students || []);
      setCourses(courseRes.courses || []);
      setBatches(batchRes.batches || []);
      setSettings(settingsRes.settings || {});
      setTemplateForm(settingsRes.settings?.templateConfigs?.[templateType] || settingsRes.settings?.templateConfig || {});
    } catch (err) {
      setError(err.message || 'Failed to load certificates.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    setTemplateForm(settings?.templateConfigs?.[templateType] || (templateType === 'TRAINING_COMPLETION' ? settings?.templateConfig : null) || {});
  }, [templateType, settings]);

  useEffect(() => setPortalReady(true), []);

  const handlePrint = async () => {
    const printRoot = document.querySelector('[data-certificate-print-portal]');
    if (!printRoot) return;
    if (document.fonts?.ready) await document.fonts.ready;
    await Promise.all(Array.from(printRoot.querySelectorAll('img')).map((img) => {
      if (img.complete) return img.decode?.().catch(() => {}) || Promise.resolve();
      return new Promise((resolve) => {
        const done = () => { img.removeEventListener('load', done); img.removeEventListener('error', done); resolve(); };
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', done, { once: true });
      });
    }));
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    window.print();
  };

  const openRegisteredDraftPreview = () => setPreviewCert({
    isDraft: true,
    certificateId: 'BLA-REGISTERED-DRAFT',
    certificateType: form.certificateType,
    studentName: selectedStudent?.name || '',
    courseTitle: ['TRAINING_COMPLETION', 'INTERNSHIP'].includes(form.certificateType) ? (selectedCourse?.title || '') : '',
    themeConfig: theme,
    templateConfig: { ...templateForm, title: templateForm.heading, institutionName: templateForm.organizationName, studentCollege: form.collegeName, signatoryName: templateForm.signatureDesignation, websiteUrl: templateForm.websiteText },
    duration: ['TRAINING_COMPLETION', 'INTERNSHIP'].includes(form.certificateType) ? form.duration : '',
    trainingStartDate: ['TRAINING_COMPLETION', 'INTERNSHIP'].includes(form.certificateType) ? form.startDate : null,
    trainingEndDate: ['TRAINING_COMPLETION', 'INTERNSHIP'].includes(form.certificateType) ? form.endDate : null,
    eventData,
    issueDate: form.issueDate,
    verificationUrl: '',
  });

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
          gradeOrScore: ['ACHIEVEMENT', 'MERIT'].includes(form.certificateType) ? form.gradeOrScore : '',
          issueDate: form.issueDate || undefined,
          trainingStartDate: ['TRAINING_COMPLETION', 'INTERNSHIP'].includes(form.certificateType) ? form.startDate || undefined : undefined,
          trainingEndDate: ['TRAINING_COMPLETION', 'INTERNSHIP'].includes(form.certificateType) ? form.endDate || undefined : undefined,
          duration: ['TRAINING_COMPLETION', 'INTERNSHIP'].includes(form.certificateType) ? form.duration || '' : '',
          eventData,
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
            ...templateForm,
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

  const handleManualIssue = async (e) => {
    e.preventDefault();
    if (issuing) return;
    setError(''); setMessage(''); setIssuing(true);
    try {
      const res = await apiRequest('/certificates/manual-student', { method: 'POST', body: JSON.stringify({ ...manualForm, templateConfig: settings?.templateConfigs?.[manualForm.certificateType] || templateForm }) });
      setPreviewCert(res.certificate); setMessage(`Manual certificate ${res.certificate.certificateId} issued.`); await loadData();
    } catch (err) { setError(err.message || 'Failed to issue manual certificate.'); }
    finally { setIssuing(false); }
  };

  const saveTemplate = async () => {
    try {
      const res = await apiRequest('/certificates/template', { method: 'PUT', body: JSON.stringify({ certificateType: templateType, templateConfig: templateForm }) });
      setSettings(res.settings); setMessage(`${certificateTypes.find(([type]) => type === templateType)?.[1]} template saved.`);
    } catch (err) { setError(err.message || 'Failed to save certificate template.'); }
  };

  const toggleManualMode = async () => {
    try {
      const res = await apiRequest('/certificates/manual-mode', { method: 'PATCH', body: JSON.stringify({ manualStudentCertificateEnabled: !settings?.manualStudentCertificateEnabled }) });
      setSettings(res.settings);
      if (!res.settings.manualStudentCertificateEnabled && activeTab === 'manual') setActiveTab('registered');
      setMessage(`Manual student certificates ${res.settings.manualStudentCertificateEnabled ? 'enabled' : 'disabled'}.`);
    } catch (err) { setError(err.message || 'Failed to update manual mode.'); }
  };

  const filteredCertificates = useMemo(() => certificates.filter((c) => {
    const source = c.sourceType || 'REGISTERED_STUDENT_CERTIFICATE';
    const matchesSource = sourceFilter === 'ALL' || source === sourceFilter;
    const matchesType = typeFilter === 'ALL' || c.certificateType === typeFilter;
    const issueDay = c.issueDate ? new Date(c.issueDate).toISOString().slice(0, 10) : '';
    const matchesDate = (!dateFrom || issueDay >= dateFrom) && (!dateTo || issueDay <= dateTo);
    const needle = query.trim().toLowerCase();
    const matchesQuery = !needle || [c.studentName, c.course?.title, c.courseTitle, c.certificateId, c.eventData?.eventName, c.eventData?.assessmentName, c.eventData?.workshopName, c.eventData?.seminarName].some((x) => String(x || '').toLowerCase().includes(needle));
    return matchesSource && matchesType && matchesDate && matchesQuery;
  }), [certificates, sourceFilter, typeFilter, dateFrom, dateTo, query]);
  const pageSize = 10;
  const visibleCertificates = filteredCertificates.slice((pageNumber - 1) * pageSize, pageNumber * pageSize);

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
        .certificate-print-portal { display: none; }
        @page { size: A4 landscape; margin: 0; }
        @media print {
          html, body { width: 297mm !important; height: 210mm !important; margin: 0 !important; padding: 0 !important; overflow: hidden !important; }
          body * { visibility: hidden !important; }
          body > [data-certificate-print-portal], body > [data-certificate-print-portal] * { visibility: visible !important; }
          body > [data-certificate-print-portal] { position: fixed !important; inset: 0 auto auto 0 !important; width: 297mm !important; height: 210mm !important; margin: 0 !important; padding: 0 !important; display: block !important; overflow: hidden !important; background: #fff !important; print-color-adjust: exact !important; -webkit-print-color-adjust: exact !important; }
          body > .certificate-print-portal { display: block !important; }
          .certificate-print-surface { width: 297mm !important; height: 210mm !important; display: flex !important; align-items: center !important; justify-content: center !important; overflow: hidden !important; print-color-adjust: exact !important; -webkit-print-color-adjust: exact !important; }
          .certificate-print-surface > div { width: 1123px !important; height: 794px !important; flex: none !important; transform: scale(0.99) !important; transform-origin: center center !important; }
        }
      `}</style>

      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-xl font-bold text-[#2E3192]">
            Certificate Management
          </h1>
          <p className="text-xs text-slate-500">
            Manage registered and manual student certificates, templates, and QR verification.
          </p>
        </div>
        {activeTab === 'registered' && <button
          type="button"
          onClick={() => setShowDesigner((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2E3192] hover:bg-[#0071BC] text-white text-xs font-bold transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {showDesigner ? 'Close Designer' : 'Design & Issue Certificate'}
        </button>}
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

      <div className="flex flex-wrap items-center gap-2 print:hidden">
        {[
          ['registered', 'Registered Students'], ['manual', 'Manual Student Entry'], ['templates', 'Certificate Templates'], ['history', 'Issued Certificates / History'],
        ].map(([key, label]) => <button key={key} type="button" onClick={() => setActiveTab(key)} className={`rounded-xl px-4 py-2 text-sm font-bold ${activeTab === key ? 'bg-[#2E3192] text-white' : 'bg-white text-slate-700'}`}>{label}</button>)}
        <button
          type="button"
          onClick={toggleManualMode}
          className={`ml-auto inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer shadow-xs ${
            settings?.manualStudentCertificateEnabled
              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
              : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              settings?.manualStudentCertificateEnabled ? 'bg-white' : 'bg-rose-500'
            }`}
          />
          Manual Mode: {settings?.manualStudentCertificateEnabled ? 'Enabled' : 'Disabled'}
        </button>
      </div>

      {/* Certificate Designer */}
      {showDesigner && activeTab === 'registered' && (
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
              <label className="block font-bold mb-1">Certificate type *</label>
              <select required value={form.certificateType} onChange={(e) => { setForm({ ...form, certificateType: e.target.value, courseId: e.target.value === 'TRAINING_COMPLETION' ? form.courseId : '' }); setEventData({}); }} className="mb-3 w-full px-3 py-2 rounded-lg border border-slate-200 bg-white">
                {certificateTypes.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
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
              {form.certificateType === 'TRAINING_COMPLETION' && <div>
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
              </div>}
            </div>

            {form.certificateType === 'TRAINING_COMPLETION' && <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold mb-1">Duration</label>
                <input
                  value={form.duration}
                  onChange={(e) => setForm({ ...form, duration: e.target.value })}
                  placeholder="For example, 45 days"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                />
              </div>
            </div>}

            {form.certificateType !== 'TRAINING_COMPLETION' && <div className="grid grid-cols-2 gap-3">
              <label className="block font-bold">{form.certificateType === 'WORKSHOP_PARTICIPATION' ? 'Workshop name' : form.certificateType === 'SEMINAR_PARTICIPATION' ? 'Seminar name' : 'Assessment / quiz name'} *<input required value={form.certificateType === 'WORKSHOP_PARTICIPATION' ? eventData.workshopName || '' : form.certificateType === 'SEMINAR_PARTICIPATION' ? eventData.seminarName || '' : eventData.assessmentName || ''} onChange={(e) => setEventData({ ...eventData, [form.certificateType === 'WORKSHOP_PARTICIPATION' ? 'workshopName' : form.certificateType === 'SEMINAR_PARTICIPATION' ? 'seminarName' : 'assessmentName']: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
              <label className="block font-bold">Event date *<input required type="date" value={eventData.eventDate || ''} onChange={(e) => setEventData({ ...eventData, eventDate: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
              {(form.certificateType === 'WORKSHOP_PARTICIPATION' || form.certificateType === 'SEMINAR_PARTICIPATION') && <>
                <label className="block font-bold">Topic<input value={eventData.eventTopic || ''} onChange={(e) => setEventData({ ...eventData, eventTopic: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
                <label className="block font-bold">Venue<input value={eventData.eventVenue || ''} onChange={(e) => setEventData({ ...eventData, eventVenue: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
                <label className="block font-bold">{form.certificateType === 'SEMINAR_PARTICIPATION' ? 'Speaker' : 'Trainer'}<input value={eventData[form.certificateType === 'SEMINAR_PARTICIPATION' ? 'speakerName' : 'trainerName'] || ''} onChange={(e) => setEventData({ ...eventData, [form.certificateType === 'SEMINAR_PARTICIPATION' ? 'speakerName' : 'trainerName']: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
                <label className="block font-bold">Event duration<input value={eventData.eventDuration || ''} onChange={(e) => setEventData({ ...eventData, eventDuration: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
              </>}
              {form.certificateType === 'ACHIEVEMENT' && <>
                <label className="block font-bold">Score<input value={eventData.score || ''} onChange={(e) => setEventData({ ...eventData, score: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
                <label className="block font-bold">Grade / Rank<input value={eventData.grade || ''} onChange={(e) => setEventData({ ...eventData, grade: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
                <label className="block font-bold">Achievement<input value={eventData.achievement || ''} onChange={(e) => setEventData({ ...eventData, achievement: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
              </>}
            </div>}

            {form.certificateType === 'TRAINING_COMPLETION' && <div className="grid grid-cols-3 gap-2">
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
            </div>}

            <div className="grid grid-cols-2 gap-3">
              {form.certificateType === 'ACHIEVEMENT' && <div>
                <label className="block font-bold mb-1">Signatory Name</label>
                <input
                  value={form.signatoryName}
                  onChange={(e) => setForm({ ...form, signatoryName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                />
              </div>}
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
                onClick={openRegisteredDraftPreview}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0071BC] text-white text-xs font-bold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print / Save PDF
              </button>
            </div>
            <div id="bla-cert-draft-preview">
              <CertificateTemplate
                theme={theme}
                data={{
                  title: form.title,
                  subtitle: form.subtitle,
                  institutionName: form.institutionName,
                  slogan: form.slogan,
                  studentName: selectedStudent?.name || '',
                  collegeName: form.collegeName || '',
                  courseTitle: form.certificateType === 'TRAINING_COMPLETION' ? (selectedCourse?.title || '') : '',
                  certificateType: form.certificateType,
                  eventData,
                  gradeOrScore: form.gradeOrScore,
                  duration: form.certificateType === 'TRAINING_COMPLETION' ? form.duration : '',
                  trainingStartDate: form.startDate,
                  trainingEndDate: form.endDate,
                  issueDate: form.issueDate || 'DD-MM-YYYY',
                  signatoryName: form.signatoryName,
                  trainingHeadName: form.trainingHeadName,
                  websiteUrl: form.websiteUrl,
                  certificateId: '',
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Manual certificate entry */}
      {activeTab === 'manual' && settings?.manualStudentCertificateEnabled && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 print:hidden">
          <form onSubmit={handleManualIssue} className="xl:col-span-5 rounded-2xl bg-white p-5 shadow-sm space-y-3">
            <h2 className="text-base font-bold text-[#2E3192]">Manual Student Certificate</h2>
            <label className="block text-xs font-semibold">Certificate type *<select value={manualForm.certificateType} onChange={(e)=>{
              const nextType = e.target.value;
              setManualForm((p)=>({...p,certificateType:nextType,eventData:{}}));
              const nextTpl = settings?.templateConfigs?.[nextType] || (nextType === 'TRAINING_COMPLETION' ? settings?.templateConfig : null);
              if (nextTpl) setTemplateForm(nextTpl);
            }} className="mt-1 w-full rounded-lg px-3 py-2">{certificateTypes.map(([type,label])=><option key={type} value={type}>{label}</option>)}</select></label>
            {[
              ['studentName','Student Full Name','text',true],...(['TRAINING_COMPLETION','INTERNSHIP'].includes(manualForm.certificateType)?[['courseTitle',manualForm.certificateType==='INTERNSHIP'?'Internship Title / Domain':'Course Name','text',true],['duration','Duration (e.g. 45 Days)','text',true],['trainingStartDate','Start Date','date',true],['trainingEndDate','End Date','date',true]]:[]),['issueDate','Certificate Issue Date','date',true],['studentEmail','Student Email','email',false],['contactNumber','Contact Number','text',false],['institutionName','Institution / College','text',false],['remarks','Remarks','text',false],
            ].map(([key,label,type,required]) => <label key={key} className="block text-xs font-semibold text-slate-700">{label}{required && ' *'}<input required={required} type={type} value={manualForm[key]} onChange={(e) => setManualForm((p) => ({...p,[key]:e.target.value}))} className="mt-1 w-full rounded-lg px-3 py-2" /></label>)}
            {!['TRAINING_COMPLETION','INTERNSHIP'].includes(manualForm.certificateType) && <div className="grid grid-cols-2 gap-2">{[
              [['WORKSHOP','WORKSHOP_PARTICIPATION'].includes(manualForm.certificateType)?'workshopName':manualForm.certificateType==='SEMINAR_PARTICIPATION'?'seminarName':manualForm.certificateType==='INDUSTRIAL_VISIT'?'eventTopic':'assessmentName',['WORKSHOP','WORKSHOP_PARTICIPATION'].includes(manualForm.certificateType)?'Workshop Name':manualForm.certificateType==='SEMINAR_PARTICIPATION'?'Seminar Name':manualForm.certificateType==='INDUSTRIAL_VISIT'?'Industrial Visit Title':'Assessment / Quiz Name',true],['eventDate','Event Date',true],
              ...(['ACHIEVEMENT','MERIT'].includes(manualForm.certificateType)?[['score','Score',false],['grade','Grade',false],['rank','Rank',false],['achievement','Achievement',false]]:[]),
              ...(['WORKSHOP','WORKSHOP_PARTICIPATION','SEMINAR_PARTICIPATION'].includes(manualForm.certificateType)?[['eventTopic','Topic',false],['eventVenue','Venue',false],['eventDuration','Event Duration',false],[manualForm.certificateType==='SEMINAR_PARTICIPATION'?'speakerName':'trainerName',manualForm.certificateType==='SEMINAR_PARTICIPATION'?'Speaker':'Trainer',false]]:[]),
              ...(manualForm.certificateType==='INDUSTRIAL_VISIT'?[['eventVenue','Organization / Site',false],['eventDuration','Duration',false]]:[]),
            ].map(([key,label,required])=><label key={key} className="block text-xs font-semibold">{label}{required&&' *'}<input required={required} type={key==='eventDate'?'date':'text'} value={manualForm.eventData?.[key]||''} onChange={(e)=>setManualForm((p)=>({...p,eventData:{...p.eventData,[key]:e.target.value}}))} className="mt-1 w-full rounded-lg px-3 py-2" /></label>)}</div>}
            <p className="text-xs text-slate-500">No LMS account will be created. Check the preview before issuing.</p>
            <button disabled={issuing} className="w-full rounded-xl bg-emerald-600 py-2.5 font-bold text-white">{issuing ? 'Issuing…' : 'Issue Manual Certificate'}</button>
          </form>
          <div className="xl:col-span-7 rounded-2xl bg-white p-4 shadow-sm overflow-hidden"><p className="mb-3 text-xs font-bold uppercase text-slate-600">Draft preview · not issued</p><ScaledCertificatePreview theme={theme} data={{...resolveTemplatePreview(templateForm, {studentName:manualForm.studentName, courseName:manualForm.courseTitle, trainingDuration:manualForm.duration, startDate:manualForm.trainingStartDate, endDate:manualForm.trainingEndDate, issueDate:manualForm.issueDate, certificateId:'BLA-MANUAL-PREVIEW', qrCode:'Draft verification QR'}), certificateType: manualForm.certificateType || 'TRAINING_COMPLETION', studentName:manualForm.studentName || 'Student Name', studentCollege:manualForm.institutionName, courseTitle:manualForm.courseTitle || 'Course Name', duration:manualForm.duration, trainingStartDate:manualForm.trainingStartDate, trainingEndDate:manualForm.trainingEndDate, issueDate:manualForm.issueDate, certificateId:'BLA-MANUAL-PREVIEW'}} /></div>
        </div>
      )}
      {activeTab === 'manual' && !settings?.manualStudentCertificateEnabled && <div className="rounded-2xl bg-amber-50 p-6 text-sm text-amber-900">Manual student certificate mode is disabled.</div>}

      {activeTab === 'templates' && <div className="grid gap-5 xl:grid-cols-2 print:hidden"><div className="rounded-2xl bg-white p-5 space-y-3"><h2 className="font-bold text-[#2E3192]">Certificate Template</h2><label className="block text-xs font-semibold">Certificate type<select value={templateType} onChange={(e)=>setTemplateType(e.target.value)} className="mt-1 w-full rounded-lg border px-3 py-2">{certificateTypes.map(([type,label])=><option key={type} value={type}>{label}</option>)}</select></label>{Object.entries(templateForm).filter(([,v])=>typeof v==='string').map(([key,value])=><label key={key} className="block text-xs font-semibold capitalize">{key.replace(/[A-Z]/g,' $&')}<textarea rows={2} value={value} onChange={(e)=>setTemplateForm((p)=>({...p,[key]:e.target.value}))} className="mt-1 w-full rounded-lg px-3 py-2" /></label>)}<div className="rounded-lg bg-slate-50 p-3 text-xs">Allowed placeholders: {typePlaceholders[templateType]}</div><button onClick={saveTemplate} className="rounded-xl bg-[#2E3192] px-4 py-2 font-bold text-white">Save template</button></div><div className="overflow-hidden rounded-2xl bg-white p-4"><p className="mb-2 text-xs font-bold">Live preview</p><ScaledCertificatePreview theme={theme} data={{...templateForm,studentName:'',courseTitle:'',certificateType:templateType,eventData:{},certificateId:''}} /></div></div>}

      {/* Issued Certificates Table */}
      {(activeTab === 'history' || activeTab === 'registered') && <div className="flex flex-wrap gap-3 print:hidden"><input aria-label="Search certificate records" placeholder="Search name, course, event, certificate ID" value={query} onChange={(e)=>{setQuery(e.target.value);setPageNumber(1)}} className="min-w-64 rounded-xl px-3 py-2" /><select aria-label="Filter certificate source" value={sourceFilter} onChange={(e)=>setSourceFilter(e.target.value)} className="rounded-xl px-3 py-2"><option value="ALL">All sources</option><option value="REGISTERED_STUDENT_CERTIFICATE">Registered student</option><option value="MANUAL_STUDENT_CERTIFICATE">Manual student</option></select><select aria-label="Filter certificate type" value={typeFilter} onChange={(e)=>setTypeFilter(e.target.value)} className="rounded-xl px-3 py-2"><option value="ALL">All types</option>{certificateTypes.map(([type,label])=><option key={type} value={type}>{label}</option>)}</select><label className="text-xs">From <input type="date" value={dateFrom} onChange={(e)=>setDateFrom(e.target.value)} className="rounded-lg px-2 py-2" /></label><label className="text-xs">To <input type="date" value={dateTo} onChange={(e)=>setDateTo(e.target.value)} className="rounded-lg px-2 py-2" /></label></div>}
      {(activeTab === 'history' || activeTab === 'registered') && (loading ? (
        <div className="py-10 flex justify-center print:hidden">
          <BrandLoader size="md" label="Loading certificates..." />
        </div>
      ) : filteredCertificates.length === 0 ? (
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
                <th className="py-3 px-4">Source / Issued By</th>
                <th className="py-3 px-4">Issue Date</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {visibleCertificates.map((c) => (
                <tr key={c._id}>
                  <td className="py-3 px-4 font-mono font-bold text-[#0071BC]">
                    {c.certificateId}
                  </td>
                  <td className="py-3 px-4 font-semibold">{c.studentName}</td>
                  <td className="py-3 px-4">{c.course?.title || c.courseTitle || '—'}</td>
                  <td className="py-3 px-4 text-xs">{c.sourceType === 'MANUAL_STUDENT_CERTIFICATE' ? 'Manual Student' : 'Registered Student'}<br />{c.issuedBy?.name || 'Admin'}</td>
                  <td className="py-3 px-4">{c.issueDate ? new Date(c.issueDate).toLocaleDateString() : '—'}</td>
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
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setPreviewCert(c)}
                        title="Preview & Download Certificate PDF"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2E3192] hover:bg-[#0071BC] text-white text-xs font-semibold transition shadow-xs cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        View / PDF
                      </button>
                      <a
                        href={`${WEBSITE_BASE_URL}/Home/VerifyCertificate?id=${encodeURIComponent(c.certificateId)}`}
                        target="_blank"
                        rel="noreferrer"
                        title="Open Public Verification Page"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Verify
                      </a>
                      <button
                        type="button"
                        onClick={() => handleRevokeToggle(c)}
                        title={c.isRevoked ? 'Restore Certificate Validity' : 'Revoke Certificate'}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer ${
                          c.isRevoked
                            ? 'border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                            : 'border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700'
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
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex items-center justify-between border-t p-3 text-xs print:hidden"><span>{filteredCertificates.length} certificate records</span><div className="flex gap-2"><button disabled={pageNumber <= 1} onClick={()=>setPageNumber((p)=>p-1)} className="rounded-lg bg-slate-100 px-3 py-1 disabled:opacity-50">Previous</button><span>Page {pageNumber} / {Math.max(1,Math.ceil(filteredCertificates.length/pageSize))}</span><button disabled={pageNumber >= Math.ceil(filteredCertificates.length/pageSize)} onClick={()=>setPageNumber((p)=>p+1)} className="rounded-lg bg-slate-100 px-3 py-1 disabled:opacity-50">Next</button></div></div>
        </div>
      ))}

      {/* Preview & Print Modal */}
      {previewCert && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-5xl w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between print:hidden">
              <h3 className="text-sm font-bold text-[#2E3192]">
                {previewCert.isDraft ? 'Draft Preview' : 'Certificate Preview'} — {previewCert.certificateId}
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrint}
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
            <div id="bla-cert-screen-preview">
              <ScaledCertificatePreview
                theme={previewCert.issuedContentSnapshot?.themeConfig || previewCert.themeConfig || {}}
                data={{
                  ...(previewCert.issuedContentSnapshot?.templateConfig || previewCert.templateConfig || {}),
                  certificateId: previewCert.certificateId,
                  studentName: previewCert.issuedContentSnapshot?.studentName || previewCert.studentName,
                  studentCollege: previewCert.issuedContentSnapshot?.institutionName || previewCert.templateConfig?.institutionName,
                  courseTitle: previewCert.issuedContentSnapshot?.courseName || previewCert.course?.title || previewCert.courseTitle || 'Training Program',
                  certificateType: previewCert.certificateType,
                  trainingStartDate: previewCert.issuedContentSnapshot?.trainingStartDate || previewCert.trainingStartDate,
                  trainingEndDate: previewCert.issuedContentSnapshot?.trainingEndDate || previewCert.trainingEndDate,
                  duration: previewCert.issuedContentSnapshot?.duration || previewCert.duration,
                  issueDate: previewCert.issuedContentSnapshot?.issueDate || previewCert.issueDate,
                  verificationUrl: previewCert.verificationUrl,
                }}
              />
            </div>
          </div>
        </div>
      )}
      {previewCert && portalReady && createPortal(
        <div className="certificate-print-portal" data-certificate-print-portal>
          <div className="certificate-print-surface">
            <CertificateTemplate
              theme={previewCert.issuedContentSnapshot?.themeConfig || previewCert.themeConfig || {}}
              data={{
                ...(previewCert.issuedContentSnapshot?.templateConfig || previewCert.templateConfig || {}),
                certificateId: previewCert.certificateId,
                studentName: previewCert.issuedContentSnapshot?.studentName || previewCert.studentName,
                studentCollege: previewCert.issuedContentSnapshot?.institutionName || previewCert.templateConfig?.institutionName,
                courseTitle: previewCert.issuedContentSnapshot?.courseName || previewCert.course?.title || previewCert.courseTitle || 'Training Program',
                certificateType: previewCert.certificateType,
                trainingStartDate: previewCert.issuedContentSnapshot?.trainingStartDate || previewCert.trainingStartDate,
                trainingEndDate: previewCert.issuedContentSnapshot?.trainingEndDate || previewCert.trainingEndDate,
                duration: previewCert.issuedContentSnapshot?.duration || previewCert.duration,
                issueDate: previewCert.issuedContentSnapshot?.issueDate || previewCert.issueDate,
                verificationUrl: previewCert.issuedContentSnapshot?.verificationUrl || previewCert.verificationUrl,
              }}
            />
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
