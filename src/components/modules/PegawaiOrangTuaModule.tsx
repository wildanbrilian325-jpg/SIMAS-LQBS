import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { createDocument, deleteDocument, listCollection } from '../../lib/db.ts';
import { ROLE_LIST } from '../../lib/constants.ts';
import type { OrangTua, Pegawai } from '../../types/index.ts';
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

export const PegawaiOrangTuaModule: React.FC = () => {
  const { effectiveRole, notify } = useAuth();
  const [tab, setTab] = useState<'pegawai' | 'wali'>('pegawai');
  const [loading, setLoading] = useState(true);
  const [pegawai, setPegawai] = useState<Pegawai[]>([]);
  const [ortu, setOrtu] = useState<OrangTua[]>([]);

  const [pegModal, setPegModal] = useState(false);
  const [pegForm, setPegForm] = useState<Pegawai>({
    nip: '',
    namaLengkap: '',
    jenisKelamin: 'L',
    jabatan: 'Musyrif',
    role: 'musyrif',
    noHp: '',
    email: '',
    status: 'aktif',
  });

  const canManage = ['superadmin', 'admin_asrama'].includes(effectiveRole);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [p, o] = await Promise.all([
        listCollection<Pegawai>('pegawai', [], 150),
        listCollection<OrangTua>('orang_tua', [], 200),
      ]);
      setPegawai(p);
      setOrtu(o);
    } catch {
      notify('Gagal memuat data pegawai & orang tua.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSavePeg = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createDocument('pegawai', pegForm);
      notify('Data pegawai berhasil ditambahkan.', 'success');
      setPegModal(false);
      await loadData();
    } catch {
      notify('Gagal menyimpan data pegawai.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Data Pegawai & Orang Tua / Wali"
        subtitle="Kelola musyrif, musyrifah, ustadz tahfidz, wali kelas, staf, dan kontak wali santri."
        actions={
          canManage ? (
            <button type="button" onClick={() => setPegModal(true)} className={btnPrimaryCls}>
              <Plus className="w-4 h-4" /> Tambah Pegawai
            </button>
          ) : undefined
        }
      />

      <div className="flex gap-1 p-1 bg-[#EBF0EE] rounded-lg w-fit">
        <button type="button" onClick={() => setTab('pegawai')} className={`px-3.5 py-1.5 text-xs font-medium rounded-md ${tab === 'pegawai' ? 'bg-white text-[#0B2A4A] shadow-xs' : 'text-[#52655F]'}`}>
          Pegawai & Asatidz ({pegawai.length})
        </button>
        <button type="button" onClick={() => setTab('wali')} className={`px-3.5 py-1.5 text-xs font-medium rounded-md ${tab === 'wali' ? 'bg-white text-[#0B2A4A] shadow-xs' : 'text-[#52655F]'}`}>
          Orang Tua / Wali ({ortu.length})
        </button>
      </div>

      <div className="bg-white border border-[#E0E7E4] rounded-xl overflow-x-auto">
        {loading ? (
          <LoadingRows />
        ) : tab === 'pegawai' ? (
          pegawai.length === 0 ? (
            <EmptyState title="Belum Ada Data Pegawai" description="Tambahkan data musyrif, ustadz tahfidz, bendahara, kesehatan, atau wali kelas." />
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F5F8F7] border-b border-[#E0E7E4] text-xs font-semibold text-[#334640]">
                <tr>
                  <th className="px-4 py-3">NIP</th>
                  <th className="px-4 py-3">Nama Lengkap</th>
                  <th className="px-4 py-3">Jabatan</th>
                  <th className="px-4 py-3">Kontak</th>
                  <th className="px-4 py-3">Status</th>
                  {effectiveRole === 'superadmin' && <th className="px-4 py-3 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F0]">
                {pegawai.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-mono text-xs">{p.nip || '-'}</td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#0B2A4A]">{p.namaLengkap}</div>
                      <div className="text-xs text-[#647872]">{p.jenisKelamin === 'L' ? 'Laki-laki' : 'Perempuan'}</div>
                    </td>
                    <td className="px-4 py-3 text-xs">{p.jabatan}</td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-mono">{p.noHp || '-'}</div>
                      <div className="text-[#647872]">{p.email || '-'}</div>
                    </td>
                    <td className="px-4 py-3"><StatusText label={p.status === 'aktif' ? 'Aktif' : 'Nonaktif'} tone={p.status === 'aktif' ? 'success' : 'neutral'} /></td>
                    {effectiveRole === 'superadmin' && (
                      <td className="px-4 py-3 text-right">
                        <button type="button" onClick={async () => { if (p.id && window.confirm('Hapus pegawai?')) { await deleteDocument('pegawai', p.id); await loadData(); } }} className="p-1.5 text-red-600 hover:bg-red-50 rounded">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )
        ) : ortu.length === 0 ? (
          <EmptyState title="Belum Ada Data Orang Tua" description="Data kontak wali santri akan tampil di sini." />
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F5F8F7] border-b border-[#E0E7E4] text-xs font-semibold text-[#334640]">
              <tr>
                <th className="px-4 py-3">Nama Santri</th>
                <th className="px-4 py-3">Nama Ayah / Ibu</th>
                <th className="px-4 py-3">WhatsApp</th>
                <th className="px-4 py-3">Alamat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F0]">
              {ortu.map((o) => (
                <tr key={o.id}>
                  <td className="px-4 py-3 font-medium text-[#0B2A4A]">{o.namaSantri || o.santriId}</td>
                  <td className="px-4 py-3 text-xs">{o.namaAyah} / {o.namaIbu || '-'}</td>
                  <td className="px-4 py-3 font-mono text-xs">{o.noWa}</td>
                  <td className="px-4 py-3 text-xs text-[#52655F]">{o.alamat || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal open={pegModal} onClose={() => setPegModal(false)} title="Tambah Pegawai / Asatidz" maxWidth="max-w-md">
        <form onSubmit={handleSavePeg} className="space-y-3.5">
          <Field label="NIP"><input className={inputCls} value={pegForm.nip || ''} onChange={(e) => setPegForm({ ...pegForm, nip: e.target.value })} /></Field>
          <Field label="Nama Lengkap" required><input className={inputCls} value={pegForm.namaLengkap} onChange={(e) => setPegForm({ ...pegForm, namaLengkap: e.target.value })} required /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Jenis Kelamin"><select className={inputCls} value={pegForm.jenisKelamin} onChange={(e) => setPegForm({ ...pegForm, jenisKelamin: e.target.value as 'L' | 'P' })}><option value="L">Laki-laki</option><option value="P">Perempuan</option></select></Field>
            <Field label="Peran">
              <select className={inputCls} value={pegForm.role || 'musyrif'} onChange={(e) => setPegForm({ ...pegForm, role: e.target.value })}>
                {ROLE_LIST.filter((r) => !['wali_santri', 'santri'].includes(r.code)).map((r) => <option key={r.code} value={r.code}>{r.shortLabel}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Jabatan" required><input className={inputCls} value={pegForm.jabatan} onChange={(e) => setPegForm({ ...pegForm, jabatan: e.target.value })} required /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="No. HP / WA"><input className={inputCls} value={pegForm.noHp || ''} onChange={(e) => setPegForm({ ...pegForm, noHp: e.target.value })} /></Field>
            <Field label="Email"><input type="email" className={inputCls} value={pegForm.email || ''} onChange={(e) => setPegForm({ ...pegForm, email: e.target.value })} /></Field>
          </div>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setPegModal(false)} className={btnSecondaryCls}>Batal</button><button type="submit" className={btnPrimaryCls}>Simpan</button></div>
        </form>
      </Modal>
    </div>
  );
};
