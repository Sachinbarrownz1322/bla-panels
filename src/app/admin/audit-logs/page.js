'use client';

import React, { useEffect, useState } from 'react';
import { Download, Search, Archive } from 'lucide-react';
import { apiRequest } from '../../../lib/api';

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [me, setMe] = useState(null);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [showArchived, setShowArchived] = useState(false);
  const [exportPopup, setExportPopup] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([apiRequest('/auth/me'), apiRequest('/admin/audit-logs?limit=500')])
      .then(([meRes, res]) => {
        setMe(meRes.user || null);
        const list = res.logs || [];
        setLogs(list);
        if ((res.totalCount || list.length) >= 10000) {
          setExportPopup(true);
        }
      })
      .catch((err) => setError(err.message));
  }, []);

  const exportCsv = () => {
    const header = ['Action', 'Actor', 'Role', 'Collection', 'IP', 'Timestamp'];
    const rows = filteredLogs.map((l) => [
      l.action,
      l.actorEmail,
      l.role,
      l.targetCollection,
      l.ipAddress || '',
      new Date(l.createdAt).toISOString(),
    ]);
    const csv = [header, ...rows].map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bla-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setExportPopup(false);
  };

  const filteredLogs = logs.filter((l, idx) => {
    if (!showArchived && logs.length >= 10000 && idx >= 200) return false;
    if (roleFilter !== 'ALL' && l.role !== roleFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (l.action || '').toLowerCase().includes(q) ||
      (l.actorEmail || '').toLowerCase().includes(q) ||
      (l.targetCollection || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="p-6 sm:p-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-[#2E3192]">System Audit Logs</h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowArchived((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Archive className="w-3.5 h-3.5" />
            <span>{showArchived ? 'Hide Older Logs' : 'Show Older Logs'}</span>
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#2E3192] text-white text-xs font-semibold hover:bg-[#0071BC]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by Action, Actor Email, or Collection..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-[#0071BC]"
          />
        </div>
        <div className="flex flex-wrap gap-1.5 text-xs">
          {(me?.roleName === 'SUPER_ADMIN'
            ? ['ALL', 'SUPER_ADMIN', 'ADMIN', 'TRAINER', 'STUDENT', 'ANONYMOUS']
            : ['ALL', 'ADMIN', 'TRAINER', 'STUDENT', 'ANONYMOUS']
          ).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter(r)}
              className={`px-3 py-1.5 rounded-lg font-bold transition ${
                roleFilter === r ? 'bg-[#2E3192] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">{error}</div>}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="p-3.5">Action</th>
              <th className="p-3.5">Actor</th>
              <th className="p-3.5">Role</th>
              <th className="p-3.5">Collection</th>
              <th className="p-3.5">IP</th>
              <th className="p-3.5">Timestamp</th>
            </tr>
          </thead>
          <tbody>
            {filteredLogs.map((l) => (
              <tr key={l._id} className="border-b border-slate-100">
                <td className="p-3.5 font-mono font-bold text-[#2E3192]">{l.action}</td>
                <td className="p-3.5">{l.actorEmail}</td>
                <td className="p-3.5">{l.role}</td>
                <td className="p-3.5">{l.targetCollection}</td>
                <td className="p-3.5 font-mono">{l.ipAddress || '—'}</td>
                <td className="p-3.5 text-slate-500">{new Date(l.createdAt).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {exportPopup && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 text-center">
            <h2 className="text-base font-bold text-[#2E3192]">Audit Log Archive Threshold Reached (10,000+)</h2>
            <p className="text-xs text-slate-600">
              Older audit logs have been hidden to keep the dashboard fast. Export them to CSV/Excel now?
            </p>
            <div className="flex justify-center gap-3">
              <button onClick={() => setExportPopup(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold">
                Later
              </button>
              <button onClick={exportCsv} className="px-4 py-2 rounded-lg bg-[#2E3192] text-white text-xs font-semibold hover:bg-[#0071BC]">
                Export CSV Now
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
