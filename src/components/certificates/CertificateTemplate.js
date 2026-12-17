'use client';

import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';

export const CERTIFICATE_WIDTH = 1123;
export const CERTIFICATE_HEIGHT = 794;

export const CERTIFICATE_THEME_PRESETS = [
  {
    id: 'original-bla-blue-gold',
    label: 'Original BLA Blue + Gold',
    theme: { primary: '#004AAD', secondary: '#0071BC', accent: '#D4AF37', background: '#FAF8F5' },
  },
  {
    id: 'royal-blue-silver',
    label: 'Royal Blue + Silver',
    theme: { primary: '#1E3A8A', secondary: '#2563EB', accent: '#C0C0C0', background: '#F8FAFC' },
  },
  {
    id: 'navy-gold',
    label: 'Navy + Gold',
    theme: { primary: '#0B1F3A', secondary: '#1D4ED8', accent: '#D4AF37', background: '#FAF8F5' },
  },
  {
    id: 'purple-gold',
    label: 'Purple + Gold',
    theme: { primary: '#4A154B', secondary: '#7C3AED', accent: '#D4AF37', background: '#FAF8F5' },
  },
  {
    id: 'emerald-gold',
    label: 'Emerald + Gold',
    theme: { primary: '#065F46', secondary: '#059669', accent: '#D4AF37', background: '#FAF8F5' },
  },
  {
    id: 'burgundy-gold',
    label: 'Burgundy + Gold',
    theme: { primary: '#7F1D1D', secondary: '#B91C1C', accent: '#D4AF37', background: '#FAF8F5' },
  },
  {
    id: 'teal-silver',
    label: 'Teal + Silver',
    theme: { primary: '#0F766E', secondary: '#0D9488', accent: '#C0C0C0', background: '#F8FAFC' },
  },
];

export const CERTIFICATE_CATEGORIES = [
  {
    id: 'Industrial / Technical Training',
    label: 'Industrial / Technical Training',
    theme: { primary: '#2F3542', secondary: '#57606F', accent: '#FF6B00', background: '#F8F9FA' },
  },
  {
    id: 'Web Development',
    label: 'Web Development',
    theme: { primary: '#1E3A8A', secondary: '#2563EB', accent: '#7C3AED', background: '#F8FAFC' },
  },
  {
    id: 'Corporate Training',
    label: 'Corporate Training',
    theme: { primary: '#0F172A', secondary: '#64748B', accent: '#D4AF37', background: '#F8FAFC' },
  },
  {
    id: 'Data Science & AI',
    label: 'Data Science & AI',
    theme: { primary: '#0B1F3A', secondary: '#06B6D4', accent: '#9333EA', background: '#F8FAFC' },
  },
  {
    id: 'Creative / Graphic Designing',
    label: 'Creative / Graphic Designing',
    theme: { primary: '#4A154B', secondary: '#FF6F61', accent: '#EC4899', background: '#FFFDFD' },
  },
  {
    id: 'Healthcare',
    label: 'Healthcare',
    theme: { primary: '#0F766E', secondary: '#E2E8F0', accent: '#16A34A', background: '#FFFFFF' },
  },
  {
    id: 'General Academic',
    label: 'General Academic',
    theme: { primary: '#004AAD', secondary: '#0071BC', accent: '#D4AF37', background: '#FAF8F5' },
  },
];

const TYPE_SUBTITLES = {
  TRAINING_COMPLETION: 'OF TRAINING COMPLETION',
  ASSESSMENT_PARTICIPATION: 'OF ASSESSMENT PARTICIPATION',
  ACHIEVEMENT: 'OF ACHIEVEMENT',
  WORKSHOP_PARTICIPATION: 'OF WORKSHOP PARTICIPATION',
  SEMINAR_PARTICIPATION: 'OF SEMINAR PARTICIPATION',
  INTERNSHIP: 'OF INTERNSHIP',
  WORKSHOP: 'OF WORKSHOP',
  INDUSTRIAL_VISIT: 'OF INDUSTRIAL VISIT',
  MERIT: 'OF MERIT',
};

function formatDate(d) {
  if (!d) return '';
  const dt = new Date(typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) ? `${d}T00:00:00.000Z` : d);
  if (Number.isNaN(dt.getTime())) return String(d);
  const dd = String(dt.getDate()).padStart(2, '0');
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const yyyy = dt.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

/**
 * Scales the canonical 1123x794 certificate canvas to fit any container width
 * while keeping the exact same DOM layout as the PDF export.
 */
