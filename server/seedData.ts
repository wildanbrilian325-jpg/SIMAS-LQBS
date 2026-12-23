import { DEFAULT_PENGATURAN, KEGIATAN_DEFAULT, ROLE_LIST, todayISO } from '../src/lib/constants.ts';

export interface StoredRecord {
  id: string;
  [key: string]: unknown;
}

export function buildSeedCollections(): Record<string, StoredRecord[]> {
  const today = todayISO();
  const prevDate = (daysAgo: number) => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    return d.toISOString().slice(0, 10);
  };

  const roles: StoredRecord[] = ROLE_LIST.map((r) => ({
    id: `role_${r.code}`,
    code: r.code,
    name: r.label,
    description: r.description,
    permissions: r.allowedModules,
    updatedAt: new Date().toISOString(),
  }));

  const permissions: StoredRecord[] = [
    { id: 'perm_santri', code: 'santri.manage', module: 'Santri', label: 'Kelola Data Santri' },
    { id: 'perm_asrama', code: 'asrama.manage', module: 'Asrama', label: 'Kelola Asrama & Kamar' },
    { id: 'perm_absensi', code: 'absensi.manage', module: 'Absensi', label: 'Input & Rekap Absensi' },
    { id: 'perm_tahfidz', code: 'tahfidz.manage', module: 'Tahfidz', label: 'Kelola Halaqah & Hafalan' },
    { id: 'perm_disiplin', code: 'disiplin.manage', module: 'Kedisiplinan', label: 'Catat Pelanggaran & Pembinaan' },
    { id: 'perm_izin', code: 'izin.approve', module: 'Perizinan', label: 'Verifikasi & Setujui Izin' },
    { id: 'perm_keuangan', code: 'keuangan.manage', module: 'Keuangan', label: 'Kelola Tagihan & Kas' },
    { id: 'perm_kesehatan', code: 'kesehatan.manage', module: 'Kesehatan', label: 'Kelola Rekam Medis & Obat' },
    { id: 'perm_laporan', code: 'laporan.export', module: 'Laporan', label: 'Cetak & Ekspor Laporan' },
    { id: 'perm_admin', code: 'admin.system', module: 'Sistem', label: 'Kelola Pengguna & Backup' },
  ];

  const kegiatan: StoredRecord[] = KEGIATAN_DEFAULT.map((k) => ({
    id: k.id || k.kode,
    kode: k.kode,
    nama: k.nama,
    waktuMulai: k.waktuMulai,
    waktuSelesai: k.waktuSelesai,
    kategori: k.kategori,
    urutan: k.urutan,
  }));

  const asrama: StoredRecord[] = [
    { id: 'asr_putra', kode: 'ASR-PA', nama: 'Asrama Putra Al-Fatih', kategori: 'Putra', penanggungJawab: 'Ust. Muhammad Ridwan, S.Pd.I', keterangan: 'Komplek barat gedung utama dekat masjid.' },
    { id: 'asr_putri', kode: 'ASR-PI', nama: 'Asrama Putri Khadijah', kategori: 'Putri', penanggungJawab: 'Usth. Siti Rahmawati, Lc.', keterangan: 'Komplek timur dengan akses terpisah.' },
  ];

  const blok: StoredRecord[] = [
    { id: 'blok_a', asramaId: 'asr_putra', kode: 'BLK-A', namaBlok: 'Blok A Abu Bakar', gedung: 'Gedung Al-Fatih 1', jumlahLantai: 2 },
    { id: 'blok_b', asramaId: 'asr_putra', kode: 'BLK-B', namaBlok: 'Blok B Umar bin Khattab', gedung: 'Gedung Al-Fatih 2', jumlahLantai: 2 },
    { id: 'blok_c', asramaId: 'asr_putri', kode: 'BLK-C', namaBlok: 'Blok C Aisyah', gedung: 'Gedung Khadijah 1', jumlahLantai: 2 },
  ];

  const kamar: StoredRecord[] = [
    { id: 'kmr_pa101', asramaId: 'asr_putra', blokId: 'blok_a', namaAsrama: 'Asrama Putra Al-Fatih', namaBlok: 'Blok A Abu Bakar', lantai: 1, nomorKamar: 'PA-101', kategori: 'Putra', kapasitas: 6, terisi: 3, penanggungJawab: 'Ust. Hendra Saputra', status: 'Tersedia', skorKebersihan: 92 },
    { id: 'kmr_pa102', asramaId: 'asr_putra', blokId: 'blok_a', namaAsrama: 'Asrama Putra Al-Fatih', namaBlok: 'Blok A Abu Bakar', lantai: 1, nomorKamar: 'PA-102', kategori: 'Putra', kapasitas: 6, terisi: 2, penanggungJawab: 'Ust. Hendra Saputra', status: 'Tersedia', skorKebersihan: 86 },
    { id: 'kmr_pa201', asramaId: 'asr_putra', blokId: 'blok_b', namaAsrama: 'Asrama Putra Al-Fatih', namaBlok: 'Blok B Umar bin Khattab', lantai: 2, nomorKamar: 'PA-201', kategori: 'Putra', kapasitas: 4, terisi: 1, penanggungJawab: 'Ust. Fajar Nugroho', status: 'Tersedia', skorKebersihan: 88 },
    { id: 'kmr_pi101', asramaId: 'asr_putri', blokId: 'blok_c', namaAsrama: 'Asrama Putri Khadijah', namaBlok: 'Blok C Aisyah', lantai: 1, nomorKamar: 'PI-101', kategori: 'Putri', kapasitas: 6, terisi: 2, penanggungJawab: 'Usth. Nurul Hidayah', status: 'Tersedia', skorKebersihan: 95 },
    { id: 'kmr_pi102', asramaId: 'asr_putri', blokId: 'blok_c', namaAsrama: 'Asrama Putri Khadijah', namaBlok: 'Blok C Aisyah', lantai: 1, nomorKamar: 'PI-102', kategori: 'Putri', kapasitas: 6, terisi: 2, penanggungJawab: 'Usth. Nurul Hidayah', status: 'Tersedia', skorKebersihan: 90 },
    { id: 'kmr_pi201', asramaId: 'asr_putri', blokId: 'blok_c', namaAsrama: 'Asrama Putri Khadijah', namaBlok: 'Blok C Aisyah', lantai: 2, nomorKamar: 'PI-201', kategori: 'Putri', kapasitas: 6, terisi: 0, penanggungJawab: 'Usth. Dewi Sartika', status: 'Perbaikan', skorKebersihan: 78 },
  ];

  const pegawai: StoredRecord[] = [
    { id: 'peg_01', nip: '19880512001', namaLengkap: 'Ust. Muhammad Ridwan, S.Pd.I', jenisKelamin: 'L', jabatan: 'Kepala Asrama Putra', role: 'admin_asrama', noHp: '081272001101', email: 'admin.asrama@smkitlqbs.sch.id', status: 'aktif' },
    { id: 'peg_02', nip: '19910820002', namaLengkap: 'Ust. Hendra Saputra', jenisKelamin: 'L', jabatan: 'Musyrif Blok A', role: 'musyrif', noHp: '081272001102', email: 'musyrif@smkitlqbs.sch.id', status: 'aktif' },
    { id: 'peg_03', nip: '19920411003', namaLengkap: 'Usth. Siti Rahmawati, Lc.', jenisKelamin: 'P', jabatan: 'Kepala Asrama Putri', role: 'musyrif', noHp: '081272001103', email: 'siti@smkitlqbs.sch.id', status: 'aktif' },
    { id: 'peg_04', nip: '19891103004', namaLengkap: 'Ust. Abdul Aziz, Al-Hafidz', jenisKelamin: 'L', jabatan: 'Koordinator Tahfidz', role: 'ustadz_tahfidz', noHp: '081272001104', email: 'tahfidz@smkitlqbs.sch.id', status: 'aktif' },
    { id: 'peg_05', nip: '19930715005', namaLengkap: 'Usth. Nurul Hidayah, S.Ag', jenisKelamin: 'P', jabatan: 'Ustadzah Tahfidz & Musyrifah', role: 'ustadz_tahfidz', noHp: '081272001105', email: 'nurul@smkitlqbs.sch.id', status: 'aktif' },
    { id: 'peg_06', nip: '19900228006', namaLengkap: 'Rina Kurniawati, S.E.', jenisKelamin: 'P', jabatan: 'Bendahara Asrama', role: 'bendahara', noHp: '081272001106', email: 'bendahara@smkitlqbs.sch.id', status: 'aktif' },
    { id: 'peg_07', nip: '19950909007', namaLengkap: 'dr. Farhan Pratama', jenisKelamin: 'L', jabatan: 'Petugas Kesehatan UKS', role: 'kesehatan', noHp: '081272001107', email: 'kesehatan@smkitlqbs.sch.id', status: 'aktif' },
    { id: 'peg_08', nip: '19870618008', namaLengkap: 'Arif Budiman, S.Kom.', jenisKelamin: 'L', jabatan: 'Wali Kelas XI RPL', role: 'wali_kelas', noHp: '081272001108', email: 'walikelas@smkitlqbs.sch.id', status: 'aktif' },
  ];

  const halaqah: StoredRecord[] = [
    { id: 'hal_01', nama: 'Halaqah Imam Nafi (Putra)', pembimbing: 'Ust. Abdul Aziz, Al-Hafidz', kategori: 'Putra', targetSemester: '5 Juz per Semester', jadwal: 'Subuh, Sore & Malam', lokasi: 'Masjid Utama Lt. 1', jumlahSantri: 4 },
    { id: 'hal_02', nama: 'Halaqah Imam Ashim (Putra)', pembimbing: 'Ust. Hendra Saputra', kategori: 'Putra', targetSemester: '3 Juz per Semester', jadwal: 'Subuh & Malam', lokasi: 'Masjid Utama Lt. 2', jumlahSantri: 2 },
    { id: 'hal_03', nama: 'Halaqah Khadijah (Putri)', pembimbing: 'Usth. Nurul Hidayah, S.Ag', kategori: 'Putri', targetSemester: '5 Juz per Semester', jadwal: 'Subuh, Sore & Malam', lokasi: 'Aula Putri', jumlahSantri: 4 },
  ];

  // Link san_01 to usr_walisantri and usr_santri so those role accounts have live data!
  const santri: StoredRecord[] = [
    { id: 'san_01', nis: '2025001', nisn: '0091234001', namaLengkap: 'Ahmad Zaki Al-Mubarok', jenisKelamin: 'L', tempatLahir: 'Bandar Lampung', tanggalLahir: '2009-03-14', alamat: 'Jl. Antasari No. 45, Bandar Lampung', namaAyah: 'H. Bambang Sutrisno', namaIbu: 'Hj. Aminah', noWaOrtu: '081271110001', asalSekolah: 'SMP IT Permata Bunda', tahunMasuk: '2025', kelas: 'XI RPL', programKeahlian: 'Rekayasa Perangkat Lunak (RPL)', status: 'aktif', kamarId: 'kmr_pa101', nomorKamar: 'PA-101', musyrifNama: 'Ust. Hendra Saputra', halaqahId: 'hal_01', waliKelasNama: 'Arif Budiman, S.Kom.', catatanKhusus: 'Tidak ada alergi', targetJuz: 10, capaianJuz: 7, poinPelanggaran: 5, waliUid: 'usr_walisantri', santriUid: 'usr_santri' },
    { id: 'san_02', nis: '2025002', nisn: '0091234002', namaLengkap: 'Rayhan Pratama Putra', jenisKelamin: 'L', tempatLahir: 'Metro', tanggalLahir: '2009-07-22', alamat: 'Jl. Sudirman No. 12, Metro', namaAyah: 'Dedi Kurniawan', namaIbu: 'Sri Wahyuni', noWaOrtu: '081271110002', asalSekolah: 'MTs Negeri 1 Metro', tahunMasuk: '2025', kelas: 'XI RPL', programKeahlian: 'Rekayasa Perangkat Lunak (RPL)', status: 'aktif', kamarId: 'kmr_pa101', nomorKamar: 'PA-101', musyrifNama: 'Ust. Hendra Saputra', halaqahId: 'hal_01', waliKelasNama: 'Arif Budiman, S.Kom.', catatanKhusus: 'Aktif di tim robotik', targetJuz: 10, capaianJuz: 6, poinPelanggaran: 0 },
    { id: 'san_03', nis: '2025003', nisn: '0091234003', namaLengkap: 'Muhammad Faris Hakim', jenisKelamin: 'L', tempatLahir: 'Pringsewu', tanggalLahir: '2009-11-05', alamat: 'Jl. Ahmad Yani No. 8, Pringsewu', namaAyah: 'H. Syarifuddin', namaIbu: 'Mardiyah', noWaOrtu: '081271110003', asalSekolah: 'SMP IT Cahaya Madani', tahunMasuk: '2025', kelas: 'XI TKJ', programKeahlian: 'Teknik Komputer dan Jaringan (TKJ)', status: 'aktif', kamarId: 'kmr_pa101', nomorKamar: 'PA-101', musyrifNama: 'Ust. Hendra Saputra', halaqahId: 'hal_01', waliKelasNama: 'Arif Budiman, S.Kom.', catatanKhusus: 'Perlu pendampingan disiplin pagi', targetJuz: 8, capaianJuz: 5, poinPelanggaran: 15 },
    { id: 'san_04', nis: '2026004', nisn: '0101234004', namaLengkap: 'Bintang Ramadhan', jenisKelamin: 'L', tempatLahir: 'Bandar Lampung', tanggalLahir: '2010-08-19', alamat: 'Jl. Teuku Umar No. 21, Bandar Lampung', namaAyah: 'Agus Salim', namaIbu: 'Ratna Dewi', noWaOrtu: '081271110004', asalSekolah: 'SMP Negeri 2 Bandar Lampung', tahunMasuk: '2026', kelas: 'X RPL', programKeahlian: 'Rekayasa Perangkat Lunak (RPL)', status: 'aktif', kamarId: 'kmr_pa102', nomorKamar: 'PA-102', musyrifNama: 'Ust. Hendra Saputra', halaqahId: 'hal_02', waliKelasNama: 'Arif Budiman, S.Kom.', catatanKhusus: 'Santri baru angkatan 2026', targetJuz: 5, capaianJuz: 2, poinPelanggaran: 0 },
    { id: 'san_05', nis: '2026005', nisn: '0101234005', namaLengkap: 'Fadil Akbar Wijaya', jenisKelamin: 'L', tempatLahir: 'Lampung Selatan', tanggalLahir: '2010-01-30', alamat: 'Jl. Lintas Sumatera, Kalianda', namaAyah: 'Wijaya Kusuma', namaIbu: 'Siti Aminah', noWaOrtu: '081271110005', asalSekolah: 'SMP IT Baitul Jannah', tahunMasuk: '2026', kelas: 'X TKJ', programKeahlian: 'Teknik Komputer dan Jaringan (TKJ)', status: 'aktif', kamarId: 'kmr_pa102', nomorKamar: 'PA-102', musyrifNama: 'Ust. Hendra Saputra', halaqahId: 'hal_02', waliKelasNama: 'Arif Budiman, S.Kom.', catatanKhusus: 'Alergi dingin', targetJuz: 5, capaianJuz: 3, poinPelanggaran: 5 },
    { id: 'san_06', nis: '2024006', nisn: '0081234006', namaLengkap: 'Salman Al-Farisi', jenisKelamin: 'L', tempatLahir: 'Bandar Lampung', tanggalLahir: '2008-05-11', alamat: 'Jl. ZA Pagar Alam No. 17, Bandar Lampung', namaAyah: 'Dr. H. Anwar Fauzi', namaIbu: 'Laila Sari', noWaOrtu: '081271110006', asalSekolah: 'MTs Al-Hikmah', tahunMasuk: '2024', kelas: 'XII RPL', programKeahlian: 'Rekayasa Perangkat Lunak (RPL)', status: 'aktif', kamarId: 'kmr_pa201', nomorKamar: 'PA-201', musyrifNama: 'Ust. Fajar Nugroho', halaqahId: 'hal_01', waliKelasNama: 'Arif Budiman, S.Kom.', catatanKhusus: 'Ketua Organisasi Santri', targetJuz: 15, capaianJuz: 13, poinPelanggaran: 0 },
    { id: 'san_07', nis: '2025007', nisn: '0091234007', namaLengkap: 'Aisyah Azzahra Putri', jenisKelamin: 'P', tempatLahir: 'Bandar Lampung', tanggalLahir: '2009-04-08', alamat: 'Jl. Imam Bonjol No. 33, Bandar Lampung', namaAyah: 'H. Eko Prasetyo', namaIbu: 'Fatimah', noWaOrtu: '081271110007', asalSekolah: 'SMP IT Qurrata Ayun', tahunMasuk: '2025', kelas: 'XI DKV', programKeahlian: 'Desain Komunikasi Visual (DKV)', status: 'aktif', kamarId: 'kmr_pi101', nomorKamar: 'PI-101', musyrifNama: 'Usth. Nurul Hidayah, S.Ag', halaqahId: 'hal_03', waliKelasNama: 'Arif Budiman, S.Kom.', catatanKhusus: 'Juara MTQ tingkat kota', targetJuz: 12, capaianJuz: 10, poinPelanggaran: 0 },
    { id: 'san_08', nis: '2025008', nisn: '0091234008', namaLengkap: 'Nabila Khairunnisa', jenisKelamin: 'P', tempatLahir: 'Metro', tanggalLahir: '2009-09-17', alamat: 'Jl. Pattimura No. 5, Metro', namaAyah: 'Rahmat Hidayat', namaIbu: 'Yulianti', noWaOrtu: '081271110008', asalSekolah: 'SMP Muhammadiyah Metro', tahunMasuk: '2025', kelas: 'XI RPL', programKeahlian: 'Rekayasa Perangkat Lunak (RPL)', status: 'aktif', kamarId: 'kmr_pi101', nomorKamar: 'PI-101', musyrifNama: 'Usth. Nurul Hidayah, S.Ag', halaqahId: 'hal_03', waliKelasNama: 'Arif Budiman, S.Kom.', catatanKhusus: 'Tidak ada', targetJuz: 10, capaianJuz: 8, poinPelanggaran: 0 },
    { id: 'san_09', nis: '2026009', nisn: '0101234009', namaLengkap: 'Zahra Salsabila', jenisKelamin: 'P', tempatLahir: 'Bandar Lampung', tanggalLahir: '2010-06-25', alamat: 'Jl. Kartini No. 9, Bandar Lampung', namaAyah: 'Budi Santoso', namaIbu: 'Maya Sari', noWaOrtu: '081271110009', asalSekolah: 'SMP IT Al-Kautsar', tahunMasuk: '2026', kelas: 'X DKV', programKeahlian: 'Desain Komunikasi Visual (DKV)', status: 'aktif', kamarId: 'kmr_pi102', nomorKamar: 'PI-102', musyrifNama: 'Usth. Nurul Hidayah, S.Ag', halaqahId: 'hal_03', waliKelasNama: 'Arif Budiman, S.Kom.', catatanKhusus: 'Asma ringan, sedia inhaler', targetJuz: 5, capaianJuz: 4, poinPelanggaran: 0 },
    { id: 'san_10', nis: '2026010', nisn: '0101234010', namaLengkap: 'Hafsah Maulida', jenisKelamin: 'P', tempatLahir: 'Pesawaran', tanggalLahir: '2010-12-03', alamat: 'Jl. Gedong Tataan No. 14, Pesawaran', namaAyah: 'Sulaiman', namaIbu: 'Halimah', noWaOrtu: '081271110010', asalSekolah: 'MTs Darul Falah', tahunMasuk: '2026', kelas: 'X RPL', programKeahlian: 'Rekayasa Perangkat Lunak (RPL)', status: 'aktif', kamarId: 'kmr_pi102', nomorKamar: 'PI-102', musyrifNama: 'Usth. Nurul Hidayah, S.Ag', halaqahId: 'hal_03', waliKelasNama: 'Arif Budiman, S.Kom.', catatanKhusus: 'Tidak ada', targetJuz: 5, capaianJuz: 3, poinPelanggaran: 0 },
  ];

  const orang_tua: StoredRecord[] = santri.map((s) => ({
    id: `ot_${s.id}`,
    santriId: s.id,
    namaSantri: s.namaLengkap,
    namaAyah: s.namaAyah,
    namaIbu: s.namaIbu,
    noWa: s.noWaOrtu,
    alamat: s.alamat,
    pekerjaan: 'Wiraswasta / ASN',
    waliUid: s.waliUid || '',
  }));

  const penempatan_santri: StoredRecord[] = [
    { id: 'pen_01', santriId: 'san_01', namaSantri: 'Ahmad Zaki Al-Mubarok', kamarAsal: '-', kamarTujuanId: 'kmr_pa101', kamarTujuan: 'PA-101', tanggal: '2025-07-14', jenis: 'Penempatan Baru', keterangan: 'Penempatan tahun ajaran baru', petugas: 'Ust. Muhammad Ridwan, S.Pd.I' },
  ];

  const kebersihan: StoredRecord[] = [
    { id: 'keb_01', kamarId: 'kmr_pa101', nomorKamar: 'PA-101', tanggal: today, skor: 92, predikat: 'Sangat Bersih', catatan: 'Rapi dan wangi.', penilai: 'Ust. Hendra Saputra' },
    { id: 'keb_02', kamarId: 'kmr_pa102', nomorKamar: 'PA-102', tanggal: today, skor: 86, predikat: 'Bersih', catatan: 'Rak sepatu perlu dirapikan.', penilai: 'Ust. Hendra Saputra' },
    { id: 'keb_03', kamarId: 'kmr_pi101', nomorKamar: 'PI-101', tanggal: today, skor: 95, predikat: 'Sangat Bersih', catatan: 'Juara kebersihan pekan ini.', penilai: 'Usth. Siti Rahmawati, Lc.' },
  ];

  const statuses = ['Hadir', 'Hadir', 'Hadir', 'Hadir', 'Hadir', 'Hadir', 'Terlambat', 'Izin', 'Sakit', 'Hadir'];
  const absensi: StoredRecord[] = [];
  santri.forEach((s, idx) => {
    absensi.push({
      id: `abs_subuh_${idx}`,
      santriId: s.id,
      nis: s.nis,
      namaSantri: s.namaLengkap,
      kelas: s.kelas,
      tanggal: today,
      kegiatanKode: 'SHALAT_SUBUH',
      kegiatanNama: 'Shalat Subuh Berjamaah',
      status: statuses[idx],
      catatan: statuses[idx] === 'Terlambat' ? 'Terlambat 7 menit' : '',
      pencatat: 'Ust. Hendra Saputra',
      waliUid: s.waliUid || '',
      santriUid: s.santriUid || '',
    });
    absensi.push({
      id: `abs_hal_${idx}`,
      santriId: s.id,
      nis: s.nis,
      namaSantri: s.namaLengkap,
      kelas: s.kelas,
      tanggal: today,
      kegiatanKode: 'HALAQAH_SUBUH',
      kegiatanNama: 'Halaqah Subuh',
      status: idx === 8 ? 'Sakit' : idx === 7 ? 'Izin' : 'Hadir',
      catatan: '',
      pencatat: 'Ust. Abdul Aziz, Al-Hafidz',
      waliUid: s.waliUid || '',
      santriUid: s.santriUid || '',
    });
  });

  const tahfidz: StoredRecord[] = [
    { id: 'tah_01', santriId: 'san_01', namaSantri: 'Ahmad Zaki Al-Mubarok', halaqahId: 'hal_01', halaqahNama: 'Halaqah Imam Nafi (Putra)', tanggal: prevDate(1), jenis: 'Setoran Hafalan', juz: 7, surah: 'Al-Anam', ayatAwal: 1, ayatAkhir: 25, nilaiKelancaran: 88, nilaiTajwid: 90, nilaiMakhraj: 86, nilaiAkhir: 88, predikat: 'Jayyid Jiddan', ustadzNama: 'Ust. Abdul Aziz, Al-Hafidz', catatan: 'Lancar, pertahankan ghunnah.', waliUid: 'usr_walisantri', santriUid: 'usr_santri' },
    { id: 'tah_02', santriId: 'san_02', namaSantri: 'Rayhan Pratama Putra', halaqahId: 'hal_01', halaqahNama: 'Halaqah Imam Nafi (Putra)', tanggal: prevDate(2), jenis: 'Murojaah', juz: 6, surah: 'Al-Maidah', ayatAwal: 1, ayatAkhir: 30, nilaiKelancaran: 82, nilaiTajwid: 84, nilaiMakhraj: 83, nilaiAkhir: 83, predikat: 'Jayyid Jiddan', ustadzNama: 'Ust. Abdul Aziz, Al-Hafidz', catatan: 'Murojaah baik.' },
    { id: 'tah_03', santriId: 'san_06', namaSantri: 'Salman Al-Farisi', halaqahId: 'hal_01', halaqahNama: 'Halaqah Imam Nafi (Putra)', tanggal: today, jenis: 'Ujian Hafalan', juz: 13, surah: 'Yusuf', ayatAwal: 1, ayatAkhir: 111, nilaiKelancaran: 96, nilaiTajwid: 94, nilaiMakhraj: 95, nilaiAkhir: 95, predikat: 'Mumtaz', ustadzNama: 'Ust. Abdul Aziz, Al-Hafidz', catatan: 'Sangat baik, siap lanjut juz 14.' },
    { id: 'tah_04', santriId: 'san_07', namaSantri: 'Aisyah Azzahra Putri', halaqahId: 'hal_03', halaqahNama: 'Halaqah Khadijah (Putri)', tanggal: today, jenis: 'Setoran Hafalan', juz: 10, surah: 'Al-Mulk', ayatAwal: 1, ayatAkhir: 30, nilaiKelancaran: 95, nilaiTajwid: 93, nilaiMakhraj: 94, nilaiAkhir: 94, predikat: 'Mumtaz', ustadzNama: 'Usth. Nurul Hidayah, S.Ag', catatan: 'Tajwid dan makhraj sangat presisi.' },
    { id: 'tah_05', santriId: 'san_08', namaSantri: 'Nabila Khairunnisa', halaqahId: 'hal_03', halaqahNama: 'Halaqah Khadijah (Putri)', tanggal: prevDate(1), jenis: 'Tahsin', juz: 8, surah: 'Ar-Rahman', ayatAwal: 1, ayatAkhir: 40, nilaiKelancaran: 86, nilaiTajwid: 89, nilaiMakhraj: 86, nilaiAkhir: 87, predikat: 'Jayyid Jiddan', ustadzNama: 'Usth. Nurul Hidayah, S.Ag', catatan: 'Mad wajib perlu ditegaskan.' },
    { id: 'tah_06', santriId: 'san_04', namaSantri: 'Bintang Ramadhan', halaqahId: 'hal_02', halaqahNama: 'Halaqah Imam Ashim (Putra)', tanggal: prevDate(3), jenis: 'Setoran Hafalan', juz: 2, surah: 'Al-Baqarah', ayatAwal: 142, ayatAkhir: 165, nilaiKelancaran: 78, nilaiTajwid: 80, nilaiMakhraj: 76, nilaiAkhir: 78, predikat: 'Jayyid', ustadzNama: 'Ust. Hendra Saputra', catatan: 'Terus ulang hafalan pagi.' },
  ];

  const pelanggaran: StoredRecord[] = [
    { id: 'pel_01', santriId: 'san_03', namaSantri: 'Muhammad Faris Hakim', kelas: 'XI TKJ', tanggal: prevDate(2), kategori: 'Sedang', jenis: 'Tidak mengikuti shalat berjamaah', poin: 15, pelapor: 'Ust. Hendra Saputra', kronologi: 'Tertidur di kamar saat adzan Subuh.', tindakanPembinaan: 'Nasehat dan tadarus 1 juz setelah Subuh.', buktiCatatan: 'Dicek langsung oleh musyrif.', status: 'Dalam Pembinaan' },
    { id: 'pel_02', santriId: 'san_01', namaSantri: 'Ahmad Zaki Al-Mubarok', kelas: 'XI RPL', tanggal: prevDate(5), kategori: 'Ringan', jenis: 'Terlambat mengikuti kegiatan', poin: 5, pelapor: 'Ust. Hendra Saputra', kronologi: 'Terlambat 5 menit saat belajar malam.', tindakanPembinaan: 'Teguran lisan.', buktiCatatan: '', status: 'Selesai', waliUid: 'usr_walisantri', santriUid: 'usr_santri' },
    { id: 'pel_03', santriId: 'san_05', namaSantri: 'Fadil Akbar Wijaya', kelas: 'X TKJ', tanggal: prevDate(4), kategori: 'Ringan', jenis: 'Tidak menjaga kebersihan kamar', poin: 5, pelapor: 'Ust. Hendra Saputra', kronologi: 'Peralatan mandi diletakkan tidak pada tempatnya.', tindakanPembinaan: 'Piket tambahan teras kamar.', buktiCatatan: '', status: 'Selesai' },
  ];

  const pembinaan: StoredRecord[] = [
    { id: 'pmb_01', santriId: 'san_03', namaSantri: 'Muhammad Faris Hakim', pelanggaranId: 'pel_01', tanggal: prevDate(1), pembina: 'Ust. Muhammad Ridwan, S.Pd.I', bentukPembinaan: 'Konseling pribadi & komitmen bangun Subuh', catatanHasil: 'Santri berjanji memasang alarm dan meminta dibangunkan teman sekamar.', tindakLanjut: 'Evaluasi selama 1 pekan.' },
  ];

  const perizinan: StoredRecord[] = [
    { id: 'izn_01', santriId: 'san_08', namaSantri: 'Nabila Khairunnisa', kelas: 'XI RPL', nomorKamar: 'PI-101', jenisIzin: 'Izin Keperluan Keluarga', alasan: 'Menghadiri pernikahan kakak di Metro', penjemput: 'Rahmat Hidayat (Ayah)', noHpPenjemput: '081271110008', tanggalMulai: today, rencanaKembali: `${prevDate(-2)} 17:00`, waktuKeluarAktual: `${today} 08:30`, status: 'Sedang di Luar', verifikatorMusyrif: 'Usth. Siti Rahmawati, Lc.', penyetujuAdmin: 'Ust. Muhammad Ridwan, S.Pd.I', catatanPersetujuan: 'Disetujui, wajib kembali tepat waktu.' },
    { id: 'izn_02', santriId: 'san_02', namaSantri: 'Rayhan Pratama Putra', kelas: 'XI RPL', nomorKamar: 'PA-101', jenisIzin: 'Izin Kegiatan Sekolah', alasan: 'Lomba Inovasi IT tingkat Provinsi', penjemput: 'Arif Budiman, S.Kom.', noHpPenjemput: '081272001108', tanggalMulai: prevDate(-1), rencanaKembali: `${prevDate(-1)} 16:00`, status: 'Terverifikasi Musyrif', verifikatorMusyrif: 'Ust. Hendra Saputra', catatanPersetujuan: 'Menunggu persetujuan akhir Admin.' },
    { id: 'izn_03', santriId: 'san_01', namaSantri: 'Ahmad Zaki Al-Mubarok', kelas: 'XI RPL', nomorKamar: 'PA-101', jenisIzin: 'Izin Berobat', alasan: 'Kontrol kesehatan gigi rutin', penjemput: 'H. Bambang Sutrisno (Ayah)', noHpPenjemput: '081271110001', tanggalMulai: prevDate(3), rencanaKembali: `${prevDate(3)} 14:00`, waktuKeluarAktual: `${prevDate(3)} 09:00`, waktuKembaliAktual: `${prevDate(3)} 13:30`, status: 'Kembali Tepat Waktu', verifikatorMusyrif: 'Ust. Hendra Saputra', penyetujuAdmin: 'Ust. Muhammad Ridwan, S.Pd.I', catatanPersetujuan: 'Selesai tepat waktu.', waliUid: 'usr_walisantri', santriUid: 'usr_santri' },
  ];

  const periode = 'Desember 2026';
  const pembayaran: StoredRecord[] = santri.map((s, idx) => {
    const lunas = idx < 7;
    const sebagian = idx === 7;
    const nominal = 750000;
    const dibayar = lunas ? 750000 : sebagian ? 400000 : 0;
    return {
      id: `pay_${idx}`,
      kodeKuitansi: `KWT-202612-${String(idx + 1).padStart(3, '0')}`,
      santriId: s.id,
      nis: s.nis,
      namaSantri: s.namaLengkap,
      kelas: s.kelas,
      jenis: 'SPP Asrama',
      periode,
      nominal,
      dibayar,
      status: lunas ? 'Lunas' : sebagian ? 'Sebagian' : 'Belum Lunas',
      metode: lunas || sebagian ? 'Transfer Bank' : '-',
      tanggalBayar: lunas || sebagian ? prevDate(idx + 1) : '',
      bendaharaNama: 'Rina Kurniawati, S.E.',
      keterangan: `SPP Asrama ${periode}`,
      waliUid: s.waliUid || '',
      santriUid: s.santriUid || '',
    };
  });

  const transaksi_keuangan: StoredRecord[] = [
    { id: 'trx_01', kode: 'TRX-001', tanggal: prevDate(6), tipe: 'Pemasukan', kategori: 'SPP Asrama', uraian: 'Penerimaan SPP Asrama gelombang 1 (7 santri)', nominal: 5650000, metode: 'Transfer Bank', pencatat: 'Rina Kurniawati, S.E.' },
    { id: 'trx_02', kode: 'TRX-002', tanggal: prevDate(4), tipe: 'Pemasukan', kategori: 'Uang Makan', uraian: 'Penerimaan uang makan bulan Desember 2026', nominal: 3300000, metode: 'Transfer Bank', pencatat: 'Rina Kurniawati, S.E.' },
    { id: 'trx_03', kode: 'TRX-003', tanggal: prevDate(3), tipe: 'Pengeluaran', kategori: 'Konsumsi Santri', uraian: 'Belanja bahan pangan dapur asrama pekan 2', nominal: 2450000, metode: 'Tunai', pencatat: 'Rina Kurniawati, S.E.' },
    { id: 'trx_04', kode: 'TRX-004', tanggal: prevDate(1), tipe: 'Pengeluaran', kategori: 'Pemeliharaan Gedung', uraian: 'Perbaikan pipa air kamar PI-201', nominal: 680000, metode: 'Tunai', pencatat: 'Rina Kurniawati, S.E.' },
  ];

  const kesehatan: StoredRecord[] = [
    { id: 'kes_01', santriId: 'san_09', namaSantri: 'Zahra Salsabila', kelas: 'X DKV', tanggal: today, keluhan: 'Sesak napas ringan setelah olahraga pagi', pemeriksaan: 'Suhu 36.6°C, Nadi 88x/m, SpO2 97%', diagnosis: 'Asma ringan kambuh', obatDiberikan: 'Inhaler Salbutamol 2 puff & istirahat', jadwalKontrol: prevDate(-2), rujukan: '-', status: 'Rawat UKS', petugas: 'dr. Farhan Pratama' },
    { id: 'kes_02', santriId: 'san_01', namaSantri: 'Ahmad Zaki Al-Mubarok', kelas: 'XI RPL', tanggal: prevDate(5), keluhan: 'Demam & batuk ringan', pemeriksaan: 'Suhu 37.9°C, Tensi 110/70', diagnosis: 'ISPA ringan', obatDiberikan: 'Paracetamol 500mg 3x1, Vitamin C', jadwalKontrol: '-', rujukan: '-', status: 'Sembuh', petugas: 'dr. Farhan Pratama', waliUid: 'usr_walisantri', santriUid: 'usr_santri' },
  ];

  const obat: StoredRecord[] = [
    { id: 'obt_01', kode: 'OBT-001', namaObat: 'Paracetamol 500mg', kategori: 'Demam & Nyeri', stok: 120, satuan: 'Tablet', kadaluarsa: '2027-08-01', keterangan: 'Simpan di suhu ruang' },
    { id: 'obt_02', kode: 'OBT-002', namaObat: 'Vitamin C 500mg', kategori: 'Suplemen', stok: 85, satuan: 'Tablet', kadaluarsa: '2027-11-15', keterangan: 'Untuk daya tahan santri' },
    { id: 'obt_03', kode: 'OBT-003', namaObat: 'Oralit Sachet', kategori: 'Pencernaan', stok: 40, satuan: 'Sachet', kadaluarsa: '2027-06-30', keterangan: 'Cairan elektrolit' },
    { id: 'obt_04', kode: 'OBT-004', namaObat: 'Betadine Antiseptik 30ml', kategori: 'P3K', stok: 12, satuan: 'Botol', kadaluarsa: '2028-01-20', keterangan: 'Luka luar' },
  ];

  const pengumuman: StoredRecord[] = [
    { id: 'pgm_01', judul: 'Jadwal Ujian Tasmi Tahfidz Semester Ganjil', isi: 'Seluruh santri kelas X, XI, dan XII wajib mempersiapkan hafalan sesuai target halaqah masing-masing untuk ujian tasmi pada tanggal 28–30 Desember 2026 di Masjid Utama.', kategori: 'Tahfidz', sasaran: 'Seluruh Santri & Wali', prioritas: 'Penting', tanggal: today, penulis: 'Ust. Abdul Aziz, Al-Hafidz' },
    { id: 'pgm_02', judul: 'Kerja Bakti Kebersihan Asrama Jumat Pagi', isi: 'Seluruh penghuni Blok A, B, dan C diharapkan mengikuti kerja bakti kebersihan lingkungan asrama mulai pukul 07.00 WIB.', kategori: 'Asrama', sasaran: 'Seluruh Santri', prioritas: 'Normal', tanggal: prevDate(1), penulis: 'Ust. Muhammad Ridwan, S.Pd.I' },
    { id: 'pgm_03', judul: 'Pengingat Pembayaran SPP Asrama Desember 2026', isi: 'Mohon kepada Bapak/Ibu wali santri yang belum menyelesaikan administrasi bulan Desember agar melakukan konfirmasi ke Bendahara Asrama.', kategori: 'Keuangan', sasaran: 'Wali Santri', prioritas: 'Penting', tanggal: prevDate(2), penulis: 'Rina Kurniawati, S.E.' },
  ];

  const jadwal: StoredRecord[] = [
    { id: 'jdw_01', jenis: 'Harian', hari: 'Setiap Hari', waktu: '04:30 - 06:15', judul: 'Shalat Subuh & Halaqah Tahfidz Pagi', penanggungJawab: 'Musyrif & Ustadz Tahfidz', lokasi: 'Masjid Utama', keterangan: 'Wajib membawa mushaf masing-masing' },
    { id: 'jdw_02', jenis: 'Piket Kamar', hari: 'Senin - Sabtu', waktu: '06:15 - 06:45', judul: 'Piket Kebersihan Kamar & Koridor', penanggungJawab: 'Ketua Kamar', lokasi: 'Seluruh Blok Asrama', keterangan: 'Diperiksa setiap pukul 07.00' },
    { id: 'jdw_03', jenis: 'Olahraga', hari: 'Ahad', waktu: '06:00 - 07:30', judul: 'Senam Pagi & Futsal Santri', penanggungJawab: 'Ust. Hendra Saputra', lokasi: 'Lapangan Utama', keterangan: 'Wajib memakai pakaian olahraga' },
    { id: 'jdw_04', jenis: 'Kajian', hari: 'Kamis Malam', waktu: '18:30 - 19:30', judul: 'Kajian Kitab Adab Penuntut Ilmu', penanggungJawab: 'KH. Ahmad Fauzi, M.Pd.I', lokasi: 'Masjid Utama', keterangan: 'Membawa buku catatan kajian' },
    { id: 'jdw_05', jenis: 'Ujian', hari: '28 Des 2026', waktu: '08:00 - 11:30', judul: 'Ujian Tasmi & Tahsin Semester Ganjil', penanggungJawab: 'Tim Tahfidz LQBS', lokasi: 'Masjid & Aula Putri', keterangan: 'Dress code seragam muslim rapi' },
    { id: 'jdw_06', jenis: 'Kebersihan', hari: 'Jumat', waktu: '07:00 - 08:30', judul: 'Roan / Kerja Bakti Asrama', penanggungJawab: 'Kepala Asrama Putra & Putri', lokasi: 'Lingkungan Pesantren', keterangan: 'Penilaian lomba kamar terbersih' },
  ];

  const pengaturan: StoredRecord[] = [{ ...DEFAULT_PENGATURAN, id: 'main', demoSeeded: true }];

  return {
    roles,
    permissions,
    kegiatan,
    asrama,
    blok,
    kamar,
    pegawai,
    halaqah,
    santri,
    orang_tua,
    penempatan_santri,
    kebersihan,
    absensi,
    tahfidz,
    pelanggaran,
    pembinaan,
    perizinan,
    pembayaran,
    transaksi_keuangan,
    kesehatan,
    obat,
    pengumuman,
    jadwal,
    pengaturan,
    activity_logs: [],
  };
}
