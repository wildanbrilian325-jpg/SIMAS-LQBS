import React, { useState } from 'react';
import { Save, KeyRound, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { ApiError, apiRequest, setAuthToken } from '../../lib/api.ts';
import { getRoleLabel } from '../../lib/constants.ts';
import type { UserProfile } from '../../types/index.ts';
import { btnDangerCls, btnPrimaryCls, Field, inputCls, PageHeader } from '../ui/DataPrimitives.tsx';

export const AccountSettingsModule: React.FC = () => {
  const { profile, effectiveRole, refreshProfile, logout, notify } = useAuth();
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [username, setUsername] = useState(profile?.username || '');
  const [saving, setSaving] = useState(false);

  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [changingPass, setChangingPass] = useState(false);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.uid) return;
    setSaving(true);
    try {
      await apiRequest<{ user: UserProfile }>('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          displayName: displayName.trim(),
          phone: phone.trim(),
          username: username.trim(),
        }),
      });
      await refreshProfile();
      notify('Profil akun berhasil diperbarui.', 'success');
    } catch (err: unknown) {
      notify(err instanceof ApiError ? err.message : 'Gagal memperbarui profil akun.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (profile?.hasPassword && !currentPass) {
      notify('Masukkan kata sandi saat ini terlebih dahulu.', 'error');
      return;
    }
    if (newPass.length < 8) {
      notify('Kata sandi baru minimal 8 karakter.', 'error');
      return;
    }
    if (newPass !== confirmPass) {
      notify('Konfirmasi kata sandi tidak cocok.', 'error');
      return;
    }
    setChangingPass(true);
    try {
      const res = await apiRequest<{ ok: boolean; token: string }>('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({
          currentPassword: currentPass || undefined,
          newPassword: newPass,
        }),
      });
      if (res.token) setAuthToken(res.token);
      await refreshProfile();
      setCurrentPass('');
      setNewPass('');
      setConfirmPass('');
      notify('Kata sandi berhasil diperbarui.', 'success');
    } catch (err: unknown) {
      notify(err instanceof ApiError ? err.message : 'Gagal memperbarui kata sandi.', 'error');
    } finally {
      setChangingPass(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title="Pengaturan Akun"
        subtitle={`Peran aktif: ${getRoleLabel(effectiveRole)} · ${profile?.email || ''}`}
        actions={
          <button type="button" onClick={logout} className={btnDangerCls}>
            <LogOut className="w-4 h-4" /> Keluar (Logout)
          </button>
        }
      />

      <form
        onSubmit={handleUpdateProfile}
        className="bg-white border border-[#E0E7E4] rounded-xl p-6 space-y-4"
      >
        <h2 className="text-sm font-bold text-[#0B2A4A]">Informasi Profil</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Nama Lengkap" required>
            <input
              className={inputCls}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
            />
          </Field>
          <Field label="Username" required>
            <input
              className={inputCls}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              minLength={3}
              required
            />
          </Field>
          <Field label="Email">
            <input className={`${inputCls} bg-[#F5F8F7]`} value={profile?.email || ''} disabled />
          </Field>
          <Field label="No. HP / WhatsApp">
            <input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} />
          </Field>
        </div>
        <div className="flex justify-end">
          <button type="submit" disabled={saving} className={btnPrimaryCls}>
            <Save className="w-4 h-4" /> {saving ? 'Menyimpan...' : 'Simpan Profil'}
          </button>
        </div>
      </form>

      <form
        onSubmit={handleChangePassword}
        className="bg-white border border-[#E0E7E4] rounded-xl p-6 space-y-4"
      >
        <h2 className="text-sm font-bold text-[#0B2A4A] flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-[#046C4E]" /> Ganti Kata Sandi
        </h2>
        <p className="text-xs text-[#647872]">
          Perubahan kata sandi langsung memperbarui sesi aktif Anda dan menonaktifkan sesi lama.
        </p>
        <div className="grid sm:grid-cols-3 gap-4">
          <Field label="Kata Sandi Saat Ini" required={Boolean(profile?.hasPassword)}>
            <input
              type="password"
              className={inputCls}
              value={currentPass}
              onChange={(e) => setCurrentPass(e.target.value)}
              placeholder="Kata sandi saat ini"
              autoComplete="current-password"
            />
          </Field>
          <Field label="Kata Sandi Baru" required>
            <input
              type="password"
              className={inputCls}
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder="Minimal 8 karakter"
              autoComplete="new-password"
              required
            />
          </Field>
          <Field label="Ulangi Kata Sandi Baru" required>
            <input
              type="password"
              className={inputCls}
              value={confirmPass}
              onChange={(e) => setConfirmPass(e.target.value)}
              placeholder="Konfirmasi kata sandi"
              autoComplete="new-password"
              required
            />
          </Field>
        </div>
        <div className="flex justify-end">
          <button type="submit" disabled={changingPass} className={btnPrimaryCls}>
            {changingPass ? 'Memproses...' : 'Perbarui Kata Sandi'}
          </button>
        </div>
      </form>
    </div>
  );
};
