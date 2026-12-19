'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Save, RefreshCw, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../../../../lib/api';
import { ErrorState, LoadingState } from '../../../../components/shared/StateFeedback';

const SECTION_DEFS = [
  {
    key: 'home_hero',
    label: 'Home — Hero Banner',
    fields: [
      { name: 'badge', label: 'Top Badge', type: 'text', placeholder: 'Barrownz Learning Academy • Gomti Nagar, Lucknow' },
      { name: 'heading', label: 'Main Heading', type: 'text', placeholder: 'Practical IT Training Built for Real Engineering Careers' },
      { name: 'subtitle', label: 'Subtitle', type: 'textarea', placeholder: 'Bridge university theory with production-grade software development...' },
      { name: 'ctaPrimaryText', label: 'Primary Button Text', type: 'text', placeholder: 'Explore Courses' },
      { name: 'ctaSecondaryText', label: 'Secondary Button Text', type: 'text', placeholder: 'Contact Admissions' },
    ],
  },
  {
    key: 'home_about',
    label: 'Home — About Section',
    fields: [
      { name: 'heading', label: 'Heading', type: 'text', placeholder: 'Best IT & Industrial Training Academy in Lucknow' },
      { name: 'para1', label: 'Paragraph 1', type: 'textarea', placeholder: 'Barrownz Learning Academy is Lucknow’s leading practical IT...' },
      { name: 'para2', label: 'Paragraph 2', type: 'textarea', placeholder: 'We replace outdated textbook memorization...' },
    ],
  },
  {
    key: 'home_campus',
    label: 'Home — Regional Presence / Campus',
    fields: [
      { name: 'heading', label: 'Heading', type: 'text', placeholder: 'Visit Our Lucknow Training Campus' },
      { name: 'subtitle', label: 'Subtitle', type: 'textarea', placeholder: 'Experience dedicated coding workstations...' },
      { name: 'address', label: 'Campus Address', type: 'text', placeholder: '2/90, Vastu Khand, Gomti Nagar, Lucknow, Uttar Pradesh 226010' },
      { name: 'phone', label: 'Phone', type: 'text', placeholder: '+91 9076760009' },
      { name: 'email', label: 'Email', type: 'text', placeholder: 'support@barrownz.com' },
    ],
  },
  {
    key: 'home_faqs',
    label: 'Home — FAQs',
    fields: [
      { name: 'heading', label: 'Section Heading', type: 'text', placeholder: 'Frequently Asked Questions' },
      { name: 'subtitle', label: 'Section Subtitle', type: 'textarea', placeholder: 'Find clear answers about course eligibility...' },
      { name: 'itemsJson', label: 'FAQs JSON Array ([{"q":"...","a":"..."}])', type: 'textarea', placeholder: '[{"q":"Who can enroll?","a":"Students & graduates..."}]' },
    ],
  },
  {
    key: 'privacy_policy',
    label: 'Privacy Policy Page',
    fields: [
      { name: 'title', label: 'Page Title', type: 'text', placeholder: 'Barrownz Learning Academy Data Privacy & Governance' },
      { name: 'content', label: 'Policy Content (Plain Text / HTML)', type: 'textarea', placeholder: 'At Barrownz Learning Academy...' },
    ],
  },
  {
    key: 'terms_conditions',
    label: 'Terms & Conditions Page',
    fields: [
      { name: 'title', label: 'Page Title', type: 'text', placeholder: 'Barrownz Learning Academy Student Guidelines' },
      { name: 'content', label: 'Terms Content (Plain Text / HTML)', type: 'textarea', placeholder: 'Welcome to Barrownz Learning Academy...' },
    ],
  },
  {
    key: 'courses_pages',
    label: 'Courses — All Course Pages',
    fields: [
      { name: 'overviewHeading', label: 'Courses Overview Heading', type: 'text', placeholder: 'Explore Our Industry-Ready IT & Digital Courses' },
      { name: 'defaultDuration', label: 'Default Duration Label', type: 'text', placeholder: '4 - 6 Months' },
      { name: 'coursesJson', label: 'Courses Override JSON (slug, title, subtitle, duration, modules)', type: 'textarea', placeholder: '[{"slug":"web-development-course-in-lucknow","title":"..."}]' },
    ],
  },
  {
    key: 'services_pages',
    label: 'Services — IT & Software Services',
    fields: [
      { name: 'heading', label: 'Services Main Heading', type: 'text', placeholder: 'Our Development & IT Services' },
      { name: 'subtitle', label: 'Services Subtitle', type: 'textarea', placeholder: 'From custom Next.js web applications and enterprise ERP software...' },
      { name: 'servicesJson', label: 'Services JSON (slug, title, description, deliverables)', type: 'textarea', placeholder: '[{"slug":"web-development","title":"Custom Web & SaaS Development"}]' },
    ],
  },
  {
    key: 'about_us_page',
    label: 'About Us Page',
    fields: [
      { name: 'heading', label: 'Hero Heading', type: 'text', placeholder: 'About Barrownz Learning Academy' },
      { name: 'subtitle', label: 'Hero Subtitle', type: 'textarea', placeholder: 'Course Completion Certification & Lucknow’s leading career launchpad...' },
      { name: 'founderQuote', label: 'Founder Quote', type: 'textarea', placeholder: 'At the best career Academy, we understand the deep impact...' },
      { name: 'founderName', label: 'Founder Name & Title', type: 'text', placeholder: 'Pushpendra Dwivedi — Founder Of Barrownz Group' },
    ],
  },
  {
    key: 'team_page',
    label: 'Our Team & Mentors Page',
    fields: [
      { name: 'heading', label: 'Team Heading', type: 'text', placeholder: 'Meet Our Mentors & Academic Leaders' },
      { name: 'subtitle', label: 'Team Subtitle', type: 'textarea', placeholder: 'Learn directly from senior engineers, software architects...' },
      { name: 'leaderName', label: 'Leadership Spotlight Name', type: 'text', placeholder: 'Pushpendra Dwivedi' },
      { name: 'leaderRole', label: 'Leadership Spotlight Role', type: 'text', placeholder: 'Managing Director & Chief Mentor' },
    ],
  },
  {
    key: 'mous_page',
    label: 'Our MOUs & Alliances Page',
    fields: [
      { name: 'heading', label: 'MOUs Heading', type: 'text', placeholder: 'Memorandums of Understanding (MOUs)' },
      { name: 'subtitle', label: 'MOUs Subtitle', type: 'textarea', placeholder: 'Formal institutional and corporate agreements...' },
      { name: 'partnersList', label: 'Partner Universities (comma-separated)', type: 'textarea', placeholder: 'Integral University, BBDU, SMS Lucknow, SRMCEM...' },
    ],
  },
  {
    key: 'placements_page',
    label: 'Placements & Hiring Partners',
    fields: [
      { name: 'heading', label: 'Placement Cell Heading', type: 'text', placeholder: 'Placement Cell Overview' },
      { name: 'subtitle', label: 'Placement Cell Subtitle', type: 'textarea', placeholder: '100% Placement Commitment — structured technical readiness...' },
      { name: 'hiringPartnersHeading', label: 'Hiring Partners Heading', type: 'text', placeholder: 'Corporate Hiring Partners' },
    ],
  },
  {
    key: 'gallery_page',
    label: 'Gallery (Labs, Seminars, Projects)',
    fields: [
      { name: 'labsHeading', label: 'Labs Heading', type: 'text', placeholder: 'Campus & Practical Labs' },
      { name: 'seminarsHeading', label: 'Seminars Heading', type: 'text', placeholder: 'Seminars & Corporate Events' },
      { name: 'projectsHeading', label: 'Projects & Awards Heading', type: 'text', placeholder: 'Student Projects & Awards' },
    ],
  },
  {
    key: 'contact_page',
    label: 'Contact Us Page',
    fields: [
      { name: 'heading', label: 'Contact Heading', type: 'text', placeholder: 'Contact Us' },
      { name: 'subtitle', label: 'Contact Subtitle', type: 'textarea', placeholder: 'Get in touch with Barrownz Learning Academy...' },
      { name: 'email', label: 'Official Email', type: 'text', placeholder: 'support@barrownz.com' },
      { name: 'address', label: 'Campus Address', type: 'text', placeholder: '2/90, Vastu Khand Gomti Nagar Lucknow 226010' },
      { name: 'hours', label: 'Working Hours', type: 'text', placeholder: 'Open Mon–Sat: 9:00 AM – 7:00 PM' },
    ],
  },
  {
    key: 'home_tech_stack',
    label: 'Home — Industry-Ready Tech Stack',
    fields: [
      { name: 'heading', label: 'Section Heading', type: 'text', placeholder: 'Industry-Ready Technology Stack' },
      { name: 'subtitle', label: 'Section Subtitle', type: 'textarea', placeholder: 'Barrownz Learning Academy equips students with modern engineering frameworks...' },
      { name: 'itemsJson', label: 'Tech Stack Cards JSON ([{"category":"Web","name":"HTML5 & CSS3","level":"Markup","desc":"...","image":"/images/..."}])', type: 'textarea', placeholder: '[{"category":"Web","name":"HTML5 & CSS3","level":"Markup & Styling","desc":"...","image":"/images/tech-stack/html-css.jpg"}]' },
    ],
  },
  {
    key: 'home_training_programs',
    label: 'Home — Our Training Programs',
    fields: [
      { name: 'heading', label: 'Section Heading', type: 'text', placeholder: 'Our Training Programs' },
      { name: 'subtitle', label: 'Section Subtitle', type: 'textarea', placeholder: 'Choose from industry-certified training formats...' },
      { name: 'programsJson', label: 'Programs JSON ([{"title":"Summer Training","duration":"4 - 6 Weeks","desc":"...","image":"/images/..."}])', type: 'textarea', placeholder: '[{"title":"Summer Training","duration":"4 - 6 Weeks","desc":"...","image":"/images/programs/summer.jpg"}]' },
    ],
  },
];

