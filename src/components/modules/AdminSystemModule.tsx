import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  Save,
  Database,
  Download,
  Upload,
  Shield,
  Activity,
  Settings2,
  Users,
  Plus,
  KeyRound,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { ApiError, apiRequest } from '../../lib/api.ts';
import { createDocument, listCollection, logActivity } from '../../lib/db.ts';
import { seedDemoDatabase } from '../../lib/seedData.ts';
import { getRoleLabel, ROLE_LIST } from '../../lib/constants.ts';
import type { ActivityLog, Pengaturan, Santri, UserProfile, UserRole } from '../../types/index.ts';
import {
  btnDangerCls,
  btnGoldCls,
  btnPrimaryCls,
  btnSecondaryCls,
  Field,
  inputCls,
  LoadingRows,
  Modal,
  PageHeader,
  StatusText,
} from '../ui/DataPrimitives.tsx';

const EMPTY_NEW_USER = {
  username: '',
  email: '',
  displayName: '',
  role: 'musyrif' as UserRole,
  password: '',
  phone: '',
  linkedSantriId: '',
};

export const AdminSystemModule: React.FC = () => {
  const { profile, settings, refreshSettings, notify } = useAuth();
  const [tab, setTab] = useState<'users' | 'rbac' | 'logs' | 'lembaga' | 'backup'>('users');
  const [loading, setLoading] = useState(true);

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [santri, setSantri] = useState<Santri[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [cfg, setCfg] = useState<Pengaturan>(settings);
  const [seeding, setSeeding] = useState(false);
  const restoreRef = useRef<HTMLInputElement | null>(null);

  // Create user modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newUser, setNewUser] = useState(EMPTY_NEW_USER);
  const [creating, setCreating] = useState(false);

  // Reset password modal
  const [resetTarget, setResetTarget] = useState<UserProfile | null>(null);
  const [resetPass, setResetPass] = useState('');
  const [resetPassConfirm, setResetPassConfirm] = useState('');
  const [resetting, setResetting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [uRes, s, l] = await Promise.all([
        apiRequest<{ items: UserProfile[] }>('/api/admin/users'),
        listCollection<Santri>('santri', [], 200),
        listCollection<ActivityLog>('activity_logs', [], 100),
      ]);
      setUsers(uRes.items || []);
      setSantri(s);
      setLogs(l.sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || '')));
    } catch {
      notify('Gagal memuat data administrasi sistem.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    setCfg(settings);
    void loadData();
  }, [loadData, settings]);

  const handleUpdateUserRole = async (u: UserProfile, role: UserRole) => {
    if (!u.uid) return;
    try {
      await apiRequest(`/api/admin/users/${u.uid}`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      });
      await logActivity(
        profile?.displayName || '',
        'superadmin',
        'UPDATE_ROLE',
        'RBAC',
        `Mengubah peran ${u.email} menjadi ${role}`,
      );
      notify(`Peran ${u.displayName} diubah menjadi ${getRoleLabel(role)}.`, 'success');
      await loadData();
    } catch (err: unknown) {
      notify(err instanceof ApiError ? err.message : 'Gagal mengubah peran pengguna.', 'error');
    }
  };

  const handleToggleUserStatus = async (u: UserProfile) => {
    if (!u.uid) return;
    const next = u.status === 'aktif' ? 'nonaktif' : 'aktif';
    try {
      await apiRequest(`/api/admin/users/${u.uid}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: next }),
      });
      await logActivity(
        profile?.displayName || '',
        'superadmin',
        'UPDATE_STATUS',
        'RBAC',
        `Mengubah status akun ${u.username} menjadi ${next}`,
      );
      notify(`Akun ${u.displayName} kini ${next}.`, 'success');
      await loadData();
    } catch (err: unknown) {
      notify(err instanceof ApiError ? err.message : 'Gagal memperbarui status akun.', 'error');
    }
  };

  const handleLinkSantri = async (u: UserProfile, santriId: string) => {
    if (!u.uid) return;
    try {
      await apiRequest(`/api/admin/users/${u.uid}`, {
        method: 'PATCH',
        body: JSON.stringify({ linkedSantriId: santriId }),
      });
      notify('Penautan akun ke data santri berhasil disimpan.', 'success');
      await loadData();
    } catch (err: unknown) {
      notify(err instanceof ApiError ? err.message : 'Gagal menautkan akun ke santri.', 'error');
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newUser.password.length < 8) {
      notify('Kata sandi minimal 8 karakter.', 'error');
      return;
    }
    setCreating(true);
    try {
      await apiRequest('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify({
          username: newUser.username.trim(),
          email: newUser.email.trim().toLowerCase(),
          displayName: newUser.displayName.trim(),
          role: newUser.role,
          password: newUser.password,
          phone: newUser.phone.trim() || undefined,
          linkedSantriId: newUser.linkedSantriId || undefined,
        }),
      });
      await logActivity(
        profile?.displayName || '',
        'superadmin',
        'CREATE_USER',
        'RBAC',
        `Membuat akun ${newUser.username.trim()} (${newUser.role})`,
      );
      notify(`Akun ${newUser.username.trim()} berhasil dibuat.`, 'success');
      setNewUser(EMPTY_NEW_USER);
      setCreateOpen(false);
      await loadData();
    } catch (err: unknown) {
      notify(err instanceof ApiError ? err.message : 'Gagal membuat akun baru.', 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    if (resetPass.length < 8) {
      notify('Kata sandi baru minimal 8 karakter.', 'error');
      return;
    }
    if (resetPass !== resetPassConfirm) {
      notify('Konfirmasi kata sandi tidak cocok.', 'error');
      return;
    }
    setResetting(true);
    try {
      await apiRequest(`/api/admin/users/${resetTarget.uid}/password`, {
        method: 'POST',
        body: JSON.stringify({ password: resetPass }),
      });
      await logActivity(
        profile?.displayName || '',
        'superadmin',
        'RESET_PASSWORD',
        'RBAC',
        `Mengatur ulang kata sandi akun ${resetTarget.username || resetTarget.email}`,
      );
      notify(`Kata sandi ${resetTarget.displayName} berhasil diperbarui.`, 'success');
      setResetTarget(null);
      setResetPass('');
      setResetPassConfirm('');
      await loadData();
    } catch (err: unknown) {
      notify(err instanceof ApiError ? err.message : 'Gagal mengatur ulang kata sandi.', 'error');
    } finally {
      setResetting(false);
    }
  };

  const handleDeleteUser = async (u: UserProfile) => {
    if (!u.uid || u.uid === profile?.uid) return;
    try {
      await apiRequest(`/api/admin/users/${u.uid}`, { method: 'DELETE' });
      await logActivity(
        profile?.displayName || '',
        'superadmin',
        'DELETE_USER',
        'RBAC',
        `Menghapus akun ${u.username || u.email}`,
      );
      notify(`Akun ${u.displayName} telah dihapus.`, 'success');
      await loadData();
    } catch (err: unknown) {
      notify(err instanceof ApiError ? err.message : 'Gagal menghapus akun.', 'error');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createDocument(
        'pengaturan',
        {
          ...cfg,
          nominalSppDefault: Number(cfg.nominalSppDefault) || 750000,
          nominalMakanDefault: Number(cfg.nominalMakanDefault) || 550000,
          nominalKegiatanDefault: Number(cfg.nominalKegiatanDefault) || 150000,
        },
        'main',
      );
      await refreshSettings();
      await logActivity(
        profile?.displayName || '',
        'superadmin',
        'UPDATE_SETTINGS',
        'Pengaturan',
        `Memperbarui profil lembaga TA ${cfg.tahunAjaran}`,
      );
      notify('Pengaturan lembaga berhasil disimpan.', 'success');
    } catch {
      notify('Gagal menyimpan pengaturan lembaga.', 'error');
    }
  };

  const handleBackupJSON = async () => {
    try {
      const collections = [
        'santri', 'orang_tua', 'pegawai', 'asrama', 'blok', 'kamar',
        'penempatan_santri', 'kebersihan', 'absensi', 'halaqah', 'tahfidz',
        'pelanggaran', 'pembinaan', 'perizinan', 'pembayaran', 'transaksi_keuangan',
        'kesehatan', 'obat', 'pengumuman', 'jadwal', 'pengaturan',
      ];
      const backup: Record<string, unknown> = {
        exportedAt: new Date().toISOString(),
        lembaga: settings.namaLembaga,
        collections: {},
      };
      const colData: Record<string, unknown[]> = {};
      for (const c of collections) {
        colData[c] = await listCollection(c, [], 400);
      }
      backup.collections = colData;
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Backup_SIM_Asrama_LQBS_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      notify('Backup JSON seluruh data berhasil diunduh.', 'success');
    } catch {
      notify('Gagal membuat file backup.', 'error');
    }
  };

  const handleRestoreJSON = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { collections?: Record<string, Record<string, unknown>[]> };
      if (!parsed.collections) {
        notify('Format file backup tidak valid.', 'error');
        return;
      }
      let restored = 0;
      for (const [col, items] of Object.entries(parsed.collections)) {
        for (const item of items.slice(0, 100)) {
          const { id, ...rest } = item as { id?: string; [k: string]: unknown };
          await createDocument(col, rest, id);
          restored += 1;
        }
      }
      notify(`Pemulihan selesai: ${restored} dokumen dipulihkan.`, 'success');
      await loadData();
    } catch {
      notify('Gagal memulihkan file backup JSON.', 'error');
    } finally {
      if (restoreRef.current) restoreRef.current.value = '';
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      const res = await seedDemoDatabase();
      await refreshSettings();
      await loadData();
      notify(`Berhasil memuat ${res.totalDocs} data contoh.`, 'success');
    } catch {
      notify('Gagal memuat data contoh.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Administrasi Sistem, RBAC & Backup"
        subtitle="Kelola akun pengguna, hak akses peran, reset kata sandi, log aktivitas, profil lembaga, dan pencadangan data."
        actions={
          tab === 'users' && (
            <button
              type="button"
              onClick={() => {
                setNewUser(EMPTY_NEW_USER);
                setCreateOpen(true);
              }}
              className={btnPrimaryCls}
            >
              <Plus className="w-4 h-4" /> Tambah Akun
            </button>
          )
        }
      />

      <div className="flex flex-wrap gap-1 p-1 bg-[#EBF0EE] rounded-lg w-fit">
        {[
          { key: 'users', label: 'Pengguna & Role', icon: Users },
          { key: 'rbac', label: 'Matriks Hak Akses', icon: Shield },
          { key: 'logs', label: 'Activity Log', icon: Activity },
          { key: 'lembaga', label: 'Profil Lembaga', icon: Settings2 },
          { key: 'backup', label: 'Backup & Data Contoh', icon: Database },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key as typeof tab)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md ${
                tab === t.key ? 'bg-white text-[#0B2A4A] border border-[#E0E7E4]' : 'text-[#52655F]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {loading && tab !== 'lembaga' && tab !== 'backup' ? (
        <div className="bg-white border border-[#E0E7E4] rounded-xl">
          <LoadingRows />
        </div>
      ) : tab === 'users' ? (
        <div className="bg-white border border-[#E0E7E4] rounded-xl overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F5F8F7] border-b border-[#E0E7E4] text-xs font-semibold text-[#334640]">
              <tr>
                <th className="px-4 py-3">Pengguna</th>
                <th className="px-4 py-3">Username / Email</th>
                <th className="px-4 py-3">Role / Hak Akses</th>
                <th className="px-4 py-3">Tautkan Santri</th>
                <th className="px-4 py-3">Sandi</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F0]">
              {users.map((u) => (
                <tr key={u.uid}>
                  <td className="px-4 py-3 font-medium text-[#0B2A4A] whitespace-nowrap">
                    {u.displayName}
                  </td>
                  <td className="px-4 py-3 text-xs font-mono">
                    <div className="text-[#046C4E] font-medium">{u.username || '-'}</div>
                    <div className="text-[#647872]">{u.email}</div>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      className={`${inputCls} py-1 text-xs w-44`}
                      value={u.role}
                      disabled={u.uid === profile?.uid}
                      onChange={(e) => handleUpdateUserRole(u, e.target.value as UserRole)}
                    >
                      <option value="pending">Menunggu Aktivasi</option>
                      {ROLE_LIST.map((r) => (
                        <option key={r.code} value={r.code}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    {['wali_santri', 'santri'].includes(u.role) ? (
                      <select
                        className={`${inputCls} py-1 text-xs w-44`}
                        value={u.linkedSantriId || ''}
                        onChange={(e) => handleLinkSantri(u, e.target.value)}
                      >
                        <option value="">-- Pilih Santri --</option>
                        {santri.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.namaLengkap}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="text-xs text-[#647872]">-</span>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <StatusText
                      label={u.hasPassword ? 'Sandi Aktif' : 'Belum Diatur'}
                      tone={u.hasPassword ? 'success' : 'warning'}
                    />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <StatusText
                      label={u.status === 'aktif' ? 'Aktif' : 'Nonaktif'}
                      tone={u.status === 'aktif' ? 'success' : 'danger'}
                    />
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setResetTarget(u);
                          setResetPass('');
                          setResetPassConfirm('');
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#0B2A4A] hover:text-[#046C4E]"
                        title="Reset Kata Sandi"
                      >
                        <KeyRound className="w-3.5 h-3.5" /> Reset Sandi
                      </button>
                      {u.uid !== profile?.uid && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleToggleUserStatus(u)}
                            className="text-xs font-medium text-[#046C4E] hover:underline"
                          >
                            {u.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(u)}
                            aria-label={`Hapus ${u.displayName}`}
                            className="text-red-600 hover:text-red-800 p-1 rounded"
                            title="Hapus Akun"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : tab === 'rbac' ? (
        <div className="grid sm:grid-cols-2 gap-4">
          {ROLE_LIST.map((r) => (
            <div key={r.code} className="bg-white border border-[#E0E7E4] rounded-xl p-4">
              <h3 className="text-sm font-bold text-[#0B2A4A]">{r.label}</h3>
              <p className="text-xs text-[#52655F] mt-1">{r.description}</p>
              <p className="text-[11px] font-mono text-[#046C4E] mt-2">
                Akses Modul: {r.allowedModules.join(' · ')}
              </p>
            </div>
          ))}
        </div>
      ) : tab === 'logs' ? (
        <div className="bg-white border border-[#E0E7E4] rounded-xl overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F5F8F7] border-b border-[#E0E7E4] text-xs font-semibold text-[#334640]">
              <tr>
                <th className="px-4 py-3">Waktu</th>
                <th className="px-4 py-3">Aktor</th>
                <th className="px-4 py-3">Modul</th>
                <th className="px-4 py-3">Aksi</th>
                <th className="px-4 py-3">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F0]">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-8 text-xs text-[#647872]">
                    Belum ada aktivitas tercatat.
                  </td>
                </tr>
              ) : (
                logs.map((l) => (
                  <tr key={l.id}>
                    <td className="px-4 py-2.5 text-xs font-mono tabular-nums text-[#647872]">
                      {(l.timestamp || '').replace('T', ' ').slice(0, 19)}
                    </td>
                    <td className="px-4 py-2.5 text-xs font-medium text-[#0B2A4A]">
                      {l.actorName} <span className="text-[#647872]">({l.actorRole})</span>
                    </td>
                    <td className="px-4 py-2.5 text-xs">{l.module}</td>
                    <td className="px-4 py-2.5 text-xs font-mono text-[#046C4E]">{l.action}</td>
                    <td className="px-4 py-2.5 text-xs text-[#52655F]">{l.detail}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : tab === 'lembaga' ? (
        <form
          onSubmit={handleSaveSettings}
          className="bg-white border border-[#E0E7E4] rounded-xl p-6 space-y-4 max-w-3xl"
        >
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Nama Lembaga" required>
              <input
                className={inputCls}
                value={cfg.namaLembaga}
                onChange={(e) => setCfg({ ...cfg, namaLembaga: e.target.value })}
                required
              />
            </Field>
            <Field label="Judul Aplikasi" required>
              <input
                className={inputCls}
                value={cfg.judulAplikasi}
                onChange={(e) => setCfg({ ...cfg, judulAplikasi: e.target.value })}
                required
              />
            </Field>
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            <Field label="Tahun Ajaran" required>
              <input
                className={inputCls}
                value={cfg.tahunAjaran}
                onChange={(e) => setCfg({ ...cfg, tahunAjaran: e.target.value })}
                required
              />
            </Field>
            <Field label="Semester">
              <select
                className={inputCls}
                value={cfg.semester}
                onChange={(e) => setCfg({ ...cfg, semester: e.target.value as 'Ganjil' | 'Genap' })}
              >
                <option value="Ganjil">Ganjil</option>
                <option value="Genap">Genap</option>
              </select>
            </Field>
            <Field label="Nama Pimpinan">
              <input
                className={inputCls}
                value={cfg.pimpinanNama || ''}
                onChange={(e) => setCfg({ ...cfg, pimpinanNama: e.target.value })}
              />
            </Field>
          </div>
          <Field label="Alamat">
            <input
              className={inputCls}
              value={cfg.alamat || ''}
              onChange={(e) => setCfg({ ...cfg, alamat: e.target.value })}
            />
          </Field>
          <div className="grid sm:grid-cols-3 gap-4">
            <Field label="Telepon">
              <input
                className={inputCls}
                value={cfg.telepon || ''}
                onChange={(e) => setCfg({ ...cfg, telepon: e.target.value })}
              />
            </Field>
            <Field label="Email">
              <input
                className={inputCls}
                value={cfg.email || ''}
                onChange={(e) => setCfg({ ...cfg, email: e.target.value })}
              />
            </Field>
            <Field label="Website">
              <input
                className={inputCls}
                value={cfg.website || ''}
                onChange={(e) => setCfg({ ...cfg, website: e.target.value })}
              />
            </Field>
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            <Field label="SPP Asrama Default (Rp)">
              <input
                type="number"
                className={inputCls}
                value={cfg.nominalSppDefault ?? 750000}
                onChange={(e) => setCfg({ ...cfg, nominalSppDefault: Number(e.target.value) })}
              />
            </Field>
            <Field label="Uang Makan Default (Rp)">
              <input
                type="number"
                className={inputCls}
                value={cfg.nominalMakanDefault ?? 550000}
                onChange={(e) => setCfg({ ...cfg, nominalMakanDefault: Number(e.target.value) })}
              />
            </Field>
            <Field label="Uang Kegiatan Default (Rp)">
              <input
                type="number"
                className={inputCls}
                value={cfg.nominalKegiatanDefault ?? 150000}
                onChange={(e) => setCfg({ ...cfg, nominalKegiatanDefault: Number(e.target.value) })}
              />
            </Field>
          </div>
          <div className="pt-2 flex justify-end">
            <button type="submit" className={btnPrimaryCls}>
              <Save className="w-4 h-4" /> Simpan Pengaturan
            </button>
          </div>
        </form>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          <div className="bg-white border border-[#E0E7E4] rounded-xl p-6 space-y-4">
            <h3 className="text-sm font-bold text-[#0B2A4A]">Backup & Pemulihan Data (JSON)</h3>
            <p className="text-xs text-[#52655F] leading-relaxed">
              Unduh salinan lengkap seluruh koleksi data asrama dalam format JSON, atau pulihkan
              dari file backup sebelumnya.
            </p>
            <input
              ref={restoreRef}
              type="file"
              accept=".json"
              onChange={handleRestoreJSON}
              className="hidden"
            />
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={handleBackupJSON} className={btnPrimaryCls}>
                <Download className="w-4 h-4" /> Unduh Backup JSON
              </button>
              <button
                type="button"
                onClick={() => restoreRef.current?.click()}
                className={btnSecondaryCls}
              >
                <Upload className="w-4 h-4" /> Pulihkan JSON
              </button>
            </div>
          </div>

          <div className="bg-white border border-[#E0E7E4] rounded-xl p-6 space-y-4">
            <h3 className="text-sm font-bold text-[#0B2A4A]">Data Contoh Demonstrasi</h3>
            <p className="text-xs text-[#52655F] leading-relaxed">
              Muat contoh data realistis SMK IT LQBS (10 santri, asrama, blok, kamar, 12 kegiatan,
              halaqah, tahfidz, absensi, keuangan, kesehatan, jadwal, pengumuman). Aman dijalankan
              ulang tanpa menghapus akun pengguna.
            </p>
            <button type="button" disabled={seeding} onClick={handleSeed} className={btnGoldCls}>
              <Database className="w-4 h-4" />{' '}
              {seeding ? 'Memuat Data...' : 'Muat / Reset Data Contoh'}
            </button>
          </div>
        </div>
      )}

      {/* Modal Tambah Akun Pengguna */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Tambah Akun Pengguna Baru"
        subtitle="Buat akun login username/email dan kata sandi dengan peran tertentu."
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleCreateUser} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Nama Lengkap" required>
              <input
                className={inputCls}
                value={newUser.displayName}
                onChange={(e) => setNewUser({ ...newUser, displayName: e.target.value })}
                placeholder="Nama lengkap"
                required
              />
            </Field>
            <Field label="Username" required>
              <input
                className={inputCls}
                value={newUser.username}
                onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                placeholder="contoh: musyrif2"
                minLength={3}
                required
              />
            </Field>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Email" required>
              <input
                type="email"
                className={inputCls}
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                placeholder="nama@smkitlqbs.sch.id"
                required
              />
            </Field>
            <Field label="No. HP / WhatsApp">
              <input
                className={inputCls}
                value={newUser.phone}
                onChange={(e) => setNewUser({ ...newUser, phone: e.target.value })}
                placeholder="08xxxxxxxxxx"
              />
            </Field>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Peran / Role" required>
              <select
                className={inputCls}
                value={newUser.role}
                onChange={(e) => setNewUser({ ...newUser, role: e.target.value as UserRole })}
              >
                {ROLE_LIST.map((r) => (
                  <option key={r.code} value={r.code}>
                    {r.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Kata Sandi Awal" required>
              <input
                type="password"
                className={inputCls}
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                placeholder="Minimal 8 karakter"
                minLength={8}
                required
              />
            </Field>
          </div>
          {['wali_santri', 'santri'].includes(newUser.role) && (
            <Field label="Tautkan ke Data Santri">
              <select
                className={inputCls}
                value={newUser.linkedSantriId}
                onChange={(e) => setNewUser({ ...newUser, linkedSantriId: e.target.value })}
              >
                <option value="">-- Pilih Santri (Opsional) --</option>
                {santri.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.namaLengkap} ({s.nis})
                  </option>
                ))}
              </select>
            </Field>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className={btnSecondaryCls}
            >
              Batal
            </button>
            <button type="submit" disabled={creating} className={btnPrimaryCls}>
              {creating ? 'Menyimpan...' : 'Buat Akun'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Reset Kata Sandi */}
      <Modal
        open={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        title="Reset Kata Sandi Pengguna"
        subtitle={
          resetTarget
            ? `${resetTarget.displayName} (${resetTarget.username || resetTarget.email})`
            : ''
        }
        maxWidth="max-w-md"
      >
        <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
          <Field label="Kata Sandi Baru" required>
            <input
              type="password"
              className={inputCls}
              value={resetPass}
              onChange={(e) => setResetPass(e.target.value)}
              placeholder="Minimal 8 karakter"
              minLength={8}
              required
            />
          </Field>
          <Field label="Konfirmasi Kata Sandi Baru" required>
            <input
              type="password"
              className={inputCls}
              value={resetPassConfirm}
              onChange={(e) => setResetPassConfirm(e.target.value)}
              placeholder="Ulangi kata sandi baru"
              minLength={8}
              required
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setResetTarget(null)}
              className={btnSecondaryCls}
            >
              Batal
            </button>
            <button type="submit" disabled={resetting} className={btnDangerCls}>
              <KeyRound className="w-3.5 h-3.5" /> {resetting ? 'Menyimpan...' : 'Simpan Sandi Baru'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
