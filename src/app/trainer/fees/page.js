'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';

export default function TrainerFeesRestrictedPage() {
  return (
    <div className="max-w-lg mx-auto my-16 bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-sm space-y-4">
      <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
        <ShieldAlert className="w-6 h-6" />
      </div>
      <h1 className="text-lg font-bold text-[#2E3192]">Access Restricted</h1>
      <p className="text-sm text-slate-600">
        Fees &amp; Payment operations are managed exclusively by Admin and HR.
      </p>
      <Link
        href="/trainer"
        className="inline-block rounded-xl bg-[#2E3192] hover:bg-[#0071BC] text-white text-xs font-bold px-5 py-2.5 transition"
      >
        Back to Trainer Dashboard
      </Link>
    </div>
  );
}
