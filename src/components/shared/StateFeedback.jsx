'use client';

import React from 'react';
import { AlertCircle, Inbox, RefreshCw } from 'lucide-react';

export function LoadingState({ message = 'Loading data...' }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3" role="status" aria-live="polite">
      <div className="w-8 h-8 border-2 border-[#0071BC] border-t-transparent rounded-full animate-spin mx-auto" />
      <p className="text-sm font-medium text-slate-600">{message}</p>
    </div>
  );
}

export function EmptyState({ title = 'No records found', description = 'Try adjusting your search or filters.', action = null }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2.5">
      <div className="w-11 h-11 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
        <Inbox className="w-5 h-5" />
      </div>
      <h3 className="text-sm font-bold text-[#20243A]">{title}</h3>
      <p className="text-xs text-slate-500 max-w-sm mx-auto">{description}</p>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = "We couldn't load this information",
  message = 'Please check your connection and try again.',
  onRetry = null,
}) {
  return (
    <div className="bg-rose-50/70 rounded-2xl border border-rose-200 p-6 text-center space-y-3" role="alert">
      <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
        <AlertCircle className="w-5 h-5" />
      </div>
      <div>
        <h3 className="text-sm font-bold text-rose-900">{title}</h3>
        <p className="text-xs text-rose-700 mt-0.5">{message}</p>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-rose-200 text-rose-700 hover:bg-rose-100 text-xs font-semibold transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}
