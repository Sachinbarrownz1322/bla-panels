'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BadgeCheck,
  Camera,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  RefreshCw,
  Save,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { apiRequest, resolveCmsMediaUrl } from '../../lib/api';

const inputClass = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-[#0071BC] focus:ring-2 focus:ring-[#0071BC]/10';

function getInitials(name = '') {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'U';
}

function dateLabel(value) {
  if (!value) return 'Not available';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Not available' : date.toLocaleDateString();
}

function LockedValue({ label, value, verified }) {
  return (
    <div className="min-w-0 rounded-xl bg-slate-50 px-3.5 py-3">
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</span>
        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500">
          <LockKeyhole className="h-3 w-3" />
          {verified ? 'Verified' : 'Read only'}
        </span>
      </div>
      <p className="break-words text-sm font-semibold text-slate-800">{value || 'Not provided'}</p>
    </div>
  );
}

function PasswordInput({ label, value, onChange, visible, onToggle, autoComplete }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-semibold text-slate-700">{label}</span>
      <span className="relative block">
        <input
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
          required
          minLength={label === 'Current password' ? undefined : 8}
          maxLength={128}
          className={`${inputClass} pr-11`}
        />
        <button
          type="button"
          onClick={onToggle}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          className="absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center text-slate-400 hover:text-[#2E3192]"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </span>
    </label>
  );
}

