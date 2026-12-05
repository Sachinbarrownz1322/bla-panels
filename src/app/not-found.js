import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="min-h-screen bg-[#E9EFF8] flex items-center justify-center p-6">
      <section className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <p className="text-xs font-bold uppercase tracking-wider text-[#0071BC]">404</p>
        <h1 className="mt-3 text-2xl font-bold text-[#2E3192]">Page not found</h1>
        <p className="mt-2 text-sm text-slate-600">The page you’re looking for could not be found.</p>
        <Link href="/" className="mt-6 inline-flex rounded-xl bg-[#0071BC] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#005a96]">Return to portal home</Link>
      </section>
    </main>
  );
}
