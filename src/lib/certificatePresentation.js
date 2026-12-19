import { WEBSITE_BASE_URL } from './api';
import { CERTIFICATE_THEME_PRESETS } from '../components/certificates/CertificateTemplate';

export function certificateVerificationLink(certificateId, storedUrl) {
  if (!certificateId) return '';
  let baseUrl = WEBSITE_BASE_URL;
  if (!process.env.NEXT_PUBLIC_WEBSITE_URL && storedUrl) {
    try {
      const stored = new URL(storedUrl);
      if (['https:', 'http:'].includes(stored.protocol)) baseUrl = stored.origin;
    } catch {
      // Older records may only have a serial number.
    }
  }
  return `${baseUrl.replace(/\/+$/, '')}/Home/VerifyCertificate?id=${encodeURIComponent(certificateId)}`;
}

export function certificatePresentation(certificate) {
  const snapshot = certificate.issuedContentSnapshot || {};
  const template = snapshot.templateConfig || certificate.templateConfig || {};
  const type = snapshot.certificateType || certificate.certificateType;
  const training = ['TRAINING_COMPLETION', 'INTERNSHIP'].includes(type);
  const eventData = snapshot.eventData || certificate.eventData || {};
  return {
    theme: snapshot.themeConfig || certificate.themeConfig
      || CERTIFICATE_THEME_PRESETS.find((preset) => preset.id === snapshot.themePreset)?.theme || {},
    data: {
      ...template,
      certificateId: certificate.certificateId,
      studentName: snapshot.studentName || certificate.studentName,
      studentCollege: snapshot.institutionName || template.studentCollege || template.collegeName || '',
      courseTitle: training ? (snapshot.courseName || snapshot.courseTitle || certificate.courseTitle || certificate.course?.title) : '',
      certificateType: type,
      eventData,
      gradeOrScore: snapshot.gradeOrScore || certificate.gradeOrScore,
      issueDate: snapshot.issueDate || certificate.issueDate,
      duration: training ? (snapshot.duration || certificate.duration) : '',
      trainingStartDate: training ? (snapshot.trainingStartDate || certificate.trainingStartDate) : null,
      trainingEndDate: training ? (snapshot.trainingEndDate || certificate.trainingEndDate) : null,
      verificationUrl: certificate.isDraft ? '' : certificateVerificationLink(certificate.certificateId, snapshot.verificationUrl || certificate.verificationUrl),
      statusLabel: certificate.isDraft ? 'DRAFT' : certificate.isRevoked ? 'REVOKED' : certificate.isDeleted ? 'ARCHIVED' : '',
    },
  };
}

export function resolveTemplatePreview(template = {}, values = {}) {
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

