import type { ActiveUserRole, Kegiatan, ModuleKey, Pengaturan, UserRole } from '../types/index.ts';

export const SCHOOL_LOGO_URL = '/assets/aistudio/WhatsApp_Image_2026-12-21_at_09.19.10_53e92aa4.jpeg';
export const BOOTSTRAP_ADMIN_EMAIL = 'wildanbrilian325@gmail.com';

export const DEFAULT_PENGATURAN: Pengaturan = {
  id: 'main',
  namaLembaga: "SMK IT LAMPUNG QUR'ANIC BILINGUAL SCHOOL",
  judulAplikasi: 'SISTEM INFORMASI MANAJEMEN ASRAMA PESANTREN',
  alamat: 'Jl. Pendidikan Qurani No. 12, Bandar Lampung, Lampung',
  telepon: '(0721) 801234',
  email: 'info@smkitlqbs.sch.id',
  website: 'https://smkitlqbs.sch.id',
  tahunAjaran: '2026/2027',
  semester: 'Ganjil',
  pimpinanNama: 'KH. Ahmad Fauzi, M.Pd.I',
  nominalSppDefault: 750000,
  nominalMakanDefault: 550000,
  nominalKegiatanDefault: 150000,
  demoSeeded: false,
};

export interface RoleMeta {
  code: ActiveUserRole;
  label: string;
  shortLabel: string;
  description: string;
  allowedModules: ModuleKey[];
}

export const ROLE_META: Record<ActiveUserRole, RoleMeta> = {
  superadmin: {
    code: 'superadmin',
    label: 'Superadmin',
    shortLabel: 'Superadmin',
    description: 'Hak akses penuh mengelola pengguna, peran, konfigurasi, backup, dan seluruh modul asrama.',
    allowedModules: ['dashboard', 'santri', 'asrama', 'absensi', 'tahfidz', 'kedisiplinan', 'perizinan', 'keuangan', 'kesehatan', 'jadwal', 'pegawai', 'laporan', 'admin', 'akun'],
  },
  pimpinan: {
    code: 'pimpinan',
    label: 'Pimpinan Pesantren',
    shortLabel: 'Pimpinan',
    description: 'Memantau seluruh statistik, perkembangan santri, tahfidz, kedisiplinan, keuangan, dan menyetujui laporan.',
    allowedModules: ['dashboard', 'santri', 'asrama', 'absensi', 'tahfidz', 'kedisiplinan', 'perizinan', 'keuangan', 'kesehatan', 'jadwal', 'pegawai', 'laporan', 'akun'],
  },
  admin_asrama: {
    code: 'admin_asrama',
    label: 'Administrator Asrama',
    shortLabel: 'Admin Asrama',
    description: 'Mengelola data santri, kamar/blok, musyrif, jadwal, pelanggaran, perizinan, dan laporan asrama.',
    allowedModules: ['dashboard', 'santri', 'asrama', 'absensi', 'tahfidz', 'kedisiplinan', 'perizinan', 'kesehatan', 'jadwal', 'pegawai', 'laporan', 'akun'],
  },
  musyrif: {
    code: 'musyrif',
    label: 'Musyrif / Musyrifah',
    shortLabel: 'Musyrif',
    description: 'Mengelola santri binaan, absensi harian, kebersihan kamar, pelanggaran, pembinaan, dan verifikasi izin.',
    allowedModules: ['dashboard', 'santri', 'asrama', 'absensi', 'kedisiplinan', 'perizinan', 'kesehatan', 'jadwal', 'laporan', 'akun'],
  },
  ustadz_tahfidz: {
    code: 'ustadz_tahfidz',
    label: 'Ustadz / Ustadzah Tahfidz',
    shortLabel: 'Tahfidz',
    description: 'Mengelola kelompok halaqah, setoran hafalan, murojaah, tahsin, nilai ujian, dan laporan tahfidz.',
    allowedModules: ['dashboard', 'santri', 'tahfidz', 'jadwal', 'laporan', 'akun'],
  },
  bendahara: {
    code: 'bendahara',
    label: 'Bendahara',
    shortLabel: 'Bendahara',
    description: 'Mengelola pembayaran bulanan, uang makan, kegiatan, buku kas, tunggakan, dan kuitansi.',
    allowedModules: ['dashboard', 'santri', 'keuangan', 'jadwal', 'laporan', 'akun'],
  },
  kesehatan: {
    code: 'kesehatan',
    label: 'Petugas Kesehatan',
    shortLabel: 'Kesehatan',
    description: 'Mengelola rekam medis santri sakit, pemeriksaan, obat UKS, jadwal kontrol, dan rujukan.',
    allowedModules: ['dashboard', 'santri', 'kesehatan', 'jadwal', 'laporan', 'akun'],
  },
  wali_kelas: {
    code: 'wali_kelas',
    label: 'Wali Kelas / Guru',
    shortLabel: 'Wali Kelas',
    description: 'Memantau santri binaan, kehadiran, kedisiplinan, tahfidz, dan catatan pembinaan.',
    allowedModules: ['dashboard', 'santri', 'absensi', 'tahfidz', 'kedisiplinan', 'jadwal', 'laporan', 'akun'],
  },
  wali_santri: {
    code: 'wali_santri',
    label: 'Wali Santri / Orang Tua',
    shortLabel: 'Wali Santri',
    description: 'Memantau profil anak, kehadiran, hafalan, kedisiplinan, pembayaran, kesehatan, dan pengajuan izin.',
    allowedModules: ['dashboard', 'absensi', 'tahfidz', 'kedisiplinan', 'perizinan', 'keuangan', 'kesehatan', 'jadwal', 'akun'],
  },
  santri: {
    code: 'santri',
    label: 'Santri',
    shortLabel: 'Santri',
    description: 'Melihat profil pribadi, jadwal kegiatan, piket, halaqah, hafalan, pelanggaran, izin, dan pengumuman.',
    allowedModules: ['dashboard', 'tahfidz', 'kedisiplinan', 'perizinan', 'jadwal', 'akun'],
  },
};

