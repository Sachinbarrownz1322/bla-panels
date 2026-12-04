'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Send, RotateCcw } from 'lucide-react';
import { apiRequest } from '../../../lib/api';

export default function StudentSupportPage() {
  const [tickets, setTickets] = useState([]);
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);
  const [reply, setReply] = useState('');
  const [toast, setToast] = useState({ type: '', text: '' });
  const [form, setForm] = useState({ category: 'TECHNICAL', priority: 'MEDIUM', subject: '', description: '', busy: false });

  const loadTickets = useCallback(async () => {
    try {
      const res = await apiRequest('/support-tickets');
      setTickets(res?.items || []);
    } catch {
      setTickets([]);
    }
  }, []);

  const loadDetail = async (id) => {
    try {
      const res = await apiRequest(`/support-tickets/${id}`);
      setSelected(res.ticket);
      setMessages(res.messages || []);
    } catch (err) {
      setToast({ type: 'error', text: err?.message || 'Failed to load ticket.' });
    }
  };

  useEffect(() => { loadTickets(); }, [loadTickets]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (form.busy) return;
    setForm((p) => ({ ...p, busy: true }));
    try {
      await apiRequest('/support-tickets', {
        method: 'POST',
        body: JSON.stringify({ category: form.category, priority: form.priority, subject: form.subject, description: form.description }),
      });
      setToast({ type: 'success', text: 'Support ticket created.' });
      setForm({ category: 'TECHNICAL', priority: 'MEDIUM', subject: '', description: '', busy: false });
      await loadTickets();
    } catch (err) {
      setToast({ type: 'error', text: err?.message || 'Failed to create ticket.' });
      setForm((p) => ({ ...p, busy: false }));
    }
  };

  const handleReply = async (e) => {
    e.preventDefault();
    if (!selected || !reply.trim()) return;
    try {
      await apiRequest(`/support-tickets/${selected._id}/messages`, { method: 'POST', body: JSON.stringify({ message: reply.trim() }) });
      setReply('');
      await loadDetail(selected._id);
    } catch (err) {
      setToast({ type: 'error', text: err?.message || 'Failed to send reply.' });
    }
  };

  const handleReopen = async (id) => {
    try {
      await apiRequest(`/support-tickets/${id}/reopen`, { method: 'PATCH' });
      setToast({ type: 'success', text: 'Ticket reopened.' });
      await Promise.all([loadTickets(), loadDetail(id)]);
    } catch (err) {
      setToast({ type: 'error', text: err?.message || 'Unable to reopen ticket.' });
    }
  };

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Support Tickets</h1>
          <p className="text-sm text-slate-600">Create support requests and track responses from HR &amp; Admin.</p>
        </div>
        <button type="button" onClick={loadTickets} className="inline-flex items-center gap-2 rounded-lg border bg-white px-3 py-2 text-sm"><RefreshCw className="h-4 w-4" /> Refresh</button>
      </div>

      {toast.text && <div className={`rounded-xl border p-3 text-sm ${toast.type === 'error' ? 'border-red-200 bg-red-50 text-red-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>{toast.text}</div>}

      <form onSubmit={handleCreate} className="grid grid-cols-1 gap-3 rounded-xl border bg-white p-4 md:grid-cols-2">
        <select value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))} className="rounded border px-3 py-2 text-sm">
          {['TECHNICAL', 'FEES', 'ATTENDANCE', 'COURSE', 'TRAINER', 'CERTIFICATE', 'OTHER'].map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={form.priority} onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))} className="rounded border px-3 py-2 text-sm">
          {['LOW', 'MEDIUM', 'HIGH', 'URGENT'].map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <input type="text" required placeholder="Subject" value={form.subject} onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))} className="rounded border px-3 py-2 text-sm md:col-span-2" />
        <textarea required placeholder="Describe your issue..." value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="rounded border px-3 py-2 text-sm md:col-span-2" />
        <div className="md:col-span-2 text-right">
          <button type="submit" disabled={form.busy} className="rounded-lg bg-[#2E3192] px-4 py-2 text-sm font-semibold text-white">Submit Ticket</button>
        </div>
      </form>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border bg-white p-4 space-y-2">
          <h2 className="font-semibold text-slate-900">My Tickets</h2>
          {tickets.length === 0 ? <p className="text-sm text-slate-500">No support tickets yet.</p> : tickets.map((t) => (
            <div key={t._id} onClick={() => loadDetail(t._id)} className="cursor-pointer rounded-lg border p-3 hover:bg-slate-50">
              <div className="flex items-center justify-between text-sm font-semibold">
                <span>{t.ticketNumber} — {t.subject}</span>
                <span className="text-xs text-[#2E3192]">{t.status}</span>
              </div>
              <div className="text-xs text-slate-500">{t.category} • {t.priority}</div>
            </div>
          ))}
        </div>

        <div className="rounded-xl border bg-white p-4 space-y-3">
          {!selected ? <p className="text-sm text-slate-500">Select a ticket to view conversation.</p> : (
            <>
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-semibold">{selected.ticketNumber}: {selected.subject}</h2>
                  <p className="text-xs text-slate-500">Status: {selected.status}</p>
                </div>
                {['RESOLVED', 'CLOSED'].includes(selected.status) && (
                  <button type="button" onClick={() => handleReopen(selected._id)} className="inline-flex items-center gap-1 rounded border px-2.5 py-1 text-xs font-semibold">
                    <RotateCcw className="h-3.5 w-3.5" /> Reopen
                  </button>
                )}
              </div>
              <p className="rounded bg-slate-50 p-3 text-sm text-slate-700">{selected.description}</p>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {messages.map((m) => (
                  <div key={m._id} className="rounded border p-2 text-xs">
                    <div className="font-semibold">{m.sender?.name || m.senderRole}</div>
                    <div className="text-slate-700">{m.message}</div>
                  </div>
                ))}
              </div>
              <form onSubmit={handleReply} className="flex gap-2">
                <input type="text" placeholder="Write a reply..." value={reply} onChange={(e) => setReply(e.target.value)} className="flex-1 rounded border px-3 py-1.5 text-sm" />
                <button type="submit" className="inline-flex items-center gap-1 rounded bg-[#2E3192] px-3 py-1.5 text-xs font-semibold text-white"><Send className="h-3.5 w-3.5" /> Send</button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
