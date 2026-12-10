'use client';

import React from 'react';

const STATUS_STYLES = {
  PUBLISHED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  VERIFIED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  APPROVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PAID: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  COMPLETED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  RESOLVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  ISSUED: 'bg-emerald-50 text-emerald-700 border-emerald-200',

  DRAFT: 'bg-amber-50 text-amber-700 border-amber-200',
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  SUBMITTED: 'bg-sky-50 text-sky-700 border-sky-200',
  PARTIAL: 'bg-amber-50 text-amber-700 border-amber-200',
  IN_PROGRESS: 'bg-sky-50 text-sky-700 border-sky-200',
  ONGOING: 'bg-sky-50 text-sky-700 border-sky-200',
  CORRECTION_REQUIRED: 'bg-orange-50 text-orange-700 border-orange-200',

  ARCHIVED: 'bg-slate-100 text-slate-600 border-slate-200',
  INACTIVE: 'bg-slate-100 text-slate-600 border-slate-200',
  DISABLED: 'bg-slate-100 text-slate-600 border-slate-200',

  REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
  CANCELLED: 'bg-rose-50 text-rose-700 border-rose-200',
  REVOKED: 'bg-rose-50 text-rose-700 border-rose-200',
  FAILED: 'bg-rose-50 text-rose-700 border-rose-200',
  OVERDUE: 'bg-rose-50 text-rose-700 border-rose-200',
};

const LABEL_MAP = {
  CORRECTION_REQUIRED: 'Correction Required',
  IN_PROGRESS: 'In Progress',
  PENDING_SECOND_APPROVAL: 'Pending Second Approval',
  TRAINING_COMPLETION: 'Training Completion',
  ONE_TIME: 'One-Time',
  BANK_TRANSFER: 'Bank Transfer',
  SHIFTED_BATCH: 'Shifted Batch',
};

export default function StatusBadge({ status, label }) {
  const key = String(status || '').toUpperCase().trim();
  const style = STATUS_STYLES[key] || 'bg-slate-100 text-slate-700 border-slate-200';
  const display =
    label ||
    LABEL_MAP[key] ||
    (key ? key.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) : 'Unknown');

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${style}`}>
      {display}
    </span>
  );
}