export const ROLE_LIST: RoleMeta[] = Object.values(ROLE_META);

export function getRoleLabel(role: UserRole): string {
  if (role === 'pending') return 'Menunggu Aktivasi';
  return ROLE_META[role]?.label ?? role;
}

export function canAccessModule(role: UserRole, module: ModuleKey): boolean {
  if (role === 'pending') return module === 'akun';
  return ROLE_META[role]?.allowedModules.includes(module) ?? false;
}

export const KEGIATAN_DEFAULT: Kegiatan[] = [
  { id: 'keg_01', kode: 'SHALAT_SUBUH', nama: 'Shalat Subuh Berjamaah', waktuMulai: '04:30', waktuSelesai: '05:00', kategori: 'Ibadah', urutan: 1 },
  { id: 'keg_02', kode: 'HALAQAH_SUBUH', nama: 'Halaqah Subuh', waktuMulai: '05:00', waktuSelesai: '06:15', kategori: 'Tahfidz', urutan: 2 },
  { id: 'keg_03', kode: 'SEKOLAH', nama: 'Sekolah', waktuMulai: '07:15', waktuSelesai: '12:00', kategori: 'Akademik', urutan: 3 },
  { id: 'keg_04', kode: 'SHALAT_DZUHUR', nama: 'Shalat Dzuhur', waktuMulai: '12:00', waktuSelesai: '12:45', kategori: 'Ibadah', urutan: 4 },
  { id: 'keg_05', kode: 'HALAQAH_SORE', nama: 'Halaqah Sore', waktuMulai: '14:00', waktuSelesai: '15:15', kategori: 'Tahfidz', urutan: 5 },
  { id: 'keg_06', kode: 'SHALAT_ASHAR', nama: 'Shalat Ashar', waktuMulai: '15:15', waktuSelesai: '16:00', kategori: 'Ibadah', urutan: 6 },
  { id: 'keg_07', kode: 'MAKAN_MALAM', nama: 'Makan Malam', waktuMulai: '17:30', waktuSelesai: '18:00', kategori: 'Asrama', urutan: 7 },
  { id: 'keg_08', kode: 'SHALAT_MAGHRIB', nama: 'Shalat Maghrib', waktuMulai: '18:00', waktuSelesai: '18:35', kategori: 'Ibadah', urutan: 8 },
  { id: 'keg_09', kode: 'HALAQAH_MALAM', nama: 'Halaqah Malam', waktuMulai: '18:35', waktuSelesai: '19:15', kategori: 'Tahfidz', urutan: 9 },
  { id: 'keg_10', kode: 'SHALAT_ISYA', nama: 'Shalat Isya', waktuMulai: '19:15', waktuSelesai: '19:50', kategori: 'Ibadah', urutan: 10 },
  { id: 'keg_11', kode: 'BELAJAR_MALAM', nama: 'Belajar Malam', waktuMulai: '20:00', waktuSelesai: '21:30', kategori: 'Akademik', urutan: 11 },
  { id: 'keg_12', kode: 'ISTIRAHAT', nama: 'Istirahat', waktuMulai: '22:00', waktuSelesai: '04:00', kategori: 'Asrama', urutan: 12 },
];