export function ScaledCertificatePreview({ data = {}, theme = {}, className = '' }) {
  const containerRef = useRef(null);
  const [scale, setScale] = useState(0.65);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth;
      if (w > 0) setScale(Math.min(1, w / CERTIFICATE_WIDTH));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className={`w-full overflow-hidden ${className}`}
      style={{ height: Math.round(CERTIFICATE_HEIGHT * scale) }}
    >
      <div
        style={{
          width: CERTIFICATE_WIDTH,
          height: CERTIFICATE_HEIGHT,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
        }}
      >
        <CertificateTemplate data={data} theme={theme} />
      </div>
    </div>
  );
}

export default function CertificateTemplate({
  data = {},
  theme = {},
  className = '',
}) {
  const [qrDataUrl, setQrDataUrl] = useState('');

  const primary = theme.primary || '#004AAD';
  const secondary = theme.secondary || '#0071BC';
  const accent = theme.accent || '#D4AF37';
  const background = theme.background || '#FAF8F5';

  const certId = data.certificateId || '';

  const subtitle = data.subtitle || TYPE_SUBTITLES[data.certificateType] || 'OF COMPLETION';
  const certTypeLabel = String(data.certificateType || 'TRAINING_COMPLETION').replace(/_/g, ' ');
  const studentName = data.studentName || '';
  const studentStream = data.studentStream || '';
  const studentCollege = data.studentCollege || data.institutionName || '';
  const courseTitle = data.courseTitle || data.course?.title || '';
  const duration = data.duration || '';
  const startDate = formatDate(data.trainingStartDate);
  const endDate = formatDate(data.trainingEndDate);
  const issueDate = formatDate(data.issueDate);
  const event = data.eventData || {};
  const isTraining = !data.certificateType || data.certificateType === 'TRAINING_COMPLETION';
  const isInternship = data.certificateType === 'INTERNSHIP';
  const eventName = event.assessmentName || event.workshopName || event.seminarName || event.eventTopic || event.eventName || '';
  const bodyWording = data.mainWording || (isTraining
    ? `for successfully completing the ${courseTitle || 'training'} training program conducted by ${data.organizationName || 'Barrownz Learning Academy'}.${duration || (startDate && endDate) ? ` The training program was completed${duration ? ` over a duration of ${duration}` : ''}${startDate && endDate ? `, from ${startDate} to ${endDate}` : ''}.` : ''}`
    : isInternship
      ? `for successfully completing the internship${courseTitle ? ` in ${courseTitle}` : ''}${duration ? ` with a duration of ${duration}` : ''}, conducted by ${data.organizationName || 'Barrownz Learning Academy'}${startDate ? ` from ${startDate}` : ''}${endDate ? ` to ${endDate}` : ''}.`
      : data.certificateType === 'ASSESSMENT_PARTICIPATION'
        ? `for participation in ${eventName || 'the assessment'}${event.eventDate ? ` on ${formatDate(event.eventDate)}` : ''}.`
        : data.certificateType === 'WORKSHOP' || data.certificateType === 'WORKSHOP_PARTICIPATION'
          ? `for participating in the workshop${eventName ? ` ${eventName}` : ''}${event.eventDate ? ` on ${formatDate(event.eventDate)}` : ''}.`
          : data.certificateType === 'INDUSTRIAL_VISIT'
            ? `for participating in the industrial visit${eventName ? ` ${eventName}` : ''}${event.eventDate ? ` on ${formatDate(event.eventDate)}` : ''}.`
            : data.certificateType === 'SEMINAR_PARTICIPATION'
              ? `for participating in the seminar${eventName ? ` ${eventName}` : ''}${event.eventDate ? ` on ${formatDate(event.eventDate)}` : ''}.`
              : data.certificateType === 'MERIT'
                ? `in recognition of outstanding merit and performance${eventName ? ` in ${eventName}` : ''}${event.eventDate ? ` on ${formatDate(event.eventDate)}` : ''}.`
                : data.certificateType === 'ACHIEVEMENT'
                  ? `in recognition of the verified achievement${eventName ? ` in ${eventName}` : ''}${event.eventDate ? ` on ${formatDate(event.eventDate)}` : ''}.`
                  : `for participating in ${eventName || 'the event'}${event.eventDate ? ` on ${formatDate(event.eventDate)}` : ''}.`);

  const qrPayloadText = data.verificationUrl || [
    'BARROWNZ LEARNING ACADEMY',
    'OFFICIAL CERTIFICATE RECORD',
    `Certificate ID: ${certId}`,
    studentName ? `Name: ${studentName}` : null,
    studentStream || studentCollege
      ? `Academic: ${[studentStream, studentCollege].filter(Boolean).join(' - ')}`
      : null,
    `Type: ${certTypeLabel}`,
    isTraining && courseTitle ? `Course: ${courseTitle}` : null,
    data.duration ? `Duration: ${data.duration}` : null,
    data.trainingStartDate || data.trainingEndDate ? `Period: ${startDate} to ${endDate}` : null,
    issueDate ? `Issue Date: ${issueDate}` : null,
    ...Object.entries(event).filter(([, value]) => String(value || '').trim()).map(([key, value]) => `${key}: ${value}`),
    '',
    'For verification or queries, contact:',
    'Barrownz Learning Academy (HR / Admin)',
    'www.barrownzlearning.com',
  ]
    .filter((line) => line !== null)
    .join('\n');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(qrPayloadText, {
      width: 180,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [qrPayloadText]);

  return (
    <div
      className={`relative overflow-hidden select-none ${className}`}
      style={{
        width: CERTIFICATE_WIDTH,
        height: CERTIFICATE_HEIGHT,
        backgroundColor: background,
        fontFamily: '"Segoe UI", system-ui, -apple-system, sans-serif',
      }}
    >
      {/* SVG Background: Crisp Grey Side Wings, Accent V-Ribbon, Primary/Secondary V-Header */}
      <svg
        viewBox="0 0 1123 794"
        width="1123"
        height="794"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      >
        <defs>
          <linearGradient id="blaHeaderGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={primary} />
            <stop offset="100%" stopColor={secondary} />
          </linearGradient>
        </defs>
        <polygon points="0,150 360,260 0,415" fill="#cbd5e1" opacity="0.55" />
        <polygon points="1123,150 763,260 1123,415" fill="#cbd5e1" opacity="0.55" />
        <polygon points="0,0 1123,0 1123,182 561.5,316 0,182" fill={accent} />
        <polygon points="0,0 1123,0 1123,166 561.5,296 0,166" fill="url(#blaHeaderGrad)" />
      </svg>

      {/* Crisp Double-Line Designer Border Frame */}
      <div
        style={{
          position: 'absolute',
          top: 14,
          left: 14,
          right: 26,
          bottom: 14,
          border: '1.5px solid rgba(51, 65, 85, 0.8)',
          pointerEvents: 'none',
          zIndex: 20,
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: 19,
          left: 19,
          right: 31,
          bottom: 19,
          border: `1px solid ${accent}`,
          opacity: 0.55,
          pointerEvents: 'none',
          zIndex: 20,
        }}
      />

      {/* Subtle Center Watermark positioned behind body text */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 168,
          display: 'flex',
          justifyContent: 'center',
          pointerEvents: 'none',
          zIndex: 5,
          opacity: 0.055,
        }}
      >
        <img
          src="/images/certificate/bla-logo.jpg"
          alt=""
          style={{ width: 250, height: 250, objectFit: 'contain', filter: 'grayscale(100%)' }}
        />
      </div>

      {/* Top Header Content */}
      <div
        style={{
          position: 'relative',
          zIndex: 30,
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          padding: '28px 46px 0 42px',
        }}
      >
        {/* Top-Left BLA Logo */}
        <div
          style={{
            width: 112,
            backgroundColor: 'rgba(255,255,255,0.96)',
            borderRadius: 8,
            padding: 6,
            boxShadow: '0 2px 6px rgba(0,0,0,0.12)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <img
            src="/images/certificate/bla-logo.jpg"
            alt="Barrownz Learning Academy"
            style={{ width: '100%', height: 'auto', objectFit: 'contain' }}
          />
        </div>

        {/* Top-Center Title */}
        <div style={{ textAlign: 'center', paddingTop: 4, flex: 1, paddingLeft: 12, paddingRight: 12 }}>
          <h1
            style={{
              fontSize: 44,
              fontWeight: 700,
              fontFamily: 'Georgia, "Times New Roman", serif',
              letterSpacing: '0.2em',
              color: '#ffffff',
              lineHeight: 1.1,
              margin: 0,
              textShadow: '0 2px 6px rgba(0, 0, 0, 0.28)',
            }}
          >
            {(data.title || data.heading || 'CERTIFICATE').toUpperCase().includes('COMPLETION') && subtitle
              ? 'CERTIFICATE'
              : (data.title || data.heading || 'CERTIFICATE')}
          </h1>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              marginTop: 12,
            }}
          >
            <span style={{ width: 28, height: 1.5, backgroundColor: accent, opacity: 0.85 }} />
            <p
              style={{
                fontSize: 14,
                fontWeight: 700,
                letterSpacing: '0.28em',
                color: accent,
                margin: 0,
                textShadow: '0 1px 3px rgba(0, 0, 0, 0.2)',
              }}
            >
              {subtitle}
            </p>
            <span style={{ width: 28, height: 1.5, backgroundColor: accent, opacity: 0.85 }} />
          </div>
        </div>

        {/* Top-Right 4 Accreditation Logos */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, width: 210 }}>
          {[
            { src: '/images/certificate/skill-india.png', alt: 'Skill India' },
            { src: '/images/certificate/nsdc.png', alt: 'NSDC' },
            { src: '/images/certificate/iso9001.png', alt: 'ISO 9001' },
            { src: '/images/certificate/msme.png', alt: 'MSME' },
          ].map((logo) => (
            <div
              key={logo.alt}
              style={{
                backgroundColor: '#ffffff',
                borderRadius: 6,
                padding: '4px 6px',
                height: 42,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                border: '1px solid rgba(226,232,240,0.8)',
              }}
            >
              <img src={logo.src} alt={logo.alt} style={{ maxHeight: 32, width: 'auto', objectFit: 'contain' }} />
            </div>
          ))}
        </div>
      </div>

      {/* Center Gold Medal pinned cleanly to V-tip */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: 222,
          transform: 'translateX(-50%)',
          zIndex: 30,
        }}
      >
        <div
          style={{
            width: 112,
            height: 112,
            borderRadius: '9999px',
            overflow: 'hidden',
            border: '3px solid #ffffff',
            backgroundColor: '#ffffff',
            boxShadow: '0 6px 16px rgba(0,0,0,0.2)',
          }}
        >
          <img
            src="/images/certificate/gold-medal.jpg"
            alt="BLA Gold Medal"
            style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scale(1.06)' }}
          />
        </div>
      </div>

      {/* Body Content pinned cleanly below Gold Medal */}
      <div
        style={{
          position: 'absolute',
          left: 72,
          right: 72,
          top: 356,
          zIndex: 20,
          textAlign: 'center',
        }}
      >
        <p
          style={{
            fontSize: 24,
            fontStyle: 'italic',
            fontWeight: 700,
            letterSpacing: '0.04em',
            color: accent,
            fontFamily: 'Georgia, "Times New Roman", serif',
            margin: 0,
          }}
        >
          “Educate-Innovate-Connect-Inspire”
        </p>

        <div
          style={{
            marginTop: 18,
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontSize: 18,
            lineHeight: 1.9,
            color: '#1e293b',
            maxWidth: 920,
            marginLeft: 'auto',
            marginRight: 'auto',
            wordBreak: 'break-word',
          }}
        >
          <span>{data.introductoryStatement || 'This certificate is proudly presented to'} </span>
          <span
            style={{
              display: 'inline-block',
              padding: '0 8px',
              margin: '0 4px',
              fontSize: 22,
              fontWeight: 700,
              color: '#0f172a',
              letterSpacing: '0.02em',
              borderBottom: '1px solid #cbd5e1',
            }}
          >
            {studentName}
          </span>
          {(isTraining || isInternship) && studentStream && (
            <>
              <span>, a student of </span>
              <span
                style={{
                  display: 'inline-block',
                  minWidth: 80,
                  borderBottom: '1px solid #334155',
                  padding: '0 10px',
                  margin: '0 4px',
                  fontWeight: 700,
                  color: '#0f172a',
                }}
              >
                {studentStream}
              </span>
            </>
          )}
          {(isTraining || isInternship) && studentCollege && (
            <>
              <span>{studentStream ? ' at ' : ', a student at '}</span>
              <span
                style={{
                  display: 'inline-block',
                  minWidth: 180,
                  borderBottom: '1px solid #334155',
                  padding: '0 12px',
                  margin: '0 4px',
                  fontWeight: 700,
                  color: '#0f172a',
                }}
              >
                {studentCollege}
              </span>
            </>
          )}
          <div style={{ marginTop: 14, fontSize: 18, lineHeight: 1.65, fontWeight: 500, color: '#1e293b' }}>{bodyWording}</div>
          {[
            ['Score', event.score], ['Grade', event.grade || data.gradeOrScore], ['Rank', event.rank], ['Achievement', event.achievement],
          ].filter(([, value]) => String(value || '').trim()).length > 0 && <div style={{ marginTop: 14, display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 20, fontSize: 14, color: '#334155' }}>
            {[['Score', event.score], ['Grade', event.grade || data.gradeOrScore], ['Rank', event.rank], ['Achievement', event.achievement]].filter(([, value]) => String(value || '').trim()).map(([label, value]) => <span key={label}><b>{label}:</b> {value}</span>)}
          </div>}
          {!isTraining && [
            ['Topic', event.eventTopic], ['Venue', event.eventVenue], ['Duration', event.eventDuration], ['Trainer', event.trainerName], ['Speaker', event.speakerName],
          ].filter(([, value]) => String(value || '').trim()).length > 0 && <div style={{ marginTop: 12, display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '6px 20px', fontSize: 13, color: '#475569' }}>
            {[['Topic', event.eventTopic], ['Venue', event.eventVenue], ['Duration', event.eventDuration], ['Trainer', event.trainerName], ['Speaker', event.speakerName]].filter(([, value]) => String(value || '').trim()).map(([label, value]) => <span key={label}><b>{label}:</b> {value}</span>)}
          </div>}
        </div>

        <p style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', marginTop: 18 }}>
          {data.closingMessage || ''}
        </p>
      </div>

      {/* Footer: Issue Date | Certificate ID + QR | Stamp + Signature */}
      <div
        style={{
          position: 'absolute',
          bottom: 34,
          left: 64,
          right: 72,
          zIndex: 20,
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
        }}
      >
        {/* Bottom-Left Issue Date */}
        <div style={{ textAlign: 'center', width: 170 }}>
          <div
            style={{
              borderBottom: '1px solid #334155',
              paddingBottom: 4,
              fontSize: 14,
              fontWeight: 600,
              color: '#1e293b',
            }}
          >
            {issueDate}
          </div>
          <p style={{ fontSize: 13, fontWeight: 700, color: '#1e293b', marginTop: 6 }}>Issue Date</p>
        </div>

        {/* Bottom-Center Certificate ID + QR */}
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 14 }}>
          <div style={{ textAlign: 'center', width: 195 }}>
            <div
              style={{
                borderBottom: '1px solid #334155',
                paddingBottom: 4,
                fontSize: 14,
                fontFamily: 'monospace',
                fontWeight: 700,
                color: '#1e293b',
              }}
            >
              {certId}
            </div>
            <p style={{ fontSize: 13, fontWeight: 700, color: '#1e293b', marginTop: 6 }}>Certificate ID</p>
          </div>
          {qrDataUrl && (
            <img
              src={qrDataUrl}
              alt="Verification QR"
              style={{
                width: 60,
                height: 60,
                border: '1px solid #cbd5e1',
                backgroundColor: '#ffffff',
                padding: 2,
                flexShrink: 0,
              }}
            />
          )}
        </div>

        {/* Bottom-Right Stamp & Signature */}
        <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', width: 170 }}>
          <img
            src="/images/certificate/stamp-signature.png"
            alt="Barrownz Pearl Web Private Limited Stamp & Signature"
            style={{ width: 108, height: 108, objectFit: 'contain', marginBottom: -26, pointerEvents: 'none' }}
          />
          <div style={{ width: '100%', borderTop: '1px solid #334155', paddingTop: 5, textAlign: 'center' }}>
            <p style={{ fontSize: 13, fontWeight: 700, color: '#1e293b', margin: 0 }}>{data.signatureDesignation || 'Signature'}</p>
          </div>
        </div>
      </div>

      {/* Vertical Website URL on Right Edge (SVG text for exact html2canvas rendering) */}
      <svg
        viewBox="0 0 24 220"
        style={{
          position: 'absolute',
          right: 3,
          bottom: 24,
          width: 20,
          height: 185,
          zIndex: 20,
          pointerEvents: 'none',
        }}
      >
        <text
          x="14"
          y="210"
          fill="#334155"
          fontSize="12"
          fontWeight="600"
          fontFamily="Segoe UI, system-ui, sans-serif"
          letterSpacing="0.8"
          transform="rotate(-90 14 210)"
        >
          {data.websiteUrl || data.websiteText || 'www.barrownzlearning.com'}
        </text>
      </svg>
    </div>
  );
}