export default function AccountSettings() {
  const fileInput = useRef(null);
  const [profile, setProfile] = useState(null);
  const [draft, setDraft] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [photoLoadFailed, setPhotoLoadFailed] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [visiblePasswords, setVisiblePasswords] = useState({});
  const [changingPassword, setChangingPassword] = useState(false);

  const isStudent = profile?.roleName === 'STUDENT';

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await apiRequest('/account/profile');
      setProfile(response.profile);
      setDraft({
        name: response.profile.name || '',
        phone: response.profile.phone || '',
        alternatePhone: response.profile.personal?.alternatePhone || '',
        street: response.profile.personal?.address?.street || '',
        city: response.profile.personal?.address?.city || '',
        district: response.profile.personal?.address?.district || '',
        state: response.profile.personal?.address?.state || '',
        pincode: response.profile.personal?.address?.pincode || '',
        percentageOrCgpa: response.profile.personal?.percentageOrCgpa || '',
      });
    } catch (requestError) {
      setError(requestError.message || 'Unable to load account settings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    if (!selectedPhoto) {
      setPhotoPreview('');
      return undefined;
    }
    const objectUrl = URL.createObjectURL(selectedPhoto);
    setPhotoPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [selectedPhoto]);

  const imageUrl = photoPreview || resolveCmsMediaUrl(profile?.profilePhotoUrl);
  const photoNeedsCredentials = imageUrl.includes('/uploads/profile-photos/');
  useEffect(() => {
    setPhotoLoadFailed(false);
  }, [imageUrl]);

  const passwordStrength = useMemo(() => {
    if (!newPassword) return 0;
    let score = newPassword.length >= 8 ? 1 : 0;
    if (/[A-Z]/.test(newPassword) && /[a-z]/.test(newPassword)) score += 1;
    if (/\d/.test(newPassword) || /[^A-Za-z0-9]/.test(newPassword)) score += 1;
    return score;
  }, [newPassword]);

  const handleProfileSave = async (event) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setMessage('');
    setError('');
    const body = isStudent
      ? {
          alternatePhone: draft.alternatePhone,
          address: {
            street: draft.street,
            city: draft.city,
            district: draft.district,
            state: draft.state,
            pincode: draft.pincode,
          },
          education: { percentageOrCgpa: draft.percentageOrCgpa },
        }
      : { name: draft.name, phone: draft.phone };

    try {
      const response = await apiRequest('/account/profile', {
        method: 'PATCH',
        body: JSON.stringify(body),
      });
      setProfile(response.profile);
      window.dispatchEvent(new CustomEvent('bla:account-profile-updated', {
        detail: { name: response.profile.name, profilePhotoUrl: response.profile.profilePhotoUrl },
      }));
      setMessage(response.message || 'Profile changes saved.');
    } catch (requestError) {
      setError(requestError.message || 'Unable to save profile changes.');
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoUpload = async (event) => {
    event.preventDefault();
    if (!selectedPhoto || uploading) return;
    setUploading(true);
    setMessage('');
    setError('');
    try {
      const formData = new FormData();
      formData.append('photo', selectedPhoto);
      const response = await apiRequest('/account/profile/photo', {
        method: 'POST',
        body: formData,
      });
      await loadProfile();
      window.dispatchEvent(new CustomEvent('bla:account-profile-updated', {
        detail: { profilePhotoUrl: response.profilePhotoUrl },
      }));
      setSelectedPhoto(null);
      setMessage(response.message || 'Profile photo updated.');
    } catch (requestError) {
      setSelectedPhoto(null);
      setError(requestError.message || 'Unable to upload profile photo.');
    } finally {
      setUploading(false);
    }
  };

  const handlePasswordChange = async (event) => {
    event.preventDefault();
    if (changingPassword) return;
    setPasswordMessage('');
    setPasswordError('');
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }
    setChangingPassword(true);
    try {
      const response = await apiRequest('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      if (response?.token && typeof window !== 'undefined') {
        localStorage.setItem('bla_auth_token', response.token);
      }
      setPasswordMessage(response.message || 'Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (requestError) {
      setPasswordError(requestError.message || 'Unable to update password.');
    } finally {
      setChangingPassword(false);
    }
  };

  const togglePassword = (field) => {
    setVisiblePasswords((current) => ({ ...current, [field]: !current[field] }));
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-5 p-5 sm:p-8" aria-busy="true">
        <div className="h-7 w-48 animate-pulse rounded-lg bg-slate-200" />
        <div className="h-40 animate-pulse rounded-2xl bg-white shadow-sm" />
        <div className="h-64 animate-pulse rounded-2xl bg-white shadow-sm" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-3xl p-5 sm:p-8">
        <div role="alert" className="flex items-start gap-3 rounded-2xl border border-rose-100 bg-white p-5 text-sm text-rose-700 shadow-sm">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <div className="flex-1">{error || 'Account profile is unavailable.'}</div>
          <button onClick={loadProfile} className="inline-flex items-center gap-1.5 font-semibold text-[#0071BC]">
            <RefreshCw className="h-4 w-4" /> Retry
          </button>
        </div>
      </div>
    );
  }

  const strengthLabel = ['Add at least 8 characters', 'Fair', 'Good', 'Strong'][passwordStrength];
  const strengthColor = ['bg-slate-200', 'bg-amber-400', 'bg-[#0071BC]', 'bg-emerald-500'][passwordStrength];

  return (
    <div className="mx-auto max-w-5xl space-y-5 p-5 sm:p-8">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0071BC]">Account</p>
        <h1 className="mt-1 text-2xl font-bold text-[#2E3192]">Profile &amp; Settings</h1>
        <p className="mt-1 text-sm text-slate-500">Manage your personal information, profile photo, and account security.</p>
      </header>

      {(error || message) && (
        <div
          role={error ? 'alert' : 'status'}
          className={`flex items-start gap-2 rounded-xl px-4 py-3 text-sm ${error ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'}`}
        >
          {error ? <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> : <Check className="mt-0.5 h-4 w-4 shrink-0" />}
          <span>{error || message}</span>
        </div>
      )}

      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="relative h-24 w-24 shrink-0 self-start">
            {imageUrl && !photoLoadFailed ? (
              <img
                src={imageUrl}
                crossOrigin={photoNeedsCredentials ? 'use-credentials' : undefined}
                alt={`${profile.name} profile`}
                onError={() => setPhotoLoadFailed(true)}
                className="h-24 w-24 rounded-full border-4 border-white object-cover shadow-md"
              />
            ) : (
              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[#2E3192] text-2xl font-bold text-white shadow-md">
                {getInitials(profile.name)}
              </div>
            )}
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              aria-label="Choose profile photo"
              className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#0071BC] text-white shadow-sm transition hover:bg-[#005a96]"
            >
              <Camera className="h-4 w-4" />
            </button>
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0] || null;
                if (file && !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
                  setError('Choose a JPEG, PNG, or WebP image.');
                  setSelectedPhoto(null);
                } else if (file && file.size > 3 * 1024 * 1024) {
                  setError('Profile images must be 3 MB or smaller.');
                  setSelectedPhoto(null);
                } else {
                  setError('');
                  setSelectedPhoto(file);
                }
                event.target.value = '';
              }}
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900">{profile.name}</h2>
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${profile.accountStatus === 'Active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                {profile.accountStatus}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-600">{profile.roleDisplayName}</p>
            <p className="mt-0.5 break-all text-sm text-slate-500">{profile.email}</p>
            {selectedPhoto && (
              <form onSubmit={handlePhotoUpload} className="mt-3 flex flex-wrap items-center gap-2">
                <span className="max-w-52 truncate text-xs text-slate-500">{selectedPhoto.name}</span>
                <button type="submit" disabled={uploading} className="inline-flex items-center gap-2 rounded-lg bg-[#0071BC] px-3 py-2 text-xs font-semibold text-white hover:bg-[#005a96] disabled:opacity-60">
                  <Camera className="h-3.5 w-3.5" /> {uploading ? 'Uploading…' : 'Save photo'}
                </button>
                <button type="button" onClick={() => setSelectedPhoto(null)} className="rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100">
                  Cancel
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-[#0071BC]"><UserRound className="h-5 w-5" /></span>
          <div>
            <h2 className="font-bold text-slate-900">Personal information</h2>
            <p className="text-xs text-slate-500">Only the permitted fields for your role can be changed.</p>
          </div>
        </div>
        <form onSubmit={handleProfileSave} className="space-y-5">
          {isStudent ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700">Alternate phone</span>
                  <input value={draft.alternatePhone || ''} onChange={(event) => setDraft({ ...draft, alternatePhone: event.target.value })} className={inputClass} inputMode="tel" />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700">Street address</span>
                  <input value={draft.street || ''} onChange={(event) => setDraft({ ...draft, street: event.target.value })} className={inputClass} maxLength={200} />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700">City</span>
                  <input required value={draft.city || ''} onChange={(event) => setDraft({ ...draft, city: event.target.value })} className={inputClass} maxLength={100} />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700">District</span>
                  <input required value={draft.district || ''} onChange={(event) => setDraft({ ...draft, district: event.target.value })} className={inputClass} maxLength={100} />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700">State</span>
                  <input required value={draft.state || ''} onChange={(event) => setDraft({ ...draft, state: event.target.value })} className={inputClass} maxLength={100} />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700">PIN code</span>
                  <input required value={draft.pincode || ''} onChange={(event) => setDraft({ ...draft, pincode: event.target.value.replace(/\D/g, '').slice(0, 6) })} className={inputClass} inputMode="numeric" maxLength={6} />
                </label>
                <label className="block space-y-1.5 sm:col-span-2">
                  <span className="text-xs font-semibold text-slate-700">Education percentage / CGPA</span>
                  <input value={draft.percentageOrCgpa || ''} onChange={(event) => setDraft({ ...draft, percentageOrCgpa: event.target.value })} className={inputClass} maxLength={30} />
                </label>
              </div>
            </>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700">Full name</span>
                <input required value={draft.name || ''} onChange={(event) => setDraft({ ...draft, name: event.target.value })} className={inputClass} maxLength={100} />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700">Phone number</span>
                <input required value={draft.phone || ''} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} className={inputClass} inputMode="tel" />
                {!profile.phoneVerified && <span className="block text-[11px] text-amber-700">A changed phone number will need verification.</span>}
              </label>
            </div>
          )}
          <button type="submit" disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0071BC] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#005a96] disabled:cursor-not-allowed disabled:opacity-60">
            <Save className="h-4 w-4" /> {saving ? 'Saving…' : 'Save changes'}
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-[#2E3192]"><ShieldCheck className="h-5 w-5" /></span>
          <div>
            <h2 className="font-bold text-slate-900">Account information</h2>
            <p className="text-xs text-slate-500">Verified identifiers and access details are read-only.</p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LockedValue label="Registered email" value={profile.email} verified={profile.emailVerified} />
          <LockedValue label="Role" value={profile.roleDisplayName} />
          <LockedValue label="Account phone" value={profile.phone} verified={profile.phoneVerified} />
          <LockedValue label="Account created" value={dateLabel(profile.createdAt)} />
          {profile.accessEmail && <LockedValue label="Super Admin access email" value={profile.accessEmail} verified={profile.accessEmailVerified} />}
          {profile.employeeId && <LockedValue label="Employee ID" value={profile.employeeId} />}
          {profile.department && <LockedValue label="Department" value={profile.department} />}
          {profile.otr && (
            <>
              <LockedValue label="OTR number" value={profile.otr.number} verified={profile.otr.status === 'VERIFIED'} />
              <LockedValue label="OTR name" value={profile.otr.fullName} verified />
              <LockedValue label="OTR registered email" value={profile.otr.email} verified={profile.otr.emailVerified} />
              <LockedValue label="OTR registered phone" value={profile.otr.phone} verified={profile.otr.mobileVerified} />
              <LockedValue label="OTR status" value={profile.otr.status} />
              <LockedValue label="Training track" value={profile.otr.trainingTrack} />
            </>
          )}
        </div>
        {profile.permissions?.length > 0 && (
          <div className="mt-4 rounded-xl border border-slate-100 p-3.5">
            <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <LockKeyhole className="h-3 w-3" /> Role permissions · read only
            </p>
            <div className="flex flex-wrap gap-1.5">
              {profile.permissions.map((permission) => (
                <span key={permission} className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-medium text-slate-600">{permission}</span>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-[#0071BC]"><KeyRound className="h-5 w-5" /></span>
          <div>
            <h2 className="font-bold text-slate-900">Change password</h2>
            <p className="text-xs text-slate-500">Confirm your current password. Other active sessions expire after a successful change.</p>
          </div>
        </div>
        {(passwordError || passwordMessage) && (
          <div role={passwordError ? 'alert' : 'status'} className={`mb-4 rounded-xl px-4 py-3 text-sm ${passwordError ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'}`}>
            {passwordError || passwordMessage}
          </div>
        )}
        <form onSubmit={handlePasswordChange} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <PasswordInput
              label="Current password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={setCurrentPassword}
              visible={Boolean(visiblePasswords.current)}
              onToggle={() => togglePassword('current')}
            />
            <PasswordInput
              label="New password"
              autoComplete="new-password"
              value={newPassword}
              onChange={setNewPassword}
              visible={Boolean(visiblePasswords.new)}
              onToggle={() => togglePassword('new')}
            />
            <PasswordInput
              label="Confirm new password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={setConfirmPassword}
              visible={Boolean(visiblePasswords.confirm)}
              onToggle={() => togglePassword('confirm')}
            />
          </div>
          <div aria-live="polite">
            <div className="mb-1.5 flex items-center justify-between text-[11px]">
              <span className="text-slate-500">Password strength</span>
              <span className="font-semibold text-slate-600">{strengthLabel}</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {[1, 2, 3].map((step) => (
                <span key={step} className={`h-1.5 rounded-full ${passwordStrength >= step ? strengthColor : 'bg-slate-100'}`} />
              ))}
            </div>
            {confirmPassword && newPassword !== confirmPassword && (
              <p className="mt-1.5 text-xs text-rose-600">Passwords do not match.</p>
            )}
          </div>
          <button type="submit" disabled={changingPassword} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2E3192] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#25277a] disabled:cursor-not-allowed disabled:opacity-60">
            <BadgeCheck className="h-4 w-4" /> {changingPassword ? 'Updating…' : 'Update password'}
          </button>
        </form>
      </section>
    </div>
  );
}
