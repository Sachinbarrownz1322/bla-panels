'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Archive, Search, RefreshCw, Eye, X } from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import { ErrorState } from '../../../components/shared/StateFeedback';

export default function AdminLegacyArchivePage() {
  const [tables, setTables] = useState([]);
  const [selectedTable, setSelectedTable] = useState('');
  const [search, setSearch] = useState('');
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewing, setViewing] = useState(null);
  const openerRef = useRef(null);

  useEffect(() => {
    if (!viewing) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setViewing(null);
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      openerRef.current?.focus();
    };
  }, [viewing]);

  const loadTables = useCallback(async () => {
    try {
      const res = await apiRequest('/admin/legacy-records/tables');
      setTables(res?.tables || []);
    } catch {
      // ignore
    }
  }, []);

  const loadRecords = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams({ page: String(page), limit: '25' });
        if (selectedTable) params.set('table', selectedTable);
        if (search.trim()) params.set('search', search.trim());
        const res = await apiRequest(`/admin/legacy-records?${params.toString()}`);
        setItems(res?.items || []);
        setPagination(res?.pagination || { page: 1, total: 0, totalPages: 1 });
      } catch (err) {
        setError(err.message || "We couldn't load legacy archive records.");
        setItems([]);
      } finally {
        setLoading(false);
      }
    },
    [selectedTable, search]
  );

  useEffect(() => {
    loadTables();
  }, [loadTables]);

  useEffect(() => {
    loadRecords(1);
  }, [loadRecords]);

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF6FC] text-[#2E3192]">
            <Archive className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Legacy Data Archive</h1>
            <p className="text-xs text-slate-500">Read-only archive of all old BLA CSV records ({pagination.total} matching rows).</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            loadTables();
            loadRecords(pagination.page);
          }}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Quick Category Pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { label: 'All Records', table: '' },
          { label: 'Students (6,508)', table: 'tbl_StudentMaster' },
          { label: 'Enrollments (431)', table: 'tbl_StudentEnrollment' },
          { label: 'Payments (1,023)', table: 'tbl_Payments' },
          { label: 'Certificates (2,470)', table: 'tbl_WorkshopCertificate' },
          { label: 'Callbacks / Leads (1,547)', table: 'tbl_getcallback' },
          { label: 'Courses (34)', table: 'tbl_course' },
        ].map((pill) => (
          <button
            key={pill.label}
            type="button"
            onClick={() => setSelectedTable(pill.table)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
              selectedTable === pill.table
                ? 'bg-[#2E3192] text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {pill.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, phone, certificate ID..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <select
          value={selectedTable}
          onChange={(e) => setSelectedTable(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All Old Tables ({tables.length})</option>
          {tables.map((t) => (
            <option key={t._id} value={t._id}>
              {t._id} ({t.count})
            </option>
          ))}
        </select>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Table</th>
                <th className="px-4 py-3">Row #</th>
                <th className="px-4 py-3">Preview</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                    {loading ? 'Loading legacy records...' : 'No legacy records found yet.'}
                  </td>
                </tr>
              ) : (
                items.map((row) => {
                  const previewEntries = Object.entries(row.rawPayload || {}).slice(0, 4);
                  return (
                    <tr key={row._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold text-[#2E3192]">{row.sourceTable}</td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-500">#{row.rowNumber}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {previewEntries.map(([k, v]) => (
                          <span key={k} className="mr-3 inline-block">
                            <strong className="text-slate-800">{k}:</strong> {String(v || '—').slice(0, 35)}
                          </span>
                        ))}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={(event) => { openerRef.current = event.currentTarget; setViewing(row); }}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#2E3192] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0071BC]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-slate-600">
          <span>
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => loadRecords(pagination.page - 1)}
              className="rounded border px-3 py-1.5 font-semibold disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => loadRecords(pagination.page + 1)}
              className="rounded border px-3 py-1.5 font-semibold disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {viewing && (
        <div role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setViewing(null); }} className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="legacy-record-title" onMouseDown={(event) => event.stopPropagation()} className="w-full max-w-2xl max-h-[80vh] flex flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <div>
                <h3 id="legacy-record-title" className="text-base font-bold text-[#2E3192]">
                  {viewing.sourceTable} — Row #{viewing.rowNumber}
                </h3>
                <p className="text-xs text-slate-500">{viewing.sourceFile}</p>
              </div>
              <button type="button" onClick={() => setViewing(null)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {Object.entries(viewing.rawPayload || {}).map(([k, v]) => (
                <div key={k} className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                  <span className="block text-[10px] font-bold uppercase text-slate-400">{k}</span>
                  <span className="font-medium text-slate-900 break-all">{String(v || '—')}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
