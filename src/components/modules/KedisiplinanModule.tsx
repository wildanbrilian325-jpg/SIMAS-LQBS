import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { createDocument, deleteDocument, listCollection, listScopedForRole, logActivity, updateDocument } from '../../lib/db.ts';
import { CONTOH_PELANGGARAN, formatTanggal, todayISO } from '../../lib/constants.ts';
import type { Pelanggaran, Pembinaan, Santri } from '../../types/index.ts';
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

export const KedisiplinanModule: React.FC = () => {
  const { profile, effectiveRole, notify } = useAuth();
  const [tab, setTab] = useState<'pelanggaran' | 'pembinaan'>('pelanggaran');
  const [loading, setLoading] = useState(true);

  const [pelanggaran, setPelanggaran] = useState<Pelanggaran[]>([]);
  const [pembinaan, setPembinaan] = useState<Pembinaan[]>([]);
  const [santri, setSantri] = useState<Santri[]>([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    santriId: '',
    tanggal: todayISO(),
    kategori: 'Ringan' as Pelanggaran['kategori'],
    jenis: CONTOH_PELANGGARAN[0].jenis,
    poin: CONTOH_PELANGGARAN[0].poin,
    kronologi: '',
    tindakanPembinaan: '',
    buktiCatatan: '',
  });

  const [pmbModal, setPmbModal] = useState(false);
  const [pmbForm, setPmbForm] = useState({
    santriId: '',
    pelanggaranId: '',
    tanggal: todayISO(),
    bentukPembinaan: '',
    catatanHasil: '',
    tindakLanjut: '',
  });

  const canManage = ['superadmin', 'admin_asrama', 'musyrif', 'wali_kelas'].includes(effectiveRole);
  const isStaff = !['wali_santri', 'santri'].includes(effectiveRole);

  const loadData = useCallback(async () => {
    if (!profile?.uid) return;
    setLoading(true);
    try {
      const [p, pb, s] = await Promise.all([
        listScopedForRole<Pelanggaran>('pelanggaran', effectiveRole, profile.uid, 200),
        isStaff ? listCollection<Pembinaan>('pembinaan', [], 150) : Promise.resolve([]),
        listScopedForRole<Santri>('santri', effectiveRole, profile.uid, 200),
      ]);
      setPelanggaran(p);
      setPembinaan(pb);
      setSantri(s);
    } catch {
      notify('Gagal memuat data kedisiplinan.', 'error');
    } finally {
      setLoading(false);
    }
  }, [effectiveRole, isStaff, notify, profile?.uid]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSavePelanggaran = async (e: React.FormEvent) => {
    e.preventDefault();
    const s = santri.find((x) => x.id === form.santriId);
    if (!s) { notify('Pilih santri terlebih dahulu.', 'error'); return; }
    try {
      const poin = Number(form.poin) || 0;
      await createDocument('pelanggaran', {
        santriId: s.id!,
        namaSantri: s.namaLengkap,
        kelas: s.kelas,
        tanggal: form.tanggal,
        kategori: form.kategori,
        jenis: form.jenis,
        poin,
        pelapor: profile?.displayName || '',
        kronologi: form.kronologi,
        tindakanPembinaan: form.tindakanPembinaan,
        buktiCatatan: form.buktiCatatan,
        status: 'Dilaporkan',
        waliUid: s.waliUid || '',
        santriUid: s.santriUid || '',
      });
      await updateDocument('santri', s.id!, {
        poinPelanggaran: (s.poinPelanggaran || 0) + poin,
        updatedAt: new Date().toISOString(),
      });
      await logActivity(profile?.displayName || '', effectiveRole, 'PELANGGARAN', 'Kedisiplinan', `${s.namaLengkap} — ${form.jenis} (+${poin} poin)`);
      notify('Catatan pelanggaran berhasil disimpan.', 'success');
      setModalOpen(false);
      await loadData();
    } catch {
      notify('Gagal menyimpan catatan pelanggaran.', 'error');
    }
  };

  const handleMarkSelesai = async (p: Pelanggaran) => {
    if (!p.id) return;
    try {
      await updateDocument('pelanggaran', p.id, { status: 'Selesai' });
      notify('Status pelanggaran diperbarui menjadi Selesai.', 'success');
      await loadData();
    } catch {
      notify('Gagal memperbarui status.', 'error');
    }
  };

  const handleSavePembinaan = async (e: React.FormEvent) => {
    e.preventDefault();
    const s = santri.find((x) => x.id === pmbForm.santriId);
    if (!s) { notify('Pilih santri terlebih dahulu.', 'error'); return; }
    try {
      await createDocument('pembinaan', {
        santriId: s.id!,
        namaSantri: s.namaLengkap,
        pelanggaranId: pmbForm.pelanggaranId,
        tanggal: pmbForm.tanggal,
        pembina: profile?.displayName || '',
        bentukPembinaan: pmbForm.bentukPembinaan,
        catatanHasil: pmbForm.catatanHasil,
        tindakLanjut: pmbForm.tindakLanjut,
      });
      if (pmbForm.pelanggaranId) {
        await updateDocument('pelanggaran', pmbForm.pelanggaranId, { status: 'Dalam Pembinaan' });
      }
      notify('Catatan pembinaan berhasil disimpan.', 'success');
      setPmbModal(false);
      await loadData();
    } catch {
      notify('Gagal menyimpan pembinaan.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Manajemen Kedisiplinan"
        subtitle="Catatan pelanggaran ringan, sedang, berat, poin kedisiplinan, dan tindak lanjut pembinaan."
        actions={
          canManage ? (
            <>
              <button type="button" onClick={() => { setPmbForm({ santriId: santri[0]?.id || '', pelanggaranId: '', tanggal: todayISO(), bentukPembinaan: '', catatanHasil: '', tindakLanjut: '' }); setPmbModal(true); }} className={btnSecondaryCls}>
                <Plus className="w-4 h-4" /> Catat Pembinaan
              </button>
              <button type="button" onClick={() => { setForm({ ...form, santriId: santri[0]?.id || '' }); setModalOpen(true); }} className={btnPrimaryCls}>
                <Plus className="w-4 h-4" /> Input Pelanggaran
              </button>
            </>
          ) : undefined
        }
      />

      {isStaff && (
        <div className="flex gap-1 p-1 bg-[#EBF0EE] rounded-lg w-fit">
          <button type="button" onClick={() => setTab('pelanggaran')} className={`px-3.5 py-1.5 text-xs font-medium rounded-md ${tab === 'pelanggaran' ? 'bg-white text-[#0B2A4A] shadow-xs' : 'text-[#52655F]'}`}>
            Daftar Pelanggaran
          </button>
          <button type="button" onClick={() => setTab('pembinaan')} className={`px-3.5 py-1.5 text-xs font-medium rounded-md ${tab === 'pembinaan' ? 'bg-white text-[#0B2A4A] shadow-xs' : 'text-[#52655F]'}`}>
            Riwayat Pembinaan
          </button>
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-[#E0E7E4] rounded-xl"><LoadingRows /></div>
      ) : tab === 'pelanggaran' ? (
        <div className="bg-white border border-[#E0E7E4] rounded-xl overflow-x-auto">
          {pelanggaran.length === 0 ? (
            <EmptyState title="Belum Ada Pelanggaran" description="Semua catatan pelanggaran disiplin santri akan muncul di sini." />
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F5F8F7] border-b border-[#E0E7E4] text-xs font-semibold text-[#334640]">
                <tr>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Santri</th>
                  <th className="px-4 py-3">Kategori</th>
                  <th className="px-4 py-3">Jenis Pelanggaran</th>
                  <th className="px-4 py-3 text-right">Poin</th>
                  <th className="px-4 py-3">Pelapor</th>
                  <th className="px-4 py-3">Status</th>
                  {canManage && <th className="px-4 py-3 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F0]">
                {pelanggaran.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 text-xs font-mono tabular-nums">{formatTanggal(p.tanggal)}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[#0B2A4A]">{p.namaSantri}</div>
                      <div className="text-xs text-[#647872]">{p.kelas || '-'}</div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusText label={p.kategori} tone={p.kategori === 'Berat' ? 'danger' : p.kategori === 'Sedang' ? 'warning' : 'neutral'} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-sm text-[#11221D]">{p.jenis}</div>
                      {p.tindakanPembinaan && <div className="text-xs text-[#647872]">Pembinaan: {p.tindakanPembinaan}</div>}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-red-700">+{p.poin}</td>
                    <td className="px-4 py-3 text-xs text-[#52655F]">{p.pelapor || '-'}</td>
                    <td className="px-4 py-3">
                      <StatusText label={p.status} tone={p.status === 'Selesai' ? 'success' : p.status === 'Dalam Pembinaan' ? 'info' : 'warning'} />
                    </td>
                    {canManage && (
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1">
                          {p.status !== 'Selesai' && (
                            <button type="button" onClick={() => handleMarkSelesai(p)} className="p-1.5 rounded-lg text-[#046C4E] hover:bg-[#ECF7F3]" title="Tandai Selesai">
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                          )}
                          {['superadmin', 'admin_asrama'].includes(effectiveRole) && (
                            <button type="button" onClick={async () => { if (p.id && window.confirm('Hapus catatan?')) { await deleteDocument('pelanggaran', p.id); await loadData(); } }} className="p-1.5 rounded-lg text-red-600 hover:bg-red-50" title="Hapus">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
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
          {pembinaan.length === 0 ? (
            <EmptyState title="Belum Ada Catatan Pembinaan" description="Catat konseling atau tindakan pembinaan santri di sini." />
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F5F8F7] border-b border-[#E0E7E4] text-xs font-semibold text-[#334640]">
                <tr>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Santri</th>
                  <th className="px-4 py-3">Bentuk Pembinaan</th>
                  <th className="px-4 py-3">Hasil / Catatan</th>
                  <th className="px-4 py-3">Tindak Lanjut</th>
                  <th className="px-4 py-3">Pembina</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F0]">
                {pembinaan.map((pb) => (
                  <tr key={pb.id}>
                    <td className="px-4 py-3 text-xs font-mono tabular-nums">{formatTanggal(pb.tanggal)}</td>
                    <td className="px-4 py-3 font-medium text-[#0B2A4A]">{pb.namaSantri}</td>
                    <td className="px-4 py-3 text-sm">{pb.bentukPembinaan}</td>
                    <td className="px-4 py-3 text-xs text-[#52655F]">{pb.catatanHasil || '-'}</td>
                    <td className="px-4 py-3 text-xs text-[#52655F]">{pb.tindakLanjut || '-'}</td>
                    <td className="px-4 py-3 text-xs">{pb.pembina}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Modal Input Pelanggaran */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Input Pelanggaran Santri" maxWidth="max-w-lg">
        <form onSubmit={handleSavePelanggaran} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Santri" required>
              <select className={inputCls} value={form.santriId} onChange={(e) => setForm({ ...form, santriId: e.target.value })} required>
                <option value="">-- Pilih Santri --</option>
                {santri.map((s) => <option key={s.id} value={s.id}>{s.namaLengkap}</option>)}
              </select>
            </Field>
            <Field label="Tanggal Kejadian"><input type="date" className={inputCls} value={form.tanggal} onChange={(e) => setForm({ ...form, tanggal: e.target.value })} /></Field>
          </div>
          <Field label="Template Jenis Pelanggaran">
            <select
              className={inputCls}
              value={form.jenis}
              onChange={(e) => {
                const found = CONTOH_PELANGGARAN.find((c) => c.jenis === e.target.value);
                setForm({ ...form, jenis: e.target.value, kategori: found?.kategori || form.kategori, poin: found?.poin || form.poin });
              }}
            >
              {CONTOH_PELANGGARAN.map((c) => <option key={c.jenis} value={c.jenis}>{c.jenis} ({c.kategori} · {c.poin} poin)</option>)}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Kategori">
              <select className={inputCls} value={form.kategori} onChange={(e) => setForm({ ...form, kategori: e.target.value as Pelanggaran['kategori'] })}>
                <option value="Ringan">Ringan</option>
                <option value="Sedang">Sedang</option>
                <option value="Berat">Berat</option>
              </select>
            </Field>
            <Field label="Poin"><input type="number" min={1} max={200} className={inputCls} value={form.poin} onChange={(e) => setForm({ ...form, poin: Number(e.target.value) })} /></Field>
          </div>
          <Field label="Kronologi Kejadian"><textarea rows={2} className={inputCls} value={form.kronologi} onChange={(e) => setForm({ ...form, kronologi: e.target.value })} /></Field>
          <Field label="Tindakan Pembinaan"><input className={inputCls} value={form.tindakanPembinaan} onChange={(e) => setForm({ ...form, tindakanPembinaan: e.target.value })} /></Field>
          <Field label="Catatan / Referensi Bukti"><input className={inputCls} value={form.buktiCatatan} onChange={(e) => setForm({ ...form, buktiCatatan: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Batal</button><button type="submit" className={btnPrimaryCls}>Simpan Pelanggaran</button></div>
        </form>
      </Modal>

      {/* Modal Pembinaan */}
      <Modal open={pmbModal} onClose={() => setPmbModal(false)} title="Catat Pembinaan / Konseling" maxWidth="max-w-lg">
        <form onSubmit={handleSavePembinaan} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Santri" required>
              <select className={inputCls} value={pmbForm.santriId} onChange={(e) => setPmbForm({ ...pmbForm, santriId: e.target.value })} required>
                <option value="">-- Pilih --</option>
                {santri.map((s) => <option key={s.id} value={s.id}>{s.namaLengkap}</option>)}
              </select>
            </Field>
            <Field label="Tanggal"><input type="date" className={inputCls} value={pmbForm.tanggal} onChange={(e) => setPmbForm({ ...pmbForm, tanggal: e.target.value })} /></Field>
          </div>
          <Field label="Terkait Pelanggaran (Opsional)">
            <select className={inputCls} value={pmbForm.pelanggaranId} onChange={(e) => setPmbForm({ ...pmbForm, pelanggaranId: e.target.value })}>
              <option value="">-- Umum --</option>
              {pelanggaran.filter((p) => p.status !== 'Selesai').map((p) => <option key={p.id} value={p.id}>{p.namaSantri} — {p.jenis}</option>)}
            </select>
          </Field>
          <Field label="Bentuk Pembinaan" required><input className={inputCls} value={pmbForm.bentukPembinaan} onChange={(e) => setPmbForm({ ...pmbForm, bentukPembinaan: e.target.value })} required /></Field>
          <Field label="Hasil / Catatan"><textarea rows={2} className={inputCls} value={pmbForm.catatanHasil} onChange={(e) => setPmbForm({ ...pmbForm, catatanHasil: e.target.value })} /></Field>
          <Field label="Tindak Lanjut"><input className={inputCls} value={pmbForm.tindakLanjut} onChange={(e) => setPmbForm({ ...pmbForm, tindakLanjut: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setPmbModal(false)} className={btnSecondaryCls}>Batal</button><button type="submit" className={btnPrimaryCls}>Simpan Pembinaan</button></div>
        </form>
      </Modal>
    </div>
  );
};
