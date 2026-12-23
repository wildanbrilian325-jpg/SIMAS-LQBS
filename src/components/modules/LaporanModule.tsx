import React, { useState } from 'react';
import { FileText, Download, Printer } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { listCollection } from '../../lib/db.ts';
import { exportTableToPDF, exportToExcel } from '../../lib/exportUtils.ts';
import { formatRupiah, formatTanggal } from '../../lib/constants.ts';
import type {
  Absensi,
  Kebersihan,
  Kesehatan,
  Pelanggaran,
  Pembayaran,
  Perizinan,
  Santri,
  Tahfidz,
} from '../../types/index.ts';
import { btnPrimaryCls, btnSecondaryCls, PageHeader } from '../ui/DataPrimitives.tsx';

type ReportId =
  | 'santri'
  | 'kehadiran'
  | 'pelanggaran'
  | 'perizinan'
  | 'tahfidz'
  | 'keuangan'
  | 'kesehatan'
  | 'kebersihan'
  | 'perkembangan';

const REPORT_CARDS: { id: ReportId; title: string; desc: string }[] = [
  { id: 'santri', title: 'Laporan Data Santri', desc: 'Rekap biodata, kelas, jurusan, kamar, dan musyrif seluruh santri.' },
  { id: 'kehadiran', title: 'Laporan Kehadiran', desc: 'Daftar absensi 12 kegiatan harian santri (Hadir, Izin, Sakit, Alfa, Terlambat).' },
  { id: 'pelanggaran', title: 'Laporan Pelanggaran', desc: 'Catatan pelanggaran ringan/sedang/berat, poin, dan status pembinaan.' },
  { id: 'perizinan', title: 'Laporan Perizinan', desc: 'Riwayat izin keluar, berobat, pulang, serta ketepatan waktu kembali.' },
  { id: 'tahfidz', title: 'Laporan Tahfidz', desc: 'Setoran hafalan, murojaah, tahsin, ujian, nilai, dan predikat.' },
  { id: 'keuangan', title: 'Laporan Keuangan', desc: 'Rekap pembayaran SPP, uang makan, kegiatan, dan daftar tunggakan.' },
  { id: 'kesehatan', title: 'Laporan Kesehatan', desc: 'Riwayat pemeriksaan santri sakit, diagnosis, obat, dan rujukan UKS.' },
  { id: 'kebersihan', title: 'Laporan Kebersihan', desc: 'Hasil inspeksi dan skor kebersihan seluruh kamar asrama.' },
  { id: 'perkembangan', title: 'Laporan Perkembangan Santri', desc: 'Ringkasan terpadu capaian juz tahfidz, poin disiplin, dan status hunian.' },
];

