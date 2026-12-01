'use client';

import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { WEBSITE_BASE_URL } from '../../lib/api';

export const CERTIFICATE_CATEGORIES = [
  {
    id: 'Industrial / Technical Training',
    label: 'Industrial / Technical Training',
    theme: {
      primary: '#2F3542',
      secondary: '#57606F',
      accent: '#FF6B00',
      background: '#F8F9FA',
    },
  },
  {
    id: 'Web Development',
    label: 'Web Development',
    theme: {
      primary: '#1E3A8A',
      secondary: '#2563EB',
      accent: '#7C3AED',
      background: '#F8FAFC',
    },
  },
  {
    id: 'Corporate Training',
    label: 'Corporate Training',
    theme: {
      primary: '#0F172A',
      secondary: '#64748B',
      accent: '#D4AF37',
      background: '#F8FAFC',
    },
  },
  {
    id: 'Data Science & AI',
    label: 'Data Science & AI',
    theme: {
      primary: '#0B1F3A',
      secondary: '#06B6D4',
      accent: '#9333EA',
      background: '#F8FAFC',
    },
  },
  {
    id: 'Creative / Graphic Designing',
    label: 'Creative / Graphic Designing',
    theme: {
      primary: '#4A154B',
      secondary: '#FF6F61',
      accent: '#EC4899',
      background: '#FFFDFD',
    },
  },
  {
    id: 'Healthcare',
    label: 'Healthcare',
    theme: {
      primary: '#0F766E',
      secondary: '#E2E8F0',
      accent: '#16A34A',
      background: '#FFFFFF',
    },
  },
  {
    id: 'General Academic',
    label: 'General Academic',
    theme: {
      primary: '#004AAD',
      secondary: '#0071BC',
      accent: '#D4AF37',
      background: '#FAF8F5',
    },
  },
];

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

  const certId = data.certificateId || 'BLA-2026-000001';
  const verificationUrl =
    data.verificationUrl ||
    `${WEBSITE_BASE_URL}/Home/VerifyCertificate?id=${encodeURIComponent(certId)}`;

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(verificationUrl, {
      width: 140,
      margin: 1,
      color: { dark: '#0F172A', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [verificationUrl]);

  const title = data.title || 'CERTIFICATE';
  const subtitle = data.subtitle || 'OF COMPLETION';
  const institutionName = data.institutionName || 'BARROWNZ LEARNING';
  const slogan = data.slogan || 'Educate-Innovate-Connect-Inspire';
  const studentName = data.studentName || '____________________';
  const otrNumber = data.otrNumber || '';
  const collegeName = data.collegeName || '____________________';
  const courseName = data.courseName || '____________________';
  const duration = data.duration || '____';
  const startDate = data.startDate || '__________';
  const endDate = data.endDate || '__________';
  const issueDate = data.issueDate || '__________';
  const signatoryName = data.signatoryName || 'Authorized Signatory';
  const trainingHeadName = data.trainingHeadName || '';
  const websiteUrl = data.websiteUrl || 'www.barrownz.com';

  return (
    <div
      className={`relative w-full aspect-[1.414/1] overflow-hidden border border-slate-300 shadow-lg select-none print:shadow-none print:border-0 ${className}`}
      style={{ backgroundColor: background, fontFamily: 'Georgia, serif' }}
    >
      {/* Grey side background sections */}
      <div
        className="absolute inset-x-0 top-[20%] bottom-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(150deg, #cbd5e1 0%, #e2e8f0 18%, transparent 18.2%, transparent 81.8%, #cbd5e1 82%, #94a3b8 100%)',
          opacity: 0.45,
        }}
      />

      {/* Golden / Accent diagonal ribbon under header */}
      <div
        className="absolute inset-x-0 top-0 h-[39%]"
        style={{
          backgroundColor: accent,
          clipPath: 'polygon(0 0, 100% 0, 100% 56%, 50% 100%, 0 56%)',
        }}
      />

      {/* Primary + Secondary curved/diagonal top header */}
      <div
        className="absolute inset-x-0 top-0 h-[36.5%] px-6 sm:px-10 pt-4 sm:pt-6 flex items-start justify-between text-white"
        style={{
          background: `linear-gradient(135deg, ${primary} 0%, ${secondary} 55%, ${primary} 100%)`,
          clipPath: 'polygon(0 0, 100% 0, 100% 54%, 50% 98%, 0 54%)',
        }}
      >
        {/* Top-Left: BLA Logo */}
        <div className="flex flex-col items-center text-center w-[22%]">
          <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-xl bg-white/95 p-1 shadow flex items-center justify-center">
            <span
              className="font-sans font-black text-sm sm:text-lg tracking-tight"
              style={{ color: primary }}
            >
              BLA
            </span>
          </div>
          <p className="mt-1 font-sans font-extrabold text-[8px] sm:text-[11px] tracking-wider uppercase leading-tight text-white">
            {institutionName}
          </p>
        </div>

        {/* Top-Center: Certificate Title */}
        <div className="text-center flex-1 pt-1">
          <h2 className="font-serif font-extrabold text-xl sm:text-4xl tracking-widest uppercase text-white drop-shadow-sm">
            {title}
          </h2>
          <p className="font-sans font-semibold text-[10px] sm:text-sm tracking-[0.28em] uppercase text-white/90 mt-0.5">
            {subtitle}
          </p>
        </div>

        {/* Top-Right: Accreditation Badges */}
        <div className="w-[24%] grid grid-cols-2 gap-1 sm:gap-1.5">
          {['Skill India', 'NSDC', 'ISO 9001', 'MSME'].map((badge) => (
            <div
              key={badge}
              className="bg-white/95 text-slate-800 rounded px-1 py-0.5 sm:py-1 text-center font-sans font-bold text-[7px] sm:text-[9px] shadow-sm border border-slate-200"
            >
              {badge}
            </div>
          ))}
        </div>
      </div>

      {/* Center Golden Circular Medal / Emblem */}
      <div className="absolute left-1/2 top-[29.5%] -translate-x-1/2 -translate-y-1/2 z-10">
        <div
          className="w-16 h-16 sm:w-24 sm:h-24 rounded-full flex items-center justify-center shadow-md border-4 border-white"
          style={{
            background: `radial-gradient(circle, #FFFBEB 0%, ${accent} 70%, #92400E 100%)`,
          }}
        >
          <div className="w-12 h-12 sm:w-18 sm:h-18 rounded-full bg-white/90 flex flex-col items-center justify-center text-center px-1">
            <span className="text-[10px] sm:text-xs font-extrabold" style={{ color: primary }}>
              BLA
            </span>
            <span className="text-[6px] sm:text-[8px] font-sans font-bold uppercase text-amber-700">
              Certified
            </span>
          </div>
        </div>
      </div>

      {/* Main Certificate Body */}
      <div className="relative z-10 h-full flex flex-col justify-between pt-[26%] sm:pt-[27%] pb-5 sm:pb-7 px-8 sm:px-14 text-center">
        <div className="space-y-1.5 sm:space-y-2.5">
          <p
            className="italic font-semibold text-xs sm:text-lg"
            style={{ color: primary }}
          >
            &ldquo;{slogan}&rdquo;
          </p>
          <p className="text-[10px] sm:text-xs text-slate-700">
            This is to certify that
          </p>

          <p className="text-xs sm:text-base text-slate-900 leading-relaxed max-w-2xl mx-auto">
            Mr./Ms.{' '}
            <span className="font-bold border-b border-slate-700 px-2">
              {studentName}
            </span>
            {otrNumber ? (
              <span className="text-[10px] sm:text-xs font-mono text-slate-600 ml-1">
                (OTR: {otrNumber})
              </span>
            ) : null}{' '}
            of{' '}
            <span className="font-semibold border-b border-slate-700 px-2">
              {collegeName}
            </span>{' '}
            has successfully completed{' '}
            <span className="font-bold border-b border-slate-700 px-2">
              {duration}
            </span>{' '}
            training on{' '}
            <span className="font-bold border-b border-slate-700 px-2">
              {courseName}
            </span>{' '}
            organized by our institution from{' '}
            <span className="font-semibold border-b border-slate-700 px-1.5">
              {startDate}
            </span>{' '}
            to{' '}
            <span className="font-semibold border-b border-slate-700 px-1.5">
              {endDate}
            </span>
            .
          </p>

          <p className="text-[10px] sm:text-xs text-slate-700 pt-0.5">
            We wish him/her best for his/her career.
          </p>
        </div>

        {/* Bottom Row: Date + Cert ID + QR (Left/Center) & Stamp + Signature (Right) */}
        <div className="flex items-end justify-between gap-4 pt-2">
          {/* Bottom-Left: Date & Certificate ID */}
          <div className="text-left space-y-1">
            <div className="border-t border-slate-700 pt-1 min-w-[100px] sm:min-w-[140px]">
              <p className="text-[9px] sm:text-xs font-bold text-slate-800">
                DATE: <span className="font-normal">{issueDate}</span>
              </p>
            </div>
            <p className="font-mono text-[8px] sm:text-[10px] font-bold text-slate-700">
              Certificate ID: <span style={{ color: primary }}>{certId}</span>
            </p>
          </div>

          {/* Bottom-Center: Real Scannable QR Code */}
          <div className="flex flex-col items-center">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR Verification for ${certId}`}
                className="w-11 h-11 sm:w-16 sm:h-16 border border-slate-300 rounded bg-white p-0.5"
              />
            ) : (
              <div className="w-11 h-11 sm:w-16 sm:h-16 border border-slate-300 rounded bg-white" />
            )}
            <span className="text-[6px] sm:text-[8px] font-sans font-semibold text-slate-500 mt-0.5">
              Scan to Verify
            </span>
          </div>

          {/* Bottom-Right: Official Stamp & Signature */}
          <div className="text-center relative min-w-[110px] sm:min-w-[160px]">
            {data.sealUrl ? (
              <img
                src={data.sealUrl}
                alt="Official Seal"
                className="w-10 h-10 sm:w-14 sm:h-14 object-contain mx-auto opacity-85 -mb-2"
              />
            ) : (
              <div
                className="w-10 h-10 sm:w-14 sm:h-14 rounded-full border-2 border-dashed mx-auto flex items-center justify-center text-[6px] sm:text-[8px] font-sans font-bold uppercase opacity-80 -mb-2"
                style={{ borderColor: primary, color: primary }}
              >
                BLA SEAL
              </div>
            )}
            {data.signatureUrl && (
              <img
                src={data.signatureUrl}
                alt="Signature"
                className="h-6 sm:h-8 object-contain mx-auto"
              />
            )}
            <div className="border-t border-slate-700 pt-1 mt-1">
              <p className="text-[9px] sm:text-xs font-bold uppercase text-slate-800">
                {signatoryName}
              </p>
              {trainingHeadName && (
                <p className="text-[7px] sm:text-[9px] text-slate-500">
                  {trainingHeadName}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Vertical Website Address on Right Edge */}
      <div
        className="absolute right-1.5 sm:right-2.5 bottom-6 font-sans text-[8px] sm:text-[10px] font-semibold tracking-wider text-slate-600"
        style={{ writingMode: 'vertical-rl' }}
      >
        {websiteUrl}
      </div>
    </div>
  );
}
