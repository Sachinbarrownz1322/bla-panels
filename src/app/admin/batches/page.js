'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Layers, Users, CheckCircle2, Search, Plus, UserPlus, UserMinus, X, Trash2 } from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import { EmptyState, ErrorState, LoadingState } from '../../../components/shared/StateFeedback';

export default function AdminBatchesPage() {
  const [batches, setBatches] = useState([]);
  const [courses, setCourses] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [allStudents, setAllStudents] = useState([]);
  const [enrollOtr, setEnrollOtr] = useState({});
  const [codeEdited, setCodeEdited] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [managingBatch, setManagingBatch] = useState(null);
  const [manageTab, setManageTab] = useState('ADD');
  const [studentSearch, setStudentSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [confirmAction, setConfirmAction] = useState(null); // { type: 'ADD' | 'REMOVE', students: [] }
  const [deletingBatch, setDeletingBatch] = useState(null);
  const [editingBatch, setEditingBatch] = useState(null);
  const [editBatchForm, setEditBatchForm] = useState({
    code: '',
    name: '',
    course: '',
    trainer: '',
    startDate: '',
    endDate: '',
    isActive: true,
  });
  const [form, setForm] = useState({ code: '', name: '', course: '', trainer: '', startDate: '', endDate: '' });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const buildBatchCode = (batchName, courseId, dateStr) => {
    const raw = (batchName || '').trim().toUpperCase();
    let subj = '';
    if (raw.includes('MERN')) subj = 'MERN';
    else if (raw.includes('PYTHON')) subj = 'PYTHON';
    else if (raw.includes('JAVA')) subj = 'JAVA';
    else if (raw.includes('DOT NET') || raw.includes('DOTNET') || raw.includes('.NET')) subj = 'DOTNET';
    else if (raw.includes('WEB')) subj = 'WEBTECH';
    else if (raw) subj = raw.replace(/[^A-Z0-9]/g, '').slice(0, 8);
    else {
      const c = courses.find((item) => item._id === courseId);
      subj = (c?.code || 'BATCH').replace(/[^A-Za-z0-9]/g, '').slice(0, 8).toUpperCase();
    }
    const d = dateStr ? new Date(dateStr) : new Date();
    const mon = d.toLocaleString('en-US', { month: 'short' }).toUpperCase();
    return `BLA-${mon}-${subj}`;
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [b, c, u, s] = await Promise.all([
        apiRequest('/batches'),
        apiRequest('/courses'),
        apiRequest('/admin/users?roleName=TRAINER'),
        apiRequest('/admin/users?roleName=STUDENT'),
      ]);
      setBatches(b.batches || []);
      setCourses(c.courses || []);
      setTrainers((u.users || []).filter((trainer) => trainer.isActive !== false));
      setAllStudents(s.users || []);
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const needsBatchSetup = courses.length === 0 || trainers.length === 0;

  const handleCreateBatch = async (e) => {
    e.preventDefault();
    if (loading || loadError || needsBatchSetup) return;
    setError('');
    setMsg('');
    try {
      const res = await apiRequest('/batches', { method: 'POST', body: JSON.stringify(form) });
      setMsg(res.message);
      setCodeEdited(false);
      setForm({ code: '', name: '', course: '', trainer: '', startDate: '', endDate: '' });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEnroll = async (batchId) => {
    const otrNumber = enrollOtr[batchId];
    if (!otrNumber) return;
    setError('');
    setMsg('');
    try {
      const res = await apiRequest(`/batches/${batchId}/enroll`, {
        method: 'POST',
        body: JSON.stringify({ otrNumber }),
      });
      setMsg(res.message);
      setEnrollOtr({ ...enrollOtr, [batchId]: '' });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const isBatchEnded = (b) => b.endDate && new Date() > new Date(b.endDate);

  const filteredBatches = batches.filter((b) => {
    const ended = isBatchEnded(b);
    const isInactive = b.isActive === false;
    if (statusFilter === 'ACTIVE' && (ended || isInactive)) return false;
    if (statusFilter === 'ENDED' && !ended && !isInactive) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (b.code || '').toLowerCase().includes(q) ||
      (b.name || '').toLowerCase().includes(q) ||
      (b.course?.title || '').toLowerCase().includes(q) ||
      (b.trainer?.name || '').toLowerCase().includes(q)
    );
  });

  const activeCount = batches.filter((b) => b.isActive && !isBatchEnded(b)).length;
  const totalEnrolled = batches.reduce((sum, b) => sum + (b.students?.length || 0), 0);

  return (
    <div className="p-6 sm:p-8 space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#2E3192]">Batch &amp; Enrollment Management</h1>
        <p className="text-xs text-slate-500">Create batches with auto-generated codes, assign trainers, set end dates &amp; enroll students via OTR.</p>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-slate-500">Total Batches</p>
            <p className="text-xl font-extrabold text-[#2E3192] mt-0.5">{batches.length}</p>
          </div>
          <Layers className="w-6 h-6 text-[#0071BC]" />
        </div>
        <div className="bg-white p-4 rounded-xl border border-emerald-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-emerald-700">Active Batches</p>
            <p className="text-xl font-extrabold text-emerald-700 mt-0.5">{activeCount}</p>
          </div>
          <CheckCircle2 className="w-6 h-6 text-emerald-600" />
        </div>
        <div className="bg-white p-4 rounded-xl border border-sky-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-[#0071BC]">Total Enrolled</p>
            <p className="text-xl font-extrabold text-[#0071BC] mt-0.5">{totalEnrolled}</p>
          </div>
          <Users className="w-6 h-6 text-[#0071BC]" />
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={loadAll}
            className="px-3 py-1 rounded-md bg-red-600 hover:bg-red-700 text-white font-bold cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}
      {msg && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs">{msg}</div>}

      {/* Create Batch Form with Clear Labels */}
      {loading ? <LoadingState message="Loading batches and setup options..." /> : loadError ? (
        <ErrorState title="Couldn't load batches and setup options" message={loadError} onRetry={loadAll} />
      ) : needsBatchSetup ? (
        <EmptyState
          title="Set up a course and trainer before creating a batch"
          description="Each batch needs an LMS course and an active trainer account."
          action={<div className="flex justify-center gap-4 text-sm font-semibold text-[#0071BC]">
            {courses.length === 0 && <Link className="underline" href="/admin/courses">Add an LMS course</Link>}
            {trainers.length === 0 && <Link className="underline" href="/admin/users">Set up a trainer account</Link>}
          </div>}
        />
      ) : (
      <form onSubmit={handleCreateBatch} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Batch Code (Auto, Editable) *</label>
            <input
              required
              placeholder="e.g. BLAMERN-NOV26-01"
              value={form.code}
              onChange={(e) => {
                setCodeEdited(true);
                setForm({ ...form, code: e.target.value.toUpperCase() });
              }}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 font-mono"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Batch Name *</label>
            <input
              required
              placeholder="e.g. MERN STACK, Python, Java"
              value={form.name}
              onChange={(e) => {
                const name = e.target.value;
                setForm((prev) => ({
                  ...prev,
                  name,
                  code: codeEdited ? prev.code : buildBatchCode(name, prev.course, prev.startDate),
                }));
              }}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-200"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Course *</label>
            <select
              required
              value={form.course}
              onChange={(e) => {
                const courseId = e.target.value;
                setForm((prev) => ({
                  ...prev,
                  course: courseId,
                  code: codeEdited ? prev.code : buildBatchCode(prev.name, courseId, prev.startDate),
                }));
              }}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-white"
            >
              <option value="">-- Select Course --</option>
              {courses.map((c) => <option key={c._id} value={c._id}>{c.title}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Assigned Trainer *</label>
            <select
              required
              value={form.trainer}
              onChange={(e) => setForm({ ...form, trainer: e.target.value })}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-white"
            >
              <option value="">-- Select Trainer --</option>
              {trainers.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Start Date *</label>
            <input
              type="date"
              required
              value={form.startDate}
              onChange={(e) => {
                const startDate = e.target.value;
                setForm((prev) => ({
                  ...prev,
                  startDate,
                  code: codeEdited ? prev.code : buildBatchCode(prev.name, prev.course, startDate),
                }));
              }}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-200"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">End Date (Attendance locks after this)</label>
            <input
              type="date"
              value={form.endDate}
              onChange={(e) => setForm({ ...form, endDate: e.target.value })}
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
            <span>Create Batch</span>
          </button>
        </div>
      </form>
      )}

      {/* Search & Status Filter */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm text-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Batch Code, Name, Course, or Trainer..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-[#0071BC]"
          />
        </div>
        <div className="flex gap-1.5">
          {['ALL', 'ACTIVE', 'ENDED'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg font-bold transition ${
                statusFilter === st ? 'bg-[#2E3192] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {loading || loadError ? null : filteredBatches.length === 0 ? (
          <EmptyState
            title={batches.length ? 'No batches match your filters' : 'No batches yet'}
            description={batches.length ? 'Clear your search or choose All statuses.' : needsBatchSetup ? 'Use the setup links above to add the missing information.' : 'Create a batch above, then add students using their OTR numbers.'}
          />
        ) : (
          filteredBatches.map((b) => {
            const ended = isBatchEnded(b);
            return (
              <div key={b._id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <p className="font-mono font-bold text-[#2E3192]">{b.code} — {b.name}</p>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${ended ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'}`}>
                      {ended ? 'Ended' : 'Active'}
                    </span>
                  </div>
                  <p className="text-slate-600">
                    Course: <strong>{b.course?.title}</strong> · Trainer: <strong>{b.trainer?.name}</strong> · Enrolled: <strong>{b.students?.length || 0}/{b.maxCapacity}</strong>
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Start: {b.startDate ? new Date(b.startDate).toLocaleDateString() : '—'} · End: {b.endDate ? new Date(b.endDate).toLocaleDateString() : 'Ongoing'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBatch(b);
                      setEditBatchForm({
                        code: b.code || '',
                        name: b.name || '',
                        course: b.course?._id || b.course || '',
                        trainer: b.trainer?._id || b.trainer || '',
                        startDate: b.startDate ? new Date(b.startDate).toISOString().slice(0, 10) : '',
                        endDate: b.endDate ? new Date(b.endDate).toISOString().slice(0, 10) : '',
                        isActive: b.isActive !== false,
                      });
                    }}
                    className="px-3 py-1.5 rounded-lg bg-amber-50 text-amber-700 font-semibold hover:bg-amber-100"
                  >
                    Edit Batch
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setManagingBatch(b);
                      setManageTab('ADD');
                      setStudentSearch('');
                      setSelectedIds([]);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EEF6FC] text-[#2E3192] font-semibold hover:bg-sky-100"
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Manage Students</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingBatch(b)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold hover:bg-rose-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Manage Students Modal (Add / Remove with Search & Tick) */}
      {managingBatch && (() => {
        const enrolledIdSet = new Set((managingBatch.students || []).map((s) => String(s.student?._id || s.student)));
        const pool = manageTab === 'ADD'
          ? allStudents.filter((st) => !enrolledIdSet.has(String(st._id)))
          : allStudents.filter((st) => enrolledIdSet.has(String(st._id)));
        const q = studentSearch.trim().toLowerCase();
        const visiblePool = pool.filter((st) => {
          if (!q) return true;
          return (
            (st.name || '').toLowerCase().includes(q) ||
            (st.phone || '').toLowerCase().includes(q) ||
            (st.email || '').toLowerCase().includes(q) ||
            (st.otrProfile?.otrNumber || '').toLowerCase().includes(q) ||
            (st.otrProfile?.trainingTrack || '').toLowerCase().includes(q)
          );
        });
        const toggleId = (id) => {
          setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
        };
        const selectedStudents = pool.filter((st) => selectedIds.includes(st._id));

        return (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-4 max-h-[85vh] flex flex-col">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-sm font-bold text-[#2E3192]">
                    Manage Students — {managingBatch.code}
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    {managingBatch.name} · <strong className="text-[#2E3192]">Enrolled: {enrolledIdSet.size} / {managingBatch.maxCapacity || 30}</strong> · Available to Add: <strong>{allStudents.length - enrolledIdSet.size}</strong>
                  </p>
                </div>
                <button onClick={() => setManagingBatch(null)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => { setManageTab('ADD'); setSelectedIds([]); }}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg font-bold ${manageTab === 'ADD' ? 'bg-[#2E3192] text-white' : 'bg-slate-100 text-slate-600'}`}
                  >
                    <UserPlus className="w-3.5 h-3.5" /> Add Students ({allStudents.filter((st) => !enrolledIdSet.has(String(st._id))).length})
                  </button>
                  <button
                    type="button"
                    onClick={() => { setManageTab('REMOVE'); setSelectedIds([]); }}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg font-bold ${manageTab === 'REMOVE' ? 'bg-rose-600 text-white' : 'bg-slate-100 text-slate-600'}`}
                  >
                    <UserMinus className="w-3.5 h-3.5" /> Remove Students ({enrolledIdSet.size})
                  </button>
                </div>
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder="Search Name, Mobile, Email, OTR..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs"
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                {visiblePool.length === 0 ? (
                  <p className="p-6 text-center text-xs text-slate-500">No students found.</p>
                ) : (
                  visiblePool.map((st) => (
                    <label key={st._id} className="flex items-center justify-between gap-3 p-3 hover:bg-slate-50 cursor-pointer text-xs">
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(st._id)}
                          onChange={() => toggleId(st._id)}
                          className="w-4 h-4 accent-[#2E3192]"
                        />
                        <div>
                          <p className="font-bold text-slate-900">{st.name}</p>
                          <p className="text-[11px] text-slate-500">{st.phone} · {st.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {st.otrProfile?.trainingTrack && (
                          <span className="px-2 py-0.5 rounded bg-sky-50 text-[#0071BC] border border-sky-200 text-[10px] font-bold">
                            {st.otrProfile.trainingTrack}
                          </span>
                        )}
                        <span className="font-mono text-[11px] font-bold text-[#2E3192]">
                          {st.otrProfile?.otrNumber || 'No OTR'}
                        </span>
                      </div>
                    </label>
                  ))
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                <span className="text-slate-500 font-semibold">{selectedIds.length} selected</span>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setManagingBatch(null)} className="px-4 py-2 rounded-lg border border-slate-200 font-semibold">
                    Close
                  </button>
                  <button
                    type="button"
                    disabled={selectedIds.length === 0}
                    onClick={() => setConfirmAction({ type: manageTab, students: selectedStudents })}
                    className={`px-4 py-2 rounded-lg text-white font-bold disabled:opacity-50 ${
                      manageTab === 'ADD' ? 'bg-[#2E3192] hover:bg-[#0071BC]' : 'bg-rose-600 hover:bg-rose-700'
                    }`}
                  >
                    {manageTab === 'ADD' ? 'Save Changes (Add)' : 'Remove Selected'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Confirmation Modal for Add / Remove */}
      {confirmAction && managingBatch && (
        <div className="fixed inset-0 z-[60] bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-sm font-bold text-[#2E3192]">
              {confirmAction.type === 'ADD'
                ? `Confirm Adding ${confirmAction.students.length} Student(s)`
                : `Confirm Removing ${confirmAction.students.length} Student(s)`}
            </h3>
            <p className="text-xs text-slate-600">
              Batch: <strong>{managingBatch.code}</strong>
            </p>
            <div className="max-h-44 overflow-y-auto bg-slate-50 rounded-xl p-3 space-y-1.5 text-xs">
              {confirmAction.students.map((st) => (
                <div key={st._id} className="flex justify-between">
                  <span className="font-semibold">{st.name}</span>
                  <span className="text-slate-500">{st.phone}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2 text-xs">
              <button type="button" onClick={() => setConfirmAction(null)} className="px-4 py-2 rounded-lg border border-slate-200 font-semibold">
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    const endpoint = confirmAction.type === 'ADD'
                      ? `/batches/${managingBatch._id}/bulk-enroll`
                      : `/batches/${managingBatch._id}/bulk-remove`;
                    const res = await apiRequest(endpoint, {
                      method: 'POST',
                      body: JSON.stringify({ studentIds: confirmAction.students.map((s) => s._id) }),
                    });
                    setMsg(res.message);
                    setConfirmAction(null);
                    setManagingBatch(null);
                    loadAll();
                  } catch (err) {
                    setError(err.message);
                    setConfirmAction(null);
                  }
                }}
                className={`px-4 py-2 rounded-lg text-white font-bold ${
                  confirmAction.type === 'ADD' ? 'bg-[#2E3192] hover:bg-[#0071BC]' : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Full Edit Batch Modal */}
      {editingBatch && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-[#2E3192]">Edit Batch — {editingBatch.code}</h3>
              <button onClick={() => setEditingBatch(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  const res = await apiRequest(`/batches/${editingBatch._id}`, {
                    method: 'PATCH',
                    body: JSON.stringify({
                      ...editBatchForm,
                      endDate: editBatchForm.endDate || null,
                    }),
                  });
                  setMsg(res.message || 'Batch updated successfully');
                  setEditingBatch(null);
                  loadAll();
                } catch (err) {
                  setError(err.message);
                }
              }}
              className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs"
            >
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Batch Code *</label>
                <input
                  required
                  value={editBatchForm.code}
                  onChange={(e) => setEditBatchForm({ ...editBatchForm, code: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Batch Name *</label>
                <input
                  required
                  value={editBatchForm.name}
                  onChange={(e) => setEditBatchForm({ ...editBatchForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Course *</label>
                <select
                  required
                  value={editBatchForm.course}
                  onChange={(e) => setEditBatchForm({ ...editBatchForm, course: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
                >
                  {courses.map((c) => <option key={c._id} value={c._id}>{c.title}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Assigned Trainer *</label>
                <select
                  required
                  value={editBatchForm.trainer}
                  onChange={(e) => setEditBatchForm({ ...editBatchForm, trainer: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
                >
                  {trainers.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Start Date *</label>
                <input
                  type="date"
                  required
                  value={editBatchForm.startDate}
                  onChange={(e) => setEditBatchForm({ ...editBatchForm, startDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">End Date</label>
                <input
                  type="date"
                  value={editBatchForm.endDate}
                  onChange={(e) => setEditBatchForm({ ...editBatchForm, endDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                />
              </div>
              <div className="sm:col-span-2 flex items-center gap-2 pt-1">
                <input
                  id="batch-active"
                  type="checkbox"
                  checked={editBatchForm.isActive}
                  onChange={(e) => setEditBatchForm({ ...editBatchForm, isActive: e.target.checked })}
                  className="w-4 h-4 accent-[#2E3192]"
                />
                <label htmlFor="batch-active" className="font-semibold text-slate-700">Batch Active</label>
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setEditingBatch(null)} className="px-4 py-2 rounded-lg border border-slate-200 font-semibold">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 rounded-lg bg-[#2E3192] hover:bg-[#0071BC] text-white font-bold">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* SweetAlert-style Delete Batch Modal */}
      {deletingBatch && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 text-center space-y-4 shadow-2xl border border-slate-200">
            <div className="w-14 h-14 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-100">
              <Trash2 className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#2E3192]">Delete Batch?</h3>
              <p className="text-xs text-slate-500 mt-1">
                Are you sure you want to permanently delete <strong>{deletingBatch.code}</strong> ({deletingBatch.name})?
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2 text-xs">
              <button
                type="button"
                onClick={() => setDeletingBatch(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    const res = await apiRequest(`/batches/${deletingBatch._id}`, { method: 'DELETE' });
                    setMsg(res.message || 'Batch deleted');
                    setDeletingBatch(null);
                    loadAll();
                  } catch (err) {
                    setError(err.message);
                    setDeletingBatch(null);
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