export const LaporanModule: React.FC = () => {
  const { effectiveRole, settings, notify } = useAuth();
  const [busy, setBusy] = useState<string | null>(null);

  const generate = async (id: ReportId, format: 'pdf' | 'excel') => {
    setBusy(`${id}_${format}`);
    try {
      let title = '';
      let headers: string[] = [];
      let rows: (string | number)[][] = [];

      if (id === 'santri' || id === 'perkembangan') {
        const data = await listCollection<Santri>('santri', [], 300);
        title = id === 'santri' ? 'Laporan Data Santri Mukim' : 'Laporan Perkembangan Santri Terpadu';
        headers = id === 'santri'
          ? ['NIS', 'Nama', 'L/P', 'Kelas', 'Jurusan', 'Kamar', 'Status']
          : ['NIS', 'Nama Santri', 'Kelas', 'Kamar', 'Capaian Juz', 'Target Juz', 'Poin Disiplin', 'Status'];
        rows = id === 'santri'
          ? data.map((s) => [s.nis, s.namaLengkap, s.jenisKelamin, s.kelas, s.programKeahlian, s.nomorKamar || '-', s.status])
          : data.map((s) => [s.nis, s.namaLengkap, s.kelas, s.nomorKamar || '-', s.capaianJuz || 0, s.targetJuz || 5, s.poinPelanggaran || 0, s.status]);
      } else if (id === 'kehadiran') {
        const data = await listCollection<Absensi>('absensi', [], 350);
        title = 'Laporan Kehadiran Kegiatan Harian';
        headers = ['Tanggal', 'Nama Santri', 'Kelas', 'Kegiatan', 'Status', 'Catatan'];
        rows = data.map((a) => [formatTanggal(a.tanggal), a.namaSantri, a.kelas || '-', a.kegiatanNama, a.status, a.catatan || '-']);
      } else if (id === 'pelanggaran') {
        const data = await listCollection<Pelanggaran>('pelanggaran', [], 250);
        title = 'Laporan Pelanggaran & Kedisiplinan';
        headers = ['Tanggal', 'Nama Santri', 'Kategori', 'Jenis Pelanggaran', 'Poin', 'Status'];
        rows = data.map((p) => [formatTanggal(p.tanggal), p.namaSantri, p.kategori, p.jenis, p.poin, p.status]);
      } else if (id === 'perizinan') {
        const data = await listCollection<Perizinan>('perizinan', [], 250);
        title = 'Laporan Perizinan Santri';
        headers = ['Nama Santri', 'Jenis Izin', 'Alasan', 'Mulai', 'Rencana Kembali', 'Status'];
        rows = data.map((p) => [p.namaSantri, p.jenisIzin, p.alasan, formatTanggal(p.tanggalMulai), p.rencanaKembali, p.status]);
      } else if (id === 'tahfidz') {
        const data = await listCollection<Tahfidz>('tahfidz', [], 250);
        title = "Laporan Capaian Tahfidz Al-Qur'an";
        headers = ['Tanggal', 'Nama Santri', 'Jenis', 'Juz', 'Surah', 'Nilai', 'Predikat'];
        rows = data.map((t) => [formatTanggal(t.tanggal), t.namaSantri, t.jenis, t.juz, t.surah, t.nilaiAkhir, t.predikat || '-']);
      } else if (id === 'keuangan') {
        if (!['superadmin', 'pimpinan', 'bendahara', 'admin_asrama'].includes(effectiveRole)) {
          notify('Anda tidak memiliki kewenangan mengakses laporan keuangan.', 'error');
          return;
        }
        const data = await listCollection<Pembayaran>('pembayaran', [], 250);
        title = 'Laporan Keuangan & Pembayaran Asrama';
        headers = ['Kuitansi', 'Santri', 'Jenis', 'Periode', 'Tagihan', 'Dibayar', 'Status'];
        rows = data.map((p) => [p.kodeKuitansi || '-', p.namaSantri, p.jenis, p.periode, formatRupiah(p.nominal), formatRupiah(p.dibayar), p.status]);
      } else if (id === 'kesehatan') {
        const data = await listCollection<Kesehatan>('kesehatan', [], 200);
        title = 'Laporan Kesehatan Santri UKS';
        headers = ['Tanggal', 'Santri', 'Keluhan', 'Diagnosis', 'Obat', 'Status'];
        rows = data.map((k) => [formatTanggal(k.tanggal), k.namaSantri, k.keluhan, k.diagnosis, k.obatDiberikan || '-', k.status]);
      } else if (id === 'kebersihan') {
        const data = await listCollection<Kebersihan>('kebersihan', [], 200);
        title = 'Laporan Kebersihan Kamar Asrama';
        headers = ['Tanggal', 'Kamar', 'Skor', 'Predikat', 'Catatan', 'Penilai'];
        rows = data.map((kb) => [formatTanggal(kb.tanggal), kb.nomorKamar, kb.skor, kb.predikat, kb.catatan || '-', kb.penilai || '-']);
      }

      if (format === 'pdf') {
        exportTableToPDF({
          title,
          subtitle: `TA ${settings.tahunAjaran} Semester ${settings.semester}`,
          headers,
          rows,
          filename: `Laporan_${id}_LQBS.pdf`,
          settings,
        });
      } else {
        const objRows = rows.map((r) => {
          const obj: Record<string, unknown> = {};
          headers.forEach((h, i) => { obj[h] = r[i]; });
          return obj;
        });
        exportToExcel(`Laporan_${id}_LQBS.xlsx`, title.slice(0, 28), objRows);
      }
      notify(`Berhasil mengekspor ${title} (${format.toUpperCase()}).`, 'success');
    } catch {
      notify('Gagal mengekspor laporan. Periksa hak akses Anda.', 'error');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Pusat Laporan & Analisis"
        subtitle="Unduh dan cetak seluruh laporan resmi pesantren dalam format PDF ber-kop lembaga atau Excel."
        actions={
          <button type="button" onClick={() => window.print()} className={btnSecondaryCls}>
            <Printer className="w-4 h-4" /> Cetak Halaman
          </button>
        }
      />

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {REPORT_CARDS.map((card) => (
          <div key={card.id} className="bg-white border border-[#E0E7E4] rounded-xl p-5 flex flex-col justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-[#0B2A4A]">{card.title}</h3>
              <p className="text-xs text-[#52655F] mt-1.5 leading-relaxed">{card.desc}</p>
            </div>
            <div className="flex items-center gap-2 pt-3 border-t border-[#EEF2F0]">
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => generate(card.id, 'pdf')}
                className={`${btnPrimaryCls} flex-1 py-1.5 text-xs`}
              >
                <FileText className="w-3.5 h-3.5" />
                {busy === `${card.id}_pdf` ? 'Menyiapkan...' : 'Unduh PDF'}
              </button>
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => generate(card.id, 'excel')}
                className={`${btnSecondaryCls} flex-1 py-1.5 text-xs`}
              >
                <Download className="w-3.5 h-3.5" />
                {busy === `${card.id}_excel` ? 'Menyiapkan...' : 'Excel'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
