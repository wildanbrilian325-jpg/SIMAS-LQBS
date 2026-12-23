import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Pill, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { createDocument, listCollection, listScopedForRole, logActivity, updateDocument } from '../../lib/db.ts';
import { formatTanggal, todayISO } from '../../lib/constants.ts';
import type { Kesehatan, Obat, Santri } from '../../types/index.ts';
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

export const KesehatanModule: React.FC = () => {
  const { profile, effectiveRole, notify } = useAuth();
  const [tab, setTab] = useState<'rekam' | 'obat'>('rekam');
  const [loading, setLoading] = useState(true);

  const [kesehatan, setKesehatan] = useState<Kesehatan[]>([]);
  const [obat, setObat] = useState<Obat[]>([]);
  const [santri, setSantri] = useState<Santri[]>([]);

  const [medModal, setMedModal] = useState(false);
  const [medForm, setMedForm] = useState({
    santriId: '',
    tanggal: todayISO(),
    keluhan: '',
    pemeriksaan: '',
    diagnosis: '',
    obatDiberikan: '',
    jadwalKontrol: '',
    rujukan: '',
    status: 'Rawat UKS' as Kesehatan['status'],
  });

  const [obatModal, setObatModal] = useState(false);
  const [obatForm, setObatForm] = useState<Obat>({ kode: '', namaObat: '', kategori: 'Umum', stok: 0, satuan: 'Tablet', kadaluarsa: '', keterangan: '' });

  const canManage = ['superadmin', 'kesehatan', 'admin_asrama'].includes(effectiveRole);
  const canManageObat = ['superadmin', 'kesehatan'].includes(effectiveRole);
  const isStaff = !['wali_santri', 'santri'].includes(effectiveRole);

  const loadData = useCallback(async () => {
    if (!profile?.uid) return;
    setLoading(true);
    try {
      const [k, o, s] = await Promise.all([
        listScopedForRole<Kesehatan>('kesehatan', effectiveRole, profile.uid, 200),
        isStaff ? listCollection<Obat>('obat', [], 100) : Promise.resolve([]),
        listScopedForRole<Santri>('santri', effectiveRole, profile.uid, 200),
      ]);
      setKesehatan(k);
      setObat(o);
      setSantri(s);
    } catch {
      notify('Gagal memuat data kesehatan.', 'error');
    } finally {
      setLoading(false);
    }
  }, [effectiveRole, isStaff, notify, profile?.uid]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSaveMed = async (e: React.FormEvent) => {
    e.preventDefault();
    const s = santri.find((x) => x.id === medForm.santriId);
    if (!s) { notify('Pilih santri.', 'error'); return; }
    try {
      await createDocument('kesehatan', {
        santriId: s.id!,
        namaSantri: s.namaLengkap,
        kelas: s.kelas,
        tanggal: medForm.tanggal,
        keluhan: medForm.keluhan,
        pemeriksaan: medForm.pemeriksaan,
        diagnosis: medForm.diagnosis,
        obatDiberikan: medForm.obatDiberikan,
        jadwalKontrol: medForm.jadwalKontrol,
        rujukan: medForm.rujukan,
        status: medForm.status,
        petugas: profile?.displayName || '',
        waliUid: s.waliUid || '',
        santriUid: s.santriUid || '',
      });
      await logActivity(profile?.displayName || '', effectiveRole, 'REKAM_MEDIS', 'Kesehatan', `${s.namaLengkap} — ${medForm.diagnosis}`);
      notify('Rekam medis berhasil disimpan.', 'success');
      setMedModal(false);
      await loadData();
    } catch {
      notify('Gagal menyimpan data pemeriksaan.', 'error');
    }
  };

  const handleSaveObat = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createDocument('obat', { ...obatForm, stok: Number(obatForm.stok) || 0 });
      notify('Data obat UKS berhasil ditambahkan.', 'success');
      setObatModal(false);
      await loadData();
    } catch {
      notify('Gagal menyimpan obat.', 'error');
    }
  };

  const handleMarkSembuh = async (k: Kesehatan) => {
    if (!k.id) return;
    try {
      await updateDocument('kesehatan', k.id, { status: 'Sembuh' });
      notify(`Status kesehatan ${k.namaSantri} diperbarui menjadi Sembuh.`, 'success');
      await loadData();
    } catch {
      notify('Gagal memperbarui status kesehatan.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Kesehatan Santri & UKS"
        subtitle="Kelola pemeriksaan kesehatan, riwayat pengobatan, jadwal kontrol, rujukan, dan stok obat."
        actions={
          <>
            {canManageObat && (
              <button type="button" onClick={() => setObatModal(true)} className={btnSecondaryCls}>
                <Pill className="w-4 h-4" /> Tambah Obat
              </button>
            )}
            {canManage && (
              <button type="button" onClick={() => { setMedForm({ ...medForm, santriId: santri[0]?.id || '' }); setMedModal(true); }} className={btnPrimaryCls}>
                <Plus className="w-4 h-4" /> Catat Pemeriksaan
              </button>
            )}
          </>
        }
      />

      {isStaff && (
        <div className="flex gap-1 p-1 bg-[#EBF0EE] rounded-lg w-fit">
          <button type="button" onClick={() => setTab('rekam')} className={`px-3.5 py-1.5 text-xs font-medium rounded-md ${tab === 'rekam' ? 'bg-white text-[#0B2A4A] shadow-xs' : 'text-[#52655F]'}`}>Rekam Medis Santri</button>
          <button type="button" onClick={() => setTab('obat')} className={`px-3.5 py-1.5 text-xs font-medium rounded-md ${tab === 'obat' ? 'bg-white text-[#0B2A4A] shadow-xs' : 'text-[#52655F]'}`}>Stok Obat UKS</button>
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-[#E0E7E4] rounded-xl"><LoadingRows /></div>
      ) : tab === 'rekam' ? (
        <div className="bg-white border border-[#E0E7E4] rounded-xl overflow-x-auto">
          {kesehatan.length === 0 ? (
            <EmptyState title="Belum Ada Rekam Medis" description="Catatan santri sakit dan pemeriksaan UKS akan ditampilkan di sini." />
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F5F8F7] border-b border-[#E0E7E4] text-xs font-semibold text-[#334640]">
                <tr>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Santri</th>
                  <th className="px-4 py-3">Keluhan & Pemeriksaan</th>
                  <th className="px-4 py-3">Diagnosis & Obat</th>
                  <th className="px-4 py-3">Kontrol / Rujukan</th>
                  <th className="px-4 py-3">Status</th>
                  {canManage && <th className="px-4 py-3 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F0]">
                {kesehatan.map((k) => (
                  <tr key={k.id}>
                    <td className="px-4 py-3 text-xs font-mono tabular-nums">{formatTanggal(k.tanggal)}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[#0B2A4A]">{k.namaSantri}</div>
                      <div className="text-xs text-[#647872]">{k.kelas || '-'}</div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-medium text-[#11221D]">{k.keluhan}</div>
                      <div className="text-[#647872]">{k.pemeriksaan || '-'}</div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-semibold text-[#0B2A4A]">{k.diagnosis}</div>
                      <div className="text-[#046C4E]">{k.obatDiberikan || '-'}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#52655F]">
                      <div>Kontrol: {k.jadwalKontrol || '-'}</div>
                      <div>Rujukan: {k.rujukan || '-'}</div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusText label={k.status} tone={k.status === 'Sembuh' ? 'success' : k.status === 'Dirujuk' ? 'danger' : 'warning'} />
                    </td>
                    {canManage && (
                      <td className="px-4 py-3 text-right">
                        {k.status !== 'Sembuh' && (
                          <button type="button" onClick={() => handleMarkSembuh(k)} className="p-1.5 rounded-lg text-[#046C4E] hover:bg-[#ECF7F3]" title="Tandai Sembuh">
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ) : (
        <div className="bg-white border border-[#E0E7E4] rounded-xl overflow-x-auto">
          {obat.length === 0 ? (
            <EmptyState title="Belum Ada Data Obat" description="Tambahkan persediaan obat UKS pesantren." />
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F5F8F7] border-b border-[#E0E7E4] text-xs font-semibold text-[#334640]">
                <tr>
                  <th className="px-4 py-3">Kode</th>
                  <th className="px-4 py-3">Nama Obat</th>
                  <th className="px-4 py-3">Kategori</th>
                  <th className="px-4 py-3 text-right">Stok</th>
                  <th className="px-4 py-3">Kadaluarsa</th>
                  <th className="px-4 py-3">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F0]">
                {obat.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-3 font-mono text-xs">{o.kode}</td>
                    <td className="px-4 py-3 font-medium text-[#0B2A4A]">{o.namaObat}</td>
                    <td className="px-4 py-3 text-xs">{o.kategori || '-'}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold">
                      <span className={o.stok < 15 ? 'text-red-700' : 'text-[#046C4E]'}>{o.stok}</span> {o.satuan}
                    </td>
                    <td className="px-4 py-3 text-xs font-mono">{o.kadaluarsa || '-'}</td>
                    <td className="px-4 py-3 text-xs text-[#52655F]">{o.keterangan || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Modal Pemeriksaan */}
      <Modal open={medModal} onClose={() => setMedModal(false)} title="Catat Pemeriksaan Kesehatan Santri" maxWidth="max-w-lg">
        <form onSubmit={handleSaveMed} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Santri" required>
              <select className={inputCls} value={medForm.santriId} onChange={(e) => setMedForm({ ...medForm, santriId: e.target.value })} required>
                <option value="">-- Pilih --</option>
                {santri.map((s) => <option key={s.id} value={s.id}>{s.namaLengkap}</option>)}
              </select>
            </Field>
            <Field label="Tanggal"><input type="date" className={inputCls} value={medForm.tanggal} onChange={(e) => setMedForm({ ...medForm, tanggal: e.target.value })} /></Field>
          </div>
          <Field label="Keluhan Utama" required><input className={inputCls} value={medForm.keluhan} onChange={(e) => setMedForm({ ...medForm, keluhan: e.target.value })} required /></Field>
          <Field label="Hasil Pemeriksaan (Suhu, Tensi, dll)"><input className={inputCls} value={medForm.pemeriksaan} onChange={(e) => setMedForm({ ...medForm, pemeriksaan: e.target.value })} /></Field>
          <Field label="Diagnosis / Catatan Petugas" required><input className={inputCls} value={medForm.diagnosis} onChange={(e) => setMedForm({ ...medForm, diagnosis: e.target.value })} required /></Field>
          <Field label="Obat yang Diberikan"><input className={inputCls} value={medForm.obatDiberikan} onChange={(e) => setMedForm({ ...medForm, obatDiberikan: e.target.value })} /></Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Jadwal Kontrol"><input type="date" className={inputCls} value={medForm.jadwalKontrol} onChange={(e) => setMedForm({ ...medForm, jadwalKontrol: e.target.value })} /></Field>
            <Field label="Rujukan Faskes"><input className={inputCls} value={medForm.rujukan} onChange={(e) => setMedForm({ ...medForm, rujukan: e.target.value })} /></Field>
            <Field label="Status">
              <select className={inputCls} value={medForm.status} onChange={(e) => setMedForm({ ...medForm, status: e.target.value as Kesehatan['status'] })}>
                <option value="Rawat UKS">Rawat UKS</option>
                <option value="Kontrol">Kontrol</option>
                <option value="Dirujuk">Dirujuk</option>
                <option value="Sembuh">Sembuh</option>
              </select>
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setMedModal(false)} className={btnSecondaryCls}>Batal</button><button type="submit" className={btnPrimaryCls}>Simpan Rekam Medis</button></div>
        </form>
      </Modal>

      {/* Modal Obat */}
      <Modal open={obatModal} onClose={() => setObatModal(false)} title="Tambah Persediaan Obat UKS" maxWidth="max-w-md">
        <form onSubmit={handleSaveObat} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Kode Obat" required><input className={inputCls} value={obatForm.kode} onChange={(e) => setObatForm({ ...obatForm, kode: e.target.value })} placeholder="OBT-005" required /></Field>
            <Field label="Kategori"><input className={inputCls} value={obatForm.kategori || ''} onChange={(e) => setObatForm({ ...obatForm, kategori: e.target.value })} /></Field>
          </div>
          <Field label="Nama Obat" required><input className={inputCls} value={obatForm.namaObat} onChange={(e) => setObatForm({ ...obatForm, namaObat: e.target.value })} required /></Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Stok"><input type="number" min={0} className={inputCls} value={obatForm.stok} onChange={(e) => setObatForm({ ...obatForm, stok: Number(e.target.value) })} /></Field>
            <Field label="Satuan" required><input className={inputCls} value={obatForm.satuan} onChange={(e) => setObatForm({ ...obatForm, satuan: e.target.value })} required /></Field>
            <Field label="Kadaluarsa"><input type="date" className={inputCls} value={obatForm.kadaluarsa || ''} onChange={(e) => setObatForm({ ...obatForm, kadaluarsa: e.target.value })} /></Field>
          </div>
          <Field label="Keterangan"><input className={inputCls} value={obatForm.keterangan || ''} onChange={(e) => setObatForm({ ...obatForm, keterangan: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setObatModal(false)} className={btnSecondaryCls}>Batal</button><button type="submit" className={btnPrimaryCls}>Simpan</button></div>
        </form>
      </Modal>
    </div>
  );
};
