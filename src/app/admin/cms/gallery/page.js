'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Images, Calendar, Award, ExternalLink, ArrowRight } from 'lucide-react';
import { apiRequest, WEBSITE_BASE_URL } from '../../../../lib/api';

const SECTIONS = [
  {
    key: 'CAMPUS_LABS',
    title: 'Campus & Practical Labs',
    publicPath: '/gallery',
    buttonLabel: 'Manage Campus Gallery',
    icon: Images,
    tint: 'bg-sky-50 text-sky-700',
  },
  {
    key: 'SEMINARS_EVENTS',
    title: 'Seminars & Corporate Events',
    publicPath: '/gallery/seminars-events',
    buttonLabel: 'Manage Events Gallery',
    icon: Calendar,
    tint: 'bg-indigo-50 text-indigo-700',
  },
  {
    key: 'PROJECTS_AWARDS',
    title: 'Student Projects & Awards',
    publicPath: '/gallery/projects-awards',
    buttonLabel: 'Manage Projects & Awards',
    icon: Award,
    tint: 'bg-emerald-50 text-emerald-700',
  },
];

export default function AdminCmsGalleryHubPage() {
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      apiRequest('/cms/gallery-categories?limit=200'),
      apiRequest('/cms/gallery?limit=500'),
    ])
      .then(([catRes, itemRes]) => {
        setCategories(catRes?.items || []);
        setItems(itemRes?.items || []);
      })
      .catch((err) => setError(err.message || 'Failed to load gallery overview.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/cms" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2E3192] hover:underline mb-1">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Website CMS
        </Link>
        <h1 className="text-2xl font-bold text-slate-900">Gallery Management</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Independently manage Campus &amp; Practical Labs, Seminars &amp; Corporate Events, and Student Projects &amp; Awards.
        </p>
      </div>

      {error && <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">{error}</div>}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {SECTIONS.map((sec) => {
          const secCats = categories.filter((c) => (c.section || 'CAMPUS_LABS') === sec.key);
          const secItems = items.filter((i) => (i.section || 'CAMPUS_LABS') === sec.key);
          const publishedCount = secItems.filter((i) => i.status === 'PUBLISHED').length;
          const draftCount = secItems.filter((i) => i.status === 'DRAFT').length;
          const Icon = sec.icon;

          return (
            <div key={sec.key} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${sec.tint}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <a
                    href={`${WEBSITE_BASE_URL}${sec.publicPath}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-[#2E3192]"
                  >
                    {sec.publicPath} <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <h2 className="text-lg font-bold text-slate-900">{sec.title}</h2>
                <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                  <div className="bg-slate-50 rounded-lg p-2.5">
                    <p className="text-slate-500">Categories</p>
                    <p className="text-base font-bold text-slate-900">{loading ? '...' : secCats.length}</p>
                  </div>
                  <div className="bg-slate-50 rounded-lg p-2.5">
                    <p className="text-slate-500">Total Items</p>
                    <p className="text-base font-bold text-slate-900">{loading ? '...' : secItems.length}</p>
                  </div>
                  <div className="bg-emerald-50/60 rounded-lg p-2.5">
                    <p className="text-emerald-700">Published</p>
                    <p className="text-base font-bold text-emerald-800">{loading ? '...' : publishedCount}</p>
                  </div>
                  <div className="bg-amber-50/60 rounded-lg p-2.5">
                    <p className="text-amber-700">Draft</p>
                    <p className="text-base font-bold text-amber-800">{loading ? '...' : draftCount}</p>
                  </div>
                </div>
              </div>

              <Link
                href={`/admin/cms/gallery/${sec.key}`}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#2E3192] text-white text-xs font-bold hover:bg-[#23257a] transition"
              >
                {sec.buttonLabel}
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}
