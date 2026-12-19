import Link from 'next/link';

export default function TrainerCertificatePage() {
  return (
    <div className="space-y-3 p-6">
      <h1 className="text-xl font-bold text-[#2E3192]">Certificates</h1>
      <p className="text-sm text-slate-600">Ask HR or an administrator to issue or correct a student certificate.</p>
      <Link href="/trainer/results" className="inline-block text-sm font-semibold text-[#0071BC] underline">View assessment results</Link>
    </div>
  );
}
