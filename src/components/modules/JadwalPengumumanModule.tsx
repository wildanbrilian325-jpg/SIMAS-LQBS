import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2, Megaphone, CalendarDays } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { createDocument, deleteDocument, listCollection } from '../../lib/db.ts';
import { formatTanggal, todayISO } from '../../lib/constants.ts';
import type { Jadwal, Pengumuman } from '../../types/index.ts';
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

export const JadwalPengumumanModule: React.FC = () => {
  const { profile, effectiveRole, notify } = useAuth();
  const [tab, setTab] = useState<'pengumuman' | 'jadwal'>('pengumuman');
  const [loading, setLoading] = useState(true);
  const [filterJenis, setFilterJenis] = useState('');

  const [pengumuman, setPengumuman] = useState<Pengumuman[]>([]);
  const [jadwal, setJadwal] = useState<Jadwal[]>([]);

  const [pgmModal, setPgmModal] = useState(false);
  const [pgmForm, setPgmForm] = useState<Pengumuman>({
    judul: '',
    isi: '',
    kategori: 'Umum',
    sasaran: 'Seluruh Santri & Wali',
    prioritas: 'Normal',
    tanggal: todayISO(),
  });

  const [jdwModal, setJdwModal] = useState(false);
  const [jdwForm, setJdwForm] = useState<Jadwal>({
    jenis: 'Harian',
    hari: 'Setiap Hari',
    waktu: '04:30 - 06:00',
    judul: '',
    penanggungJawab: '',
    lokasi: '',
    keterangan: '',
  });

  const canWritePgm = ['superadmin', 'pimpinan', 'admin_asrama', 'musyrif', 'ustadz_tahfidz', 'bendahara', 'kesehatan'].includes(effectiveRole);
  const canWriteJdw = ['superadmin', 'admin_asrama', 'musyrif', 'ustadz_tahfidz'].includes(effectiveRole);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [p, j] = await Promise.all([
        listCollection<Pengumuman>('pengumuman', [], 100),
        listCollection<Jadwal>('jadwal', [], 150),
      ]);
      setPengumuman(p);
      setJadwal(j);
    } catch {
      notify('Gagal memuat jadwal & pengumuman.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSavePgm = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createDocument('pengumuman', { ...pgmForm, penulis: profile?.displayName || '' });
      notify('Pengumuman berhasil diterbitkan.', 'success');
      setPgmModal(false);
      await loadData();
    } catch {
      notify('Gagal menyimpan pengumuman.', 'error');
    }
  };

  const handleSaveJdw = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createDocument('jadwal', jdwForm);
      notify('Jadwal berhasil ditambahkan.', 'success');
      setJdwModal(false);
      await loadData();
    } catch {
      notify('Gagal menyimpan jadwal.', 'error');
    }
  };

  const filteredJadwal = jadwal.filter((j) => !filterJenis || j.jenis === filterJenis);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Jadwal & Pengumuman Pesantren"
        subtitle="Kelola jadwal kegiatan harian, mingguan, piket kamar, kajian, olahraga, ujian, dan pengumuman resmi."
        actions={
          <>
            {canWriteJdw && (
              <button type="button" onClick={() => setJdwModal(true)} className={btnSecondaryCls}>
                <CalendarDays className="w-4 h-4" /> Tambah Jadwal
              </button>
            )}
            {canWritePgm && (
              <button type="button" onClick={() => setPgmModal(true)} className={btnPrimaryCls}>
                <Plus className="w-4 h-4" /> Buat Pengumuman
              </button>
            )}
          </>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 p-1 bg-[#EBF0EE] rounded-lg w-fit">
          <button type="button" onClick={() => setTab('pengumuman')} className={`px-3.5 py-1.5 text-xs font-medium rounded-md ${tab === 'pengumuman' ? 'bg-white text-[#0B2A4A] shadow-xs' : 'text-[#52655F]'}`}>
            Pengumuman ({pengumuman.length})
          </button>
          <button type="button" onClick={() => setTab('jadwal')} className={`px-3.5 py-1.5 text-xs font-medium rounded-md ${tab === 'jadwal' ? 'bg-white text-[#0B2A4A] shadow-xs' : 'text-[#52655F]'}`}>
            Jadwal Kegiatan ({jadwal.length})
          </button>
        </div>

        {tab === 'jadwal' && (
          <select value={filterJenis} onChange={(e) => setFilterJenis(e.target.value)} className={`${inputCls} w-auto`}>
            <option value="">Semua Jenis Jadwal</option>
            {['Harian', 'Mingguan', 'Piket Kamar', 'Kebersihan', 'Olahraga', 'Kajian', 'Ujian'].map((j) => (
              <option key={j} value={j}>{j}</option>
            ))}
          </select>
        )}
      </div>

      {loading ? (
        <div className="bg-white border border-[#E0E7E4] rounded-xl"><LoadingRows /></div>
      ) : tab === 'pengumuman' ? (
        pengumuman.length === 0 ? (
          <div className="bg-white border border-[#E0E7E4] rounded-xl"><EmptyState title="Belum Ada Pengumuman" description="Terbitkan pengumuman resmi untuk santri, wali, dan seluruh staf asrama." /></div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {pengumuman.map((p) => (
              <div key={p.id} className="bg-white border border-[#E0E7E4] rounded-xl p-5 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Megaphone className="w-4 h-4 text-[#B8860B] shrink-0" />
                      <h3 className="text-sm font-bold text-[#0B2A4A] truncate">{p.judul}</h3>
                    </div>
                    <StatusText label={p.prioritas} tone={p.prioritas === 'Mendesak' ? 'danger' : p.prioritas === 'Penting' ? 'warning' : 'neutral'} />
                  </div>
                  <p className="text-sm text-[#334640] mt-2 leading-relaxed whitespace-pre-line">{p.isi}</p>
                </div>
                <div className="pt-3 border-t border-[#EEF2F0] flex items-center justify-between text-xs text-[#647872]">
                  <span>{p.kategori} · {p.sasaran || 'Semua'} · {formatTanggal(p.tanggal)} · {p.penulis || '-'}</span>
                  {['superadmin', 'pimpinan', 'admin_asrama'].includes(effectiveRole) && (
                    <button type="button" onClick={async () => { if (p.id && window.confirm('Hapus pengumuman ini?')) { await deleteDocument('pengumuman', p.id); await loadData(); } }} className="p-1 text-red-600 hover:bg-red-50 rounded">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <div className="bg-white border border-[#E0E7E4] rounded-xl overflow-x-auto">
          {filteredJadwal.length === 0 ? (
            <EmptyState title="Belum Ada Jadwal" description="Tambahkan jadwal kegiatan harian, piket kamar, kajian, olahraga, atau ujian." />
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F5F8F7] border-b border-[#E0E7E4] text-xs font-semibold text-[#334640]">
                <tr>
                  <th className="px-4 py-3">Jenis</th>
                  <th className="px-4 py-3">Hari & Waktu</th>
                  <th className="px-4 py-3">Kegiatan</th>
                  <th className="px-4 py-3">Lokasi</th>
                  <th className="px-4 py-3">Penanggung Jawab</th>
                  {['superadmin', 'admin_asrama'].includes(effectiveRole) && <th className="px-4 py-3 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F0]">
                {filteredJadwal.map((j) => (
                  <tr key={j.id}>
                    <td className="px-4 py-3"><StatusText label={j.jenis} tone="info" /></td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-medium text-[#11221D]">{j.hari}</div>
                      <div className="font-mono text-[#647872]">{j.waktu}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#0B2A4A]">{j.judul}</div>
                      {j.keterangan && <div className="text-xs text-[#647872]">{j.keterangan}</div>}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#52655F]">{j.lokasi || '-'}</td>
                    <td className="px-4 py-3 text-xs text-[#52655F]">{j.penanggungJawab || '-'}</td>
                    {['superadmin', 'admin_asrama'].includes(effectiveRole) && (
                      <td className="px-4 py-3 text-right">
                        <button type="button" onClick={async () => { if (j.id && window.confirm('Hapus jadwal?')) { await deleteDocument('jadwal', j.id); await loadData(); } }} className="p-1.5 text-red-600 hover:bg-red-50 rounded">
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
      )}

      {/* Modals */}
      <Modal open={pgmModal} onClose={() => setPgmModal(false)} title="Buat Pengumuman Baru" maxWidth="max-w-lg">
        <form onSubmit={handleSavePgm} className="space-y-3.5">
          <Field label="Judul Pengumuman" required><input className={inputCls} value={pgmForm.judul} onChange={(e) => setPgmForm({ ...pgmForm, judul: e.target.value })} required /></Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Kategori">
              <select className={inputCls} value={pgmForm.kategori} onChange={(e) => setPgmForm({ ...pgmForm, kategori: e.target.value as Pengumuman['kategori'] })}>
                {['Umum', 'Akademik', 'Tahfidz', 'Asrama', 'Keuangan', 'Kesehatan'].map((k) => <option key={k} value={k}>{k}</option>)}
              </select>
            </Field>
            <Field label="Prioritas">
              <select className={inputCls} value={pgmForm.prioritas} onChange={(e) => setPgmForm({ ...pgmForm, prioritas: e.target.value as Pengumuman['prioritas'] })}>
                <option value="Normal">Normal</option>
                <option value="Penting">Penting</option>
                <option value="Mendesak">Mendesak</option>
              </select>
            </Field>
            <Field label="Tanggal"><input type="date" className={inputCls} value={pgmForm.tanggal} onChange={(e) => setPgmForm({ ...pgmForm, tanggal: e.target.value })} /></Field>
          </div>
          <Field label="Sasaran"><input className={inputCls} value={pgmForm.sasaran || ''} onChange={(e) => setPgmForm({ ...pgmForm, sasaran: e.target.value })} /></Field>
          <Field label="Isi Pengumuman" required><textarea rows={4} className={inputCls} value={pgmForm.isi} onChange={(e) => setPgmForm({ ...pgmForm, isi: e.target.value })} required /></Field>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setPgmModal(false)} className={btnSecondaryCls}>Batal</button><button type="submit" className={btnPrimaryCls}>Terbitkan</button></div>
        </form>
      </Modal>

      <Modal open={jdwModal} onClose={() => setJdwModal(false)} title="Tambah Jadwal Kegiatan" maxWidth="max-w-md">
        <form onSubmit={handleSaveJdw} className="space-y-3.5">
          <Field label="Jenis Jadwal">
            <select className={inputCls} value={jdwForm.jenis} onChange={(e) => setJdwForm({ ...jdwForm, jenis: e.target.value as Jadwal['jenis'] })}>
              {['Harian', 'Mingguan', 'Piket Kamar', 'Kebersihan', 'Olahraga', 'Kajian', 'Ujian'].map((j) => <option key={j} value={j}>{j}</option>)}
            </select>
          </Field>
          <Field label="Judul Kegiatan" required><input className={inputCls} value={jdwForm.judul} onChange={(e) => setJdwForm({ ...jdwForm, judul: e.target.value })} required /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Hari / Tanggal" required><input className={inputCls} value={jdwForm.hari} onChange={(e) => setJdwForm({ ...jdwForm, hari: e.target.value })} required /></Field>
            <Field label="Waktu" required><input className={inputCls} value={jdwForm.waktu} onChange={(e) => setJdwForm({ ...jdwForm, waktu: e.target.value })} required /></Field>
          </div>
          <Field label="Lokasi"><input className={inputCls} value={jdwForm.lokasi || ''} onChange={(e) => setJdwForm({ ...jdwForm, lokasi: e.target.value })} /></Field>
          <Field label="Penanggung Jawab"><input className={inputCls} value={jdwForm.penanggungJawab || ''} onChange={(e) => setJdwForm({ ...jdwForm, penanggungJawab: e.target.value })} /></Field>
          <Field label="Keterangan"><input className={inputCls} value={jdwForm.keterangan || ''} onChange={(e) => setJdwForm({ ...jdwForm, keterangan: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setJdwModal(false)} className={btnSecondaryCls}>Batal</button><button type="submit" className={btnPrimaryCls}>Simpan</button></div>
        </form>
      </Modal>
    </div>
  );
};
