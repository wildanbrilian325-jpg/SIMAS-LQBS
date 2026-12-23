import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Plus, Download, Upload, FileText, Pencil, Trash2, Eye } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { createDocument, deleteDocument, listCollection, logActivity, updateDocument } from '../../lib/db.ts';
import { exportTableToPDF, exportToExcel, parseExcelFile } from '../../lib/exportUtils.ts';
import { KELAS_LIST, PROGRAM_KEAHLIAN_LIST } from '../../lib/constants.ts';
import type { Kamar, Santri } from '../../types/index.ts';
import {
  btnDangerCls,
  btnPrimaryCls,
  btnSecondaryCls,
  EmptyState,
  Field,
  inputCls,
  LoadingRows,
  Modal,
  PageHeader,
  SearchInput,
  StatusText,
} from '../ui/DataPrimitives.tsx';

const emptySantri: Santri = {
  nis: '',
  nisn: '',
  namaLengkap: '',
  jenisKelamin: 'L',
  tempatLahir: '',
  tanggalLahir: '',
  fotoUrl: '',
  alamat: '',
  namaAyah: '',
  namaIbu: '',
  noWaOrtu: '',
  asalSekolah: '',
  tahunMasuk: '2026',
  kelas: 'X RPL',
  programKeahlian: 'Rekayasa Perangkat Lunak (RPL)',
  status: 'aktif',
  kamarId: '',
  nomorKamar: '',
  musyrifNama: '',
  waliKelasNama: '',
  catatanKhusus: '',
  targetJuz: 5,
  capaianJuz: 0,
  poinPelanggaran: 0,
};

