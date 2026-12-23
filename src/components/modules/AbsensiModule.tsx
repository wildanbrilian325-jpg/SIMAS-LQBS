import React, { useEffect, useState, useCallback } from 'react';
import { Save, Download, FileText } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { createDocument, listCollection, listScopedForRole, logActivity, updateDocument } from '../../lib/db.ts';
import { exportTableToPDF, exportToExcel } from '../../lib/exportUtils.ts';
import { formatTanggal, KEGIATAN_DEFAULT, todayISO } from '../../lib/constants.ts';
import type { Absensi, Santri, StatusAbsensi } from '../../types/index.ts';
import {
  btnPrimaryCls,
  btnSecondaryCls,
  EmptyState,
  inputCls,
  LoadingRows,
  PageHeader,
  StatusText,
} from '../ui/DataPrimitives.tsx';

const STATUS_OPTS: StatusAbsensi[] = ['Hadir', 'Izin', 'Sakit', 'Alfa', 'Terlambat'];

export const AbsensiModule: React.FC = () => {
  const { profile, effectiveRole, settings, notify } = useAuth();
  const [tab, setTab] = useState<'input' | 'rekap'>(effectiveRole === 'wali_santri' ? 'rekap' : 'input');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [santri, setSantri] = useState<Santri[]>([]);
  const [absensi, setAbsensi] = useState<Absensi[]>([]);

  const [tanggal, setTanggal] = useState(todayISO());
  const [kegiatanKode, setKegiatanKode] = useState(KEGIATAN_DEFAULT[0].kode);
  const [draftStatus, setDraftStatus] = useState<Record<string, StatusAbsensi>>({});
  const [draftNote, setDraftNote] = useState<Record<string, string>>({});
  const [periodeRekap, setPeriodeRekap] = useState<'harian' | 'mingguan' | 'bulanan' | 'semester'>('bulanan');

  const canInput = ['superadmin', 'admin_asrama', 'musyrif', 'wali_kelas'].includes(effectiveRole);

  const loadData = useCallback(async () => {
    if (!profile?.uid) return;
    setLoading(true);
    try {
      const [sData, aData] = await Promise.all([
        effectiveRole === 'wali_santri'
          ? listScopedForRole<Santri>('santri', effectiveRole, profile.uid, 100)
          : listCollection<Santri>('santri', [], 200),
        listScopedForRole<Absensi>('absensi', effectiveRole, profile.uid, 350),
      ]);
      setSantri(sData.filter((s) => s.status === 'aktif'));
      setAbsensi(aData);
    } catch {
      notify('Gagal memuat data absensi.', 'error');
    } finally {
      setLoading(false);
    }
  }, [effectiveRole, notify, profile?.uid]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Populate draft statuses when date/activity changes
  useEffect(() => {
    const nextStatus: Record<string, StatusAbsensi> = {};
    const nextNote: Record<string, string> = {};
    santri.forEach((s) => {
      const existing = absensi.find((a) => a.santriId === s.id && a.tanggal === tanggal && a.kegiatanKode === kegiatanKode);
      nextStatus[s.id!] = existing?.status ?? 'Hadir';
      nextNote[s.id!] = existing?.catatan ?? '';
    });
    setDraftStatus(nextStatus);
    setDraftNote(nextNote);
  }, [absensi, kegiatanKode, santri, tanggal]);

  const handleSaveBatch = async () => {
    const keg = KEGIATAN_DEFAULT.find((k) => k.kode === kegiatanKode);
    if (!keg || santri.length === 0) return;
    setSaving(true);
    try {
      for (const s of santri) {
        if (!s.id) continue;
        const existing = absensi.find((a) => a.santriId === s.id && a.tanggal === tanggal && a.kegiatanKode === kegiatanKode);
        const payload = {
          santriId: s.id,
          nis: s.nis,
          namaSantri: s.namaLengkap,
          kelas: s.kelas,
          tanggal,
          kegiatanKode: keg.kode,
          kegiatanNama: keg.nama,
          status: draftStatus[s.id] || 'Hadir',
          catatan: draftNote[s.id] || '',
          pencatat: profile?.displayName || '',
          waliUid: s.waliUid || '',
          santriUid: s.santriUid || '',
        };
        if (existing?.id) {
          await updateDocument('absensi', existing.id, payload);
        } else {
          await createDocument('absensi', payload);
        }
      }
      await logActivity(profile?.displayName || '', effectiveRole, 'ABSENSI_BATCH', 'Absensi', `Menyimpan absensi ${keg.nama} (${tanggal})`);
      notify(`Absensi ${keg.nama} berhasil disimpan.`, 'success');
      await loadData();
    } catch {
      notify('Gagal menyimpan absensi.', 'error');
    } finally {
      setSaving(false);
    }
  };

  // Filtered rekap
  const filterByPeriode = (item: Absensi) => {
    const d = new Date(item.tanggal);
    const ref = new Date(tanggal);
    if (Number.isNaN(d.getTime()) || Number.isNaN(ref.getTime())) return true;
    const diffDays = Math.abs((ref.getTime() - d.getTime()) / (1000 * 3600 * 24));
    if (periodeRekap === 'harian') return item.tanggal === tanggal;
    if (periodeRekap === 'mingguan') return diffDays <= 7;
    if (periodeRekap === 'bulanan') return diffDays <= 31;
    return diffDays <= 185;
  };

  const rekapItems = absensi.filter(filterByPeriode);
  const rekapBySantri = santri.map((s) => {
    const mine = rekapItems.filter((a) => a.santriId === s.id);
    return {
      santri: s,
      hadir: mine.filter((a) => a.status === 'Hadir').length,
      izin: mine.filter((a) => a.status === 'Izin').length,
      sakit: mine.filter((a) => a.status === 'Sakit').length,
      terlambat: mine.filter((a) => a.status === 'Terlambat').length,
      alfa: mine.filter((a) => a.status === 'Alfa').length,
      total: mine.length,
    };
  });

  const handleExportRekapExcel = () => {
    exportToExcel(
      `Rekap_Absensi_${periodeRekap}.xlsx`,
      'Rekap Absensi',
      rekapBySantri.map((r) => ({
        NIS: r.santri.nis,
        'Nama Santri': r.santri.namaLengkap,
        Kelas: r.santri.kelas,
        Hadir: r.hadir,
        Izin: r.izin,
        Sakit: r.sakit,
        Terlambat: r.terlambat,
        Alfa: r.alfa,
        Total: r.total,
      })),
    );
  };

  const handleExportRekapPDF = () => {
    exportTableToPDF({
      title: `Rekapitulasi Kehadiran Santri (${periodeRekap.toUpperCase()})`,
      subtitle: `Acuan tanggal ${formatTanggal(tanggal)}`,
      headers: ['NIS', 'Nama Santri', 'Kelas', 'Hadir', 'Izin', 'Sakit', 'Terlambat', 'Alfa', 'Total'],
      rows: rekapBySantri.map((r) => [r.santri.nis, r.santri.namaLengkap, r.santri.kelas, r.hadir, r.izin, r.sakit, r.terlambat, r.alfa, r.total]),
      filename: `Rekap_Absensi_${periodeRekap}.pdf`,
      settings,
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Absensi & 12 Kegiatan Harian"
        subtitle="Catat kehadiran shalat berjamaah, halaqah tahfidz, sekolah, belajar malam, hingga istirahat."
        actions={
          <>
            <button type="button" onClick={handleExportRekapExcel} className={btnSecondaryCls}><Download className="w-4 h-4" /> Excel</button>
            <button type="button" onClick={handleExportRekapPDF} className={btnSecondaryCls}><FileText className="w-4 h-4" /> PDF</button>
          </>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 p-1 bg-[#EBF0EE] rounded-lg">
          {canInput && (
            <button type="button" onClick={() => setTab('input')} className={`px-3.5 py-1.5 text-xs font-medium rounded-md ${tab === 'input' ? 'bg-white text-[#0B2A4A] shadow-xs' : 'text-[#52655F]'}`}>
              Input Absensi
            </button>
          )}
          <button type="button" onClick={() => setTab('rekap')} className={`px-3.5 py-1.5 text-xs font-medium rounded-md ${tab === 'rekap' ? 'bg-white text-[#0B2A4A] shadow-xs' : 'text-[#52655F]'}`}>
            Rekap Kehadiran
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} className={`${inputCls} w-auto`} />
          {tab === 'input' ? (
            <select value={kegiatanKode} onChange={(e) => setKegiatanKode(e.target.value)} className={`${inputCls} w-auto`}>
              {KEGIATAN_DEFAULT.map((k) => (
                <option key={k.kode} value={k.kode}>{k.urutan}. {k.nama} ({k.waktuMulai})</option>
              ))}
            </select>
          ) : (
            <select value={periodeRekap} onChange={(e) => setPeriodeRekap(e.target.value as typeof periodeRekap)} className={`${inputCls} w-auto`}>
              <option value="harian">Rekap Harian</option>
              <option value="mingguan">Rekap Mingguan</option>
              <option value="bulanan">Rekap Bulanan</option>
              <option value="semester">Rekap Semester</option>
            </select>
          )}
        </div>
      </div>

      {loading ? (
        <div className="bg-white border border-[#E0E7E4] rounded-xl"><LoadingRows /></div>
      ) : santri.length === 0 ? (
        <div className="bg-white border border-[#E0E7E4] rounded-xl"><EmptyState title="Belum Ada Santri Aktif" description="Tambahkan data santri terlebih dahulu untuk melakukan absensi." /></div>
      ) : tab === 'input' && canInput ? (
        <div className="bg-white border border-[#E0E7E4] rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E0E7E4] flex items-center justify-between gap-3 bg-[#F9FBFA]">
            <p className="text-xs font-medium text-[#334640]">
              Kegiatan: <strong>{KEGIATAN_DEFAULT.find((k) => k.kode === kegiatanKode)?.nama}</strong> · {formatTanggal(tanggal)}
            </p>
            <button type="button" onClick={handleSaveBatch} disabled={saving} className={btnPrimaryCls}>
              <Save className="w-4 h-4" />
              {saving ? 'Menyimpan...' : 'Simpan Absensi'}
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F5F8F7] border-b border-[#E0E7E4] text-xs font-semibold text-[#334640]">
                <tr>
                  <th className="px-4 py-3">Santri</th>
                  <th className="px-4 py-3">Kelas</th>
                  <th className="px-4 py-3">Status Kehadiran</th>
                  <th className="px-4 py-3">Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F0]">
                {santri.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-2.5">
                      <div className="font-medium text-[#0B2A4A]">{s.namaLengkap}</div>
                      <div className="text-xs font-mono text-[#647872]">{s.nis}</div>
                    </td>
                    <td className="px-4 py-2.5 text-xs">{s.kelas}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex flex-wrap gap-1">
                        {STATUS_OPTS.map((st) => {
                          const active = draftStatus[s.id!] === st;
                          return (
                            <button
                              key={st}
                              type="button"
                              onClick={() => setDraftStatus((prev) => ({ ...prev, [s.id!]: st }))}
                              className={`px-2.5 py-1 text-xs rounded-md font-medium border transition-colors ${
                                active
                                  ? st === 'Hadir'
                                    ? 'bg-[#046C4E] text-white border-[#046C4E]'
                                    : st === 'Alfa'
                                    ? 'bg-red-600 text-white border-red-600'
                                    : 'bg-[#B8860B] text-white border-[#B8860B]'
                                  : 'bg-white text-[#52655F] border-[#D4DFDA] hover:bg-[#F3F6F5]'
                              }`}
                            >
                              {st}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      <input
                        className={`${inputCls} py-1 text-xs`}
                        value={draftNote[s.id!] || ''}
                        onChange={(e) => setDraftNote((prev) => ({ ...prev, [s.id!]: e.target.value }))}
                        placeholder="Catatan opsional"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-[#E0E7E4] rounded-xl overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F5F8F7] border-b border-[#E0E7E4] text-xs font-semibold text-[#334640]">
              <tr>
                <th className="px-4 py-3">Santri</th>
                <th className="px-4 py-3">Kelas</th>
                <th className="px-4 py-3 text-right">Hadir</th>
                <th className="px-4 py-3 text-right">Izin</th>
                <th className="px-4 py-3 text-right">Sakit</th>
                <th className="px-4 py-3 text-right">Terlambat</th>
                <th className="px-4 py-3 text-right">Alfa</th>
                <th className="px-4 py-3 text-right">Persentase</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F0]">
              {rekapBySantri.map((r) => {
                const pct = r.total > 0 ? Math.round((r.hadir / r.total) * 100) : 0;
                return (
                  <tr key={r.santri.id}>
                    <td className="px-4 py-3 font-medium text-[#0B2A4A]">{r.santri.namaLengkap}</td>
                    <td className="px-4 py-3 text-xs">{r.santri.kelas}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-[#046C4E] font-medium">{r.hadir}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{r.izin}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{r.sakit}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-[#B45309]">{r.terlambat}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-red-700">{r.alfa}</td>
                    <td className="px-4 py-3 text-right">
                      <StatusText label={`${pct}%`} tone={pct >= 90 ? 'success' : pct >= 75 ? 'warning' : 'danger'} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
