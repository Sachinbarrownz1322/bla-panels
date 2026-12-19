'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import BrandLoader from '../../../components/shared/BrandLoader';
import { ErrorState } from '../../../components/shared/StateFeedback';
import {
  Image as ImageIcon,
  Layers,
  Images,
  Handshake,
  Award,
  Users,
  MessageSquareQuote,
  Megaphone,
  Search,
  Settings,
  FolderOpen,
  History,
  ArrowRight,
  ExternalLink,
  BookOpen,
  Briefcase,
} from 'lucide-react';
import { apiRequest, WEBSITE_BASE_URL } from '../../../lib/api';

const MODULE_META = {
  courses: { icon: <BookOpen className="w-5 h-5" />, desc: 'Manage Public Website Courses, syllabus, SEO & publishing', tint: 'bg-blue-100/80' },
  jobs: { icon: <Briefcase className="w-5 h-5" />, desc: 'Manage Careers & Job Openings, ERP sync & publishing', tint: 'bg-emerald-100/80' },
  hero: { icon: <ImageIcon className="w-5 h-5" />, desc: 'Manage Home Hero banner slides, titles, subtitles & CTAs', tint: 'bg-sky-100/80' },
  cards: { icon: <Layers className="w-5 h-5" />, desc: 'Manage Home batch & course promotion cards', tint: 'bg-indigo-100/80' },
  'gallery-categories': { icon: <FolderOpen className="w-5 h-5" />, desc: 'Manage gallery categories across sections', tint: 'bg-amber-100/80' },
  gallery: { icon: <Images className="w-5 h-5" />, desc: 'Upload & organize Campus, Seminar & Project photos', tint: 'bg-emerald-100/80' },
  mous: { icon: <Handshake className="w-5 h-5" />, desc: 'Manage college MOUs, logos & signing details', tint: 'bg-cyan-100/80' },
  placements: { icon: <Award className="w-5 h-5" />, desc: 'Manage student placement stories & company logos', tint: 'bg-violet-100/80' },
  team: { icon: <Users className="w-5 h-5" />, desc: 'Manage Leadership, Mentors & Faculty profiles', tint: 'bg-teal-100/80' },
  testimonials: { icon: <MessageSquareQuote className="w-5 h-5" />, desc: 'Manage student reviews, ratings & video testimonials', tint: 'bg-rose-100/75' },
  announcements: { icon: <Megaphone className="w-5 h-5" />, desc: 'Manage Marquee notices & scheduled promo banners', tint: 'bg-orange-100/75' },
  seo: { icon: <Search className="w-5 h-5" />, desc: 'Manage route-level page headings, meta tags & OG images', tint: 'bg-blue-100/80' },
};

export default function WebsiteCmsHubPage() {
  const [me, setMe] = useState(null);
  const [modules, setModules] = useState([]);
  const [mediaCount, setMediaCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOverview = useCallback(() => {
    setLoading(true);
    setError('');
    return Promise.all([apiRequest('/auth/me'), apiRequest('/cms/overview')])
      .then(([meRes, cmsRes]) => {
        setMe(meRes.user);
        setModules(cmsRes.modules || []);
        setMediaCount(cmsRes.mediaCount || 0);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => { loadOverview(); }, [loadOverview]);

  const isSuperAdmin = me?.roleName === 'SUPER_ADMIN';
  const needsPublishing = !loading && !error && modules.length > 0 && modules.every((module) => module.published === 0);

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#2E3192]">Website CMS Control Hub</h1>
          <p className="text-xs text-slate-500">
            Update Home Hero, Cards, Gallery, MOUs, Placements, Team, Announcements, Settings & SEO without editing code.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/admin/cms/sections"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2E3192] hover:bg-[#23267a] text-white text-xs font-semibold transition"
          >
            Page &amp; Section Content
          </a>
          <a
            href={WEBSITE_BASE_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0071BC] hover:bg-[#005a96] text-white text-xs font-semibold transition"
          >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>Preview Live Website</span>
        </a>
        </div>
      </div>

      {error && <ErrorState title="Couldn't load the CMS overview" message={error} onRetry={loadOverview} />}
      {needsPublishing && (
        <section className="rounded-2xl border border-sky-200 bg-sky-50 p-5 text-sm text-slate-700">
          <h2 className="font-bold text-[#2E3192]">Set up your website content</h2>
          <ol className="mt-2 list-decimal space-y-1 pl-5">
            <li>Review your contact details and logo in <Link href="/admin/cms/settings" className="font-semibold underline">Website Settings</Link>.</li>
            <li>Upload real photos and documents in the <Link href="/admin/cms/media" className="font-semibold underline">Media Library</Link>.</li>
            <li>Open a module below, create or review a draft, then publish it to make it visible on the website.</li>
          </ol>
        </section>
      )}

      {/* Quick Global Actions */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Link
          href="/admin/cms/media"
          className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:border-[#0071BC] transition flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-50 text-[#0071BC] flex items-center justify-center">
              <FolderOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#2E3192]">Media Library</h2>
              <p className="text-xs text-slate-500">{loading || error ? 'Upload and manage assets' : `${mediaCount} uploaded asset(s)`}</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400" />
        </Link>

        <Link
          href="/admin/cms/settings"
          className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:border-[#0071BC] transition flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-[#2E3192] flex items-center justify-center">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#2E3192]">Common Website Settings</h2>
              <p className="text-xs text-slate-500">Logo, Phone, Marquee, Socials & Footer</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400" />
        </Link>

        {isSuperAdmin && (
          <Link
            href="/admin/cms/audit-logs"
            className="bg-white rounded-2xl border border-[#2E3192]/25 p-5 shadow-sm hover:border-[#2E3192] transition flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#2E3192] text-white flex items-center justify-center">
                <History className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#2E3192]">CMS Audit History</h2>
                <p className="text-xs text-slate-500">Super Admin change & restore log</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#2E3192]" />
          </Link>
        )}
      </div>

      {/* CMS Modules Grid */}
      {loading ? (
        <div className="py-10 flex justify-center">
          <BrandLoader size="md" label="Loading CMS modules..." />
        </div>
      ) : !error && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map((m) => {
            const meta = MODULE_META[m.key] || { icon: <Layers className="w-5 h-5" />, desc: '' };
            return (
              <Link
                key={m.key}
                href={`/admin/cms/${m.key}`}
                className={`${meta.tint || 'bg-white/90'} backdrop-blur-sm rounded-2xl p-5 shadow-[0_4px_18px_rgba(46,49,146,0.08)] hover:shadow-[0_8px_24px_rgba(0,113,188,0.14)] transition flex flex-col justify-between space-y-4`}
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-sky-50 text-[#0071BC] flex items-center justify-center shrink-0">
                    {meta.icon}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#2E3192]">{m.label}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{meta.desc}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-[11px]">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold">
                      {m.published} Published
                    </span>
                    <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 font-bold">
                      {m.draft} Draft
                    </span>
                  </div>
                  <span className="text-[#0071BC] font-bold inline-flex items-center gap-1">
                    Manage <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
