import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  HeartPulse,
  KeyRound,
  Lock,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { ApiError, apiRequest } from '../lib/api.ts';
import { getRoleLabel, SCHOOL_LOGO_URL } from '../lib/constants.ts';
import type { UserProfile, UserRole } from '../types/index.ts';
import { btnPrimaryCls, inputCls, StatusText } from './ui/DataPrimitives.tsx';

interface RoleAccountSummary {
  uid: string;
  username: string;
  email: string;
  displayName: string;
  role: UserRole;
  status: 'aktif' | 'nonaktif';
  claimed: boolean;
}

interface AuthSessionResponse {
  token: string;
  user: UserProfile;
}

export const LoginView: React.FC = () => {
  const { loginWithSession } = useAuth();
  const [tab, setTab] = useState<'login' | 'claim'>('login');

  const [accounts, setAccounts] = useState<RoleAccountSummary[]>([]);
  const [loadingAccounts, setLoadingAccounts] = useState(true);

  // Login state
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  // Claim (first-run activation) state
  const [claimIdentifier, setClaimIdentifier] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPass, setShowNewPass] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const fetchAccounts = useCallback(async () => {
    setLoadingAccounts(true);
    try {
      const res = await apiRequest<{ accounts: RoleAccountSummary[] }>('/api/auth/accounts');
      setAccounts(res.accounts || []);
    } catch {
      // Keep list empty if endpoint is temporarily unavailable
    } finally {
      setLoadingAccounts(false);
    }
  }, []);

  useEffect(() => {
    void fetchAccounts();
  }, [fetchAccounts]);

  const unclaimedAccounts = accounts.filter((a) => !a.claimed && a.status === 'aktif');

  const handleSelectAccount = (acc: RoleAccountSummary) => {
    setError('');
    setInfo('');
    if (!acc.claimed && acc.status === 'aktif') {
      setTab('claim');
      setClaimIdentifier(acc.username);
      setNewPassword('');
      setConfirmPassword('');
      setInfo(`Akun ${acc.username} belum memiliki kata sandi. Silakan buat kata sandi baru (minimal 8 karakter).`);
    } else {
      setTab('login');
      setIdentifier(acc.username);
      setPassword('');
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    if (!identifier.trim() || !password) {
      setError('Mohon masukkan username atau email beserta kata sandi Anda.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest<AuthSessionResponse>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier: identifier.trim(), password }),
      });
      await loginWithSession(res.token, res.user);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 409 && err.needsClaim) {
        setTab('claim');
        setClaimIdentifier(identifier.trim());
        setNewPassword('');
        setConfirmPassword('');
        setInfo(err.message);
      } else if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Tidak dapat terhubung ke server. Silakan coba beberapa saat lagi.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    if (!claimIdentifier.trim()) {
      setError('Pilih atau masukkan akun yang akan diaktifkan.');
      return;
    }
    if (newPassword.length < 8) {
      setError('Kata sandi baru minimal 8 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Konfirmasi kata sandi tidak cocok.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest<AuthSessionResponse>('/api/auth/claim', {
        method: 'POST',
        body: JSON.stringify({ identifier: claimIdentifier.trim(), password: newPassword }),
      });
      await loginWithSession(res.token, res.user);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Gagal mengaktifkan akun. Silakan coba kembali.');
      }
      void fetchAccounts();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-[#F5F7F6]">
      {/* Left Institutional Brand Panel */}
      <div className="hidden lg:flex lg:col-span-5 xl:col-span-6 relative bg-[#064E3B] text-white flex-col justify-between p-10 xl:p-12 overflow-hidden">
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, rgba(201,151,31,0.5) 0%, transparent 45%), radial-gradient(circle at 80% 80%, rgba(16,185,129,0.45) 0%, transparent 50%), linear-gradient(135deg, rgba(255,255,255,0.06) 25%, transparent 25%), linear-gradient(225deg, rgba(255,255,255,0.06) 25%, transparent 25%)',
            backgroundSize: '100% 100%, 100% 100%, 44px 44px, 44px 44px',
          }}
        />
        <div className="relative z-10 flex items-center gap-4">
          <div className="w-16 h-16 rounded-xl bg-white p-1.5 shrink-0 flex items-center justify-center">
            <img
              src={SCHOOL_LOGO_URL}
              alt="Logo SMK IT Lampung Qur'anic Bilingual School"
              className="w-full h-full object-contain"
              referrerPolicy="no-referrer"
            />
          </div>
          <div>
            <p className="text-xs font-medium tracking-wider text-[#F0C75E]">
              SISTEM INFORMASI MANAJEMEN ASRAMA
            </p>
            <h1 className="text-xl font-bold tracking-tight text-white mt-0.5">
              SMK IT LAMPUNG QUR'ANIC BILINGUAL SCHOOL
            </h1>
          </div>
        </div>

        <div className="relative z-10 max-w-xl my-auto py-8">
          <h2
            className="text-3xl xl:text-4xl font-bold leading-tight tracking-tight text-white"
            style={{ textWrap: 'balance' }}
          >
            Pengelolaan Asrama Pesantren yang Amanah, Terpadu, dan Transparan
          </h2>
          <p className="text-base text-emerald-100/90 mt-4 leading-relaxed">
            Satu platform terintegrasi untuk administrasi santri, kepengasuhan harian, capaian
            tahfidz Al-Qur'an, kedisiplinan, perizinan digital, keuangan, dan layanan kesehatan UKS.
          </p>

          <div className="grid sm:grid-cols-3 gap-4 mt-10 pt-8 border-t border-white/15">
            <div>
              <BookOpen className="w-5 h-5 text-[#F0C75E] mb-2" />
              <p className="text-sm font-semibold text-white">Tahfidz & Halaqah</p>
              <p className="text-xs text-emerald-100/75 mt-1">
                Pantau setoran, murojaah, tahsin, dan ujian juz.
              </p>
            </div>
            <div>
              <Building2 className="w-5 h-5 text-[#F0C75E] mb-2" />
              <p className="text-sm font-semibold text-white">Kepengasuhan & Izin</p>
              <p className="text-xs text-emerald-100/75 mt-1">
                Absensi 12 kegiatan harian dan alur izin digital.
              </p>
            </div>
            <div>
              <HeartPulse className="w-5 h-5 text-[#F0C75E] mb-2" />
              <p className="text-sm font-semibold text-white">Keuangan & Kesehatan</p>
              <p className="text-xs text-emerald-100/75 mt-1">
                Tagihan, buku kas, kuitansi PDF, dan rekam UKS.
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-emerald-100/70">
          <span>Bandar Lampung, Provinsi Lampung</span>
          <span>Kontrol Akses 10 Peran (RBAC)</span>
        </div>
      </div>

      {/* Right Authentication & Role Accounts Panel */}
      <div className="lg:col-span-7 xl:col-span-6 flex flex-col items-center justify-center p-5 sm:p-8 lg:p-10">
        <div className="w-full max-w-xl space-y-5">
          {/* Mobile Header */}
          <div className="lg:hidden flex flex-col items-center text-center mb-2">
            <div className="w-16 h-16 rounded-xl bg-white border border-[#E0E7E4] p-2 mb-2.5">
              <img
                src={SCHOOL_LOGO_URL}
                alt="Logo SMK IT LQBS"
                className="w-full h-full object-contain"
                referrerPolicy="no-referrer"
              />
            </div>
            <h1 className="text-base font-bold text-[#0B2A4A]">
              SMK IT LAMPUNG QUR'ANIC BILINGUAL SCHOOL
            </h1>
            <p className="text-xs text-[#046C4E] font-medium mt-0.5">SIM Asrama Pesantren</p>
          </div>

          {/* Auth Card */}
          <div className="bg-white border border-[#E0E7E4] rounded-2xl p-6 sm:p-7">
            <div className="mb-5">
              <h2 className="text-xl font-bold text-[#0B2A4A]">
                {tab === 'login' ? 'Masuk ke SIM Asrama' : 'Aktivasi Kata Sandi Akun Role'}
              </h2>
              <p className="text-sm text-[#52655F] mt-1">
                {tab === 'login'
                  ? 'Gunakan username atau email resmi beserta kata sandi sesuai peran Anda.'
                  : 'Tetapkan kata sandi pertama kali untuk akun peran yang belum diaktifkan.'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1 p-1 bg-[#F1F5F3] rounded-lg mb-5">
              <button
                type="button"
                onClick={() => {
                  setTab('login');
                  setError('');
                  setInfo('');
                }}
                className={`py-2 text-xs font-medium rounded-md transition-colors ${
                  tab === 'login'
                    ? 'bg-white text-[#0B2A4A] border border-[#E0E7E4]'
                    : 'text-[#52655F] hover:text-[#0B2A4A]'
                }`}
              >
                Masuk (Login)
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('claim');
                  setError('');
                  setInfo('');
                  if (!claimIdentifier && unclaimedAccounts.length > 0) {
                    setClaimIdentifier(unclaimedAccounts[0].username);
                  }
                }}
                className={`py-2 text-xs font-medium rounded-md transition-colors ${
                  tab === 'claim'
                    ? 'bg-white text-[#0B2A4A] border border-[#E0E7E4]'
                    : 'text-[#52655F] hover:text-[#0B2A4A]'
                }`}
              >
                Aktivasi Akun ({unclaimedAccounts.length})
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-800">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                <span>{error}</span>
              </div>
            )}

            {info && (
              <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 flex items-start gap-2.5 text-xs text-emerald-900">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#046C4E]" />
                <span>{info}</span>
              </div>
            )}

            {tab === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#334640] mb-1">
                    Username atau Email
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#647872] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="Contoh: superadmin atau superadmin@smkitlqbs.sch.id"
                      className={`${inputCls} pl-9`}
                      autoComplete="username"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#334640] mb-1">Kata Sandi</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#647872] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPass ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Masukkan kata sandi"
                      className={`${inputCls} pl-9 pr-10`}
                      autoComplete="current-password"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((s) => !s)}
                      aria-label="Tampilkan sandi"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#647872] hover:text-[#0B2A4A]"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <button type="submit" disabled={submitting} className={`${btnPrimaryCls} w-full py-2.5`}>
                  {submitting ? 'Memverifikasi...' : 'Masuk Sekarang'}
                </button>
                <p className="text-xs text-[#647872] text-center">
                  Lupa kata sandi? Hubungi Superadmin untuk reset sandi melalui menu Sistem & RBAC.
                </p>
              </form>
            ) : unclaimedAccounts.length === 0 ? (
              <div className="py-6 text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-[#046C4E] mx-auto" />
                <p className="text-sm font-semibold text-[#0B2A4A]">
                  Seluruh Akun Role Sudah Aktif
                </p>
                <p className="text-xs text-[#647872] max-w-sm mx-auto">
                  Semua akun yang tersedia telah memiliki kata sandi. Silakan masuk pada tab Login
                  atau kelola penambahan akun melalui Superadmin.
                </p>
              </div>
            ) : (
              <form onSubmit={handleClaim} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#334640] mb-1">
                    Pilih Akun Peran
                  </label>
                  <select
                    value={claimIdentifier}
                    onChange={(e) => setClaimIdentifier(e.target.value)}
                    className={inputCls}
                    required
                  >
                    <option value="">-- Pilih Akun yang Belum Diaktifkan --</option>
                    {unclaimedAccounts.map((acc) => (
                      <option key={acc.uid} value={acc.username}>
                        {getRoleLabel(acc.role)} — {acc.username} ({acc.email})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#334640] mb-1">
                      Kata Sandi Baru
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-[#647872] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type={showNewPass ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Minimal 8 karakter"
                        className={`${inputCls} pl-9 pr-9`}
                        autoComplete="new-password"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPass((s) => !s)}
                        aria-label="Tampilkan sandi baru"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#647872] hover:text-[#0B2A4A]"
                      >
                        {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#334640] mb-1">
                      Konfirmasi Kata Sandi
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#647872] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type={showNewPass ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Ulangi kata sandi"
                        className={`${inputCls} pl-9`}
                        autoComplete="new-password"
                        required
                      />
                    </div>
                  </div>
                </div>
                <button type="submit" disabled={submitting} className={`${btnPrimaryCls} w-full py-2.5`}>
                  {submitting ? 'Mengaktifkan...' : 'Simpan Sandi & Masuk'}
                </button>
                <p className="text-xs text-[#647872] leading-relaxed">
                  Demi keamanan, tidak ada kata sandi bawaan yang disimpan di sistem. Aktivasi awal
                  hanya berlaku satu kali untuk setiap akun.
                </p>
              </form>
            )}
          </div>

          {/* Clickable Directory of All 10 Role Accounts */}
          <div className="bg-white border border-[#E0E7E4] rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E0E7E4] flex items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold text-[#0B2A4A] uppercase tracking-wide">
                  Daftar Akun Role Tersedia ({accounts.length})
                </h3>
                <p className="text-[11px] text-[#647872] mt-0.5">
                  Klik salah satu baris untuk mengisi username ke formulir login atau aktivasi.
                </p>
              </div>
            </div>
            <div className="max-h-60 overflow-y-auto">
              {loadingAccounts ? (
                <div className="px-5 py-6 text-center text-xs text-[#647872]">
                  Memuat daftar akun...
                </div>
              ) : accounts.length === 0 ? (
                <div className="px-5 py-6 text-center text-xs text-[#647872]">
                  Daftar akun belum dapat dimuat.
                </div>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F5F8F7] text-[#334640] sticky top-0 border-b border-[#E0E7E4]">
                    <tr>
                      <th className="px-4 py-2 font-semibold">Peran</th>
                      <th className="px-4 py-2 font-semibold">Username</th>
                      <th className="px-4 py-2 font-semibold hidden sm:table-cell">Email</th>
                      <th className="px-4 py-2 font-semibold text-right">Status Sandi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF2F0]">
                    {accounts.map((acc) => (
                      <tr
                        key={acc.uid}
                        onClick={() => handleSelectAccount(acc)}
                        className="hover:bg-[#F3F8F6] cursor-pointer transition-colors"
                      >
                        <td className="px-4 py-2 font-medium text-[#0B2A4A] whitespace-nowrap">
                          {getRoleLabel(acc.role)}
                        </td>
                        <td className="px-4 py-2 font-mono text-[#046C4E] whitespace-nowrap">
                          {acc.username}
                        </td>
                        <td className="px-4 py-2 font-mono text-[#647872] hidden sm:table-cell truncate max-w-[180px]">
                          {acc.email}
                        </td>
                        <td className="px-4 py-2 text-right whitespace-nowrap">
                          {acc.status === 'nonaktif' ? (
                            <StatusText label="Nonaktif" tone="danger" />
                          ) : acc.claimed ? (
                            <StatusText label="Aktif" tone="success" />
                          ) : (
                            <StatusText label="Perlu Aktivasi" tone="warning" />
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          <p className="text-xs text-center text-[#647872]">
            SMK IT Lampung Qur'anic Bilingual School · Dilindungi Enkripsi Scrypt & RBAC
          </p>
        </div>
      </div>
    </div>
  );
};
