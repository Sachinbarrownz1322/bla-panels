'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../lib/api';

const STATUSES = ['NEW', 'REVIEWED', 'SHORTLISTED', 'REJECTED'];
const STATUS_LABELS = { NEW: 'New', REVIEWED: 'Under Review', SHORTLISTED: 'Shortlisted', REJECTED: 'Rejected' };

export default function CareerApplicationsPanel() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ applications: [], pagination: { total: 0, totalPages: 0 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [details, setDetails] = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await apiRequest(`/admin/career-applications?page=${page}&limit=20&search=${encodeURIComponent(search)}`);
      setData(result);
    } catch (err) { setError(err.message || 'Unable to load applications.'); }
    finally { setLoading(false); }
  }, [page, search]);

  useEffect(() => { load(); }, [load]);

  async function updateStatus(id, status) {
    setNotice(''); setError('');
    try {
      await apiRequest(`/admin/career-applications/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
      setNotice('Application status updated.');
      await load();
    } catch (err) { setError(err.message || 'Unable to update status.'); }
  }

  async function loadDetails(id) {
    if (details[id]) return;
    try {
      const result = await apiRequest(`/admin/career-applications/${id}`);
      setDetails((current) => ({ ...current, [id]: result.application }));
    } catch (err) { setError(err.message || 'Unable to load application details.'); }
  }

  return (
    <main className="space-y-5">
      <header><h1 className="text-2xl font-bold text-slate-900">Career Applications</h1><p className="mt-1 text-sm text-slate-600">Private applicant records for authorized staff.</p></header>
      <label className="block max-w-lg text-sm font-medium text-slate-700">Search applicants or jobs
        <input value={search} onChange={(event) => { setPage(1); setSearch(event.target.value); }} placeholder="Name, email, phone, job" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
      </label>
      {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      {notice && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p>}
      {loading ? <p className="rounded-xl bg-white p-8 text-center text-slate-500">Loading applications…</p> : data.applications.length === 0 ? <p className="rounded-xl bg-white p-8 text-center text-slate-500">No applications found.</p> : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-600"><tr><th className="p-3">Applicant</th><th className="p-3">Contact</th><th className="p-3">Job</th><th className="p-3">Applied</th><th className="p-3">Status</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{data.applications.map((application) => (
              <tr key={application._id}>
                <td className="p-3 align-top"><strong>{application.applicantName}</strong><details onToggle={(event) => { if (event.currentTarget.open) loadDetails(application._id); }} className="mt-1 text-xs text-slate-600"><summary className="cursor-pointer text-[#2E3192]">Application details</summary><div className="mt-2 max-w-sm space-y-1 whitespace-pre-wrap">{details[application._id] ? <><p>Location: {details[application._id].currentLocation || '—'}</p><p>Experience: {details[application._id].experience || '—'}</p><p>Cover letter: {details[application._id].coverLetter || '—'}</p><p>Consent: {details[application._id].consentGiven ? 'Given' : 'Not recorded'}</p><p>Job: {details[application._id].job?.title || details[application._id].jobTitle}</p></> : <p>Loading details…</p>}</div></details></td>
                <td className="p-3 align-top"><a className="text-[#2E3192] underline" href={`mailto:${application.email}`}>{application.email}</a><br /><a className="text-[#2E3192] underline" href={`tel:${application.phone}`}>{application.phone}</a></td>
                <td className="p-3 align-top">{application.job?.title || application.jobTitle}<br /><span className="text-xs text-slate-500">{application.job?.slug || 'Job record unavailable'}</span></td>
                <td className="p-3 align-top">{new Date(application.createdAt).toLocaleString()}</td>
                <td className="p-3 align-top"><label className="sr-only" htmlFor={`application-status-${application._id}`}>Status for {application.applicantName}</label><select id={`application-status-${application._id}`} value={application.status} onChange={(event) => updateStatus(application._id, event.target.value)} className="rounded border border-slate-300 px-2 py-1">{STATUSES.map((status) => <option key={status} value={status}>{STATUS_LABELS[status]}</option>)}</select></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      <div className="flex items-center justify-between text-sm"><span>{data.pagination.total || 0} application(s)</span><div className="flex gap-2"><button disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)} className="rounded border px-3 py-1 disabled:opacity-40">Previous</button><span className="px-2 py-1">Page {page} of {Math.max(1, data.pagination.totalPages || 1)}</span><button disabled={loading || page >= (data.pagination.totalPages || 1)} onClick={() => setPage((value) => value + 1)} className="rounded border px-3 py-1 disabled:opacity-40">Next</button></div></div>
    </main>
  );
}
