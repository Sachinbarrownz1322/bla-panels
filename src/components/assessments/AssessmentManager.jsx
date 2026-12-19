'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, Eye, HelpCircle, CheckCircle2, Clock, AlertTriangle, X, LayoutGrid, List, Search, Pencil, Link2, Copy, Power } from 'lucide-react';
import { apiRequest, PANELS_BASE_URL } from '../../lib/api';
import BrandLoader from '../shared/BrandLoader';
import { EmptyState, ErrorState } from '../shared/StateFeedback';

const STATUS_BADGE = {
  DRAFT: 'bg-slate-100 text-slate-700',
  SCHEDULED: 'bg-amber-100 text-amber-800',
  LIVE: 'bg-emerald-100 text-emerald-800',
  COMPLETED: 'bg-blue-100 text-blue-800',
  ARCHIVED: 'bg-rose-100 text-rose-800',
};

export default function AssessmentManager({ role = 'ADMIN' }) {
  const [assessments, setAssessments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [viewMode, setViewMode] = useState('GRID'); // 'GRID' | 'LIST'
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [editingAssessment, setEditingAssessment] = useState(null);
  const [editForm, setEditForm] = useState({
    title: '',
    durationMinutes: 30,
    passingPercentage: 60,
    certificateTheme: 'original-bla-blue-gold',
    totalMarks: 20,
    startTime: '',
    endTime: '',
    certificateConfig: {
      enabled: false,
      template: 'BLA_PARTICIPATION_DEFAULT',
      certificateType: 'ASSESSMENT_PARTICIPATION',
      title: 'Certificate of Participation',
      statement:
        'This is to certify that [Student Name] has participated in [Assessment Name] held on [Issue Date] (Certificate No: [Certificate Number]).',
      issuingOrganization: 'Barrownz Learning Academy',
      authorizedSignatory: 'Director, Barrownz Learning Academy',
    },
  });
  const [deletingAssessment, setDeletingAssessment] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // Create modal
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    title: '',
    code: '',
    courseId: '',
    batchId: '',
    durationMinutes: 30,
    totalMarks: 20,
    passingPercentage: 60,
    certificateTheme: 'original-bla-blue-gold',
    status: 'DRAFT',
    description: '',
    negativeAllowed: false,
    negativePenalty: 0.25,
    startTime: '',
    endTime: '',
    certificateConfig: {
      enabled: false,
      template: 'BLA_PARTICIPATION_DEFAULT',
      certificateType: 'ASSESSMENT_PARTICIPATION',
      title: 'Certificate of Participation',
      statement:
        'This is to certify that [Student Name] has participated in [Assessment Name] held on [Issue Date] (Certificate No: [Certificate Number]).',
      issuingOrganization: 'Barrownz Learning Academy',
      authorizedSignatory: 'Director, Barrownz Learning Academy',
    },
  });

  // Question modal
  const [activeAssessment, setActiveAssessment] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [aiGen, setAiGen] = useState({ open: false, topic: '', count: 20, busy: false });
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [qForm, setQForm] = useState({
    questionText: '',
    codeSnippet: '',
    optA: '',
    optB: '',
    optC: '',
    optD: '',
    correctOption: 'A',
    marks: 2,
    difficulty: 'MEDIUM',
    explanation: '',
  });

  // Submissions modal
  const [submissionsModal, setSubmissionsModal] = useState(null);
  const [subSearch, setSubSearch] = useState('');
  const [subResultFilter, setSubResultFilter] = useState('ALL');
  const [subAttemptFilter, setSubAttemptFilter] = useState('ALL');
  const [subSort, setSubSort] = useState('TIME_DESC');
  const [shareModal, setShareModal] = useState(null);
  const [availabilityConfirm, setAvailabilityConfirm] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [assRes, courseRes, batchRes] = await Promise.all([
        apiRequest('/assessments'),
        apiRequest('/courses'),
        role === 'TRAINER' ? apiRequest('/trainer/batches') : apiRequest('/batches'),
      ]);
      setAssessments(assRes.assessments || []);
      setCourses(courseRes.courses || []);
      setBatches(batchRes.batches || []);
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }, [role]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const trainerHasCourse = batches.some((batch) => courses.some((course) => String(course._id) === String(batch.course?._id || batch.course)));
  const needsTrainerSetup = role === 'TRAINER' && !trainerHasCourse;

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const selectedCourse = courses.find((course) => String(course._id) === String(form.courseId));
      const selectedBatch = batches.find((batch) => String(batch._id) === String(form.batchId));
      await apiRequest('/assessments', {
        method: 'POST',
        body: JSON.stringify({
          title: form.title,
          code: form.code,
          courseId: form.courseId,
          batchId: form.batchId || null,
          courseName: selectedCourse?.title || '',
          batchName: selectedBatch?.name || '',
          durationMinutes: Number(form.durationMinutes),
          totalMarks: Number(form.totalMarks),
          passingPercentage: Number(form.passingPercentage),
          certificateTheme: form.certificateTheme || 'original-bla-blue-gold',
          status: form.status,
          description: form.description,
          negativeMarking: {
            isAllowed: form.negativeAllowed,
            penalty: form.negativeAllowed ? Number(form.negativePenalty) : 0,
          },
          startTime: form.startTime ? new Date(form.startTime).toISOString() : null,
          endTime: form.endTime ? new Date(form.endTime).toISOString() : null,
          certificateConfig: form.certificateConfig,
        }),
      });
      setShowCreate(false);
      setForm({
        title: '',
        code: '',
        courseId: '',
        batchId: '',
        durationMinutes: 30,
        totalMarks: 20,
        passingPercentage: 60,
    certificateTheme: 'original-bla-blue-gold',
        status: 'DRAFT',
        description: '',
        negativeAllowed: false,
        negativePenalty: 0.25,
        startTime: '',
        endTime: '',
        certificateConfig: {
          enabled: false,
          template: 'BLA_PARTICIPATION_DEFAULT',
          certificateType: 'ASSESSMENT_PARTICIPATION',
          title: 'Certificate of Participation',
          statement: 'This is to certify that [Student Name] has participated in [Assessment Name] held on [Issue Date] (Certificate No: [Certificate Number]).',
          issuingOrganization: 'Barrownz Learning Academy',
          authorizedSignatory: 'Director, Barrownz Learning Academy',
        },
      });
      setMessage('Assessment created successfully');
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleStatusChange = async (id, status) => {
    setError('');
    try {
      await apiRequest(`/assessments/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setMessage(`Assessment status updated to ${status}`);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const openQuestions = async (assessment) => {
    setError('');
    try {
      const res = await apiRequest(`/assessments/${assessment._id}`);
      setActiveAssessment(res.assessment);
      setQuestions(res.questions || []);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddQuestion = async (e) => {
    e.preventDefault();
    if (!activeAssessment) return;
    setError('');
    try {
      await apiRequest(`/assessments/${activeAssessment._id}/questions`, {
        method: 'POST',
        body: JSON.stringify({
          questions: [
            {
              questionText: qForm.questionText,
              codeSnippet: qForm.codeSnippet,
              options: [
                { optionKey: 'A', optionText: qForm.optA },
                { optionKey: 'B', optionText: qForm.optB },
                { optionKey: 'C', optionText: qForm.optC },
                { optionKey: 'D', optionText: qForm.optD },
              ],
              correctOption: qForm.correctOption,
              marks: Number(qForm.marks),
              difficulty: qForm.difficulty,
              explanation: qForm.explanation,
            },
          ],
        }),
      });
      setQForm({
        questionText: '',
        codeSnippet: '',
        optA: '',
        optB: '',
        optC: '',
        optD: '',
        correctOption: 'A',
        marks: 2,
        difficulty: 'MEDIUM',
        explanation: '',
      });
      await openQuestions(activeAssessment);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveQuestion = async (e) => {
    e.preventEvent?.();
    e.preventDefault();
    if (!activeAssessment) return;

    if (editingQuestion) {
      try {
        await apiRequest(`/assessments/${activeAssessment._id}/questions/${editingQuestion._id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            questionText: qForm.questionText,
            codeSnippet: qForm.codeSnippet,
            options: [
              { optionKey: 'A', optionText: qForm.optA },
              { optionKey: 'B', optionText: qForm.optB },
              { optionKey: 'C', optionText: qForm.optC },
              { optionKey: 'D', optionText: qForm.optD },
            ],
            correctOption: qForm.correctOption,
            marks: Number(qForm.marks),
            difficulty: qForm.difficulty,
            explanation: qForm.explanation,
          }),
        });
        setEditingQuestion(null);
        setMessage('Question updated successfully');
        await openQuestions(activeAssessment);
        loadData();
      } catch (err) {
        setError(err.message);
      }
      return;
    }

    await handleAddQuestion(e);
  };

  const handleDeleteQuestion = async (questionId) => {
    if (!activeAssessment) return;
    try {
      await apiRequest(`/assessments/${activeAssessment._id}/questions/${questionId}`, {
        method: 'DELETE',
      });
      await openQuestions(activeAssessment);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const openSubmissions = async (assessment) => {
    setError('');
    try {
      const res = await apiRequest(`/assessments/${assessment._id}/submissions`);
      setSubmissionsModal(res);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleGenerateShareLink = async (assessment) => {
    setError('');
    try {
      const res = await apiRequest(`/assessments/${assessment._id}/share-link`, { method: 'POST' });
      const websiteBase = process.env.NEXT_PUBLIC_WEBSITE_URL || 'http://localhost:3000';
      const code = assessment.code || assessment.assessmentCode || assessment._id;
      const url = `${websiteBase}/assessment-portal?code=${encodeURIComponent(code)}`;
      setShareModal({ assessment, url, panelUrl: `${PANELS_BASE_URL}/assessment/share/${res.token}`, token: res.token });
      setMessage(res.message || 'Public share link generated');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCopyShareLink = async () => {
    if (!shareModal?.url) return;
    try {
      await navigator.clipboard.writeText(shareModal.url);
      setMessage('Share link copied to clipboard');
    } catch {
      setError('Could not copy automatically. Select and copy the link manually.');
    }
  };

  const handleRevokeShareLink = async (assessment) => {
    setError('');
    try {
      const res = await apiRequest(`/assessments/${assessment._id}/share-link`, { method: 'DELETE' });
      setShareModal(null);
      setMessage(res.message || 'Share link revoked');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAvailabilityChange = async (assessment, isEnabled) => {
    setError('');
    try {
      const res = await apiRequest(`/assessments/${assessment._id}/availability`, {
        method: 'PATCH',
        body: JSON.stringify({ isEnabled }),
      });
      setAvailabilityConfirm(null);
      setMessage(res.message || 'Assessment availability updated');
      await loadData();
    } catch (err) {
      setError(err.message);
      setAvailabilityConfirm(null);
    }
  };

  const filteredBatches = form.courseId
    ? batches.filter((b) => String(b.course?._id || b.course) === String(form.courseId))
    : batches;

  return (
    <div className="p-6 space-y-6">
      {!submissionsModal && (
      <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#2E3192]">Assessment & Examination Engine</h1>
          <p className="text-xs text-slate-500">
            Create online tests, manage question banks, publish live exams, and review proctored submissions.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex bg-white p-1 rounded-xl border border-slate-200 text-xs">
            <button
              type="button"
              onClick={() => setViewMode('GRID')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition ${
                viewMode === 'GRID' ? 'bg-[#2E3192] text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Grid
            </button>
            <button
              type="button"
              onClick={() => setViewMode('LIST')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition ${
                viewMode === 'LIST' ? 'bg-[#2E3192] text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <List className="w-3.5 h-3.5" /> List
            </button>
          </div>
          <button
            disabled={loading || Boolean(loadError) || needsTrainerSetup}
            onClick={() => {
              const nextNum = String(assessments.length + 101).padStart(4, '0');
              setForm((prev) => ({ ...prev, code: prev.code || `BLA${nextNum}` }));
              setShowCreate(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2E3192] hover:bg-[#0071BC] text-white text-xs font-semibold transition shadow-sm disabled:opacity-60"
          >
            <Plus className="w-4 h-4" />
            <span>New Assessment</span>
          </button>
        </div>
      </div>

      {/* Sub-Navbar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'ALL', label: `All Assessments (${assessments.length})` },
          { id: 'LIVE', label: `Live Exams (${assessments.filter((a) => a.status === 'LIVE').length})` },
          { id: 'DRAFT', label: `Drafts (${assessments.filter((a) => a.status === 'DRAFT').length})` },
          { id: 'COMPLETED', label: `Completed (${assessments.filter((a) => a.status === 'COMPLETED').length})` },
        ].map((tab) => {
          const active = statusFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                active
                  ? 'bg-[#2E3192] text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="ml-auto inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Create Assessment
        </button>
      </div>

      {/* Search & Status Filter */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm text-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Assessment Code, Title, or Course..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-[#0071BC]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-200 bg-white font-semibold text-slate-700"
        >
          <option value="ALL">All Statuses</option>
          <option value="DRAFT">DRAFT</option>
          <option value="SCHEDULED">SCHEDULED</option>
          <option value="LIVE">LIVE</option>
          <option value="COMPLETED">COMPLETED</option>
          <option value="ARCHIVED">ARCHIVED</option>
        </select>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
          {error}
        </div>
      )}
      {message && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium">
          {message}
        </div>
      )}

      {!loading && !loadError && needsTrainerSetup && (
        <EmptyState title="A batch with an LMS course is required" description="Ask an admin to assign you to a batch linked to an LMS course before creating an assessment." />
      )}
      {loading ? (
        <div className="py-10 flex justify-center">
          <BrandLoader size="md" label="Loading assessments..." />
        </div>
      ) : loadError ? (
        <ErrorState title="Couldn't load assessments" message={loadError} onRetry={loadData} />
      ) : (() => {
        const filteredAssessments = assessments.filter((a) => {
          if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
          const q = search.trim().toLowerCase();
          if (!q) return true;
          return (
            (a.title || '').toLowerCase().includes(q) ||
            (a.code || '').toLowerCase().includes(q) ||
            (a.course?.title || '').toLowerCase().includes(q)
          );
        });
        if (filteredAssessments.length === 0) {
          if (needsTrainerSetup && assessments.length === 0) return null;
          return (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
              <HelpCircle className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-700">No assessments found</p>
              <p className="text-xs text-slate-500">{assessments.length ? 'Clear your search or choose All statuses.' : 'Select New Assessment to create a draft. Add questions before making it available to students.'}</p>
            </div>
          );
        }
        if (viewMode === 'LIST') {
          return (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="p-3.5">Code</th>
                    <th className="p-3.5">Title &amp; Course</th>
                    <th className="p-3.5">Duration</th>
                    <th className="p-3.5">Questions</th>
                    <th className="p-3.5">Pass / Total</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAssessments.map((a) => (
                    <tr key={a._id} className="border-b border-slate-100 hover:bg-slate-50/70">
                      <td className="p-3.5 font-mono font-bold text-[#0071BC]">{a.code}</td>
                      <td className="p-3.5">
                        <div className="font-bold text-slate-900">{a.title}</div>
                        <div className="text-[11px] text-slate-500">
                          {a.course?.title || a.courseName || 'General'} {a.batch ? `• ${a.batch.code}` : a.batchName ? `• ${a.batchName}` : '• All Course Batches'}
                        </div>
                      </td>
                      <td className="p-3.5">{a.durationMinutes} min</td>
                      <td className="p-3.5 font-bold">{a.questionCount || 0}</td>
                      <td className="p-3.5">{a.passingPercentage}% / {a.totalMarks}</td>
                      <td className="p-3.5">
                        <select
                          value={a.status}
                          onChange={(e) => handleStatusChange(a._id, e.target.value)}
                          className="text-xs border border-slate-200 rounded-lg px-2 py-1 bg-slate-50 font-semibold"
                        >
                          <option value="DRAFT">DRAFT</option>
                          <option value="SCHEDULED">SCHEDULED</option>
                          <option value="LIVE">LIVE</option>
                          <option value="COMPLETED">COMPLETED</option>
                          <option value="ARCHIVED">ARCHIVED</option>
                        </select>
                        {role !== 'TRAINER' && (
                          <span className={`ml-2 inline-flex rounded-full px-2 py-1 text-[10px] font-bold ${
                            a.isEnabled !== false ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                          }`}>
                            {a.isEnabled !== false ? 'ENABLED' : 'DISABLED'}
                          </span>
                        )}
                      </td>
                      <td className="p-3.5">
                        <div className="flex gap-1.5">
                          <button onClick={() => openQuestions(a)} className="px-2.5 py-1 rounded-lg bg-[#2E3192] text-white font-semibold hover:bg-[#0071BC]">
                            Questions
                          </button>
                          <button onClick={() => openSubmissions(a)} className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold hover:bg-slate-200 inline-flex items-center gap-1">
                            <Eye className="w-3.5 h-3.5" /> Results
                          </button>
                          {role !== 'TRAINER' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleGenerateShareLink(a)}
                                className="px-2.5 py-1 rounded-lg bg-sky-50 text-[#0071BC] font-semibold hover:bg-sky-100"
                                title="Generate secure share link"
                              >
                                <Link2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setAvailabilityConfirm(a)}
                                className={`px-2.5 py-1 rounded-lg font-semibold ${
                                  a.isEnabled !== false ? 'bg-rose-50 text-rose-700 hover:bg-rose-100' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                }`}
                                title={a.isEnabled !== false ? 'Disable assessment' : 'Enable assessment'}
                              >
                                <Power className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => {
                              setEditingAssessment(a);
                              setEditForm({
                                title: a.title || '',
                                durationMinutes: a.durationMinutes || 30,
                                passingPercentage: a.passingPercentage || 60,
                                certificateTheme: a.certificateTheme || 'original-bla-blue-gold',
                                totalMarks: a.totalMarks || 20,
                                startTime: a.startTime ? new Date(a.startTime).toISOString().slice(0, 16) : '',
                                endTime: a.endTime ? new Date(a.endTime).toISOString().slice(0, 16) : '',
                              });
                            }}
                            className="px-2.5 py-1 rounded-lg bg-sky-50 text-[#0071BC] font-semibold hover:bg-sky-100 inline-flex items-center gap-1"
                          >
                            <Pencil className="w-3.5 h-3.5" /> Edit
                          </button>
                          <button
                            onClick={() => setDeletingAssessment(a)}
                            className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-semibold hover:bg-rose-700 inline-flex items-center gap-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        return (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredAssessments.map((a) => (
            <div key={a._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[11px] font-mono font-bold text-[#0071BC] bg-sky-50 px-2 py-0.5 rounded">
                    {a.code}
                  </span>
                  <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${STATUS_BADGE[a.status] || 'bg-slate-100'}`}>
                    {a.status}
                  </span>
                </div>
                {role !== 'TRAINER' && (
                  <div>
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                      a.isEnabled !== false ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                    }`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${a.isEnabled !== false ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                      {a.isEnabled !== false ? 'ENABLED' : 'DISABLED'}
                    </span>
                  </div>
                )}
                <h3 className="font-bold text-sm text-slate-900">{a.title}</h3>
                <p className="text-xs text-slate-500">
                  {a.course?.title || a.courseName || 'General'} {a.batch ? `• ${a.batch.code}` : a.batchName ? `• ${a.batchName}` : '• All Course Batches'}
                </p>
                <div className="grid grid-cols-3 gap-2 pt-2 text-[11px] text-slate-600">
                  <div className="bg-slate-50 rounded-lg p-2">
                    <span className="block text-[10px] text-slate-400">Duration</span>
                    <span className="font-bold">{a.durationMinutes} min</span>
                  </div>
                  <div className="bg-slate-50 rounded-lg p-2">
                    <span className="block text-[10px] text-slate-400">Questions</span>
                    <span className="font-bold">{a.questionCount || 0}</span>
                  </div>
                  <div className="bg-slate-50 rounded-lg p-2">
                    <span className="block text-[10px] text-slate-400">Pass / Total</span>
                    <span className="font-bold">{a.passingPercentage}% / {a.totalMarks}</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={a.status}
                    onChange={(e) => handleStatusChange(a._id, e.target.value)}
                    className="flex-1 text-xs border border-slate-200 rounded-lg px-2 py-1.5 bg-slate-50 font-semibold"
                  >
                    <option value="DRAFT">DRAFT</option>
                    <option value="SCHEDULED">SCHEDULED</option>
                    <option value="LIVE">LIVE</option>
                    <option value="COMPLETED">COMPLETED</option>
                    <option value="ARCHIVED">ARCHIVED</option>
                  </select>
                  <button
                    onClick={() => openQuestions(a)}
                    className="px-3 py-1.5 rounded-lg bg-[#2E3192] text-white text-xs font-semibold hover:bg-[#0071BC]"
                  >
                    Questions
                  </button>
                  <button
                    onClick={() => openSubmissions(a)}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200 inline-flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Results</span>
                  </button>
                  {role !== 'TRAINER' && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleGenerateShareLink(a)}
                        className="px-2.5 py-1.5 rounded-lg bg-sky-50 text-[#0071BC] text-xs font-semibold hover:bg-sky-100"
                        title="Generate secure share link"
                      >
                        <Link2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setAvailabilityConfirm(a)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold ${
                          a.isEnabled !== false
                            ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                            : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        }`}
                        title={a.isEnabled !== false ? 'Disable assessment' : 'Enable assessment'}
                      >
                        <Power className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => {
                      setEditingAssessment(a);
                      setEditForm({
                        title: a.title || '',
                        durationMinutes: a.durationMinutes || 30,
                        passingPercentage: a.passingPercentage || 60,
                        totalMarks: a.totalMarks || 20,
                        startTime: a.startTime ? new Date(a.startTime).toISOString().slice(0, 16) : '',
                        endTime: a.endTime ? new Date(a.endTime).toISOString().slice(0, 16) : '',
                      });
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-sky-50 text-[#0071BC] text-xs font-semibold hover:bg-sky-100"
                    title="Edit Assessment"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setDeletingAssessment(a)}
                    className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                    title="Delete Assessment"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
        );
      })()}

      {/* Edit Assessment Modal */}
      {editingAssessment && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-bold text-[#2E3192]">Edit Assessment — {editingAssessment.code}</h2>
              <button onClick={() => setEditingAssessment(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  const res = await apiRequest(`/assessments/${editingAssessment._id}`, {
                    method: 'PATCH',
                    body: JSON.stringify({
                      title: editForm.title,
                      durationMinutes: Number(editForm.durationMinutes),
                      passingPercentage: Number(editForm.passingPercentage),
                      totalMarks: Number(editForm.totalMarks),
                      startTime: editForm.startTime ? new Date(editForm.startTime).toISOString() : null,
                      endTime: editForm.endTime ? new Date(editForm.endTime).toISOString() : null,
                    }),
                  });
                  setMessage(res.message || 'Assessment updated successfully');
                  setEditingAssessment(null);
                  loadData();
                } catch (err) {
                  setError(err.message);
                }
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block font-semibold mb-1">Title *</label>
                <input required value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} className="w-full border border-slate-200 rounded-lg px-3 py-2" />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-semibold mb-1">Duration (min)</label>
                  <input type="number" min={5} required value={editForm.durationMinutes} onChange={(e) => setEditForm({ ...editForm, durationMinutes: e.target.value })} className="w-full border border-slate-200 rounded-lg px-3 py-2" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Pass %</label>
                  <input type="number" min={1} max={100} required value={editForm.passingPercentage} onChange={(e) => setEditForm({ ...editForm, passingPercentage: e.target.value })} className="w-full border border-slate-200 rounded-lg px-3 py-2" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Total Marks</label>
                  <input type="number" min={1} required value={editForm.totalMarks} onChange={(e) => setEditForm({ ...editForm, totalMarks: e.target.value })} className="w-full border border-slate-200 rounded-lg px-3 py-2" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1">Start Time</label>
                  <input
                    type="datetime-local"
                    value={editForm.startTime}
                    onChange={(e) => setEditForm({ ...editForm, startTime: e.target.value })}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">End Time</label>
                  <input
                    type="datetime-local"
                    value={editForm.endTime}
                    onChange={(e) => setEditForm({ ...editForm, endTime: e.target.value })}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setEditingAssessment(null)} className="px-4 py-2 rounded-lg border border-slate-200 font-semibold">Cancel</button>
                <button type="submit" className="px-5 py-2 rounded-lg bg-[#2E3192] hover:bg-[#0071BC] text-white font-bold">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SweetAlert-style Delete Assessment Modal */}
      {deletingAssessment && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 text-center space-y-4 shadow-2xl border border-slate-200">
            <div className="w-14 h-14 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-100">
              <Trash2 className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#2E3192]">Delete Assessment?</h3>
              <p className="text-xs text-slate-500 mt-1">
                Are you sure you want to permanently delete <strong>{deletingAssessment.title}</strong> ({deletingAssessment.code})?
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2 text-xs">
              <button type="button" onClick={() => setDeletingAssessment(null)} className="flex-1 py-2.5 rounded-xl border border-slate-200 font-bold text-slate-600 hover:bg-slate-50">
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    const res = await apiRequest(`/assessments/${deletingAssessment._id}`, { method: 'DELETE' });
                    setMessage(res.message || 'Assessment deleted');
                    setDeletingAssessment(null);
                    loadData();
                  } catch (err) {
                    setError(err.message);
                    setDeletingAssessment(null);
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

      {/* Create Assessment Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#2E3192]">Create New Assessment</h2>
              <button onClick={() => setShowCreate(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Title *</label>
                  <input
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="MERN Stack Mid-Term"
                    className="w-full border border-slate-200 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Code *</label>
                  <input
                    required
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                    placeholder="TEST-MERN-01"
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 uppercase"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Course / Tech Stack / Topic *</label>
                <input
                  type="text"
                  required
                  value={form.customTopic || ''}
                  onChange={(e) => setForm({ ...form, customTopic: e.target.value, description: form.description || e.target.value })}
                  placeholder="e.g. Web Tech (HTML, CSS, JS), MERN, Python, .NET, Java"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Duration (min)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={form.durationMinutes}
                    onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Total Marks</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={form.totalMarks}
                    onChange={(e) => setForm({ ...form, totalMarks: e.target.value })}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Pass %</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    required
                    value={form.passingPercentage}
                    onChange={(e) => setForm({ ...form, passingPercentage: e.target.value })}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2"
                  />
                </div>
              </div>

              <div className="flex items-center gap-4 pt-1">
                <label className="inline-flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={form.negativeAllowed}
                    onChange={(e) => setForm({ ...form, negativeAllowed: e.target.checked })}
                  />
                  <span>Enable Negative Marking</span>
                </label>
                {form.negativeAllowed && (
                  <input
                    type="number"
                    step="0.25"
                    min="0"
                    value={form.negativePenalty}
                    onChange={(e) => setForm({ ...form, negativePenalty: e.target.value })}
                    className="w-24 border border-slate-200 rounded-lg px-2 py-1"
                    placeholder="Penalty"
                  />
                )}
              </div>

              {/* Certificate Configuration */}
              <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50/70 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">Certificate Configuration</span>
                  <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(form.certificateConfig?.enabled)}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          certificateConfig: { ...p.certificateConfig, enabled: e.target.checked },
                        }))
                      }
                    />
                    <span>Enable Certificate</span>
                  </label>
                </div>

                {form.certificateConfig?.enabled && (
                  <div className="space-y-2.5 pt-1">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block font-semibold mb-1">Certificate Category</label>
                        <select
                          value={form.certificateConfig.certificateType}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              certificateConfig: { ...p.certificateConfig, certificateType: e.target.value },
                            }))
                          }
                          className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white"
                        >
                          <option value="ASSESSMENT_PARTICIPATION">Assessment Participation</option>
                          <option value="ACHIEVEMENT">Achievement (passing required)</option>
                          <option value="MERIT">Merit (passing required)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">Certificate Category</label>
                        <select
                          value={form.certificateConfig.certificateType}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              certificateConfig: { ...p.certificateConfig, certificateType: e.target.value },
                            }))
                          }
                          className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white"
                        >
                          <option value="ASSESSMENT_PARTICIPATION">Assessment Participation</option>
                          <option value="ACHIEVEMENT">Achievement (passing required)</option>
                          <option value="MERIT">Merit (passing required)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">Template</label>
                        <select
                          value={form.certificateConfig.template}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              certificateConfig: { ...p.certificateConfig, template: e.target.value },
                            }))
                          }
                          className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white"
                        >
                          <option value="BLA_PARTICIPATION_DEFAULT">BLA Official Participation</option>
                          <option value="BLA_CLASSIC_NAVY">BLA Classic Navy</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">Certificate Title</label>
                        <input
                          type="text"
                          value={form.certificateConfig.title}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              certificateConfig: { ...p.certificateConfig, title: e.target.value },
                            }))
                          }
                          className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">Issuing Organization</label>
                        <input
                          type="text"
                          value={form.certificateConfig.issuingOrganization}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              certificateConfig: { ...p.certificateConfig, issuingOrganization: e.target.value },
                            }))
                          }
                          className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">Authorized Signatory</label>
                        <input
                          type="text"
                          value={form.certificateConfig.authorizedSignatory}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              certificateConfig: { ...p.certificateConfig, authorizedSignatory: e.target.value },
                            }))
                          }
                          className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold mb-1">
                        Certificate Statement (Placeholders: [Student Name], [Assessment Name], [Issue Date], [Certificate Number])
                      </label>
                      <textarea
                        rows={2}
                        value={form.certificateConfig.statement}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            certificateConfig: { ...p.certificateConfig, statement: e.target.value },
                          }))
                        }
                        className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white"
                      />
                    </div>

                    <div className="border border-blue-200 rounded-xl p-3 bg-white text-center space-y-1">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-[#2E3192]">
                        {form.certificateConfig.issuingOrganization} — Preview
                      </p>
                      <p className="text-sm font-extrabold text-slate-900">{form.certificateConfig.title}</p>
                      <p className="text-[11px] text-slate-600">
                        {form.certificateConfig.statement
                          .replace('[Student Name]', 'Sample Student')
                          .replace('[Assessment Name]', form.title || 'Sample Assessment')
                          .replace('[Issue Date]', new Date().toLocaleDateString())
                          .replace('[Certificate Number]', 'BLA-CERT-SAMPLE')}
                      </p>
                      <p className="text-[10px] font-semibold text-slate-500 pt-1">
                        Signatory: {form.certificateConfig.authorizedSignatory}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block font-semibold mb-1">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Start Time</label>
                  <input
                    type="datetime-local"
                    value={form.startTime}
                    onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">End Time</label>
                  <input
                    type="datetime-local"
                    value={form.endTime}
                    onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#2E3192] text-white font-semibold hover:bg-[#0071BC]"
                >
                  Create Assessment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Question Bank Modal */}
      {activeAssessment && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h2 className="text-base font-bold text-[#2E3192]">
                  Question Bank — {activeAssessment.title}
                </h2>
                <p className="text-xs text-slate-500">
                  {questions.length} question(s) configured • Total Marks: {activeAssessment.totalMarks}
                </p>
              </div>
              <button onClick={() => setActiveAssessment(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveQuestion} className="bg-slate-50 rounded-xl p-4 space-y-3 text-xs border border-slate-200">
              <div className="flex items-center justify-between">
                <p className="font-bold text-slate-800">{editingQuestion ? 'Edit MCQ Question' : 'Add New MCQ Question'}</p>
                {editingQuestion && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingQuestion(null);
                      setQForm({
                        questionText: '', codeSnippet: '', optA: '', optB: '', optC: '', optD: '',
                        correctOption: 'A', marks: 2, difficulty: 'MEDIUM', explanation: '',
                      });
                    }}
                    className="text-slate-500 hover:text-slate-700"
                  >
                    Cancel edit
                  </button>
                )}
              </div>

              <textarea
                required
                rows={2}
                placeholder="Question text *"
                value={qForm.questionText}
                onChange={(e) => setQForm({ ...qForm, questionText: e.target.value })}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 bg-white"
              />
              <textarea
                rows={2}
                placeholder="Optional code snippet"
                value={qForm.codeSnippet}
                onChange={(e) => setQForm({ ...qForm, codeSnippet: e.target.value })}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 font-mono bg-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  placeholder="Option A *"
                  value={qForm.optA}
                  onChange={(e) => setQForm({ ...qForm, optA: e.target.value })}
                  className="border border-slate-200 rounded-lg px-3 py-2 bg-white"
                />
                <input
                  required
                  placeholder="Option B *"
                  value={qForm.optB}
                  onChange={(e) => setQForm({ ...qForm, optB: e.target.value })}
                  className="border border-slate-200 rounded-lg px-3 py-2 bg-white"
                />
                <input
                  required
                  placeholder="Option C *"
                  value={qForm.optC}
                  onChange={(e) => setQForm({ ...qForm, optC: e.target.value })}
                  className="border border-slate-200 rounded-lg px-3 py-2 bg-white"
                />
                <input
                  required
                  placeholder="Option D *"
                  value={qForm.optD}
                  onChange={(e) => setQForm({ ...qForm, optD: e.target.value })}
                  className="border border-slate-200 rounded-lg px-3 py-2 bg-white"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-semibold mb-1">Correct Option</label>
                  <select
                    value={qForm.correctOption}
                    onChange={(e) => setQForm({ ...qForm, correctOption: e.target.value })}
                    className="w-full border border-slate-200 rounded-lg px-2 py-2 bg-white"
                  >
                    <option value="A">Option A</option>
                    <option value="B">Option B</option>
                    <option value="C">Option C</option>
                    <option value="D">Option D</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Marks</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    value={qForm.marks}
                    onChange={(e) => setQForm({ ...qForm, marks: e.target.value })}
                    className="w-full border border-slate-200 rounded-lg px-2 py-2 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Difficulty</label>
                  <select
                    value={qForm.difficulty}
                    onChange={(e) => setQForm({ ...qForm, difficulty: e.target.value })}
                    className="w-full border border-slate-200 rounded-lg px-2 py-2 bg-white"
                  >
                    <option value="EASY">EASY</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HARD">HARD</option>
                  </select>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#2E3192] text-white font-semibold hover:bg-[#0071BC]"
                >
                  {editingQuestion ? 'Save Question Changes' : '+ Add Question'}
                </button>
                <button
                  type="button"
                  onClick={() => setAiGen((g) => ({ ...g, open: !g.open, topic: g.topic || activeAssessment?.title || 'Web Tech (HTML, CSS, JS)' }))}
                  className="px-4 py-2 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 cursor-pointer"
                >
                  ✨ Generate Questions with AI
                </button>
              </div>
              {aiGen.open && (
                <div className="mt-3 flex flex-wrap items-end gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
                  <div className="flex-1 min-w-[200px]">
                    <label className="block text-[11px] font-bold text-emerald-900 mb-1">Topic / Tech Stack *</label>
                    <input
                      type="text"
                      value={aiGen.topic}
                      onChange={(e) => setAiGen((g) => ({ ...g, topic: e.target.value }))}
                      placeholder="Topic (e.g. HTML, CSS, JS, MERN, Python, Java)"
                      className="w-full rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-emerald-900 mb-1">Questions (1-50)</label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={aiGen.count}
                      onChange={(e) => setAiGen((g) => ({ ...g, count: Number(e.target.value || 20) }))}
                      placeholder="20"
                      className="w-24 rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs"
                      title="Number of questions"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={aiGen.busy || !aiGen.topic.trim()}
                    onClick={async () => {
                      setAiGen((g) => ({ ...g, busy: true, resultMsg: '', errorMsg: '' }));
                      try {
                        const res = await apiRequest(`/public/assessments/admin/${activeAssessment._id}/generate-ai`, {
                          method: 'POST',
                          body: JSON.stringify({ topic: aiGen.topic.trim(), count: aiGen.count }),
                        });
                        const websiteBase = process.env.NEXT_PUBLIC_WEBSITE_URL || 'http://localhost:3000';
                        const code = activeAssessment.assessmentCode || activeAssessment._id;
                        const shareUrl = `${websiteBase}/assessment-portal?code=${encodeURIComponent(code)}`;
                        setAiGen((g) => ({
                          ...g,
                          busy: false,
                          resultMsg: res.message || `${aiGen.count} AI questions added!`,
                          shareUrl,
                        }));
                        await openQuestions(activeAssessment);
                      } catch (err) {
                        setAiGen((g) => ({ ...g, busy: false, errorMsg: err?.message || 'AI generation failed.' }));
                      }
                    }}
                    className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {aiGen.busy ? 'Generating...' : 'Generate Now'}
                  </button>
                  {aiGen.errorMsg && (
                    <div className="w-full rounded-lg border border-rose-200 bg-rose-50 p-2 text-xs font-semibold text-rose-700">
                      {aiGen.errorMsg}
                    </div>
                  )}
                  {aiGen.resultMsg && (
                    <div className="w-full rounded-lg border border-emerald-300 bg-white p-2.5 text-xs space-y-1.5">
                      <div className="font-bold text-emerald-700">✓ {aiGen.resultMsg}</div>
                      {aiGen.shareUrl && (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] text-slate-600 break-all">{aiGen.shareUrl}</span>
                          <button
                            type="button"
                            onClick={() => navigator.clipboard.writeText(aiGen.shareUrl)}
                            className="rounded bg-[#2E3192] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#0071BC]"
                          >
                            Copy Quick Share Link
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </form>

            <div className="space-y-3">
              {questions.map((q, idx) => (
                <div key={q._id} className="border border-slate-200 rounded-xl p-4 text-xs space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-bold text-slate-900">
                      Q{idx + 1}. {q.questionText}
                    </p>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="px-2 py-0.5 rounded bg-sky-50 text-[#0071BC] font-bold">
                        {q.marks}m
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingQuestion(q);
                          setQForm({
                            questionText: q.questionText || '',
                            codeSnippet: q.codeSnippet || '',
                            optA: q.options?.find((o) => o.optionKey === 'A')?.optionText || '',
                            optB: q.options?.find((o) => o.optionKey === 'B')?.optionText || '',
                            optC: q.options?.find((o) => o.optionKey === 'C')?.optionText || '',
                            optD: q.options?.find((o) => o.optionKey === 'D')?.optionText || '',
                            correctOption: q.correctOption || 'A',
                            marks: q.marks || 2,
                            difficulty: q.difficulty || 'MEDIUM',
                            explanation: q.explanation || '',
                          });
                        }}
                        className="text-[#0071BC] hover:text-[#2E3192]"
                        title="Edit question"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteQuestion(q._id)}
                        className="text-rose-500 hover:text-rose-700"
                        title="Delete question"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  {q.codeSnippet && (
                    <pre className="bg-slate-900 text-slate-100 p-2.5 rounded-lg overflow-x-auto text-[11px]">
                      {q.codeSnippet}
                    </pre>
                  )}
                  <div className="grid grid-cols-2 gap-1.5">
                    {q.options.map((opt) => (
                      <div
                        key={opt.optionKey}
                        className={`px-2.5 py-1.5 rounded border ${
                          opt.optionKey === q.correctOption
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800 font-semibold'
                            : 'bg-white border-slate-200 text-slate-600'
                        }`}
                      >
                        <span className="font-bold mr-1.5">{opt.optionKey}.</span>
                        {opt.optionText}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      </>
      )}

      {/* Full-Screen Submissions & Results View */}
      {submissionsModal && (() => {
        const rawList = submissionsModal.submissions || [];
        const q = subSearch.trim().toLowerCase();
        const filteredSubmissions = rawList
          .filter((s) => {
            if (q) {
              const hay = [
                s.student?.name,
                s.otrProfile?.fullName,
                s.student?.phone,
                s.student?.email,
                s.college,
                s.course,
              ]
                .filter(Boolean)
                .join(' ')
                .toLowerCase();
              if (!hay.includes(q)) return false;
            }
            const passed = Boolean(s.isPassed || s.passed);
            if (subResultFilter === 'PASS' && !passed) return false;
            if (subResultFilter === 'FAIL' && passed) return false;
            const restarts = Number(s.restartCount || 0);
            if (subAttemptFilter === 'ONE' && restarts !== 0) return false;
            if (subAttemptFilter === 'TWO' && restarts !== 1) return false;
            if (subAttemptFilter === 'THREE_PLUS' && restarts < 2) return false;
            return true;
          })
          .sort((a, b) => {
            if (subSort === 'SCORE_DESC') return Number(b.scoreObtained ?? 0) - Number(a.scoreObtained ?? 0);
            if (subSort === 'SCORE_ASC') return Number(a.scoreObtained ?? 0) - Number(b.scoreObtained ?? 0);
            if (subSort === 'NAME_ASC') {
              return String(a.student?.name || '').localeCompare(String(b.student?.name || ''));
            }
            if (subSort === 'NAME_DESC') {
              return String(b.student?.name || '').localeCompare(String(a.student?.name || ''));
            }
            const tA = new Date(a.submittedAt || a.createdAt || 0).getTime();
            const tB = new Date(b.submittedAt || b.createdAt || 0).getTime();
            return subSort === 'TIME_ASC' ? tA - tB : tB - tA;
          });

        return (
        <div className="w-full">
          <div className="w-full space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 shadow-xs">
              <div>
                <h2 className="text-xl font-extrabold text-[#2E3192]">
                  Results & Submissions — {submissionsModal.assessment?.title}
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Code: <span className="font-mono font-bold text-slate-700">{submissionsModal.assessment?.code}</span> • Showing{' '}
                  <span className="font-bold text-slate-800">{filteredSubmissions.length}</span> of{' '}
                  <span className="font-bold text-slate-800">{rawList.length}</span> Submissions
                </p>
              </div>
              <div className="flex items-center gap-3">
                {filteredSubmissions.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const rows = filteredSubmissions;
                      const headers = [
                        'S.No',
                        'Student Name',
                        'Mobile',
                        'Email',
                        'College',
                        'Current Year',
                        'Course',
                        'Score',
                        'Percentage',
                        'Result',
                        'Restarts',
                        'Proctor Flags',
                        'Submitted At',
                      ];
                      const escapeCsv = (val) => {
                        const s = String(val ?? '');
                        const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
                        return `"${safe.replace(/"/g, '""')}"`;
                      };
                      const csvLines = [
                        headers.map(escapeCsv).join(','),
                        ...rows.map((s, idx) => {
                          const passed = s.isPassed || s.passed;
                          const flagsText = Array.isArray(s.proctorFlags) && s.proctorFlags.length > 0
                            ? s.proctorFlags.map((f) => f.type || f.reason).join(' | ')
                            : `Tabs: ${s.proctoringFlags?.tabSwitchCount || 0} | FS Exit: ${s.proctoringFlags?.fullScreenExits || 0}`;
                          return [
                            idx + 1,
                            s.student?.name || s.otrProfile?.fullName || '',
                            s.student?.phone || '',
                            s.student?.email || '',
                            s.college || s.otrProfile?.otrNumber || '',
                            s.currentYear || '',
                            s.course || '',
                            s.scoreObtained ?? 0,
                            `${s.percentage ?? 0}%`,
                            s.status === 'IN_PROGRESS' ? 'IN_PROGRESS' : passed ? 'PASS' : 'FAIL',
                            s.restartCount || 0,
                            flagsText,
                            s.submittedAt || s.createdAt ? new Date(s.submittedAt || s.createdAt).toLocaleString('en-IN') : '',
                          ].map(escapeCsv).join(',');
                        }),
                      ];
                      const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
                      const url = URL.createObjectURL(blob);
                      const link = document.createElement('a');
                      link.href = url;
                      link.download = `${submissionsModal.assessment?.code || 'assessment'}-results.csv`;
                      link.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 text-xs font-bold transition cursor-pointer"
                  >
                    Export CSV (Excel)
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSubmissionsModal(null)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 px-4 py-2.5 text-xs font-bold transition cursor-pointer"
                >
                  ← Back to Assessments
                </button>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 shadow-xs">
              <input
                type="text"
                value={subSearch}
                onChange={(e) => setSubSearch(e.target.value)}
                placeholder="Search name, mobile, email, college..."
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:border-[#0071BC] focus:outline-none"
              />
              <select
                value={subResultFilter}
                onChange={(e) => setSubResultFilter(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:border-[#0071BC] focus:outline-none"
              >
                <option value="ALL">All Results (Pass & Fail)</option>
                <option value="PASS">PASS Only</option>
                <option value="FAIL">FAIL Only</option>
              </select>
              <select
                value={subAttemptFilter}
                onChange={(e) => setSubAttemptFilter(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:border-[#0071BC] focus:outline-none"
              >
                <option value="ALL">All Attempts</option>
                <option value="ONE">1st Attempt (0 Restarts)</option>
                <option value="TWO">2 Attempts (1 Restart)</option>
                <option value="THREE_PLUS">3+ Attempts (2+ Restarts)</option>
              </select>
              <select
                value={subSort}
                onChange={(e) => setSubSort(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:border-[#0071BC] focus:outline-none"
              >
                <option value="TIME_DESC">Time: Latest First</option>
                <option value="TIME_ASC">Time: Earliest First</option>
                <option value="SCORE_DESC">Marks: High to Low</option>
                <option value="SCORE_ASC">Marks: Low to High</option>
                <option value="NAME_ASC">Name: A to Z</option>
                <option value="NAME_DESC">Name: Z to A</option>
              </select>
            </div>

            {filteredSubmissions.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
                <p className="text-sm font-medium text-slate-500">No matching student attempts found.</p>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-100 text-slate-700 border-b border-slate-200 uppercase text-[11px]">
                      <tr>
                        <th className="py-3 px-4">#</th>
                        <th className="py-3 px-4">Student Name</th>
                        <th className="py-3 px-4">Mobile</th>
                        <th className="py-3 px-4">Email</th>
                        <th className="py-3 px-4">College</th>
                        <th className="py-3 px-4">Year</th>
                        <th className="py-3 px-4">Course</th>
                        <th className="py-3 px-4">Score</th>
                        <th className="py-3 px-4">Result</th>
                        <th className="py-3 px-4">Proctoring / Restarts</th>
                        <th className="py-3 px-4">Submitted At</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredSubmissions.map((s, idx) => {
                        const passed = s.isPassed || s.passed;
                        const flagCount = Array.isArray(s.proctorFlags) ? s.proctorFlags.length : 0;
                        return (
                          <tr key={s._id} className="hover:bg-slate-50/70">
                            <td className="py-3 px-4 text-slate-500 font-medium">{idx + 1}</td>
                            <td className="py-3 px-4 font-bold text-slate-900">{s.student?.name || s.otrProfile?.fullName || '—'}</td>
                            <td className="py-3 px-4 font-mono text-slate-700">{s.student?.phone || '—'}</td>
                            <td className="py-3 px-4 text-slate-600">{s.student?.email || '—'}</td>
                            <td className="py-3 px-4 text-[#0071BC] font-medium">{s.college || s.otrProfile?.otrNumber || '—'}</td>
                            <td className="py-3 px-4 text-slate-700">{s.currentYear || '—'}</td>
                            <td className="py-3 px-4 text-slate-700">{s.course || '—'}</td>
                            <td className="py-3 px-4 font-bold text-slate-900">
                              {s.scoreObtained ?? 0} ({s.percentage ?? 0}%)
                            </td>
                            <td className="py-3 px-4">
                              {s.status === 'IN_PROGRESS' ? (
                                <span className="text-amber-600 inline-flex items-center gap-1 font-semibold">
                                  <Clock className="w-3.5 h-3.5" /> In Progress
                                </span>
                              ) : passed ? (
                                <span className="text-emerald-700 font-bold inline-flex items-center gap-1">
                                  <CheckCircle2 className="w-3.5 h-3.5" /> PASS
                                </span>
                              ) : (
                                <span className="text-rose-600 font-bold inline-flex items-center gap-1">
                                  <AlertTriangle className="w-3.5 h-3.5" /> FAIL
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-slate-600">
                              {flagCount > 0 || (s.restartCount || 0) > 0 ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
                                  Restarts: {s.restartCount || 0} • Flags: {flagCount}
                                </span>
                              ) : (
                                <span className="text-emerald-700 font-medium">Clean</span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                              {s.submittedAt || s.createdAt ? new Date(s.submittedAt || s.createdAt).toLocaleString('en-IN') : '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
        );
      })()}

            {shareModal && (
              <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h2 className="text-base font-bold text-[#2E3192]">Secure Assessment Link</h2>
                      <p className="mt-1 text-xs text-slate-500">{shareModal.assessment.title}</p>
                    </div>
                    <button type="button" onClick={() => setShareModal(null)} className="text-slate-400 hover:text-slate-600">
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <input
                      readOnly
                      value={shareModal.url}
                      className="w-full bg-transparent text-xs text-slate-700 outline-none"
                      onFocus={(event) => event.currentTarget.select()}
                    />
                  </div>
                  <div className="flex flex-wrap justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleRevokeShareLink(shareModal.assessment)}
                      className="px-4 py-2 rounded-lg border border-rose-200 text-xs font-bold text-rose-700 hover:bg-rose-50"
                    >
                      Revoke Link
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyShareLink}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2E3192] hover:bg-[#0071BC] text-xs font-bold text-white"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Copy Link
                    </button>
                  </div>
                </div>
              </div>
            )}

      {shareModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#2E3192]">Share Assessment Link</h3>
              <button type="button" onClick={() => setShareModal(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Share this public link with students for <strong>{shareModal.assessment?.title}</strong>:
            </p>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-800 break-all">
              {shareModal.url}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShareModal(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2E3192] px-4 py-2 text-xs font-bold text-white hover:bg-[#0071BC]"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy Link
              </button>
            </div>
          </div>
        </div>
      )}

      {availabilityConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 text-center space-y-4 shadow-xl">
            <div className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${
              availabilityConfirm.isEnabled !== false ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'
            }`}>
              <Power className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#2E3192]">
                {availabilityConfirm.isEnabled !== false ? 'Disable Assessment?' : 'Enable Assessment?'}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                {availabilityConfirm.isEnabled !== false
                  ? 'The share link will stop granting access and new attempts will be blocked. Existing records remain unchanged.'
                  : 'The existing assessment configuration and share link will become active again.'}
              </p>
            </div>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setAvailabilityConfirm(null)}
                className="flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleAvailabilityChange(
                  availabilityConfirm,
                  availabilityConfirm.isEnabled === false
                )}
                className={`flex-1 rounded-xl py-2.5 text-xs font-bold text-white ${
                  availabilityConfirm.isEnabled !== false ? 'bg-rose-600 hover:bg-rose-700' : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {availabilityConfirm.isEnabled !== false ? 'Disable' : 'Enable'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
