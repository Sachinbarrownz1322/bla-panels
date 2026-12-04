'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Search, Send } from 'lucide-react';
import { apiRequest } from '../../../lib/api';

export default function StaffSupportTicketsPage() {
  const [tickets, setTickets] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);
  const [reply, setReply] = useState('');
  const [visibility, setVisibility] = useState('PUBLIC');

  const loadTickets = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter) params.set('status', statusFilter);
      const res = await apiRequest(`/support-tickets?${params.toString()}`);
      setTickets(res?.items || []);
    } catch {
      setTickets([]);
    }
  }, [search, statusFilter]);

  const loadDetail = async (id) => {
    const res = await apiRequest(`/support-tickets/${id}`);
    setSelected(res.ticket);
    setMessages(res.messages || []);
  };

  useEffect(() => { loadTickets(); }, [loadTickets]);

  const handleStatusChange = async (id, status) => {
    await apiRequest(`/support-tickets/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
    await Promise.all([loadTickets(), loadDetail(id)]);
  };

  const handleReply = async (e) => {
    e.preventDefault();
    if (!selected || !reply.trim()) return;
    await apiRequest(`/support-tickets/${selected._id}/messages`, {
      method: 'POST',
      body: JSON.stringify({ message: reply.trim(), visibility }),
    });
    setReply('');
    await loadDetail(selected._id);
  };

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Support Tickets</h1>
          <p className="text-sm text-slate-600">Manage student support tickets, internal notes, and resolutions.</p>
        </div>
        <button type="button" onClick={loadTickets} className="inline-flex items-center gap-2 rounded-lg border bg-white px-3 py-2 text-sm"><RefreshCw className="h-4 w-4" /> Refresh</button>
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input type="text" placeholder="Search ticket # or subject..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full rounded-lg border bg-white py-2 pl-9 pr-3 text-sm" />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-lg border bg-white px-3 py-2 text-sm">
          <option value="">All Statuses</option>
          {['OPEN', 'IN_PROGRESS', 'WAITING_FOR_STUDENT', 'RESOLVED', 'CLOSED', 'REOPENED'].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border bg-white p-4 space-y-2">
          {tickets.length === 0 ? <p className="text-sm text-slate-500">No tickets found.</p> : tickets.map((t) => (
            <div key={t._id} onClick={() => loadDetail(t._id)} className="cursor-pointer rounded-lg border p-3 hover:bg-slate-50">
              <div className="flex justify-between text-sm font-semibold">
                <span>{t.ticketNumber} — {t.subject}</span>
                <span className="text-xs text-[#2E3192]">{t.status}</span>
              </div>
              <div className="text-xs text-slate-500">{t.student?.name} • {t.category} • {t.priority}</div>
            </div>
          ))}
        </div>

        <div className="rounded-xl border bg-white p-4 space-y-3">
          {!selected ? <p className="text-sm text-slate-500">Select a ticket to manage.</p> : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold">{selected.ticketNumber}: {selected.subject}</h2>
                <select value={selected.status} onChange={(e) => handleStatusChange(selected._id, e.target.value)} className="rounded border px-2 py-1 text-xs">
                  {['OPEN', 'IN_PROGRESS', 'WAITING_FOR_STUDENT', 'RESOLVED', 'CLOSED', 'REOPENED'].map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <p className="rounded bg-slate-50 p-3 text-sm">{selected.description}</p>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {messages.map((m) => (
                  <div key={m._id} className={`rounded border p-2 text-xs ${m.visibility === 'INTERNAL' ? 'bg-amber-50 border-amber-200' : ''}`}>
                    <div className="font-semibold">{m.sender?.name || m.senderRole} ({m.visibility})</div>
                    <div>{m.message}</div>
                  </div>
                ))}
              </div>
              <form onSubmit={handleReply} className="flex flex-wrap gap-2">
                <select value={visibility} onChange={(e) => setVisibility(e.target.value)} className="rounded border px-2 py-1.5 text-xs">
                  <option value="PUBLIC">PUBLIC</option>
                  <option value="INTERNAL">INTERNAL NOTE</option>
                </select>
                <input type="text" placeholder="Write response..." value={reply} onChange={(e) => setReply(e.target.value)} className="flex-1 rounded border px-3 py-1.5 text-sm" />
                <button type="submit" className="inline-flex items-center gap-1 rounded bg-[#2E3192] px-3 py-1.5 text-xs font-semibold text-white"><Send className="h-3.5 w-3.5" /> Send</button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
