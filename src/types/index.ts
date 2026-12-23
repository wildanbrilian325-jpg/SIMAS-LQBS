export type UserRole =
  | 'superadmin'
  | 'pimpinan'
  | 'admin_asrama'
  | 'musyrif'
  | 'ustadz_tahfidz'
  | 'bendahara'
  | 'kesehatan'
  | 'wali_kelas'
  | 'wali_santri'
  | 'santri'
  | 'pending';

export type ActiveUserRole = Exclude<UserRole, 'pending'>;

export interface UserProfile {
  id?: string;
  uid: string;
  username?: string;
  email: string;
  displayName: string;
  role: UserRole;
  status: 'aktif' | 'nonaktif';
  phone?: string;
  linkedSantriId?: string;
  linkedPegawaiId?: string;
  hasPassword?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface RoleDef {
  id?: string;
  code: string;
  name: string;
  description: string;
  permissions?: string[];
  updatedAt?: string;
}

export interface Santri {
  id?: string;
  nis: string;
  nisn?: string;
  namaLengkap: string;
  jenisKelamin: 'L' | 'P';
  tempatLahir?: string;
  tanggalLahir?: string;
  fotoUrl?: string;
  alamat?: string;
  namaAyah?: string;
  namaIbu?: string;
  noWaOrtu?: string;
  asalSekolah?: string;
  tahunMasuk?: string;
  kelas: string;
  programKeahlian: string;
  status: 'aktif' | 'cuti' | 'lulus' | 'pindah' | 'keluar';
  kamarId?: string;
  nomorKamar?: string;
  musyrifNama?: string;
  halaqahId?: string;
  waliKelasNama?: string;
  catatanKhusus?: string;
  waliUid?: string;
  santriUid?: string;
  targetJuz?: number;
  capaianJuz?: number;
  poinPelanggaran?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface OrangTua {
  id?: string;
  santriId: string;
  namaSantri?: string;
  namaAyah: string;
  namaIbu?: string;
  noWa: string;
  email?: string;
  alamat?: string;
  pekerjaan?: string;
  waliUid?: string;
}

export interface Pegawai {
  id?: string;
  nip?: string;
  namaLengkap: string;
  jenisKelamin: 'L' | 'P';
  jabatan: string;
  role?: string;
  noHp?: string;
  email?: string;
  status: 'aktif' | 'nonaktif';
  userUid?: string;
}

export interface Asrama {
  id?: string;
  kode: string;
  nama: string;
  kategori: 'Putra' | 'Putri';
  penanggungJawab?: string;
  keterangan?: string;
}

export interface Blok {
  id?: string;
  asramaId: string;
  kode: string;
  namaBlok: string;
  gedung: string;
  jumlahLantai?: number;
}

export interface Kamar {
  id?: string;
  asramaId?: string;
  blokId?: string;
  namaAsrama?: string;
  namaBlok?: string;
  lantai?: number;
  nomorKamar: string;
  kategori: 'Putra' | 'Putri';
  kapasitas: number;
  terisi?: number;
  penanggungJawab?: string;
  status: 'Tersedia' | 'Penuh' | 'Perbaikan' | 'Nonaktif';
  skorKebersihan?: number;
}

export interface PenempatanSantri {
  id?: string;
  santriId: string;
  namaSantri: string;
  kamarAsal?: string;
  kamarTujuanId?: string;
  kamarTujuan: string;
  tanggal: string;
  jenis: 'Penempatan Baru' | 'Mutasi' | 'Keluar';
  keterangan?: string;
  petugas?: string;
}

export interface Kebersihan {
  id?: string;
  kamarId: string;
  nomorKamar: string;
  tanggal: string;
  skor: number;
  predikat: 'Sangat Bersih' | 'Bersih' | 'Cukup' | 'Perlu Pembinaan';
  catatan?: string;
  penilai?: string;
}

export interface Kegiatan {
  id?: string;
  kode: string;
  nama: string;
  waktuMulai: string;
  waktuSelesai: string;
  kategori?: string;
  urutan?: number;
}

export type StatusAbsensi = 'Hadir' | 'Izin' | 'Sakit' | 'Alfa' | 'Terlambat';

export interface Absensi {
  id?: string;
  santriId: string;
  nis?: string;
  namaSantri: string;
  kelas?: string;
  tanggal: string;
  kegiatanKode?: string;
  kegiatanNama: string;
  status: StatusAbsensi;
  catatan?: string;
  pencatat?: string;
  waliUid?: string;
  santriUid?: string;
}

export interface Halaqah {
  id?: string;
  nama: string;
  pembimbing: string;
  pembimbingUid?: string;
  kategori: 'Putra' | 'Putri';
  targetSemester: string;
  jadwal?: string;
  lokasi?: string;
  jumlahSantri?: number;
}

export interface Tahfidz {
  id?: string;
  santriId: string;
  namaSantri: string;
  halaqahId?: string;
  halaqahNama?: string;
  tanggal: string;
  jenis: 'Setoran Hafalan' | 'Murojaah' | 'Tahsin' | 'Ujian Hafalan';
  juz: number;
  surah: string;
  ayatAwal?: number;
  ayatAkhir?: number;
  nilaiKelancaran?: number;
  nilaiTajwid?: number;
  nilaiMakhraj?: number;
  nilaiAkhir: number;
  predikat?: 'Mumtaz' | 'Jayyid Jiddan' | 'Jayyid' | 'Maqbul' | 'Perlu Bimbingan';
  ustadzNama?: string;
  catatan?: string;
  waliUid?: string;
  santriUid?: string;
}

export interface Pelanggaran {
  id?: string;
  santriId: string;
  namaSantri: string;
  kelas?: string;
  tanggal: string;
  kategori: 'Ringan' | 'Sedang' | 'Berat';
  jenis: string;
  poin: number;
  pelapor?: string;
  kronologi?: string;
  tindakanPembinaan?: string;
  buktiCatatan?: string;
  status: 'Dilaporkan' | 'Dalam Pembinaan' | 'Selesai';
  waliUid?: string;
  santriUid?: string;
}

export interface Pembinaan {
  id?: string;
  santriId: string;
  namaSantri: string;
  pelanggaranId?: string;
  tanggal: string;
  pembina: string;
  bentukPembinaan: string;
  catatanHasil?: string;
  tindakLanjut?: string;
}

export type StatusPerizinan =
  | 'Diajukan'
  | 'Terverifikasi Musyrif'
  | 'Disetujui'
  | 'Ditolak'
  | 'Sedang di Luar'
  | 'Kembali Tepat Waktu'
  | 'Terlambat Kembali';

export interface Perizinan {
  id?: string;
  santriId: string;
  namaSantri: string;
  kelas?: string;
  nomorKamar?: string;
  jenisIzin:
    | 'Izin Pulang'
    | 'Izin Berobat'
    | 'Izin Keluar Sementara'
    | 'Izin Keperluan Keluarga'
    | 'Izin Kegiatan Sekolah';
  alasan: string;
  penjemput?: string;
  noHpPenjemput?: string;
  tanggalMulai: string;
  rencanaKembali: string;
  waktuKeluarAktual?: string;
  waktuKembaliAktual?: string;
  status: StatusPerizinan;
  verifikatorMusyrif?: string;
  penyetujuAdmin?: string;
  catatanPersetujuan?: string;
  pemohonUid?: string;
  waliUid?: string;
  santriUid?: string;
}

export interface Pembayaran {
  id?: string;
  kodeKuitansi?: string;
  santriId: string;
  nis?: string;
  namaSantri: string;
  kelas?: string;
  jenis: 'SPP Asrama' | 'Uang Makan' | 'Uang Kegiatan' | 'Pembayaran Lainnya';
  periode: string;
  nominal: number;
  dibayar: number;
  status: 'Belum Lunas' | 'Sebagian' | 'Lunas';
  metode?: string;
  tanggalBayar?: string;
  bendaharaNama?: string;
  keterangan?: string;
  waliUid?: string;
  santriUid?: string;
}

export interface TransaksiKeuangan {
  id?: string;
  kode?: string;
  tanggal: string;
  tipe: 'Pemasukan' | 'Pengeluaran';
  kategori: string;
  uraian: string;
  nominal: number;
  metode?: string;
  pencatat?: string;
}

export interface Kesehatan {
  id?: string;
  santriId: string;
  namaSantri: string;
  kelas?: string;
  tanggal: string;
  keluhan: string;
  pemeriksaan?: string;
  diagnosis: string;
  obatDiberikan?: string;
  jadwalKontrol?: string;
  rujukan?: string;
  status: 'Rawat UKS' | 'Kontrol' | 'Dirujuk' | 'Sembuh';
  petugas?: string;
  waliUid?: string;
  santriUid?: string;
}

export interface Obat {
  id?: string;
  kode: string;
  namaObat: string;
  kategori?: string;
  stok: number;
  satuan: string;
  kadaluarsa?: string;
  keterangan?: string;
}

export interface Pengumuman {
  id?: string;
  judul: string;
  isi: string;
  kategori: 'Umum' | 'Akademik' | 'Tahfidz' | 'Asrama' | 'Keuangan' | 'Kesehatan';
  sasaran?: string;
  prioritas: 'Normal' | 'Penting' | 'Mendesak';
  tanggal: string;
  penulis?: string;
}

export interface Jadwal {
  id?: string;
  jenis: 'Harian' | 'Mingguan' | 'Piket Kamar' | 'Kebersihan' | 'Olahraga' | 'Kajian' | 'Ujian';
  hari: string;
  waktu: string;
  judul: string;
  penanggungJawab?: string;
  lokasi?: string;
  keterangan?: string;
}

export interface ActivityLog {
  id?: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  action: string;
  module: string;
  detail: string;
  timestamp: string;
}

export interface Pengaturan {
  id?: string;
  namaLembaga: string;
  judulAplikasi: string;
  alamat?: string;
  telepon?: string;
  email?: string;
  website?: string;
  tahunAjaran: string;
  semester: 'Ganjil' | 'Genap';
  pimpinanNama?: string;
  nominalSppDefault?: number;
  nominalMakanDefault?: number;
  nominalKegiatanDefault?: number;
  demoSeeded?: boolean;
}

export type ModuleKey =
  | 'dashboard'
  | 'santri'
  | 'asrama'
  | 'absensi'
  | 'tahfidz'
  | 'kedisiplinan'
  | 'perizinan'
  | 'keuangan'
  | 'kesehatan'
  | 'jadwal'
  | 'pegawai'
  | 'laporan'
  | 'admin'
  | 'akun';
