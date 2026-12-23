import React, { useEffect, useState, useCallback } from 'react';
import { Plus, CheckCircle2, XCircle, LogOut as ExitIcon, LogIn as ReturnIcon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { createDocument, listScopedForRole, logActivity, updateDocument } from '../../lib/db.ts';
import { formatTanggal, nowDateTimeLocal, todayISO } from '../../lib/constants.ts';
import type { Perizinan, Santri } from '../../types/index.ts';
import {
  btnPrimaryCls,
  btnSecondaryCls,
  EmptyState,
  Field,
  inputCls,
  LoadingRows,
  Modal,
  PageHeader,
  StatusText,
} from '../ui/DataPrimitives.tsx';

export const PerizinanModule: React.FC = () => {
  const { profile, effectiveRole, notify } = useAuth();
  const [filter, setFilter] = useState<'semua' | 'diluar' | 'menunggu'>('semua');
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<Perizinan[]>([]);
  const [santri, setSantri] = useState<Santri[]>([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    santriId: '',
    jenisIzin: 'Izin Pulang' as Perizinan['jenisIzin'],
    alasan: '',
    penjemput: '',
    noHpPenjemput: '',
    tanggalMulai: todayISO(),
    rencanaKembali: `${todayISO()} 17:00`,
  });

  const canVerify = ['superadmin', 'admin_asrama', 'musyrif'].includes(effectiveRole);
  const canApprove = ['superadmin', 'admin_asrama'].includes(effectiveRole);
  const canCreate = ['superadmin', 'admin_asrama', 'musyrif', 'wali_santri', 'santri'].includes(effectiveRole);

  const loadData = useCallback(async () => {
    if (!profile?.uid) return;
    setLoading(true);
    try {
      const [pData, sData] = await Promise.all([
        listScopedForRole<Perizinan>('perizinan', effectiveRole, profile.uid, 200),
        listScopedForRole<Santri>('santri', effectiveRole, profile.uid, 200),
      ]);
      setRows(pData);
      setSantri(sData);
    } catch {
      notify('Gagal memuat data perizinan.', 'error');
    } finally {
      setLoading(false);
    }
  }, [effectiveRole, notify, profile?.uid]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const s = santri.find((x) => x.id === form.santriId);
    if (!s) { notify('Pilih santri.', 'error'); return; }
    try {
      await createDocument('perizinan', {
        santriId: s.id!,
        namaSantri: s.namaLengkap,
        kelas: s.kelas,
        nomorKamar: s.nomorKamar || '-',
        jenisIzin: form.jenisIzin,
        alasan: form.alasan,
        penjemput: form.penjemput,
        noHpPenjemput: form.noHpPenjemput,
        tanggalMulai: form.tanggalMulai,
        rencanaKembali: form.rencanaKembali,
        status: 'Diajukan',
        pemohonUid: profile?.uid || '',
        waliUid: s.waliUid || '',
        santriUid: s.santriUid || '',
      });
      await logActivity(profile?.displayName || '', effectiveRole, 'AJUKAN_IZIN', 'Perizinan', `${s.namaLengkap} mengajukan ${form.jenisIzin}`);
      notify('Pengajuan izin berhasil dikirim.', 'success');
      setModalOpen(false);
      await loadData();
    } catch {
      notify('Gagal mengajukan perizinan.', 'error');
    }
  };

  const transition = async (p: Perizinan, updates: Partial<Perizinan>, msg: string) => {
    if (!p.id) return;
    try {
      await updateDocument('perizinan', p.id, updates);
      await logActivity(profile?.displayName || '', effectiveRole, 'UPDATE_IZIN', 'Perizinan', `${p.namaSantri} → ${updates.status}`);
      notify(msg, 'success');
      await loadData();
    } catch {
      notify('Gagal memperbarui status perizinan sesuai hak akses.', 'error');
    }
  };

  const filtered = rows.filter((r) => {
    if (filter === 'diluar') return r.status === 'Sedang di Luar' || r.status === 'Terlambat Kembali';
    if (filter === 'menunggu') return r.status === 'Diajukan' || r.status === 'Terverifikasi Musyrif';
    return true;
  });

  const handleCatatKembali = (p: Perizinan) => {
    const nowStr = nowDateTimeLocal();
    const isLate = p.rencanaKembali && nowStr.replace('T', ' ') > p.rencanaKembali.replace('T', ' ');
    void transition(
      p,
      {
        status: isLate ? 'Terlambat Kembali' : 'Kembali Tepat Waktu',
        waktuKembaliAktual: nowStr,
      },
      isLate ? 'Tercatat kembali TERLAMBAT. Harap lakukan pembinaan.' : 'Tercatat kembali tepat waktu.',
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Perizinan Digital Santri"
        subtitle="Alur persetujuan 6 tahap: Pengajuan → Verifikasi Musyrif → Persetujuan Admin → Keluar → Kembali."
        actions={
          canCreate ? (
            <button type="button" onClick={() => { setForm({ ...form, santriId: santri[0]?.id || '' }); setModalOpen(true); }} className={btnPrimaryCls}>
              <Plus className="w-4 h-4" /> Ajukan Izin
            </button>
          ) : undefined
        }
      />

      <div className="flex flex-wrap gap-1 p-1 bg-[#EBF0EE] rounded-lg w-fit">
        {[
          { key: 'semua', label: `Semua (${rows.length})` },
          { key: 'menunggu', label: `Menunggu Proses (${rows.filter((r) => r.status === 'Diajukan' || r.status === 'Terverifikasi Musyrif').length})` },
          { key: 'diluar', label: `Sedang di Luar (${rows.filter((r) => r.status === 'Sedang di Luar' || r.status === 'Terlambat Kembali').length})` },
        ].map((t) => (
          <button key={t.key} type="button" onClick={() => setFilter(t.key as typeof filter)} className={`px-3.5 py-1.5 text-xs font-medium rounded-md ${filter === t.key ? 'bg-white text-[#0B2A4A] shadow-xs' : 'text-[#52655F]'}`}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="bg-white border border-[#E0E7E4] rounded-xl overflow-x-auto">
        {loading ? (
          <LoadingRows />
        ) : filtered.length === 0 ? (
          <EmptyState title="Tidak Ada Data Perizinan" description="Daftar pengajuan dan riwayat izin santri akan tampil di sini." />
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F5F8F7] border-b border-[#E0E7E4] text-xs font-semibold text-[#334640]">
              <tr>
                <th className="px-4 py-3">Santri</th>
                <th className="px-4 py-3">Jenis & Alasan</th>
                <th className="px-4 py-3">Jadwal & Aktual</th>
                <th className="px-4 py-3">Penjemput</th>
                <th className="px-4 py-3">Status</th>
                {canVerify && <th className="px-4 py-3 text-right">Tindakan</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F0]">
              {filtered.map((p) => {
                const tone =
                  p.status === 'Kembali Tepat Waktu' || p.status === 'Disetujui'
                    ? 'success'
                    : p.status === 'Terlambat Kembali' || p.status === 'Ditolak'
                    ? 'danger'
                    : p.status === 'Sedang di Luar' || p.status === 'Terverifikasi Musyrif'
                    ? 'warning'
                    : 'info';
                return (
                  <tr key={p.id}>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#0B2A4A]">{p.namaSantri}</div>
                      <div className="text-xs text-[#647872]">{p.kelas || '-'} · Kamar {p.nomorKamar || '-'}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-xs text-[#046C4E]">{p.jenisIzin}</div>
                      <div className="text-xs text-[#52655F] max-w-[220px]">{p.alasan}</div>
                    </td>
                    <td className="px-4 py-3 text-xs font-mono tabular-nums space-y-0.5">
                      <div>Mulai: {formatTanggal(p.tanggalMulai)}</div>
                      <div>Rencana: {p.rencanaKembali}</div>
                      {p.waktuKeluarAktual && <div className="text-[#52655F]">Keluar: {p.waktuKeluarAktual}</div>}
                      {p.waktuKembaliAktual && <div className="text-[#046C4E]">Kembali: {p.waktuKembaliAktual}</div>}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div>{p.penjemput || '-'}</div>
                      <div className="text-[#647872] font-mono">{p.noHpPenjemput || ''}</div>
                    </td>
                    <td className="px-4 py-3"><StatusText label={p.status} tone={tone} /></td>
                    {canVerify && (
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1">
                          {p.status === 'Diajukan' && (
                            <button
                              type="button"
                              onClick={() => transition(p, { status: 'Terverifikasi Musyrif', verifikatorMusyrif: profile?.displayName || '' }, 'Izin telah diverifikasi Musyrif.')}
                              className="px-2 py-1 text-xs rounded-md bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100"
                            >
                              Verifikasi
                            </button>
                          )}
                          {canApprove && (p.status === 'Diajukan' || p.status === 'Terverifikasi Musyrif') && (
                            <>
                              <button
                                type="button"
                                onClick={() => transition(p, { status: 'Disetujui', penyetujuAdmin: profile?.displayName || '' }, 'Izin telah disetujui.')}
                                className="p-1.5 rounded-md bg-emerald-50 text-[#046C4E] hover:bg-emerald-100"
                                title="Setujui"
                              >
                                <CheckCircle2 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => transition(p, { status: 'Ditolak', penyetujuAdmin: profile?.displayName || '' }, 'Izin ditolak.')}
                                className="p-1.5 rounded-md bg-red-50 text-red-700 hover:bg-red-100"
                                title="Tolak"
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            </>
                          )}
                          {p.status === 'Disetujui' && (
                            <button
                              type="button"
                              onClick={() => transition(p, { status: 'Sedang di Luar', waktuKeluarAktual: nowDateTimeLocal() }, 'Waktu keluar santri dicatat.')}
                              className="inline-flex items-center gap-1 px-2 py-1 text-xs rounded-md bg-[#0B2A4A] text-white"
                            >
                              <ExitIcon className="w-3 h-3" /> Keluar
                            </button>
                          )}
                          {p.status === 'Sedang di Luar' && (
                            <button
                              type="button"
                              onClick={() => handleCatatKembali(p)}
                              className="inline-flex items-center gap-1 px-2 py-1 text-xs rounded-md bg-[#046C4E] text-white"
                            >
                              <ReturnIcon className="w-3 h-3" /> Kembali
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Ajukan Perizinan Santri" maxWidth="max-w-lg">
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <Field label="Santri" required>
            <select className={inputCls} value={form.santriId} onChange={(e) => setForm({ ...form, santriId: e.target.value })} required>
              <option value="">-- Pilih Santri --</option>
              {santri.map((s) => <option key={s.id} value={s.id}>{s.namaLengkap} ({s.kelas})</option>)}
            </select>
          </Field>
          <Field label="Jenis Izin" required>
            <select className={inputCls} value={form.jenisIzin} onChange={(e) => setForm({ ...form, jenisIzin: e.target.value as Perizinan['jenisIzin'] })}>
              <option value="Izin Pulang">Izin Pulang</option>
              <option value="Izin Berobat">Izin Berobat</option>
              <option value="Izin Keluar Sementara">Izin Keluar Sementara</option>
              <option value="Izin Keperluan Keluarga">Izin Keperluan Keluarga</option>
              <option value="Izin Kegiatan Sekolah">Izin Kegiatan Sekolah</option>
            </select>
          </Field>
          <Field label="Alasan / Keperluan" required><textarea rows={2} className={inputCls} value={form.alasan} onChange={(e) => setForm({ ...form, alasan: e.target.value })} required /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Tanggal Mulai" required><input type="date" className={inputCls} value={form.tanggalMulai} onChange={(e) => setForm({ ...form, tanggalMulai: e.target.value })} required /></Field>
            <Field label="Rencana Kembali" required><input className={inputCls} value={form.rencanaKembali} onChange={(e) => setForm({ ...form, rencanaKembali: e.target.value })} placeholder="YYYY-MM-DD HH:MM" required /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Nama Penjemput"><input className={inputCls} value={form.penjemput} onChange={(e) => setForm({ ...form, penjemput: e.target.value })} /></Field>
            <Field label="No. HP Penjemput"><input className={inputCls} value={form.noHpPenjemput} onChange={(e) => setForm({ ...form, noHpPenjemput: e.target.value })} /></Field>
          </div>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Batal</button><button type="submit" className={btnPrimaryCls}>Kirim Pengajuan</button></div>
        </form>
      </Modal>
    </div>
  );
};