export const SantriModule: React.FC = () => {
  const { profile, effectiveRole, settings, notify } = useAuth();
  const [rows, setRows] = useState<Santri[]>([]);
  const [kamarList, setKamarList] = useState<Kamar[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterKelas, setFilterKelas] = useState('');
  const [filterJk, setFilterJk] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [detailSantri, setDetailSantri] = useState<Santri | null>(null);
  const [editing, setEditing] = useState<Santri | null>(null);
  const [form, setForm] = useState<Santri>(emptySantri);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const canManage = ['superadmin', 'admin_asrama'].includes(effectiveRole);
  const canDelete = effectiveRole === 'superadmin';

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [sanData, kmrData] = await Promise.all([
        listCollection<Santri>('santri', [], 300),
        listCollection<Kamar>('kamar', [], 100),
      ]);
      setRows(sanData);
      setKamarList(kmrData);
    } catch {
      notify('Gagal memuat data santri.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filtered = rows.filter((s) => {
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      s.namaLengkap.toLowerCase().includes(q) ||
      s.nis.toLowerCase().includes(q) ||
      (s.nisn || '').toLowerCase().includes(q) ||
      (s.nomorKamar || '').toLowerCase().includes(q);
    return (
      matchSearch &&
      (!filterKelas || s.kelas === filterKelas) &&
      (!filterJk || s.jenisKelamin === filterJk) &&
      (!filterStatus || s.status === filterStatus)
    );
  });

  const openAdd = () => {
    setEditing(null);
    setForm(emptySantri);
    setModalOpen(true);
  };

  const openEdit = (s: Santri) => {
    setEditing(s);
    setForm({ ...emptySantri, ...s });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nis.trim() || !form.namaLengkap.trim()) {
      notify('NIS dan Nama Lengkap wajib diisi.', 'error');
      return;
    }
    setSaving(true);
    try {
      const selectedKamar = kamarList.find((k) => k.id === form.kamarId);
      const payload: Record<string, unknown> = {
        nis: form.nis,
        nisn: form.nisn || '',
        namaLengkap: form.namaLengkap,
        jenisKelamin: form.jenisKelamin,
        tempatLahir: form.tempatLahir || '',
        tanggalLahir: form.tanggalLahir || '',
        fotoUrl: form.fotoUrl || '',
        alamat: form.alamat || '',
        namaAyah: form.namaAyah || '',
        namaIbu: form.namaIbu || '',
        noWaOrtu: form.noWaOrtu || '',
        asalSekolah: form.asalSekolah || '',
        tahunMasuk: form.tahunMasuk || '',
        kelas: form.kelas,
        programKeahlian: form.programKeahlian,
        status: form.status,
        kamarId: form.kamarId || '',
        nomorKamar: selectedKamar?.nomorKamar || form.nomorKamar || '',
        musyrifNama: selectedKamar?.penanggungJawab || form.musyrifNama || '',
        waliKelasNama: form.waliKelasNama || '',
        catatanKhusus: form.catatanKhusus || '',
        targetJuz: Number(form.targetJuz) || 5,
        capaianJuz: Number(form.capaianJuz) || 0,
        poinPelanggaran: Number(form.poinPelanggaran) || 0,
        updatedAt: new Date().toISOString(),
      };
      if (editing?.id) {
        await updateDocument('santri', editing.id, payload);
        await logActivity(profile?.displayName || '', effectiveRole, 'UPDATE', 'Santri', `Memperbarui data santri ${form.namaLengkap}`);
        notify('Data santri berhasil diperbarui.', 'success');
      } else {
        payload.createdAt = new Date().toISOString();
        await createDocument('santri', payload);
        await logActivity(profile?.displayName || '', effectiveRole, 'CREATE', 'Santri', `Menambahkan santri ${form.namaLengkap} (${form.nis})`);
        notify('Santri baru berhasil ditambahkan.', 'success');
      }
      setModalOpen(false);
      await loadData();
    } catch {
      notify('Gagal menyimpan data santri. Periksa hak akses Anda.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (s: Santri) => {
    if (!s.id || !window.confirm(`Hapus data santri "${s.namaLengkap}"?`)) return;
    try {
      await deleteDocument('santri', s.id);
      await logActivity(profile?.displayName || '', effectiveRole, 'DELETE', 'Santri', `Menghapus santri ${s.namaLengkap}`);
      notify('Data santri berhasil dihapus.', 'success');
      await loadData();
    } catch {
      notify('Hanya Superadmin yang dapat menghapus data santri.', 'error');
    }
  };

  const handleExportExcel = () => {
    exportToExcel(
      'Data_Santri_SMK_IT_LQBS.xlsx',
      'Data Santri',
      filtered.map((s) => ({
        NIS: s.nis,
        NISN: s.nisn || '',
        'Nama Lengkap': s.namaLengkap,
        'L/P': s.jenisKelamin,
        'Tempat Lahir': s.tempatLahir || '',
        'Tanggal Lahir': s.tanggalLahir || '',
        Kelas: s.kelas,
        'Program Keahlian': s.programKeahlian,
        Kamar: s.nomorKamar || '',
        Musyrif: s.musyrifNama || '',
        'Nama Ayah': s.namaAyah || '',
        'Nama Ibu': s.namaIbu || '',
        'No WA Ortu': s.noWaOrtu || '',
        Status: s.status,
        'Capaian Juz': s.capaianJuz || 0,
        'Poin Pelanggaran': s.poinPelanggaran || 0,
      })),
    );
    notify('Berhasil mengekspor data santri ke Excel.', 'success');
  };

  const handleExportPDF = () => {
    exportTableToPDF({
      title: 'Laporan Data Santri Mukim',
      subtitle: `Total ${filtered.length} santri`,
      headers: ['NIS', 'Nama Lengkap', 'L/P', 'Kelas', 'Program Keahlian', 'Kamar', 'Status', 'Juz', 'Poin'],
      rows: filtered.map((s) => [
        s.nis,
        s.namaLengkap,
        s.jenisKelamin,
        s.kelas,
        s.programKeahlian,
        s.nomorKamar || '-',
        s.status,
        s.capaianJuz || 0,
        s.poinPelanggaran || 0,
      ]),
      filename: 'Laporan_Data_Santri_LQBS.pdf',
      settings,
    });
    notify('Berhasil mengunduh laporan PDF santri.', 'success');
  };

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = await parseExcelFile(file);
      let imported = 0;
      for (const item of parsed.slice(0, 50)) {
        const nis = String(item.NIS || item.nis || '').trim();
        const namaLengkap = String(item['Nama Lengkap'] || item.namaLengkap || item.Nama || '').trim();
        if (!nis || !namaLengkap) continue;
        const jkRaw = String(item['L/P'] || item.jenisKelamin || 'L').toUpperCase();
        await createDocument('santri', {
          nis,
          nisn: String(item.NISN || item.nisn || ''),
          namaLengkap,
          jenisKelamin: jkRaw === 'P' ? 'P' : 'L',
          kelas: String(item.Kelas || item.kelas || 'X RPL'),
          programKeahlian: String(item['Program Keahlian'] || item.programKeahlian || PROGRAM_KEAHLIAN_LIST[0]),
          status: 'aktif',
          nomorKamar: String(item.Kamar || item.nomorKamar || ''),
          namaAyah: String(item['Nama Ayah'] || item.namaAyah || ''),
          noWaOrtu: String(item['No WA Ortu'] || item.noWaOrtu || ''),
          createdAt: new Date().toISOString(),
        });
        imported += 1;
      }
      notify(`Berhasil mengimpor ${imported} data santri dari Excel.`, 'success');
      await loadData();
    } catch {
      notify('Gagal membaca file Excel. Pastikan terdapat kolom NIS dan Nama Lengkap.', 'error');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Manajemen Data Santri"
        subtitle={`${filtered.length} dari ${rows.length} santri terdaftar`}
        actions={
          <>
            <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" onChange={handleImportExcel} className="hidden" />
            {canManage && (
              <button type="button" onClick={() => fileRef.current?.click()} className={btnSecondaryCls}>
                <Upload className="w-4 h-4" />
                Impor Excel
              </button>
            )}
            <button type="button" onClick={handleExportExcel} className={btnSecondaryCls}>
              <Download className="w-4 h-4" />
              Excel
            </button>
            <button type="button" onClick={handleExportPDF} className={btnSecondaryCls}>
              <FileText className="w-4 h-4" />
              PDF
            </button>
            {canManage && (
              <button type="button" onClick={openAdd} className={btnPrimaryCls}>
                <Plus className="w-4 h-4" />
                Tambah Santri
              </button>
            )}
          </>
        }
      />

      {/* Filter Bar */}
      <div className="bg-white border border-[#E0E7E4] rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Cari nama, NIS, NISN, kamar..."
          className="lg:col-span-2"
        />
        <select value={filterKelas} onChange={(e) => setFilterKelas(e.target.value)} className={inputCls}>
          <option value="">Semua Kelas</option>
          {KELAS_LIST.map((k) => <option key={k} value={k}>{k}</option>)}
        </select>
        <select value={filterJk} onChange={(e) => setFilterJk(e.target.value)} className={inputCls}>
          <option value="">Semua Gender</option>
          <option value="L">Putra (L)</option>
          <option value="P">Putri (P)</option>
        </select>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className={inputCls}>
          <option value="">Semua Status</option>
          <option value="aktif">Aktif</option>
          <option value="cuti">Cuti</option>
          <option value="lulus">Lulus</option>
          <option value="pindah">Pindah</option>
          <option value="keluar">Keluar</option>
        </select>
      </div>

      {/* Data Table */}
      <div className="bg-white border border-[#E0E7E4] rounded-xl overflow-hidden">
        {loading ? (
          <LoadingRows rows={6} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="Belum Ada Data Santri"
            description="Tambahkan santri baru, impor dari file Excel, atau muat data contoh melalui Dashboard Superadmin."
            action={canManage ? <button type="button" onClick={openAdd} className={btnPrimaryCls}>Tambah Santri Pertama</button> : undefined}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F5F8F7] border-b border-[#E0E7E4] text-xs font-semibold text-[#334640]">
                <tr>
                  <th className="px-4 py-3">NIS / NISN</th>
                  <th className="px-4 py-3">Nama Lengkap</th>
                  <th className="px-4 py-3">Kelas & Jurusan</th>
                  <th className="px-4 py-3">Kamar / Musyrif</th>
                  <th className="px-4 py-3 text-right">Tahfidz</th>
                  <th className="px-4 py-3 text-right">Poin</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F0]">
                {filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-[#F9FBFA] transition-colors">
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-[#334640]">
                      <div>{s.nis}</div>
                      <div className="text-[#647872]">{s.nisn || '-'}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#0B2A4A]">{s.namaLengkap}</div>
                      <div className="text-xs text-[#647872]">{s.jenisKelamin === 'L' ? 'Putra' : 'Putri'} · WA: {s.noWaOrtu || '-'}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[#11221D]">{s.kelas}</div>
                      <div className="text-xs text-[#647872] truncate max-w-[180px]">{s.programKeahlian}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-mono text-xs text-[#0B2A4A]">{s.nomorKamar || '-'}</div>
                      <div className="text-xs text-[#647872] truncate max-w-[160px]">{s.musyrifNama || '-'}</div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#046C4E] font-medium">
                      {s.capaianJuz || 0}/{s.targetJuz || 5} Juz
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                      <span className={(s.poinPelanggaran || 0) >= 20 ? 'text-red-700 font-semibold' : 'text-[#334640]'}>
                        {s.poinPelanggaran || 0}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <StatusText
                        label={s.status.charAt(0).toUpperCase() + s.status.slice(1)}
                        tone={s.status === 'aktif' ? 'success' : s.status === 'cuti' ? 'warning' : 'neutral'}
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button type="button" onClick={() => setDetailSantri(s)} className="p-1.5 rounded-lg text-[#52655F] hover:bg-[#EEF2F0] hover:text-[#0B2A4A]" title="Lihat detail">
                          <Eye className="w-4 h-4" />
                        </button>
                        {canManage && (
                          <button type="button" onClick={() => openEdit(s)} className="p-1.5 rounded-lg text-[#046C4E] hover:bg-[#ECF7F3]" title="Edit">
                            <Pencil className="w-4 h-4" />
                          </button>
                        )}
                        {canDelete && (
                          <button type="button" onClick={() => handleDelete(s)} className="p-1.5 rounded-lg text-red-600 hover:bg-red-50" title="Hapus">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Data Santri' : 'Tambah Santri Baru'}
        subtitle="Lengkapi identitas santri, orang tua, dan penempatan asrama."
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-3.5">
            <Field label="NIS" required><input className={inputCls} value={form.nis} onChange={(e) => setForm({ ...form, nis: e.target.value })} required /></Field>
            <Field label="NISN"><input className={inputCls} value={form.nisn || ''} onChange={(e) => setForm({ ...form, nisn: e.target.value })} /></Field>
            <Field label="Tahun Masuk"><input className={inputCls} value={form.tahunMasuk || ''} onChange={(e) => setForm({ ...form, tahunMasuk: e.target.value })} /></Field>
          </div>
          <div className="grid sm:grid-cols-3 gap-3.5">
            <Field label="Nama Lengkap" required className="sm:col-span-2"><input className={inputCls} value={form.namaLengkap} onChange={(e) => setForm({ ...form, namaLengkap: e.target.value })} required /></Field>
            <Field label="Jenis Kelamin" required>
              <select className={inputCls} value={form.jenisKelamin} onChange={(e) => setForm({ ...form, jenisKelamin: e.target.value as 'L' | 'P' })}>
                <option value="L">Laki-laki (Putra)</option>
                <option value="P">Perempuan (Putri)</option>
              </select>
            </Field>
          </div>
          <div className="grid sm:grid-cols-3 gap-3.5">
            <Field label="Tempat Lahir"><input className={inputCls} value={form.tempatLahir || ''} onChange={(e) => setForm({ ...form, tempatLahir: e.target.value })} /></Field>
            <Field label="Tanggal Lahir"><input type="date" className={inputCls} value={form.tanggalLahir || ''} onChange={(e) => setForm({ ...form, tanggalLahir: e.target.value })} /></Field>
            <Field label="Status Santri">
              <select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Santri['status'] })}>
                <option value="aktif">Aktif</option>
                <option value="cuti">Cuti</option>
                <option value="lulus">Lulus</option>
                <option value="pindah">Pindah</option>
                <option value="keluar">Keluar</option>
              </select>
            </Field>
          </div>
          <div className="grid sm:grid-cols-2 gap-3.5">
            <Field label="Kelas" required>
              <select className={inputCls} value={form.kelas} onChange={(e) => setForm({ ...form, kelas: e.target.value })}>
                {KELAS_LIST.map((k) => <option key={k} value={k}>{k}</option>)}
              </select>
            </Field>
            <Field label="Program Keahlian" required>
              <select className={inputCls} value={form.programKeahlian} onChange={(e) => setForm({ ...form, programKeahlian: e.target.value })}>
                {PROGRAM_KEAHLIAN_LIST.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </Field>
          </div>
          <div className="grid sm:grid-cols-3 gap-3.5">
            <Field label="Kamar Asrama">
              <select className={inputCls} value={form.kamarId || ''} onChange={(e) => setForm({ ...form, kamarId: e.target.value })}>
                <option value="">-- Pilih Kamar --</option>
                {kamarList.map((k) => <option key={k.id} value={k.id}>{k.nomorKamar} ({k.kategori})</option>)}
              </select>
            </Field>
            <Field label="Nama Musyrif/Musyrifah"><input className={inputCls} value={form.musyrifNama || ''} onChange={(e) => setForm({ ...form, musyrifNama: e.target.value })} /></Field>
            <Field label="Asal Sekolah"><input className={inputCls} value={form.asalSekolah || ''} onChange={(e) => setForm({ ...form, asalSekolah: e.target.value })} /></Field>
          </div>
          <div className="grid sm:grid-cols-3 gap-3.5">
            <Field label="Nama Ayah"><input className={inputCls} value={form.namaAyah || ''} onChange={(e) => setForm({ ...form, namaAyah: e.target.value })} /></Field>
            <Field label="Nama Ibu"><input className={inputCls} value={form.namaIbu || ''} onChange={(e) => setForm({ ...form, namaIbu: e.target.value })} /></Field>
            <Field label="No. WhatsApp Orang Tua"><input className={inputCls} value={form.noWaOrtu || ''} onChange={(e) => setForm({ ...form, noWaOrtu: e.target.value })} placeholder="08..." /></Field>
          </div>
          <Field label="Alamat Lengkap"><textarea rows={2} className={inputCls} value={form.alamat || ''} onChange={(e) => setForm({ ...form, alamat: e.target.value })} /></Field>
          <div className="grid sm:grid-cols-3 gap-3.5">
            <Field label="Target Hafalan (Juz)"><input type="number" min={1} max={30} className={inputCls} value={form.targetJuz ?? 5} onChange={(e) => setForm({ ...form, targetJuz: Number(e.target.value) })} /></Field>
            <Field label="Capaian Hafalan (Juz)"><input type="number" min={0} max={30} className={inputCls} value={form.capaianJuz ?? 0} onChange={(e) => setForm({ ...form, capaianJuz: Number(e.target.value) })} /></Field>
            <Field label="URL Foto Santri (Opsional)"><input className={inputCls} value={form.fotoUrl || ''} onChange={(e) => setForm({ ...form, fotoUrl: e.target.value })} placeholder="https://..." /></Field>
          </div>
          <Field label="Catatan Khusus"><input className={inputCls} value={form.catatanKhusus || ''} onChange={(e) => setForm({ ...form, catatanKhusus: e.target.value })} placeholder="Riwayat alergi, prestasi, atau catatan pendampingan..." /></Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E0E7E4]">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" disabled={saving} className={btnPrimaryCls}>{saving ? 'Menyimpan...' : 'Simpan Data'}</button>
          </div>
        </form>
      </Modal>

      {/* Detail Modal */}
      <Modal
        open={Boolean(detailSantri)}
        onClose={() => setDetailSantri(null)}
        title={detailSantri?.namaLengkap || 'Detail Santri'}
        subtitle={`NIS ${detailSantri?.nis || '-'} · ${detailSantri?.kelas || '-'} · ${detailSantri?.programKeahlian || '-'}`}
        maxWidth="max-w-xl"
      >
        {detailSantri && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 pb-3 border-b border-[#EEF2F0]">
              <div><p className="text-xs text-[#647872]">NISN</p><p className="font-mono">{detailSantri.nisn || '-'}</p></div>
              <div><p className="text-xs text-[#647872]">Jenis Kelamin</p><p>{detailSantri.jenisKelamin === 'L' ? 'Putra (L)' : 'Putri (P)'}</p></div>
              <div><p className="text-xs text-[#647872]">TTL</p><p>{detailSantri.tempatLahir || '-'}, {detailSantri.tanggalLahir || '-'}</p></div>
              <div><p className="text-xs text-[#647872]">Asal Sekolah</p><p>{detailSantri.asalSekolah || '-'}</p></div>
              <div><p className="text-xs text-[#647872]">Kamar & Musyrif</p><p>{detailSantri.nomorKamar || '-'} · {detailSantri.musyrifNama || '-'}</p></div>
              <div><p className="text-xs text-[#647872]">Tahun Masuk</p><p>{detailSantri.tahunMasuk || '-'}</p></div>
              <div><p className="text-xs text-[#647872]">Nama Ayah / Ibu</p><p>{detailSantri.namaAyah || '-'} / {detailSantri.namaIbu || '-'}</p></div>
              <div><p className="text-xs text-[#647872]">WhatsApp Orang Tua</p><p className="font-mono">{detailSantri.noWaOrtu || '-'}</p></div>
            </div>
            <div><p className="text-xs text-[#647872]">Alamat</p><p>{detailSantri.alamat || '-'}</p></div>
            <div><p className="text-xs text-[#647872]">Catatan Khusus</p><p>{detailSantri.catatanKhusus || '-'}</p></div>
            <div className="flex justify-end gap-2 pt-2">
              {canDelete && (
                <button type="button" onClick={() => { const s = detailSantri; setDetailSantri(null); void handleDelete(s); }} className={btnDangerCls}>
                  Hapus
                </button>
              )}
              <button type="button" onClick={() => setDetailSantri(null)} className={btnSecondaryCls}>Tutup</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
