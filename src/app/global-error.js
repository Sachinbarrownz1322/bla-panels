'use client';

import { useEffect } from 'react';
import './globals.css';

export default function GlobalError({ error, reset }) {
  useEffect(() => {
    console.error('Portal root rendering failed', { digest: error?.digest || 'unavailable' });
  }, [error]);

  return (
    <html lang="en">
      <body className="bg-[#E9EFF8] text-slate-900 antialiased">
        <main className="min-h-screen flex items-center justify-center p-6">
          <section className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm" role="alert">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0071BC]">BLA Portal</p>
            <h1 className="mt-3 text-2xl font-bold text-[#2E3192]">Something went wrong</h1>
            <p className="mt-2 text-sm text-slate-600">Something went wrong. Please try again.</p>
            <button type="button" onClick={reset} className="mt-6 rounded-xl bg-[#0071BC] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#005a96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071BC] focus-visible:ring-offset-2">Try again</button>
          </section>
        </main>
      </body>
    </html>
  );
}
