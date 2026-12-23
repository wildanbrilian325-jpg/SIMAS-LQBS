import React, { useState } from 'react';
import { Clock, LogOut, ShieldCheck } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { LoginView } from './components/LoginView.tsx';
import { Layout } from './components/Layout.tsx';
import { DashboardModule } from './components/modules/DashboardModule.tsx';
import { SantriModule } from './components/modules/SantriModule.tsx';
import { AsramaModule } from './components/modules/AsramaModule.tsx';
import { AbsensiModule } from './components/modules/AbsensiModule.tsx';
import { TahfidzModule } from './components/modules/TahfidzModule.tsx';
import { KedisiplinanModule } from './components/modules/KedisiplinanModule.tsx';
import { PerizinanModule } from './components/modules/PerizinanModule.tsx';
import { KeuanganModule } from './components/modules/KeuanganModule.tsx';
import { KesehatanModule } from './components/modules/KesehatanModule.tsx';
import { JadwalPengumumanModule } from './components/modules/JadwalPengumumanModule.tsx';
import { PegawaiOrangTuaModule } from './components/modules/PegawaiOrangTuaModule.tsx';
import { LaporanModule } from './components/modules/LaporanModule.tsx';
import { AdminSystemModule } from './components/modules/AdminSystemModule.tsx';
import { AccountSettingsModule } from './components/modules/AccountSettingsModule.tsx';
import { canAccessModule, SCHOOL_LOGO_URL } from './lib/constants.ts';
import type { ModuleKey } from './types/index.ts';
import { btnPrimaryCls, btnSecondaryCls } from './components/ui/DataPrimitives.tsx';

const AppShell: React.FC = () => {
  const { firebaseUser, profile, effectiveRole, authReady, logout, refreshProfile } = useAuth();
  const [activeModule, setActiveModule] = useState<ModuleKey>('dashboard');

  if (!authReady) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F5F7F6] gap-4">
        <div className="w-16 h-16 rounded-xl bg-white border border-[#E0E7E4] p-2">
          <img
            src={SCHOOL_LOGO_URL}
            alt="Logo SMK IT LQBS"
            className="w-full h-full object-contain"
            referrerPolicy="no-referrer"
          />
        </div>
        <p className="text-sm font-medium text-[#0B2A4A]">Memuat Sistem Manajemen Asrama...</p>
      </div>
    );
  }

  if (!firebaseUser) {
    return <LoginView />;
  }

  if (profile?.status === 'nonaktif') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F7F6] p-6">
        <div className="max-w-md w-full bg-white border border-[#E0E7E4] rounded-2xl p-8 text-center">
          <h2 className="text-lg font-bold text-[#0B2A4A] mb-2">Akun Dinonaktifkan</h2>
          <p className="text-sm text-[#52655F] mb-6">
            Akun Anda ({profile.email}) saat ini berstatus nonaktif. Silakan hubungi Superadmin Pesantren untuk informasi lebih lanjut.
          </p>
          <button type="button" onClick={logout} className={btnSecondaryCls}>
            <LogOut className="w-4 h-4" /> Keluar
          </button>
        </div>
      </div>
    );
  }

  if (effectiveRole === 'pending') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F7F6] p-6">
        <div className="max-w-md w-full bg-white border border-[#E0E7E4] rounded-2xl p-8 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-xl bg-[#FBF6E9] text-[#A4770A] flex items-center justify-center">
            <Clock className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-bold text-[#0B2A4A]">Menunggu Aktivasi Peran</h2>
          <p className="text-sm text-[#52655F] leading-relaxed">
            Selamat datang, <strong>{profile?.displayName}</strong> ({profile?.email}). Akun Anda berhasil terdaftar dan sedang menunggu penetapan peran (RBAC) oleh Superadmin SMK IT Lampung Qur'anic Bilingual School.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <button type="button" onClick={refreshProfile} className={btnPrimaryCls}>
              <ShieldCheck className="w-4 h-4" /> Cek Status Akun
            </button>
            <button type="button" onClick={logout} className={btnSecondaryCls}>
              <LogOut className="w-4 h-4" /> Keluar
            </button>
          </div>
        </div>
      </div>
    );
  }

  const safeModule: ModuleKey = canAccessModule(effectiveRole, activeModule) ? activeModule : 'dashboard';

  const renderModule = () => {
    switch (safeModule) {
      case 'dashboard':
        return <DashboardModule onNavigate={setActiveModule} />;
      case 'santri':
        return <SantriModule />;
      case 'asrama':
        return <AsramaModule />;
      case 'absensi':
        return <AbsensiModule />;
      case 'tahfidz':
        return <TahfidzModule />;
      case 'kedisiplinan':
        return <KedisiplinanModule />;
      case 'perizinan':
        return <PerizinanModule />;
      case 'keuangan':
        return <KeuanganModule />;
      case 'kesehatan':
        return <KesehatanModule />;
      case 'jadwal':
        return <JadwalPengumumanModule />;
      case 'pegawai':
        return <PegawaiOrangTuaModule />;
      case 'laporan':
        return <LaporanModule />;
      case 'admin':
        return <AdminSystemModule />;
      case 'akun':
        return <AccountSettingsModule />;
      default:
        return <DashboardModule onNavigate={setActiveModule} />;
    }
  };

  return (
    <Layout activeModule={safeModule} onSelectModule={setActiveModule}>
      {renderModule()}
    </Layout>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
