import React, { useEffect, useState, useCallback } from 'react';
import {
  Users,
  UserCheck,
  UserMinus,
  Building2,
  UserCog,
  Clock,
  HeartPulse,
  Wallet,
  AlertTriangle,
  BookOpen,
  Megaphone,
  Database,
  FileCheck2,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  Legend,
} from 'recharts';
import { useAuth } from '../../context/AuthContext.tsx';
import { listCollection, listScopedForRole, logActivity } from '../../lib/db.ts';
import { seedDemoDatabase } from '../../lib/seedData.ts';
import { formatRupiah, formatTanggal, getRoleLabel, todayISO } from '../../lib/constants.ts';
import type {
  Absensi,
  Kamar,
  Kesehatan,
  ModuleKey,
  Pegawai,
  Pelanggaran,
  Pembayaran,
  Pengumuman,
  Perizinan,
  Santri,
  Tahfidz,
} from '../../types/index.ts';
import { btnGoldCls, btnPrimaryCls, btnSecondaryCls, LoadingRows, PageHeader, StatCard, StatusText } from '../ui/DataPrimitives.tsx';

const CHART_COLORS = ['#046C4E', '#B8860B', '#0B2A4A', '#DC2626', '#64748B'];

export const DashboardModule: React.FC<{ onNavigate: (m: ModuleKey) => void }> = ({ onNavigate }) => {
  const { profile, effectiveRole, settings, refreshSettings, notify } = useAuth();
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  const [santri, setSantri] = useState<Santri[]>([]);
  const [kamar, setKamar] = useState<Kamar[]>([]);
  const [pegawai, setPegawai] = useState<Pegawai[]>([]);
  const [absensi, setAbsensi] = useState<Absensi[]>([]);
  const [tahfidz, setTahfidz] = useState<Tahfidz[]>([]);
  const [pelanggaran, setPelanggaran] = useState<Pelanggaran[]>([]);
  const [perizinan, setPerizinan] = useState<Perizinan[]>([]);
  const [pembayaran, setPembayaran] = useState<Pembayaran[]>([]);
  const [kesehatan, setKesehatan] = useState<Kesehatan[]>([]);
  const [pengumuman, setPengumuman] = useState<Pengumuman[]>([]);

  const loadData = useCallback(async () => {
    if (!profile?.uid || effectiveRole === 'pending') return;
    setLoading(true);
    try {
      const uid = profile.uid;
      const isStaffView = !['wali_santri', 'santri'].includes(effectiveRole);
      const [
        sanData,
        kmrData,
        pegData,
        absData,
        tahData,
        pelData,
        iznData,
        payData,
        kesData,
        pgmData,
      ] = await Promise.all([
        listScopedForRole<Santri>('santri', effectiveRole, uid, 200),
        isStaffView ? listCollection<Kamar>('kamar', [], 100) : Promise.resolve([]),
        isStaffView ? listCollection<Pegawai>('pegawai', [], 100) : Promise.resolve([]),
        effectiveRole === 'santri'
          ? Promise.resolve([])
          : listScopedForRole<Absensi>('absensi', effectiveRole, uid, 300),
        listScopedForRole<Tahfidz>('tahfidz', effectiveRole, uid, 200),
        listScopedForRole<Pelanggaran>('pelanggaran', effectiveRole, uid, 200),
        listScopedForRole<Perizinan>('perizinan', effectiveRole, uid, 150),
        ['superadmin', 'pimpinan', 'bendahara', 'admin_asrama', 'wali_santri', 'santri'].includes(effectiveRole)
          ? listScopedForRole<Pembayaran>('pembayaran', effectiveRole, uid, 200)
          : Promise.resolve([]),
        ['superadmin', 'pimpinan', 'admin_asrama', 'kesehatan', 'musyrif', 'wali_santri', 'santri'].includes(effectiveRole)
          ? listScopedForRole<Kesehatan>('kesehatan', effectiveRole, uid, 150)
          : Promise.resolve([]),
        listCollection<Pengumuman>('pengumuman', [], 10),
      ]);
      setSantri(sanData);
      setKamar(kmrData);
      setPegawai(pegData);
      setAbsensi(absData);
      setTahfidz(tahData);
      setPelanggaran(pelData);
      setPerizinan(iznData);
      setPembayaran(payData);
      setKesehatan(kesData);
      setPengumuman(pgmData);
    } catch (err) {
      console.error(err);
      notify('Sebagian data dashboard tidak dapat dimuat.', 'error');
    } finally {
      setLoading(false);
    }
  }, [effectiveRole, notify, profile?.uid]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSeedDemo = async () => {
    setSeeding(true);
    try {
      const res = await seedDemoDatabase();
      await refreshSettings();
      await logActivity(profile?.displayName || 'Superadmin', profile?.role || 'superadmin', 'SEED_DEMO', 'Dashboard', `Memuat ${res.totalDocs} data contoh demonstrasi.`);
      notify(`Berhasil memuat ${res.totalDocs} data contoh pesantren.`, 'success');
      await loadData();
    } catch (err) {
      console.error(err);
      notify('Gagal memuat data contoh. Pastikan Anda masuk sebagai Superadmin.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white border border-[#E0E7E4] rounded-xl">
        <LoadingRows rows={8} />
      </div>
    );
  }

  // Computed metrics
  const santriAktif = santri.filter((s) => s.status === 'aktif');
  const totalPutra = santriAktif.filter((s) => s.jenisKelamin === 'L').length;
  const totalPutri = santriAktif.filter((s) => s.jenisKelamin === 'P').length;
  const totalMusyrif = pegawai.filter((p) => p.status === 'aktif' && (p.role === 'musyrif' || p.jabatan.toLowerCase().includes('musyrif'))).length;

  const today = todayISO();
  const absToday = absensi.filter((a) => a.tanggal === today);
  const absSource = absToday.length > 0 ? absToday : absensi;
  const countHadir = absSource.filter((a) => a.status === 'Hadir').length;
  const countIzin = absSource.filter((a) => a.status === 'Izin').length;
  const countSakit = absSource.filter((a) => a.status === 'Sakit').length;
  const countTerlambat = absSource.filter((a) => a.status === 'Terlambat').length;
  const countAlfa = absSource.filter((a) => a.status === 'Alfa').length;

  const totalBayar = pembayaran.reduce((sum, p) => sum + (Number(p.dibayar) || 0), 0);
  const totalTunggakan = pembayaran.reduce((sum, p) => sum + Math.max(0, (Number(p.nominal) || 0) - (Number(p.dibayar) || 0)), 0);

  const avgTahfidzPct = santriAktif.length > 0
    ? Math.round(
        (santriAktif.reduce((sum, s) => {
          const target = s.targetJuz || 5;
          const cap = s.capaianJuz || 0;
          return sum + Math.min(1, cap / target);
        }, 0) /
          santriAktif.length) *
          100,
      )
    : 0;

  const sedangDiLuar = perizinan.filter((p) => p.status === 'Sedang di Luar' || p.status === 'Terlambat Kembali');

  // Charts data
  const absensiChartData = [
    { name: 'Hadir', jumlah: countHadir },
    { name: 'Izin', jumlah: countIzin },
    { name: 'Sakit', jumlah: countSakit },
    { name: 'Terlambat', jumlah: countTerlambat },
    { name: 'Alfa', jumlah: countAlfa },
  ];

  const pelanggaranChartData = [
    { name: 'Ringan', value: pelanggaran.filter((p) => p.kategori === 'Ringan').length },
    { name: 'Sedang', value: pelanggaran.filter((p) => p.kategori === 'Sedang').length },
    { name: 'Berat', value: pelanggaran.filter((p) => p.kategori === 'Berat').length },
  ].filter((d) => d.value > 0);

  const tahfidzChartData = santriAktif.slice(0, 8).map((s) => ({
    nama: s.namaLengkap.split(' ').slice(0, 2).join(' '),
    capaian: s.capaianJuz || 0,
    target: s.targetJuz || 5,
  }));

  const keuanganChartData = [
    { name: 'Lunas', value: pembayaran.filter((p) => p.status === 'Lunas').reduce((a, b) => a + b.dibayar, 0) },
    { name: 'Sebagian', value: pembayaran.filter((p) => p.status === 'Sebagian').reduce((a, b) => a + b.dibayar, 0) },
    { name: 'Tunggakan', value: totalTunggakan },
  ].filter((d) => d.value > 0);

  const kesehatanChartData = [
    { name: 'Rawat UKS', jumlah: kesehatan.filter((k) => k.status === 'Rawat UKS').length },
    { name: 'Kontrol', jumlah: kesehatan.filter((k) => k.status === 'Kontrol').length },
    { name: 'Dirujuk', jumlah: kesehatan.filter((k) => k.status === 'Dirujuk').length },
    { name: 'Sembuh', jumlah: kesehatan.filter((k) => k.status === 'Sembuh').length },
  ];

  const isEmptyDatabase = santri.length === 0 && kamar.length === 0 && !settings.demoSeeded;

  // Tailored Personal Dashboard for Wali Santri & Santri
  if (effectiveRole === 'wali_santri' || effectiveRole === 'santri') {
    const mySantri = santri[0];
    return (
      <div className="space-y-6">
        <PageHeader
          title={`Assalamu'alaikum, ${profile?.displayName || 'Pengguna'}`}
          subtitle={`Portal ${getRoleLabel(effectiveRole)} · ${settings.namaLembaga}`}
          actions={
            <button type="button" onClick={() => onNavigate('perizinan')} className={btnPrimaryCls}>
              <FileCheck2 className="w-4 h-4" />
              Ajukan Izin
            </button>
          }
        />

        {!mySantri ? (
          <div className="bg-white border border-[#E0E7E4] rounded-xl p-6 text-sm text-[#52655F]">
            Akun Anda belum ditautkan ke data santri tertentu. Silakan hubungi Administrator Asrama untuk menautkan profil santri agar riwayat hafalan, absensi, izin, dan pembayaran dapat tampil di sini.
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Nama Santri" value={mySantri.namaLengkap.split(' ')[0]} subtext={`${mySantri.kelas} · Kamar ${mySantri.nomorKamar || '-'}`} icon={<Users className="w-4 h-4" />} />
            <StatCard label="Capaian Tahfidz" value={`${mySantri.capaianJuz || 0} Juz`} subtext={`Target ${mySantri.targetJuz || 5} Juz`} accent="gold" icon={<BookOpen className="w-4 h-4" />} />
            <StatCard label="Poin Pelanggaran" value={mySantri.poinPelanggaran || 0} subtext="Total poin berjalan" accent={(mySantri.poinPelanggaran || 0) > 20 ? 'red' : 'emerald'} icon={<AlertTriangle className="w-4 h-4" />} />
            <StatCard label="Tunggakan" value={formatRupiah(totalTunggakan)} subtext={`Dibayar ${formatRupiah(totalBayar)}`} accent={totalTunggakan > 0 ? 'amber' : 'emerald'} icon={<Wallet className="w-4 h-4" />} />
          </div>
        )}

        <div className="grid lg:grid-cols-2 gap-5">
          <div className="bg-white border border-[#E0E7E4] rounded-xl p-5">
            <h2 className="text-sm font-semibold text-[#0B2A4A] mb-3">Pengumuman Pesantren Terbaru</h2>
            <div className="divide-y divide-[#EEF2F0]">
              {pengumuman.length === 0 && <p className="text-xs text-[#647872] py-4">Belum ada pengumuman terbaru.</p>}
              {pengumuman.slice(0, 5).map((p) => (
                <div key={p.id} className="py-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#0B2A4A]">{p.judul}</p>
                    <StatusText label={p.prioritas} tone={p.prioritas === 'Mendesak' ? 'danger' : p.prioritas === 'Penting' ? 'warning' : 'neutral'} />
                  </div>
                  <p className="text-xs text-[#52655F] mt-1 line-clamp-2">{p.isi}</p>
                  <p className="text-[11px] text-[#647872] mt-1">{p.kategori} · {formatTanggal(p.tanggal)}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#E0E7E4] rounded-xl p-5">
            <h2 className="text-sm font-semibold text-[#0B2A4A] mb-3">Setoran Tahfidz Terbaru</h2>
            <div className="divide-y divide-[#EEF2F0]">
              {tahfidz.length === 0 && <p className="text-xs text-[#647872] py-4">Belum ada catatan setoran.</p>}
              {tahfidz.slice(0, 5).map((t) => (
                <div key={t.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-[#0B2A4A]">QS. {t.surah} ({t.ayatAwal || 1}–{t.ayatAkhir || '-'})</p>
                    <p className="text-xs text-[#647872]">{t.jenis} · Juz {t.juz} · {formatTanggal(t.tanggal)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold font-mono tabular-nums text-[#046C4E]">{t.nilaiAkhir}</p>
                    <p className="text-[11px] text-[#647872]">{t.predikat || '-'}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Dashboard ${getRoleLabel(effectiveRole)}`}
        subtitle={`Ringkasan operasional asrama · ${formatTanggal(today)}`}
        actions={
          <>
            <button type="button" onClick={loadData} className={btnSecondaryCls}>
              <RefreshCw className="w-4 h-4" />
              Segarkan
            </button>
            {profile?.role === 'superadmin' && isEmptyDatabase && (
              <button type="button" onClick={handleSeedDemo} disabled={seeding} className={btnGoldCls}>
                <Database className="w-4 h-4" />
                {seeding ? 'Memuat...' : 'Muat Data Contoh'}
              </button>
            )}
          </>
        }
      />

      {isEmptyDatabase && profile?.role === 'superadmin' && (
        <div className="bg-[#FBF6E9] border border-[#E7D4A0] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#0B2A4A]">Database Awal Masih Kosong</p>
            <p className="text-xs text-[#5A4612] mt-1">
              Klik tombol di samping untuk memuat data contoh lengkap (santri, kamar, 12 kegiatan, halaqah, absensi, tahfidz, keuangan, kesehatan, jadwal, dan pengumuman) untuk keperluan demonstrasi.
            </p>
          </div>
          <button type="button" onClick={handleSeedDemo} disabled={seeding} className={btnPrimaryCls}>
            <Database className="w-4 h-4" />
            {seeding ? 'Memuat Data...' : 'Muat Data Contoh Demonstrasi'}
          </button>
        </div>
      )}

      {/* 12 Executive KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5">
        <StatCard label="Total Santri Aktif" value={santriAktif.length} subtext={`Dari ${santri.length} data`} accent="emerald" icon={<Users className="w-4 h-4" />} />
        <StatCard label="Total Santri Putra" value={totalPutra} subtext="Asrama Putra Al-Fatih" accent="navy" icon={<Users className="w-4 h-4" />} />
        <StatCard label="Total Santri Putri" value={totalPutri} subtext="Asrama Putri Khadijah" accent="gold" icon={<Users className="w-4 h-4" />} />
        <StatCard label="Total Kamar" value={kamar.length} subtext={`${kamar.filter((k) => k.status === 'Tersedia').length} kamar tersedia`} accent="emerald" icon={<Building2 className="w-4 h-4" />} />
        <StatCard label="Musyrif & Musyrifah" value={totalMusyrif || pegawai.length} subtext={`${pegawai.length} pegawai aktif`} accent="navy" icon={<UserCog className="w-4 h-4" />} />
        <StatCard label="Santri Hadir" value={countHadir} subtext={absToday.length ? 'Hari ini' : 'Total tercatat'} accent="emerald" icon={<UserCheck className="w-4 h-4" />} />
        <StatCard label="Santri Izin" value={countIzin} subtext={`${sedangDiLuar.length} sedang di luar`} accent="amber" icon={<UserMinus className="w-4 h-4" />} />
        <StatCard label="Santri Sakit" value={countSakit} subtext={`${kesehatan.filter((k) => k.status === 'Rawat UKS').length} rawat UKS`} accent="red" icon={<HeartPulse className="w-4 h-4" />} />
        <StatCard label="Santri Terlambat" value={countTerlambat} subtext={`${countAlfa} tanpa keterangan`} accent="amber" icon={<Clock className="w-4 h-4" />} />
        <StatCard label="Pembayaran Bulan Ini" value={formatRupiah(totalBayar)} subtext={`${pembayaran.filter((p) => p.status === 'Lunas').length} tagihan lunas`} accent="emerald" icon={<Wallet className="w-4 h-4" />} />
        <StatCard label="Total Tunggakan" value={formatRupiah(totalTunggakan)} subtext={`${pembayaran.filter((p) => p.status !== 'Lunas').length} belum lunas`} accent="red" icon={<AlertTriangle className="w-4 h-4" />} />
        <StatCard label="Capaian Tahfidz" value={`${avgTahfidzPct}%`} subtext={`${tahfidz.length} setoran tercatat`} accent="gold" icon={<BookOpen className="w-4 h-4" />} />
      </div>

      {/* Charts Row 1 */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white border border-[#E0E7E4] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-[#0B2A4A]">Statistik Kehadiran Santri</h2>
              <p className="text-xs text-[#647872]">Distribusi status absensi kegiatan harian</p>
            </div>
            <button type="button" onClick={() => onNavigate('absensi')} className="text-xs font-medium text-[#046C4E] hover:underline">
              Kelola Absensi
            </button>
          </div>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={absensiChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8EEEC" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#52655F' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#52655F' }} />
                <Tooltip />
                <Bar dataKey="jumlah" name="Jumlah Catatan" fill="#046C4E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E0E7E4] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-[#0B2A4A]">Grafik Pelanggaran</h2>
              <p className="text-xs text-[#647872]">Komposisi berdasarkan tingkat kategori</p>
            </div>
            <button type="button" onClick={() => onNavigate('kedisiplinan')} className="text-xs font-medium text-[#046C4E] hover:underline">
              Detail
            </button>
          </div>
          <div className="h-[260px]">
            {pelanggaranChartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#647872]">Belum ada data pelanggaran.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pelanggaranChartData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={55} outerRadius={88} paddingAngle={3}>
                    {pelanggaranChartData.map((_, i) => (
                      <Cell key={i} fill={i === 0 ? '#046C4E' : i === 1 ? '#B8860B' : '#DC2626'} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white border border-[#E0E7E4] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-[#0B2A4A]">Grafik Perkembangan Hafalan</h2>
              <p className="text-xs text-[#647872]">Capaian juz dibandingkan target santri aktif</p>
            </div>
            <button type="button" onClick={() => onNavigate('tahfidz')} className="text-xs font-medium text-[#046C4E] hover:underline">
              Modul Tahfidz
            </button>
          </div>
          <div className="h-[260px]">
            {tahfidzChartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#647872]">Belum ada data capaian tahfidz.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={tahfidzChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8EEEC" />
                  <XAxis dataKey="nama" tick={{ fontSize: 11, fill: '#52655F' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#52655F' }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Area type="monotone" dataKey="target" name="Target Juz" stroke="#0B2A4A" fill="#0B2A4A" fillOpacity={0.08} />
                  <Area type="monotone" dataKey="capaian" name="Capaian Juz" stroke="#046C4E" fill="#046C4E" fillOpacity={0.22} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E0E7E4] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-[#0B2A4A]">Grafik Pembayaran Asrama</h2>
              <p className="text-xs text-[#647872]">Realisasi pembayaran dan tunggakan</p>
            </div>
            {['superadmin', 'pimpinan', 'bendahara'].includes(effectiveRole) && (
              <button type="button" onClick={() => onNavigate('keuangan')} className="text-xs font-medium text-[#046C4E] hover:underline">
                Keuangan
              </button>
            )}
          </div>
          <div className="h-[260px]">
            {keuanganChartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#647872]">Belum ada data pembayaran.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={keuanganChartData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={88}>
                    {keuanganChartData.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val: unknown) => formatRupiah(Number(val) || 0)} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Operational Row: Health Chart + Permits + Announcements */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 bg-white border border-[#E0E7E4] rounded-xl p-5">
          <h2 className="text-sm font-semibold text-[#0B2A4A] mb-1">Statistik Kesehatan Santri</h2>
          <p className="text-xs text-[#647872] mb-3">Status rekam medis UKS</p>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={kesehatanChartData} layout="vertical" margin={{ top: 0, right: 16, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8EEEC" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#52655F' }} />
                <YAxis type="category" dataKey="name" width={72} tick={{ fontSize: 11, fill: '#52655F' }} />
                <Tooltip />
                <Bar dataKey="jumlah" name="Santri" fill="#B8860B" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-[#E0E7E4] rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-[#0B2A4A]">Santri di Luar Asrama</h2>
            <button type="button" onClick={() => onNavigate('perizinan')} className="text-xs font-medium text-[#046C4E] hover:underline">
              Lihat Semua
            </button>
          </div>
          <div className="divide-y divide-[#EEF2F0]">
            {sedangDiLuar.length === 0 ? (
              <p className="text-xs text-[#647872] py-6 text-center">Semua santri berada di asrama.</p>
            ) : (
              sedangDiLuar.slice(0, 5).map((p) => (
                <div key={p.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#0B2A4A] truncate">{p.namaSantri}</p>
                    <p className="text-xs text-[#647872] truncate">{p.jenisIzin} · Kembali {p.rencanaKembali}</p>
                  </div>
                  <StatusText label={p.status === 'Terlambat Kembali' ? 'Terlambat' : 'Di Luar'} tone={p.status === 'Terlambat Kembali' ? 'danger' : 'warning'} />
                </div>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-[#E0E7E4] rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-[#0B2A4A] flex items-center gap-1.5">
              <Megaphone className="w-4 h-4 text-[#B8860B]" />
              Pengumuman Terbaru
            </h2>
            <button type="button" onClick={() => onNavigate('jadwal')} className="text-xs font-medium text-[#046C4E] hover:underline">
              Kelola
            </button>
          </div>
          <div className="divide-y divide-[#EEF2F0]">
            {pengumuman.length === 0 ? (
              <p className="text-xs text-[#647872] py-6 text-center">Belum ada pengumuman aktif.</p>
            ) : (
              pengumuman.slice(0, 4).map((p) => (
                <div key={p.id} className="py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-[#0B2A4A] truncate">{p.judul}</p>
                    <StatusText label={p.prioritas} tone={p.prioritas === 'Mendesak' ? 'danger' : p.prioritas === 'Penting' ? 'warning' : 'neutral'} />
                  </div>
                  <p className="text-xs text-[#647872] mt-0.5">{p.kategori} · {formatTanggal(p.tanggal)}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
