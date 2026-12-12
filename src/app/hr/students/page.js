'use client';

import React, { useState } from 'react';
import { UserPlus } from 'lucide-react';
import { apiRequest } from '../../../lib/api';

export default function HRStudentEnrollmentPage() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    fatherName: '',
    college: '',
    passingYear: '',
    qualification: '',
    program: '',
    trainingMode: 'CLASSROOM',
    feeType: 'REGISTRATION',
    paymentMode: 'UPI',
    paymentAmount: '',
    transactionId: '',
    paymentScreenshot: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMsg('');
    if (!form.paymentAmount || Number(form.paymentAmount) <= 0) {
      setError('Please enter a valid Fee Amount Paid (> 0).');
      return;
    }
    if (!form.transactionId?.trim() && !form.paymentScreenshot) {
      setError('Please provide either a Transaction ID or upload a Payment Screenshot.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest('/admin/students/enroll', {
        method: 'POST',
        body: JSON.stringify({ ...form, roleName: 'STUDENT' }),
      });
      setMsg(res.message || 'Student enrolled successfully!');
      setForm({
        name: '',
        email: '',
        phone: '',
        password: '',
        fatherName: '',
        college: '',
        passingYear: '',
        qualification: '',
        program: '',
        trainingMode: 'CLASSROOM',
        feeType: 'REGISTRATION',
        paymentMode: 'UPI',
        paymentAmount: '',
        transactionId: '',
        paymentScreenshot: '',
      });
    } catch (err) {
      setError(err.message || 'Failed to enroll student.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#2E3192]">Direct Student Enrollment & Fee Receipt</h1>
        <p className="text-xs text-slate-500">
          Enroll students directly with auto-generated OTR ID (default password = mobile number) and record offline fee payment.
        </p>
      </div>

      {error && <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">{error}</div>}
      {msg && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs">{msg}</div>}

      <form onSubmit={handleSubmit} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Full Legal Name *</label>
            <input required placeholder="Enter full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2.5 rounded-lg border border-slate-200" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Email Address *</label>
            <input required type="email" placeholder="student@example.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2.5 rounded-lg border border-slate-200" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Mobile Number (Default Password) *</label>
            <input required placeholder="10-digit mobile" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2.5 rounded-lg border border-slate-200" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Father&apos;s Name</label>
            <input placeholder="Enter father's name" value={form.fatherName} onChange={(e) => setForm({ ...form, fatherName: e.target.value })} className="w-full px-3 py-2.5 rounded-lg border border-slate-200" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">College / University *</label>
            <input required placeholder="Enter college name" value={form.college} onChange={(e) => setForm({ ...form, college: e.target.value })} className="w-full px-3 py-2.5 rounded-lg border border-slate-200" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Passing / Academic Year</label>
            <input placeholder="e.g. 2026" value={form.passingYear} onChange={(e) => setForm({ ...form, passingYear: e.target.value })} className="w-full px-3 py-2.5 rounded-lg border border-slate-200" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Qualification / Course</label>
            <input placeholder="e.g. B.Tech CS" value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} className="w-full px-3 py-2.5 rounded-lg border border-slate-200" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Training Stream</label>
            <select value={form.program} onChange={(e) => setForm({ ...form, program: e.target.value })} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-white">
              <option value="">-- Select Training Stream --</option>
              <option value="MERN Full Stack Web Development">MERN Full Stack Web Development</option>
              <option value="Java Full Stack & Spring Boot">Java Full Stack & Spring Boot</option>
              <option value="Python, Django & Machine Learning">Python, Django & Machine Learning</option>
              <option value="ASP.NET Core & Enterprise C#">ASP.NET Core & Enterprise C#</option>
              <option value="PHP & Laravel Development">PHP & Laravel Development</option>
              <option value="Data Analytics (SQL, Power BI, Python)">Data Analytics (SQL, Power BI, Python)</option>
              <option value="Digital Marketing & SEO">Digital Marketing & SEO</option>
            </select>
          </div>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3">
          <p className="text-xs font-bold text-emerald-900">Offline / Direct Fee Payment Details (Mandatory)</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Fee Type *</label>
              <select value={form.feeType} onChange={(e) => setForm({ ...form, feeType: e.target.value })} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-white font-semibold">
                <option value="REGISTRATION">Registration Fee (Green PAID)</option>
                <option value="INSTALLMENT">Installment (Green PAID)</option>
                <option value="FULL_COURSE">Full Course Fee (Blue FULL PAID)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Payment Mode *</label>
              <select value={form.paymentMode} onChange={(e) => setForm({ ...form, paymentMode: e.target.value })} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-white">
                <option value="UPI">UPI (GPay / PhonePe / Paytm)</option>
                <option value="CASH">Cash</option>
                <option value="BANK_TRANSFER">Bank Transfer (NEFT/IMPS)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Amount Paid (₹) *</label>
              <input type="number" min={1} required placeholder="e.g. 5000" value={form.paymentAmount} onChange={(e) => setForm({ ...form, paymentAmount: e.target.value })} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-white" />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Transaction ID / Receipt No.</label>
              <input type="text" placeholder="Optional if screenshot uploaded" value={form.transactionId} onChange={(e) => setForm({ ...form, transactionId: e.target.value })} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-white" />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Payment Screenshot</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => setForm((prev) => ({ ...prev, paymentScreenshot: String(reader.result || '') }));
                  reader.readAsDataURL(file);
                }}
                className="w-full px-2 py-2 rounded-lg border border-slate-200 bg-white text-[11px]"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#2E3192] hover:bg-[#0071BC] text-white font-bold cursor-pointer disabled:opacity-50"
        >
          <UserPlus className="w-4 h-4" />
          {submitting ? 'Enrolling...' : 'Enroll Student & Save Payment'}
        </button>
      </form>
    </div>
  );
}
