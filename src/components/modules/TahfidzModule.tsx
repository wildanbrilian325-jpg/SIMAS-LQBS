import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { useAuth } from '../../context/AuthContext.tsx';
import { createDocument, deleteDocument, listCollection, listScopedForRole, logActivity, updateDocument } from '../../lib/db.ts';
import { formatTanggal, hitungPredikatTahfidz, SURAH_LIST, todayISO } from '../../lib/constants.ts';
import type { Halaqah, Santri, Tahfidz } from '../../types/index.ts';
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

export const TahfidzModule: React.FC = () => {
  const { profile, effectiveRole, notify } = useAuth();
  const [tab, setTab] = useState<'setoran' | 'halaqah' | 'grafik'>('setoran');
  const [loading, setLoading] = useState(true);

  const [halaqah, setHalaqah] = useState<Halaqah[]>([]);
  const [tahfidz, setTahfidz] = useState<Tahfidz[]>([]);
  const [santri, setSantri] = useState<Santri[]>([]);
  const [selectedSantriChart, setSelectedSantriChart] = useState('');

  const [setoranModal, setSetoranModal] = useState(false);
  const [form, setForm] = useState({
    santriId: '',
    halaqahId: '',
    tanggal: todayISO(),
    jenis: 'Setoran Hafalan' as Tahfidz['jenis'],
    juz: 1,
    surah: 'Al-Baqarah',
    ayatAwal: 1,
    ayatAkhir: 15,
    nilaiKelancaran: 85,
    nilaiTajwid: 85,
    nilaiMakhraj: 85,
    catatan: '',
  });

  const [halModal, setHalModal] = useState(false);
  const [halForm, setHalForm] = useState<Halaqah>({
    nama: '',
    pembimbing: '',
    kategori: 'Putra',
    targetSemester: '3 Juz per Semester',
    jadwal: 'Subuh & Sore',
    lokasi: 'Masjid Utama',
  });

  const canManage = ['superadmin', 'ustadz_tahfidz', 'pimpinan'].includes(effectiveRole);
  const canManageHalaqah = ['superadmin', 'admin_asrama', 'ustadz_tahfidz'].includes(effectiveRole);

  const loadData = useCallback(async () => {
    if (!profile?.uid) return;
    setLoading(true);
    try {
      const [h, t, s] = await Promise.all([
        listCollection<Halaqah>('halaqah', [], 100),
        listScopedForRole<Tahfidz>('tahfidz', effectiveRole, profile.uid, 250),
        listScopedForRole<Santri>('santri', effectiveRole, profile.uid, 200),
      ]);
      setHalaqah(h);
      setTahfidz(t);
      setSantri(s);
      if (s.length > 0 && !selectedSantriChart) setSelectedSantriChart(s[0].id || '');
    } catch {
      notify('Gagal memuat data tahfidz.', 'error');
    } finally {
      setLoading(false);
    }
  }, [effectiveRole, notify, profile?.uid, selectedSantriChart]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSaveSetoran = async (e: React.FormEvent) => {
    e.preventDefault();
    const s = santri.find((x) => x.id === form.santriId);
    if (!s) { notify('Pilih santri terlebih dahulu.', 'error'); return; }
    const h = halaqah.find((x) => x.id === form.halaqahId);
    const kel = Number(form.nilaiKelancaran) || 0;
    const taj = Number(form.nilaiTajwid) || 0;
    const mak = Number(form.nilaiMakhraj) || 0;
    const avg = Math.round((kel + taj + mak) / 3);
    const predikat = hitungPredikatTahfidz(avg);

    try {
      await createDocument('tahfidz', {
        santriId: s.id!,
        namaSantri: s.namaLengkap,
        halaqahId: h?.id || s.halaqahId || '',
        halaqahNama: h?.nama || '',
        tanggal: form.tanggal,
        jenis: form.jenis,
        juz: Number(form.juz) || 1,
        surah: form.surah,
        ayatAwal: Number(form.ayatAwal) || 1,
        ayatAkhir: Number(form.ayatAkhir) || 1,
        nilaiKelancaran: kel,
        nilaiTajwid: taj,
        nilaiMakhraj: mak,
        nilaiAkhir: avg,
        predikat,
        ustadzNama: profile?.displayName || '',
        catatan: form.catatan,
        waliUid: s.waliUid || '',
        santriUid: s.santriUid || '',
      });

      if ((Number(form.juz) || 0) > (s.capaianJuz || 0) && form.jenis === 'Setoran Hafalan') {
        await updateDocument('santri', s.id!, { capaianJuz: Number(form.juz), updatedAt: new Date().toISOString() });
      }
      await logActivity(profile?.displayName || '', effectiveRole, 'SETORAN_TAHFIDZ', 'Tahfidz', `${s.namaLengkap} — ${form.surah} (${predikat})`);
      notify('Catatan tahfidz berhasil disimpan.', 'success');
      setSetoranModal(false);
      await loadData();
    } catch {
      notify('Gagal menyimpan setoran tahfidz.', 'error');
    }
  };

  const handleSaveHalaqah = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createDocument('halaqah', { ...halForm, jumlahSantri: 0 });
      notify('Kelompok halaqah berhasil ditambahkan.', 'success');
      setHalModal(false);
      await loadData();
    } catch {
      notify('Gagal menambah halaqah.', 'error');
    }
  };

  const chartData = tahfidz
    .filter((t) => t.santriId === selectedSantriChart)
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal))
    .map((t) => ({ tanggal: formatTanggal(t.tanggal), nilai: t.nilaiAkhir, juz: t.juz }));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Manajemen Tahfidz Al-Qur'an"
        subtitle="Kelompok halaqah, setoran hafalan, murojaah, tahsin, ujian, dan grafik perkembangan santri."
        actions={
          <>
            {canManageHalaqah && (
              <button type="button" onClick={() => setHalModal(true)} className={btnSecondaryCls}>
                <Plus className="w-4 h-4" /> Halaqah Baru
              </button>
            )}
            {canManage && (
              <button type="button" onClick={() => { setForm({ ...form, santriId: santri[0]?.id || '', halaqahId: halaqah[0]?.id || '' }); setSetoranModal(true); }} className={btnPrimaryCls}>
                <Plus className="w-4 h-4" /> Catat Setoran
              </button>
            )}
          </>
        }
      />

      <div className="flex gap-1 p-1 bg-[#EBF0EE] rounded-lg w-fit">
        {[
          { key: 'setoran', label: 'Setoran & Evaluasi' },
          { key: 'halaqah', label: 'Kelompok Halaqah' },
          { key: 'grafik', label: 'Grafik Perkembangan' },
        ].map((t) => (
          <button key={t.key} type="button" onClick={() => setTab(t.key as typeof tab)} className={`px-3.5 py-1.5 text-xs font-medium rounded-md ${tab === t.key ? 'bg-white text-[#0B2A4A] shadow-xs' : 'text-[#52655F]'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="bg-white border border-[#E0E7E4] rounded-xl"><LoadingRows /></div>
      ) : tab === 'setoran' ? (
        <div className="bg-white border border-[#E0E7E4] rounded-xl overflow-x-auto">
          {tahfidz.length === 0 ? (
            <EmptyState title="Belum Ada Setoran Tahfidz" description="Mulai mencatat setoran hafalan, murojaah, tahsin, atau ujian hafalan santri." />
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F5F8F7] border-b border-[#E0E7E4] text-xs font-semibold text-[#334640]">
                <tr>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Santri</th>
                  <th className="px-4 py-3">Jenis</th>
                  <th className="px-4 py-3">Juz / Surah & Ayat</th>
                  <th className="px-4 py-3 text-right">Lancar / Tajwid / Makhraj</th>
                  <th className="px-4 py-3 text-right">Nilai & Predikat</th>
                  <th className="px-4 py-3">Ustadz</th>
                  {canManage && <th className="px-4 py-3 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F0]">
                {tahfidz.map((t) => (
                  <tr key={t.id}>
                    <td className="px-4 py-3 text-xs font-mono tabular-nums">{formatTanggal(t.tanggal)}</td>
                    <td className="px-4 py-3 font-medium text-[#0B2A4A]">{t.namaSantri}</td>
                    <td className="px-4 py-3 text-xs">{t.jenis}</td>
                    <td className="px-4 py-3 text-xs">
                      <span className="font-semibold text-[#046C4E]">Juz {t.juz}</span> · QS. {t.surah} ({t.ayatAwal || 1}–{t.ayatAkhir || '-'})
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#52655F]">
                      {t.nilaiKelancaran ?? '-'} / {t.nilaiTajwid ?? '-'} / {t.nilaiMakhraj ?? '-'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="font-mono font-bold tabular-nums text-[#0B2A4A] mr-2">{t.nilaiAkhir}</span>
                      <StatusText label={t.predikat || '-'} tone={t.nilaiAkhir >= 90 ? 'success' : t.nilaiAkhir >= 75 ? 'info' : 'warning'} />
                    </td>
                    <td className="px-4 py-3 text-xs text-[#52655F]">{t.ustadzNama || '-'}</td>
                    {canManage && (
                      <td className="px-4 py-3 text-right">
                        <button type="button" onClick={async () => { if (t.id && window.confirm('Hapus catatan setoran?')) { await deleteDocument('tahfidz', t.id); await loadData(); } }} className="p-1.5 rounded-lg text-red-600 hover:bg-red-50">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ) : tab === 'halaqah' ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {halaqah.length === 0 ? (
            <div className="sm:col-span-2 lg:col-span-3 bg-white border border-[#E0E7E4] rounded-xl"><EmptyState title="Belum Ada Halaqah" description="Tambahkan kelompok halaqah untuk mengelompokkan pembinaan tahfidz." /></div>
          ) : (
            halaqah.map((h) => (
              <div key={h.id} className="bg-white border border-[#E0E7E4] rounded-xl p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#0B2A4A]">{h.nama}</h3>
                    <p className="text-xs text-[#046C4E] font-medium mt-0.5">{h.pembimbing}</p>
                  </div>
                  <StatusText label={h.kategori} tone="info" />
                </div>
                <div className="mt-4 pt-3 border-t border-[#EEF2F0] space-y-1 text-xs text-[#52655F]">
                  <p>Target: <span className="font-medium text-[#11221D]">{h.targetSemester}</span></p>
                  <p>Jadwal: {h.jadwal || '-'}</p>
                  <p>Lokasi: {h.lokasi || '-'}</p>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="bg-white border border-[#E0E7E4] rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[#0B2A4A]">Grafik Perkembangan Hafalan per Santri</h2>
              <p className="text-xs text-[#647872]">Pantau tren nilai setoran dan progres juz setiap santri.</p>
            </div>
            <select value={selectedSantriChart} onChange={(e) => setSelectedSantriChart(e.target.value)} className={`${inputCls} sm:w-64`}>
              {santri.map((s) => <option key={s.id} value={s.id}>{s.namaLengkap}</option>)}
            </select>
          </div>
          <div className="h-[300px]">
            {chartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#647872]">Belum ada riwayat setoran untuk santri ini.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8EEEC" />
                  <XAxis dataKey="tanggal" tick={{ fontSize: 12, fill: '#52655F' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#52655F' }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="nilai" name="Nilai Akhir" stroke="#046C4E" strokeWidth={2.5} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      )}

      {/* Modal Setoran */}
      <Modal open={setoranModal} onClose={() => setSetoranModal(false)} title="Catat Setoran / Evaluasi Tahfidz" maxWidth="max-w-lg">
        <form onSubmit={handleSaveSetoran} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Santri" required>
              <select className={inputCls} value={form.santriId} onChange={(e) => setForm({ ...form, santriId: e.target.value })} required>
                <option value="">-- Pilih Santri --</option>
                {santri.map((s) => <option key={s.id} value={s.id}>{s.namaLengkap}</option>)}
              </select>
            </Field>
            <Field label="Kelompok Halaqah">
              <select className={inputCls} value={form.halaqahId} onChange={(e) => setForm({ ...form, halaqahId: e.target.value })}>
                <option value="">-- Pilih --</option>
                {halaqah.map((h) => <option key={h.id} value={h.id}>{h.nama}</option>)}
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Tanggal"><input type="date" className={inputCls} value={form.tanggal} onChange={(e) => setForm({ ...form, tanggal: e.target.value })} /></Field>
            <Field label="Jenis Setoran">
              <select className={inputCls} value={form.jenis} onChange={(e) => setForm({ ...form, jenis: e.target.value as Tahfidz['jenis'] })}>
                <option value="Setoran Hafalan">Setoran Hafalan</option>
                <option value="Murojaah">Murojaah</option>
                <option value="Tahsin">Tahsin</option>
                <option value="Ujian Hafalan">Ujian Hafalan</option>
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-4 gap-3">
            <Field label="Juz"><input type="number" min={1} max={30} className={inputCls} value={form.juz} onChange={(e) => setForm({ ...form, juz: Number(e.target.value) })} /></Field>
            <Field label="Surah" className="col-span-3">
              <select className={inputCls} value={form.surah} onChange={(e) => setForm({ ...form, surah: e.target.value })}>
                {SURAH_LIST.map((sr) => <option key={sr} value={sr}>{sr}</option>)}
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Ayat Awal"><input type="number" min={1} className={inputCls} value={form.ayatAwal} onChange={(e) => setForm({ ...form, ayatAwal: Number(e.target.value) })} /></Field>
            <Field label="Ayat Akhir"><input type="number" min={1} className={inputCls} value={form.ayatAkhir} onChange={(e) => setForm({ ...form, ayatAkhir: Number(e.target.value) })} /></Field>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Kelancaran"><input type="number" min={0} max={100} className={inputCls} value={form.nilaiKelancaran} onChange={(e) => setForm({ ...form, nilaiKelancaran: Number(e.target.value) })} /></Field>
            <Field label="Tajwid"><input type="number" min={0} max={100} className={inputCls} value={form.nilaiTajwid} onChange={(e) => setForm({ ...form, nilaiTajwid: Number(e.target.value) })} /></Field>
            <Field label="Makhraj"><input type="number" min={0} max={100} className={inputCls} value={form.nilaiMakhraj} onChange={(e) => setForm({ ...form, nilaiMakhraj: Number(e.target.value) })} /></Field>
          </div>
          <Field label="Catatan Ustadz / Ustadzah"><textarea rows={2} className={inputCls} value={form.catatan} onChange={(e) => setForm({ ...form, catatan: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setSetoranModal(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}>Simpan Setoran</button>
          </div>
        </form>
      </Modal>

      {/* Modal Halaqah */}
      <Modal open={halModal} onClose={() => setHalModal(false)} title="Tambah Kelompok Halaqah" maxWidth="max-w-md">
        <form onSubmit={handleSaveHalaqah} className="space-y-3.5">
          <Field label="Nama Halaqah" required><input className={inputCls} value={halForm.nama} onChange={(e) => setHalForm({ ...halForm, nama: e.target.value })} required /></Field>
          <Field label="Pembimbing" required><input className={inputCls} value={halForm.pembimbing} onChange={(e) => setHalForm({ ...halForm, pembimbing: e.target.value })} required /></Field>
          <Field label="Kategori"><select className={inputCls} value={halForm.kategori} onChange={(e) => setHalForm({ ...halForm, kategori: e.target.value as 'Putra' | 'Putri' })}><option value="Putra">Putra</option><option value="Putri">Putri</option></select></Field>
          <Field label="Target Semester" required><input className={inputCls} value={halForm.targetSemester} onChange={(e) => setHalForm({ ...halForm, targetSemester: e.target.value })} required /></Field>
          <Field label="Jadwal"><input className={inputCls} value={halForm.jadwal || ''} onChange={(e) => setHalForm({ ...halForm, jadwal: e.target.value })} /></Field>
          <Field label="Lokasi"><input className={inputCls} value={halForm.lokasi || ''} onChange={(e) => setHalForm({ ...halForm, lokasi: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setHalModal(false)} className={btnSecondaryCls}>Batal</button><button type="submit" className={btnPrimaryCls}>Simpan</button></div>
        </form>
      </Modal>
    </div>
  );
};
