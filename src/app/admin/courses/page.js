'use client';

import React, { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, Tag, Search, Plus, Pencil, Trash2, X } from 'lucide-react';
import { apiRequest } from '../../../lib/api';

const CATEGORIES = [
  'Web Development',
  'Programming Languages',
  'Digital Marketing & SEO',
  'Data Analytics & AI',
  'Design & Multimedia',
  'Database Engineering',
  'Industrial & Summer Training',
];

export default function AdminCoursesPage() {
  const [courses, setCourses] = useState([]);
  const [slugEdited, setSlugEdited] = useState(false);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [deletingCourse, setDeletingCourse] = useState(null);
  const [editingCourse, setEditingCourse] = useState(null);
  const [editForm, setEditForm] = useState({
    code: '',
    title: '',
    slug: '',
    category: CATEGORIES[0],
    durationDays: 45,
    amount: 10000,
    feeType: 'ONE_TIME',
    discountPercent: 0,
    discountDueDate: '',
    startDate: '',
    endDate: '',
    isActive: true,
  });
  const [form, setForm] = useState({
    code: '',
    title: '',
    slug: '',
    category: CATEGORIES[0],
    durationDays: 45,
    amount: 10000,
    feeType: 'ONE_TIME',
    discountPercent: 0,
    discountDueDate: '',
    imageUrl: '',
  });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const toSlug = (val) =>
    val
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');

  const load = () => {
    apiRequest('/courses')
      .then((res) => setCourses(res.courses || []))
      .catch((err) => setError(err.message));
  };

  useEffect(() => {
    load();
  }, []);

  const handleApproval = async (courseId, decision) => {
    const reason = decision === 'REJECTED'
      ? window.prompt('Enter rejection reason:')
      : '';
    if (decision === 'REJECTED' && !reason?.trim()) return;
    setError('');
    setMsg('');
    try {
      const res = await apiRequest(`/courses/${courseId}/approval`, {
        method: 'PATCH',
        body: JSON.stringify({ decision, reason: reason || '' }),
      });
      setMsg(res.message);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      const res = await apiRequest('/courses', {
        method: 'POST',
        body: JSON.stringify({
          code: form.code,
          title: form.title,
          slug: form.slug || toSlug(form.title),
          category: form.category,
          durationDays: Number(form.durationDays),
          durationWeeks: Math.max(1, Math.round(Number(form.durationDays) / 7)),
          fee: {
            amount: Number(form.amount),
            currency: 'INR',
            feeType: form.feeType,
            discountPercent: Number(form.discountPercent || 0),
            discountDueDate: form.discountDueDate || null,
          },
        }),
      });
      setMsg(res.message);
      setSlugEdited(false);
      setForm({
        code: '',
        title: '',
        slug: '',
        category: CATEGORIES[0],
        durationDays: 45,
        amount: 10000,
        feeType: 'ONE_TIME',
        discountPercent: 0,
        discountDueDate: '',
      });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const filteredCourses = courses.filter((c) => {
    if (categoryFilter !== 'ALL' && c.category !== categoryFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (c.title || '').toLowerCase().includes(q) ||
      (c.code || '').toLowerCase().includes(q) ||
      (c.slug || '').toLowerCase().includes(q)
    );
  });

  const activeCount = courses.filter((c) => c.isActive).length;
  const discountedCount = courses.filter(
    (c) => c.fee?.discountPercent > 0 && (!c.fee?.discountDueDate || new Date(c.fee.discountDueDate) >= new Date())
  ).length;

  return (
    <div className="p-6 sm:p-8 space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#2E3192]">Course Management</h1>
        <p className="text-xs text-slate-500">Create courses with auto-generated slugs, duration in days, fee types &amp; limited-time discounts.</p>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-slate-500">Total Courses</p>
            <p className="text-xl font-extrabold text-[#2E3192] mt-0.5">{courses.length}</p>
          </div>
          <BookOpen className="w-6 h-6 text-[#0071BC]" />
        </div>
        <div className="bg-white p-4 rounded-xl border border-emerald-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-emerald-700">Active Courses</p>
            <p className="text-xl font-extrabold text-emerald-700 mt-0.5">{activeCount}</p>
          </div>
          <CheckCircle2 className="w-6 h-6 text-emerald-600" />
        </div>
        <div className="bg-white p-4 rounded-xl border border-sky-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-[#0071BC]">Active Discounts</p>
            <p className="text-xl font-extrabold text-[#0071BC] mt-0.5">{discountedCount}</p>
          </div>
          <Tag className="w-6 h-6 text-[#0071BC]" />
        </div>
      </div>

      {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">{error}</div>}
      {msg && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs">{msg}</div>}

      {/* Create Course Form with Clear Labels */}
      <form onSubmit={handleCreate} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Card Image (Browse from Device)</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  setForm((prev) => ({ ...prev, imageUrl: String(reader.result || '') }));
                };
                reader.readAsDataURL(file);
              }}
              className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-[#2E3192] hover:file:bg-indigo-100"
            />
            {form.imageUrl && (
              <img
                src={form.imageUrl}
                alt="Course card preview"
                className="mt-2 h-14 w-24 object-cover rounded-lg border border-slate-200"
              />
            )}
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Course Title *</label>
            <select
              value={courses.some((c) => c.title === form.title) ? form.title : '__CUSTOM__'}
              onChange={(e) => {
                const val = e.target.value;
                const title = val === '__CUSTOM__' ? '' : val;
                setForm((prev) => ({
                  ...prev,
                  title,
                  slug: slugEdited ? prev.slug : toSlug(title),
                }));
              }}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-white mb-2"
            >
              <option value="__CUSTOM__">+ Add Custom Course Title</option>
              {courses.map((c) => (
                <option key={c._id} value={c.title}>
                  {c.title}
                </option>
              ))}
            </select>
            {!courses.some((c) => c.title === form.title) && (
              <input
                required
                placeholder="Enter custom course title..."
                value={form.title}
                onChange={(e) => {
                  const title = e.target.value;
                  setForm((prev) => ({
                    ...prev,
                    title,
                    slug: slugEdited ? prev.slug : toSlug(title),
                  }));
                }}
                className="w-full px-3 py-2.5 rounded-lg border border-slate-200"
              />
            )}
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">URL Slug (Auto-suggested) *</label>
            <input
              required
              placeholder="e.g. mern-full-stack-development"
              value={form.slug}
              onChange={(e) => {
                setSlugEdited(true);
                setForm({ ...form, slug: toSlug(e.target.value) });
              }}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 font-mono"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Category *</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-white"
            >
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Duration (Days) *</label>
            <input
              type="number"
              min={1}
              required
              placeholder="e.g. 45"
              value={form.durationDays}
              onChange={(e) => setForm({ ...form, durationDays: e.target.value })}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-200"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Course Fee (INR) *</label>
            <input
              type="number"
              min={0}
              required
              placeholder="e.g. 10000"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-200"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Fee Type</label>
            <select
              value={form.feeType}
              onChange={(e) => setForm({ ...form, feeType: e.target.value })}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-white"
            >
              <option value="ONE_TIME">One-Time</option>
              <option value="INSTALLMENT">Installment</option>
              <option value="MONTHLY">Monthly</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Discount (%)</label>
            <input
              type="number"
              min={0}
              max={100}
              placeholder="0"
              value={form.discountPercent}
              onChange={(e) => setForm({ ...form, discountPercent: e.target.value })}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-200"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Discount Due Date</label>
            <input
              type="date"
              value={form.discountDueDate}
              onChange={(e) => setForm({ ...form, discountDueDate: e.target.value })}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-200"
            />
          </div>
        </div>
        <div className="flex justify-end pt-1">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-[#2E3192] hover:bg-[#0071BC] text-white font-bold shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            <span>Create Course</span>
          </button>
        </div>
      </form>

      {/* Search & Category Filter */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm text-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Course Code, Title, or Slug..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-[#0071BC]"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-200 bg-white font-semibold text-slate-700"
        >
          <option value="ALL">All Categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th className="p-3.5">Code</th>
              <th className="p-3.5">Title &amp; Slug</th>
              <th className="p-3.5">Category</th>
              <th className="p-3.5">Duration</th>
              <th className="p-3.5">Fee &amp; Discount</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredCourses.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-6 text-center text-slate-500">No courses found.</td>
              </tr>
            ) : (
              filteredCourses.map((c) => (
                <tr key={c._id} className="border-b border-slate-100 hover:bg-slate-50/70 transition">
                  <td className="p-3.5 font-mono font-bold text-[#2E3192]">{c.code}</td>
                  <td className="p-3.5">
                    <div className="flex items-center gap-2.5">
                      {c.imageUrl && (
                        <img
                          src={c.imageUrl.startsWith('/uploads') ? `${(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api').replace(/\/api\/?$/, '')}${c.imageUrl}` : c.imageUrl}
                          alt={c.title}
                          className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0"
                        />
                      )}
                      <div>
                        <div className="font-semibold text-slate-900">{c.title}</div>
                      </div>
                    </div>
                    <div className="text-[11px] font-mono text-slate-400">/{c.slug}</div>
                  </td>
                  <td className="p-3.5">{c.category}</td>
                  <td className="p-3.5">{c.durationDays || (c.durationWeeks || 6) * 7} days</td>
                  <td className="p-3.5">
                    <span className="font-semibold">₹{c.fee?.amount}</span>{' '}
                    <span className="text-[10px] text-slate-500">({c.fee?.feeType || 'ONE_TIME'})</span>
                    {c.fee?.discountPercent > 0 && (!c.fee?.discountDueDate || new Date(c.fee.discountDueDate) >= new Date()) && (
                      <span className="ml-1.5 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                        {c.fee.discountPercent}% OFF
                      </span>
                    )}
                  </td>
                  <td className="p-3.5">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${c.approvalStatus === 'PENDING' ? 'bg-amber-50 text-amber-700' : c.approvalStatus === 'REJECTED' ? 'bg-rose-50 text-rose-700' : c.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-700'}`}>
                      {c.approvalStatus === 'PENDING' ? 'Pending Approval' : c.approvalStatus === 'REJECTED' ? 'Rejected' : c.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="p-3.5">
                    <div className="flex flex-wrap gap-1.5">
                      {c.approvalStatus === 'PENDING' && (
                        <>
                          <button type="button" onClick={() => handleApproval(c._id, 'APPROVED')} className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold hover:bg-emerald-700">Approve</button>
                          <button type="button" onClick={() => handleApproval(c._id, 'REJECTED')} className="px-2.5 py-1 rounded bg-rose-600 text-white font-semibold hover:bg-rose-700">Reject</button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCourse(c);
                          setEditForm({
                            code: c.code || '',
                            title: c.title || '',
                            slug: c.slug || '',
                            category: c.category || CATEGORIES[0],
                            durationDays: c.durationDays || (c.durationWeeks || 6) * 7,
                            amount: c.fee?.amount ?? 0,
                            feeType: c.fee?.feeType || 'ONE_TIME',
                            discountPercent: c.fee?.discountPercent ?? 0,
                            discountDueDate: c.fee?.discountDueDate ? new Date(c.fee.discountDueDate).toISOString().slice(0, 10) : '',
                            startDate: c.startDate ? new Date(c.startDate).toISOString().slice(0, 10) : '',
                            endDate: c.endDate ? new Date(c.endDate).toISOString().slice(0, 10) : '',
                            isActive: c.isActive !== false,
                          });
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-sky-50 text-[#0071BC] font-semibold hover:bg-sky-100"
                      >
                        <Pencil className="w-3 h-3" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const res = await apiRequest(`/courses/${c._id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({ isActive: !c.isActive }),
                            });
                            setMsg(res.message || 'Course status updated');
                            load();
                          } catch (err) {
                            setError(err.message);
                          }
                        }}
                        className="px-2.5 py-1 rounded bg-slate-800 text-white font-semibold hover:bg-slate-900"
                      >
                        {c.isActive ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingCourse(c)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-rose-600 text-white font-semibold hover:bg-rose-700"
                      >
                        <Trash2 className="w-3 h-3" /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Edit Course Modal */}
      {editingCourse && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-bold text-[#2E3192]">Edit Course — {editingCourse.code}</h2>
              <button onClick={() => setEditingCourse(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  const res = await apiRequest(`/courses/${editingCourse._id}`, {
                    method: 'PATCH',
                    body: JSON.stringify({
                      code: editForm.code,
                      title: editForm.title,
                      slug: editForm.slug,
                      category: editForm.category,
                      imageUrl: editForm.imageUrl || '',
                      durationDays: Number(editForm.durationDays),
                      durationWeeks: Math.max(1, Math.round(Number(editForm.durationDays) / 7)),
                      fee: {
                        amount: Number(editForm.amount),
                        currency: 'INR',
                        feeType: editForm.feeType,
                        discountPercent: Number(editForm.discountPercent || 0),
                        discountDueDate: editForm.discountDueDate || null,
                      },
                      startDate: editForm.startDate || null,
                      endDate: editForm.endDate || null,
                      isActive: editForm.isActive,
                    }),
                  });
                  setMsg(res.message || 'Course updated successfully');
                  setEditingCourse(null);
                  load();
                } catch (err) {
                  setError(err.message);
                }
              }}
              className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs"
            >
              <div>
                <label className="block font-semibold mb-1">Course Code *</label>
                <input required value={editForm.code} onChange={(e) => setEditForm({ ...editForm, code: e.target.value.toUpperCase() })} className="w-full border border-slate-200 rounded-lg px-3 py-2 font-mono" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Course Title *</label>
                <select
                  required
                  value={editForm.title}
                  onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 uppercase bg-white"
                >
                  {editForm.title && !COURSE_TITLE_SUGGESTIONS.includes(editForm.title) && (
                    <option value={editForm.title}>{editForm.title.toUpperCase()}</option>
                  )}
                  {COURSE_TITLE_SUGGESTIONS.map((t) => (
                    <option key={t} value={t}>{t.toUpperCase()}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">URL Slug *</label>
                <input required value={editForm.slug} onChange={(e) => setEditForm({ ...editForm, slug: toSlug(e.target.value) })} className="w-full border border-slate-200 rounded-lg px-3 py-2 font-mono" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Category *</label>
                <select value={editForm.category} onChange={(e) => setEditForm({ ...editForm, category: e.target.value })} className="w-full border border-slate-200 rounded-lg px-3 py-2 bg-white">
                  {CATEGORIES.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Duration (Days) *</label>
                <input type="number" min={1} required value={editForm.durationDays} onChange={(e) => setEditForm({ ...editForm, durationDays: e.target.value })} className="w-full border border-slate-200 rounded-lg px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Fee (INR) *</label>
                <input type="number" min={0} required value={editForm.amount} onChange={(e) => setEditForm({ ...editForm, amount: e.target.value })} className="w-full border border-slate-200 rounded-lg px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Fee Type</label>
                <select value={editForm.feeType} onChange={(e) => setEditForm({ ...editForm, feeType: e.target.value })} className="w-full border border-slate-200 rounded-lg px-3 py-2 bg-white">
                  <option value="ONE_TIME">One-Time</option>
                  <option value="INSTALLMENT">Installment</option>
                  <option value="MONTHLY">Monthly</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Discount (%)</label>
                <input type="number" min={0} max={100} value={editForm.discountPercent} onChange={(e) => setEditForm({ ...editForm, discountPercent: e.target.value })} className="w-full border border-slate-200 rounded-lg px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Discount Due Date</label>
                <input type="date" value={editForm.discountDueDate} onChange={(e) => setEditForm({ ...editForm, discountDueDate: e.target.value })} className="w-full border border-slate-200 rounded-lg px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Course Start Date</label>
                <input type="date" value={editForm.startDate} onChange={(e) => setEditForm({ ...editForm, startDate: e.target.value })} className="w-full border border-slate-200 rounded-lg px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Course End Date</label>
                <input type="date" value={editForm.endDate} onChange={(e) => setEditForm({ ...editForm, endDate: e.target.value })} className="w-full border border-slate-200 rounded-lg px-3 py-2" />
              </div>
              <div className="sm:col-span-2 space-y-2">
                <label className="block font-semibold">Course Image / Thumbnail</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      if (typeof reader.result === 'string') {
                        setEditForm((prev) => ({ ...prev, imageUrl: reader.result }));
                      }
                    };
                    reader.readAsDataURL(file);
                  }}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs bg-slate-50"
                />
                {editForm.imageUrl && (
                  <p className="text-[11px] text-emerald-700 font-semibold truncate">Selected: {editForm.imageUrl}</p>
                )}
              </div>
              <div className="flex items-center gap-2 pt-5">
                <input id="course-active" type="checkbox" checked={editForm.isActive} onChange={(e) => setEditForm({ ...editForm, isActive: e.target.checked })} className="w-4 h-4 accent-[#2E3192]" />
                <label htmlFor="course-active" className="font-semibold">Course Active</label>
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setEditingCourse(null)} className="px-4 py-2 rounded-lg border border-slate-200 font-semibold">Cancel</button>
                <button type="submit" className="px-5 py-2 rounded-lg bg-[#2E3192] hover:bg-[#0071BC] text-white font-bold">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* SweetAlert-style Delete Course Modal */}
      {deletingCourse && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 text-center space-y-4 shadow-2xl border border-slate-200">
            <div className="w-14 h-14 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-100">
              <Trash2 className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#2E3192]">Delete Course?</h3>
              <p className="text-xs text-slate-500 mt-1">
                Are you sure you want to permanently delete <strong>{deletingCourse.title}</strong> ({deletingCourse.code})?
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2 text-xs">
              <button
                type="button"
                onClick={() => setDeletingCourse(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    const res = await apiRequest(`/courses/${deletingCourse._id}`, { method: 'DELETE' });
                    setMsg(res.message || 'Course deleted');
                    setDeletingCourse(null);
                    load();
                  } catch (err) {
                    setError(err.message);
                    setDeletingCourse(null);
                  }
                }}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold shadow-sm"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
