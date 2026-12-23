import React, { useEffect, useState, useCallback } from 'react';
import { Plus, ArrowRightLeft, Sparkles, Pencil, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { createDocument, deleteDocument, listCollection, logActivity, updateDocument } from '../../lib/db.ts';
import { formatTanggal, hitungPredikatKebersihan, todayISO } from '../../lib/constants.ts';
import type { Asrama, Blok, Kamar, Kebersihan, PenempatanSantri, Santri } from '../../types/index.ts';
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

export const AsramaModule: React.FC = () => {
  const { profile, effectiveRole, notify } = useAuth();
  const [tab, setTab] = useState<'kamar' | 'struktur' | 'mutasi' | 'kebersihan'>('kamar');
  const [loading, setLoading] = useState(true);

  const [asrama, setAsrama] = useState<Asrama[]>([]);
  const [blok, setBlok] = useState<Blok[]>([]);
  const [kamar, setKamar] = useState<Kamar[]>([]);
  const [santri, setSantri] = useState<Santri[]>([]);
  const [mutasi, setMutasi] = useState<PenempatanSantri[]>([]);
  const [kebersihan, setKebersihan] = useState<Kebersihan[]>([]);

  const [kamarModal, setKamarModal] = useState(false);
  const [editingKamar, setEditingKamar] = useState<Kamar | null>(null);
  const [kamarForm, setKamarForm] = useState<Kamar>({
    nomorKamar: '',
    kategori: 'Putra',
    kapasitas: 6,
    terisi: 0,
    lantai: 1,
    penanggungJawab: '',
    status: 'Tersedia',
    asramaId: '',
    blokId: '',
    skorKebersihan: 85,
  });

  const [mutasiModal, setMutasiModal] = useState(false);
  const [mutasiForm, setMutasiForm] = useState({ santriId: '', kamarTujuanId: '', jenis: 'Mutasi' as PenempatanSantri['jenis'], keterangan: '' });

  const [kebModal, setKebModal] = useState(false);
  const [kebForm, setKebForm] = useState({ kamarId: '', tanggal: todayISO(), skor: 88, catatan: '' });

  const [asramaModal, setAsramaModal] = useState(false);
  const [asramaForm, setAsramaForm] = useState<Asrama>({ kode: '', nama: '', kategori: 'Putra', penanggungJawab: '', keterangan: '' });

  const [blokModal, setBlokModal] = useState(false);
  const [blokForm, setBlokForm] = useState<Blok>({ asramaId: '', kode: '', namaBlok: '', gedung: '', jumlahLantai: 2 });

  const canManage = ['superadmin', 'admin_asrama'].includes(effectiveRole);
  const canKebersihan = ['superadmin', 'admin_asrama', 'musyrif'].includes(effectiveRole);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [a, b, k, s, m, kb] = await Promise.all([
        listCollection<Asrama>('asrama', [], 50),
        listCollection<Blok>('blok', [], 50),
        listCollection<Kamar>('kamar', [], 100),
        listCollection<Santri>('santri', [], 200),
        listCollection<PenempatanSantri>('penempatan_santri', [], 150),
        listCollection<Kebersihan>('kebersihan', [], 150),
      ]);
      setAsrama(a);
      setBlok(b);
      setKamar(k);
      setSantri(s);
      setMutasi(m);
      setKebersihan(kb);
    } catch {
      notify('Gagal memuat data asrama & kamar.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSaveKamar = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const asr = asrama.find((x) => x.id === kamarForm.asramaId);
      const blk = blok.find((x) => x.id === kamarForm.blokId);
      const payload = {
        ...kamarForm,
        kapasitas: Number(kamarForm.kapasitas) || 6,
        terisi: Number(kamarForm.terisi) || 0,
        lantai: Number(kamarForm.lantai) || 1,
        skorKebersihan: Number(kamarForm.skorKebersihan) || 85,
        namaAsrama: asr?.nama || '',
        namaBlok: blk?.namaBlok || '',
      };
      if (editingKamar?.id) {
        await updateDocument('kamar', editingKamar.id, payload);
        notify('Data kamar berhasil diperbarui.', 'success');
      } else {
        await createDocument('kamar', payload);
        notify('Kamar baru berhasil ditambahkan.', 'success');
      }
      setKamarModal(false);
      await loadData();
    } catch {
      notify('Gagal menyimpan data kamar.', 'error');
    }
  };

  const handleSaveMutasi = async (e: React.FormEvent) => {
    e.preventDefault();
    const s = santri.find((x) => x.id === mutasiForm.santriId);
    const kTujuan = kamar.find((x) => x.id === mutasiForm.kamarTujuanId);
    if (!s || !kTujuan) {
      notify('Pilih santri dan kamar tujuan.', 'error');
      return;
    }
    try {
      await createDocument('penempatan_santri', {
        santriId: s.id!,
        namaSantri: s.namaLengkap,
        kamarAsal: s.nomorKamar || '-',
        kamarTujuanId: kTujuan.id!,
        kamarTujuan: kTujuan.nomorKamar,
        tanggal: todayISO(),
        jenis: mutasiForm.jenis,
        keterangan: mutasiForm.keterangan,
        petugas: profile?.displayName || '',
      });
      await updateDocument('santri', s.id!, {
        kamarId: kTujuan.id!,
        nomorKamar: kTujuan.nomorKamar,
        musyrifNama: kTujuan.penanggungJawab || s.musyrifNama || '',
        updatedAt: new Date().toISOString(),
      });
      await logActivity(profile?.displayName || '', effectiveRole, 'MUTASI_KAMAR', 'Asrama', `${s.namaLengkap} dipindahkan ke ${kTujuan.nomorKamar}`);
      notify('Penempatan / mutasi kamar berhasil disimpan.', 'success');
      setMutasiModal(false);
      await loadData();
    } catch {
      notify('Gagal memproses mutasi kamar.', 'error');
    }
  };

  const handleSaveKebersihan = async (e: React.FormEvent) => {
    e.preventDefault();
    const k = kamar.find((x) => x.id === kebForm.kamarId);
    if (!k) {
      notify('Pilih kamar yang dinilai.', 'error');
      return;
    }
    const skor = Number(kebForm.skor) || 0;
    const predikat = hitungPredikatKebersihan(skor);
    try {
      await createDocument('kebersihan', {
        kamarId: k.id!,
        nomorKamar: k.nomorKamar,
        tanggal: kebForm.tanggal,
        skor,
        predikat,
        catatan: kebForm.catatan,
        penilai: profile?.displayName || '',
      });
      await updateDocument('kamar', k.id!, { skorKebersihan: skor });
      notify(`Nilai kebersihan ${k.nomorKamar} (${predikat}) tersimpan.`, 'success');
      setKebModal(false);
      await loadData();
    } catch {
      notify('Gagal menyimpan penilaian kebersihan.', 'error');
    }
  };

  const handleSaveAsrama = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createDocument('asrama', asramaForm);
      notify('Unit asrama ditambahkan.', 'success');
      setAsramaModal(false);
      await loadData();
    } catch {
      notify('Gagal menyimpan unit asrama.', 'error');
    }
  };

  const handleSaveBlok = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createDocument('blok', { ...blokForm, jumlahLantai: Number(blokForm.jumlahLantai) || 1 });
      notify('Blok/gedung berhasil ditambahkan.', 'success');
      setBlokModal(false);
      await loadData();
    } catch {
      notify('Gagal menyimpan blok asrama.', 'error');
    }
  };

  const getOccupants = (kamarId?: string) => santri.filter((s) => s.status === 'aktif' && s.kamarId === kamarId);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Asrama, Kamar & Kebersihan"
        subtitle="Kelola gedung, blok, lantai, kapasitas kamar, mutasi penghuni, dan penilaian kebersihan."
        actions={
          <>
            {canKebersihan && (
              <button type="button" onClick={() => setKebModal(true)} className={btnSecondaryCls}>
                <Sparkles className="w-4 h-4" />
                Nilai Kebersihan
              </button>
            )}
            {canManage && (
              <button type="button" onClick={() => setMutasiModal(true)} className={btnSecondaryCls}>
                <ArrowRightLeft className="w-4 h-4" />
                Mutasi / Penempatan
              </button>
            )}
            {canManage && (
              <button type="button" onClick={() => { setEditingKamar(null); setKamarForm({ nomorKamar: '', kategori: 'Putra', kapasitas: 6, terisi: 0, lantai: 1, status: 'Tersedia', asramaId: asrama[0]?.id || '', blokId: blok[0]?.id || '', skorKebersihan: 85, penanggungJawab: '' }); setKamarModal(true); }} className={btnPrimaryCls}>
                <Plus className="w-4 h-4" />
                Tambah Kamar
              </button>
            )}
          </>
        }
      />

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 p-1 bg-[#EBF0EE] rounded-lg w-fit">
        {[
          { key: 'kamar', label: 'Monitoring Kamar' },
          { key: 'struktur', label: 'Asrama & Blok' },
          { key: 'mutasi', label: 'Riwayat Penempatan' },
          { key: 'kebersihan', label: 'Kebersihan Kamar' },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key as typeof tab)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === t.key ? 'bg-white text-[#0B2A4A] shadow-xs' : 'text-[#52655F] hover:text-[#0B2A4A]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="bg-white border border-[#E0E7E4] rounded-xl"><LoadingRows /></div>
      ) : tab === 'kamar' ? (
        kamar.length === 0 ? (
          <div className="bg-white border border-[#E0E7E4] rounded-xl">
            <EmptyState title="Belum Ada Kamar" description="Tambahkan unit asrama, blok, dan kamar untuk memulai penempatan santri." />
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {kamar.map((k) => {
              const occ = getOccupants(k.id);
              const count = occ.length || k.terisi || 0;
              const pct = Math.min(100, Math.round((count / (k.kapasitas || 1)) * 100));
              return (
                <div key={k.id} className="bg-white border border-[#E0E7E4] rounded-xl p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-base font-bold font-mono text-[#0B2A4A]">{k.nomorKamar}</p>
                        <p className="text-xs text-[#647872]">{k.namaAsrama || k.kategori} · {k.namaBlok || '-'} · Lt. {k.lantai || 1}</p>
                      </div>
                      <StatusText
                        label={k.status}
                        tone={k.status === 'Tersedia' ? 'success' : k.status === 'Penuh' ? 'info' : 'warning'}
                      />
                    </div>

                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-[#52655F]">Kapasitas Hunian</span>
                        <span className="font-mono font-semibold tabular-nums text-[#0B2A4A]">{count}/{k.kapasitas} ({pct}%)</span>
                      </div>
                      <div className="h-2 bg-[#ECF1EF] rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${pct >= 100 ? 'bg-[#0B2A4A]' : 'bg-[#046C4E]'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="mt-3 pt-3 border-t border-[#EEF2F0] flex items-center justify-between text-xs text-[#52655F]">
                      <span>PJ: {k.penanggungJawab || '-'}</span>
                      <span className="font-mono tabular-nums text-[#046C4E] font-medium">Kebersihan: {k.skorKebersihan ?? '-'}</span>
                    </div>
                  </div>

                  {canManage && (
                    <div className="flex justify-end gap-1 pt-2 border-t border-[#EEF2F0]">
                      <button type="button" onClick={() => { setEditingKamar(k); setKamarForm(k); setKamarModal(true); }} className="p-1.5 rounded-lg text-[#046C4E] hover:bg-[#ECF7F3]" title="Edit kamar">
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button type="button" onClick={async () => { if (k.id && window.confirm(`Hapus kamar ${k.nomorKamar}?`)) { await deleteDocument('kamar', k.id); await loadData(); } }} className="p-1.5 rounded-lg text-red-600 hover:bg-red-50" title="Hapus kamar">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )
      ) : tab === 'struktur' ? (
        <div className="grid lg:grid-cols-2 gap-5">
          <div className="bg-white border border-[#E0E7E4] rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-[#0B2A4A]">Unit Asrama</h2>
              {canManage && <button type="button" onClick={() => setAsramaModal(true)} className={btnSecondaryCls}>+ Tambah</button>}
            </div>
            <div className="divide-y divide-[#EEF2F0]">
              {asrama.length === 0 ? <p className="text-xs text-[#647872] py-4">Belum ada data asrama.</p> : asrama.map((a) => (
                <div key={a.id} className="py-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[#0B2A4A]">{a.nama}</p>
                    <p className="text-xs text-[#647872]">{a.kode} · {a.kategori} · PJ: {a.penanggungJawab || '-'}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-white border border-[#E0E7E4] rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-[#0B2A4A]">Blok & Gedung</h2>
              {canManage && <button type="button" onClick={() => { setBlokForm({ asramaId: asrama[0]?.id || '', kode: '', namaBlok: '', gedung: '', jumlahLantai: 2 }); setBlokModal(true); }} className={btnSecondaryCls}>+ Tambah</button>}
            </div>
            <div className="divide-y divide-[#EEF2F0]">
              {blok.length === 0 ? <p className="text-xs text-[#647872] py-4">Belum ada data blok.</p> : blok.map((b) => (
                <div key={b.id} className="py-3">
                  <p className="text-sm font-semibold text-[#0B2A4A]">{b.namaBlok}</p>
                  <p className="text-xs text-[#647872]">{b.kode} · {b.gedung} · {b.jumlahLantai || 1} lantai</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : tab === 'mutasi' ? (
        <div className="bg-white border border-[#E0E7E4] rounded-xl overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F5F8F7] border-b border-[#E0E7E4] text-xs font-semibold text-[#334640]">
              <tr>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3">Nama Santri</th>
                <th className="px-4 py-3">Jenis</th>
                <th className="px-4 py-3">Kamar Asal → Tujuan</th>
                <th className="px-4 py-3">Keterangan</th>
                <th className="px-4 py-3">Petugas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F0]">
              {mutasi.length === 0 ? <tr><td colSpan={6} className="text-center py-8 text-xs text-[#647872]">Belum ada riwayat penempatan.</td></tr> : mutasi.map((m) => (
                <tr key={m.id}>
                  <td className="px-4 py-3 text-xs font-mono tabular-nums">{formatTanggal(m.tanggal)}</td>
                  <td className="px-4 py-3 font-medium text-[#0B2A4A]">{m.namaSantri}</td>
                  <td className="px-4 py-3 text-xs">{m.jenis}</td>
                  <td className="px-4 py-3 font-mono text-xs">{m.kamarAsal || '-'} → {m.kamarTujuan}</td>
                  <td className="px-4 py-3 text-xs text-[#52655F]">{m.keterangan || '-'}</td>
                  <td className="px-4 py-3 text-xs">{m.petugas || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white border border-[#E0E7E4] rounded-xl overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F5F8F7] border-b border-[#E0E7E4] text-xs font-semibold text-[#334640]">
              <tr>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3">Kamar</th>
                <th className="px-4 py-3 text-right">Skor</th>
                <th className="px-4 py-3">Predikat</th>
                <th className="px-4 py-3">Catatan</th>
                <th className="px-4 py-3">Penilai</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F0]">
              {kebersihan.length === 0 ? <tr><td colSpan={6} className="text-center py-8 text-xs text-[#647872]">Belum ada data penilaian kebersihan.</td></tr> : kebersihan.map((kb) => (
                <tr key={kb.id}>
                  <td className="px-4 py-3 text-xs font-mono tabular-nums">{formatTanggal(kb.tanggal)}</td>
                  <td className="px-4 py-3 font-mono font-semibold text-[#0B2A4A]">{kb.nomorKamar}</td>
                  <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-[#046C4E]">{kb.skor}</td>
                  <td className="px-4 py-3">
                    <StatusText label={kb.predikat} tone={kb.skor >= 90 ? 'success' : kb.skor >= 75 ? 'info' : kb.skor >= 60 ? 'warning' : 'danger'} />
                  </td>
                  <td className="px-4 py-3 text-xs text-[#52655F]">{kb.catatan || '-'}</td>
                  <td className="px-4 py-3 text-xs">{kb.penilai || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modals */}
      <Modal open={kamarModal} onClose={() => setKamarModal(false)} title={editingKamar ? 'Edit Kamar' : 'Tambah Kamar Baru'} maxWidth="max-w-lg">
        <form onSubmit={handleSaveKamar} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Nomor Kamar" required><input className={inputCls} value={kamarForm.nomorKamar} onChange={(e) => setKamarForm({ ...kamarForm, nomorKamar: e.target.value })} placeholder="PA-101" required /></Field>
            <Field label="Kategori" required>
              <select className={inputCls} value={kamarForm.kategori} onChange={(e) => setKamarForm({ ...kamarForm, kategori: e.target.value as 'Putra' | 'Putri' })}>
                <option value="Putra">Putra</option>
                <option value="Putri">Putri</option>
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Unit Asrama">
              <select className={inputCls} value={kamarForm.asramaId || ''} onChange={(e) => setKamarForm({ ...kamarForm, asramaId: e.target.value })}>
                <option value="">-- Pilih --</option>
                {asrama.map((a) => <option key={a.id} value={a.id}>{a.nama}</option>)}
              </select>
            </Field>
            <Field label="Blok">
              <select className={inputCls} value={kamarForm.blokId || ''} onChange={(e) => setKamarForm({ ...kamarForm, blokId: e.target.value })}>
                <option value="">-- Pilih --</option>
                {blok.map((b) => <option key={b.id} value={b.id}>{b.namaBlok}</option>)}
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Lantai"><input type="number" min={1} max={10} className={inputCls} value={kamarForm.lantai ?? 1} onChange={(e) => setKamarForm({ ...kamarForm, lantai: Number(e.target.value) })} /></Field>
            <Field label="Kapasitas"><input type="number" min={1} max={40} className={inputCls} value={kamarForm.kapasitas} onChange={(e) => setKamarForm({ ...kamarForm, kapasitas: Number(e.target.value) })} /></Field>
            <Field label="Status">
              <select className={inputCls} value={kamarForm.status} onChange={(e) => setKamarForm({ ...kamarForm, status: e.target.value as Kamar['status'] })}>
                <option value="Tersedia">Tersedia</option>
                <option value="Penuh">Penuh</option>
                <option value="Perbaikan">Perbaikan</option>
                <option value="Nonaktif">Nonaktif</option>
              </select>
            </Field>
          </div>
          <Field label="Penanggung Jawab Kamar"><input className={inputCls} value={kamarForm.penanggungJawab || ''} onChange={(e) => setKamarForm({ ...kamarForm, penanggungJawab: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setKamarModal(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}>Simpan</button>
          </div>
        </form>
      </Modal>

      <Modal open={mutasiModal} onClose={() => setMutasiModal(false)} title="Penempatan & Mutasi Kamar" maxWidth="max-w-md">
        <form onSubmit={handleSaveMutasi} className="space-y-3.5">
          <Field label="Pilih Santri" required>
            <select className={inputCls} value={mutasiForm.santriId} onChange={(e) => setMutasiForm({ ...mutasiForm, santriId: e.target.value })} required>
              <option value="">-- Pilih Santri --</option>
              {santri.map((s) => <option key={s.id} value={s.id}>{s.namaLengkap} (Kamar: {s.nomorKamar || '-'})</option>)}
            </select>
          </Field>
          <Field label="Jenis" required>
            <select className={inputCls} value={mutasiForm.jenis} onChange={(e) => setMutasiForm({ ...mutasiForm, jenis: e.target.value as PenempatanSantri['jenis'] })}>
              <option value="Penempatan Baru">Penempatan Baru</option>
              <option value="Mutasi">Mutasi</option>
              <option value="Keluar">Keluar</option>
            </select>
          </Field>
          <Field label="Kamar Tujuan" required>
            <select className={inputCls} value={mutasiForm.kamarTujuanId} onChange={(e) => setMutasiForm({ ...mutasiForm, kamarTujuanId: e.target.value })} required>
              <option value="">-- Pilih Kamar --</option>
              {kamar.map((k) => <option key={k.id} value={k.id}>{k.nomorKamar} ({k.kategori})</option>)}
            </select>
          </Field>
          <Field label="Keterangan"><input className={inputCls} value={mutasiForm.keterangan} onChange={(e) => setMutasiForm({ ...mutasiForm, keterangan: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setMutasiModal(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}>Proses</button>
          </div>
        </form>
      </Modal>

      <Modal open={kebModal} onClose={() => setKebModal(false)} title="Penilaian Kebersihan Kamar" maxWidth="max-w-md">
        <form onSubmit={handleSaveKebersihan} className="space-y-3.5">
          <Field label="Pilih Kamar" required>
            <select className={inputCls} value={kebForm.kamarId} onChange={(e) => setKebForm({ ...kebForm, kamarId: e.target.value })} required>
              <option value="">-- Pilih Kamar --</option>
              {kamar.map((k) => <option key={k.id} value={k.id}>{k.nomorKamar}</option>)}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Tanggal"><input type="date" className={inputCls} value={kebForm.tanggal} onChange={(e) => setKebForm({ ...kebForm, tanggal: e.target.value })} /></Field>
            <Field label="Skor (0–100)"><input type="number" min={0} max={100} className={inputCls} value={kebForm.skor} onChange={(e) => setKebForm({ ...kebForm, skor: Number(e.target.value) })} /></Field>
          </div>
          <Field label="Catatan Inspeksi"><textarea rows={2} className={inputCls} value={kebForm.catatan} onChange={(e) => setKebForm({ ...kebForm, catatan: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setKebModal(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}>Simpan Nilai</button>
          </div>
        </form>
      </Modal>

      <Modal open={asramaModal} onClose={() => setAsramaModal(false)} title="Tambah Unit Asrama" maxWidth="max-w-md">
        <form onSubmit={handleSaveAsrama} className="space-y-3.5">
          <Field label="Kode" required><input className={inputCls} value={asramaForm.kode} onChange={(e) => setAsramaForm({ ...asramaForm, kode: e.target.value })} placeholder="ASR-PA" required /></Field>
          <Field label="Nama Asrama" required><input className={inputCls} value={asramaForm.nama} onChange={(e) => setAsramaForm({ ...asramaForm, nama: e.target.value })} required /></Field>
          <Field label="Kategori"><select className={inputCls} value={asramaForm.kategori} onChange={(e) => setAsramaForm({ ...asramaForm, kategori: e.target.value as 'Putra' | 'Putri' })}><option value="Putra">Putra</option><option value="Putri">Putri</option></select></Field>
          <Field label="Penanggung Jawab"><input className={inputCls} value={asramaForm.penanggungJawab || ''} onChange={(e) => setAsramaForm({ ...asramaForm, penanggungJawab: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setAsramaModal(false)} className={btnSecondaryCls}>Batal</button><button type="submit" className={btnPrimaryCls}>Simpan</button></div>
        </form>
      </Modal>

      <Modal open={blokModal} onClose={() => setBlokModal(false)} title="Tambah Blok / Gedung" maxWidth="max-w-md">
        <form onSubmit={handleSaveBlok} className="space-y-3.5">
          <Field label="Unit Asrama" required><select className={inputCls} value={blokForm.asramaId} onChange={(e) => setBlokForm({ ...blokForm, asramaId: e.target.value })} required><option value="">-- Pilih --</option>{asrama.map((a) => <option key={a.id} value={a.id}>{a.nama}</option>)}</select></Field>
          <Field label="Kode Blok" required><input className={inputCls} value={blokForm.kode} onChange={(e) => setBlokForm({ ...blokForm, kode: e.target.value })} placeholder="BLK-A" required /></Field>
          <Field label="Nama Blok" required><input className={inputCls} value={blokForm.namaBlok} onChange={(e) => setBlokForm({ ...blokForm, namaBlok: e.target.value })} required /></Field>
          <Field label="Nama Gedung" required><input className={inputCls} value={blokForm.gedung} onChange={(e) => setBlokForm({ ...blokForm, gedung: e.target.value })} required /></Field>
          <Field label="Jumlah Lantai"><input type="number" min={1} max={10} className={inputCls} value={blokForm.jumlahLantai ?? 2} onChange={(e) => setBlokForm({ ...blokForm, jumlahLantai: Number(e.target.value) })} /></Field>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setBlokModal(false)} className={btnSecondaryCls}>Batal</button><button type="submit" className={btnPrimaryCls}>Simpan</button></div>
        </form>
      </Modal>
    </div>
  );
};