export const SURAH_LIST = [
  'Al-Fatihah', 'Al-Baqarah', 'Ali Imran', 'An-Nisa', 'Al-Maidah', 'Al-Anam',
  'Yusuf', 'Ibrahim', 'Al-Kahf', 'Maryam', 'Taha', 'Yasin', 'Ar-Rahman',
  'Al-Waqiah', 'Al-Mulk', 'Al-Qalam', 'Al-Haqqah', 'Al-Maarij', 'Nuh',
  'Al-Jinn', 'Al-Muzzammil', 'Al-Muddassir', 'Al-Qiyamah', 'Al-Insan', 'Al-Mursalat',
  'An-Naba', 'An-Naziat', 'Abasa', 'At-Takwir', 'Al-Infitar', 'Al-Mutaffifin',
  'Al-Insyiqaq', 'Al-Buruj', 'At-Tariq', 'Al-Ala', 'Al-Ghasyiyah', 'Al-Fajr',
  'Al-Balad', 'Asy-Syams', 'Al-Lail', 'Ad-Duha', 'Al-Insyirah', 'At-Tin',
  'Al-Alaq', 'Al-Qadr', 'Al-Bayyinah', 'Az-Zalzalah', 'Al-Adiyat', 'Al-Qariah',
  'At-Takasur', 'Al-Asr', 'Al-Humazah', 'Al-Fil', 'Quraisy', 'Al-Maun',
  'Al-Kausar', 'Al-Kafirun', 'An-Nasr', 'Al-Lahab', 'Al-Ikhlas', 'Al-Falaq', 'An-Nas',
];

export const CONTOH_PELANGGARAN = [
  { jenis: 'Terlambat mengikuti kegiatan', kategori: 'Ringan' as const, poin: 5 },
  { jenis: 'Tidak menjaga kebersihan kamar', kategori: 'Ringan' as const, poin: 5 },
  { jenis: 'Tidak mengikuti shalat berjamaah', kategori: 'Sedang' as const, poin: 15 },
  { jenis: 'Tidak mengikuti halaqah tahfidz', kategori: 'Sedang' as const, poin: 15 },
  { jenis: 'Terlambat kembali dari izin', kategori: 'Sedang' as const, poin: 20 },
  { jenis: 'Keluar asrama tanpa izin', kategori: 'Berat' as const, poin: 40 },
  { jenis: 'Membawa barang terlarang', kategori: 'Berat' as const, poin: 50 },
  { jenis: 'Pelanggaran tata tertib lainnya', kategori: 'Ringan' as const, poin: 10 },
];

export const PROGRAM_KEAHLIAN_LIST = [
  'Rekayasa Perangkat Lunak (RPL)',
  'Teknik Komputer dan Jaringan (TKJ)',
  'Desain Komunikasi Visual (DKV)',
  'Bisnis Digital',
];

export const KELAS_LIST = ['X RPL', 'X TKJ', 'X DKV', 'XI RPL', 'XI TKJ', 'XI DKV', 'XII RPL', 'XII TKJ', 'XII DKV'];

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

export function formatTanggal(dateStr?: string): string {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function nowDateTimeLocal(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

export function hitungPredikatTahfidz(nilai: number): 'Mumtaz' | 'Jayyid Jiddan' | 'Jayyid' | 'Maqbul' | 'Perlu Bimbingan' {
  if (nilai >= 90) return 'Mumtaz';
  if (nilai >= 80) return 'Jayyid Jiddan';
  if (nilai >= 70) return 'Jayyid';
  if (nilai >= 60) return 'Maqbul';
  return 'Perlu Bimbingan';
}

export function hitungPredikatKebersihan(skor: number): 'Sangat Bersih' | 'Bersih' | 'Cukup' | 'Perlu Pembinaan' {
  if (skor >= 90) return 'Sangat Bersih';
  if (skor >= 75) return 'Bersih';
  if (skor >= 60) return 'Cukup';
  return 'Perlu Pembinaan';
}

export function sanitizeCsvCell(value: unknown): string {
  return String(value ?? '').replace(/[\r\n]+/g, ' ').trim();
}