export default function CmsSectionsPage() {
  const [sections, setSections] = useState({});
  const [activeKey, setActiveKey] = useState(SECTION_DEFS[0].key);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');

  const loadSections = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await apiRequest('/cms/sections');
      setSections(res?.sections || {});
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSections();
  }, [loadSections]);

  const activeDef = SECTION_DEFS.find((s) => s.key === activeKey) || SECTION_DEFS[0];
  const currentData = sections[activeKey] || {};

  const handleFieldChange = (name, value) => {
    setSections((prev) => ({
      ...prev,
      [activeKey]: {
        ...(prev[activeKey] || {}),
        [name]: value,
      },
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    setSaveError('');
    try {
      await apiRequest(`/cms/sections/${activeKey}`, {
        method: 'PUT',
        body: JSON.stringify({ data: currentData }),
      });
      setMsg(`${activeDef.label} saved successfully.`);
    } catch (err) {
      setSaveError(err?.message || 'Failed to save.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/admin/cms" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
            <ArrowLeft className="h-4 w-4" />
            Back to CMS
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Page &amp; Section Content</h1>
            <p className="text-xs text-slate-500">Edit website headings, text, FAQs, and policy pages in a structured way.</p>
          </div>
        </div>
        <button type="button" onClick={loadSections} disabled={loading || saving} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {saveError && <ErrorState title="Couldn't save this section" message={saveError} />}
      {msg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          <span>{msg}</span>
        </div>
      )}

      {loading ? <LoadingState message="Loading page sections..." /> : loadError ? (
        <ErrorState title="Couldn't load page sections" message={loadError} onRetry={loadSections} />
      ) : (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
          {SECTION_DEFS.map((def) => (
            <button
              key={def.key}
              type="button"
              onClick={() => {
                setActiveKey(def.key);
                setMsg('');
                setSaveError('');
              }}
              className={`w-full rounded-lg px-3 py-2.5 text-left text-xs font-semibold transition ${
                activeKey === def.key ? 'bg-[#2E3192] text-white' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              {def.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSave} className="lg:col-span-3 space-y-4 rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-base font-bold text-slate-900 border-b border-slate-200 pb-3">{activeDef.label}</h2>
          {Object.keys(currentData).length === 0 && (
            <p className="rounded-lg bg-sky-50 p-3 text-xs text-sky-900">This section has no saved content. Fill in the fields you want to configure and select Save Section.</p>
          )}
          {activeDef.fields.map((f) => (
            <div key={f.name}>
              <label className="block text-xs font-semibold text-slate-700 mb-1">{f.label}</label>
              {f.type === 'textarea' ? (
                <textarea
                  rows={4}
                  value={currentData[f.name] || ''}
                  onChange={(e) => handleFieldChange(f.name, e.target.value)}
                  placeholder={f.placeholder}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              ) : (
                <input
                  type="text"
                  value={currentData[f.name] || ''}
                  onChange={(e) => handleFieldChange(f.name, e.target.value)}
                  placeholder={f.placeholder}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              )}
            </div>
          ))}
          <div className="flex justify-end pt-2">
            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-[#2E3192] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#23267a] disabled:opacity-50">
              <Save className="h-4 w-4" />
              <span>{saving ? 'Saving...' : 'Save Section'}</span>
            </button>
          </div>
        </form>
      </div>
      )}
    </div>
  );
}
