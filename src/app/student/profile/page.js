'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, AlertCircle } from 'lucide-react';
import { apiRequest } from '../../../lib/api';

export default function StudentProfilePage() {
  const [profile, setProfile] = useState(null);
  const [alternatePhone, setAlternatePhone] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/student/profile');
      setProfile(res.profile);
      setAlternatePhone(res.profile?.alternatePhone || '');
      setStreet(res.profile?.address?.street || '');
      setCity(res.profile?.address?.city || '');
      setPincode(res.profile?.address?.pincode || '');
    } catch (err) {
      setError(err.message || 'Failed to load profile.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;
    setMsg('');
    setError('');
    setSaving(true);
    try {
      const res = await apiRequest('/student/profile', {
        method: 'PATCH',
        body: JSON.stringify({ alternatePhone, address: { street, city, pincode } }),
      });
      setMsg(res.message);
      setProfile(res.profile);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 sm:p-8 space-y-6 max-w-3xl">
      <h1 className="text-xl font-bold text-[#2E3192]">My OTR Information &amp; Profile</h1>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </span>
          <button
            type="button"
            disabled={loading}
            onClick={fetchProfile}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Retry
          </button>
        </div>
      )}

      {msg && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs">{msg}</div>}

      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4" aria-busy="true">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-4 border-b border-slate-100">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-5 rounded bg-slate-100 animate-pulse" />
            ))}
          </div>
          <div className="h-24 rounded bg-slate-100 animate-pulse" />
        </div>
      ) : (
        profile && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-4 border-b border-slate-100">
              <div><span className="text-slate-500">OTR Number:</span> <strong className="font-mono text-[#2E3192]">{profile.otrNumber}</strong></div>
              <div><span className="text-slate-500">OTR Status:</span> <strong>{profile.status}</strong></div>
              <div><span className="text-slate-500">Full Name:</span> <strong>{profile.fullName}</strong></div>
              <div>
                <span className="text-slate-500">Email:</span>{' '}
                <strong>{profile.email}</strong>{' '}
                <span
                  className={`ml-1 px-1.5 py-0.5 rounded text-[10px] font-bold ${
                    profile.emailVerified
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {profile.emailVerified ? 'Verified' : 'Pending'}
                </span>
              </div>
              <div>
                <span className="text-slate-500">Phone:</span>{' '}
                <strong>{profile.phone}</strong>{' '}
                <span
                  className={`ml-1 px-1.5 py-0.5 rounded text-[10px] font-bold ${
                    profile.mobileVerified
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {profile.mobileVerified ? 'Verified' : 'Pending'}
                </span>
              </div>
              <div><span className="text-slate-500">Training Track:</span> <strong>{profile.trainingTrack}</strong></div>
            </div>

            <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block font-bold mb-1">Alternate Phone</label>
                <input value={alternatePhone} maxLength={13} placeholder="10-digit mobile" onChange={(e) => setAlternatePhone(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200" />
              </div>
              <div>
                <label className="block font-bold mb-1">Street Address</label>
                <input value={street} placeholder="House / Street / Locality" onChange={(e) => setStreet(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200" />
              </div>
              <div>
                <label className="block font-bold mb-1">City</label>
                <input value={city} onChange={(e) => setCity(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200" />
              </div>
              <div>
                <label className="block font-bold mb-1">PIN Code</label>
                <input value={pincode} maxLength={6} onChange={(e) => setPincode(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200" />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="sm:col-span-2 bg-[#0071BC] text-white font-bold py-2.5 rounded-lg hover:bg-[#005a96] disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Updating...' : 'Update Address Details'}
              </button>
            </form>
          </div>
        )
      )}
    </div>
  );
}
