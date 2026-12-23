import React, { useState } from 'react';
import {
  LayoutDashboard,
  Users,
  Building2,
  ClipboardCheck,
  BookOpen,
  ShieldAlert,
  FileCheck2,
  Wallet,
  HeartPulse,
  CalendarDays,
  UserCog,
  FileBarChart2,
  Settings,
  KeyRound,
  LogOut,
  Menu,
  X,
  Eye,
  CheckCircle2,
  AlertTriangle,
  Info,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import {
  canAccessModule,
  getRoleLabel,
  ROLE_LIST,
  SCHOOL_LOGO_URL,
} from '../lib/constants.ts';
import type { ActiveUserRole, ModuleKey } from '../types/index.ts';

interface NavItem {
  key: ModuleKey;
  label: string;
  group: string;
  icon: React.FC<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { key: 'dashboard', label: 'Dashboard', group: 'Utama', icon: LayoutDashboard },
  { key: 'santri', label: 'Data Santri', group: 'Kepengasuhan', icon: Users },
  { key: 'asrama', label: 'Asrama & Kamar', group: 'Kepengasuhan', icon: Building2 },
  { key: 'absensi', label: 'Absensi Harian', group: 'Kepengasuhan', icon: ClipboardCheck },
  { key: 'tahfidz', label: "Tahfidz Al-Qur'an", group: 'Pendidikan', icon: BookOpen },
  { key: 'kedisiplinan', label: 'Kedisiplinan', group: 'Kepengasuhan', icon: ShieldAlert },
  { key: 'perizinan', label: 'Perizinan Santri', group: 'Kepengasuhan', icon: FileCheck2 },
  { key: 'keuangan', label: 'Keuangan', group: 'Operasional', icon: Wallet },
  { key: 'kesehatan', label: 'Kesehatan & UKS', group: 'Operasional', icon: HeartPulse },
  { key: 'jadwal', label: 'Jadwal & Pengumuman', group: 'Operasional', icon: CalendarDays },
  { key: 'pegawai', label: 'Pegawai & Wali', group: 'Administrasi', icon: UserCog },
  { key: 'laporan', label: 'Laporan & Ekspor', group: 'Administrasi', icon: FileBarChart2 },
  { key: 'admin', label: 'Sistem & RBAC', group: 'Administrasi', icon: Settings },
  { key: 'akun', label: 'Pengaturan Akun', group: 'Akun', icon: KeyRound },
];

export const Layout: React.FC<{
  activeModule: ModuleKey;
  onSelectModule: (module: ModuleKey) => void;
  children: React.ReactNode;
}> = ({ activeModule, onSelectModule, children }) => {
  const {
    profile,
    effectiveRole,
    previewRole,
    setPreviewRole,
    settings,
    logout,
    toasts,
    dismissToast,
  } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const visibleNav = NAV_ITEMS.filter((item) => canAccessModule(effectiveRole, item.key));
  const groups = Array.from(new Set(visibleNav.map((i) => i.group)));

  const handleSelect = (key: ModuleKey) => {
    onSelectModule(key);
    setSidebarOpen(false);
  };

  const isTrueSuperadmin = profile?.role === 'superadmin';

  return (
    <div className="min-h-screen flex bg-[#F5F7F6] text-[#11221D]">
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#0B2A4A]/40 lg:hidden no-print"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`no-print fixed lg:sticky top-0 left-0 z-50 h-screen w-[264px] shrink-0 bg-[#064E3B] text-white flex flex-col transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Logo Area */}
        <div className="px-4 py-4 border-b border-white/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-white p-1 shrink-0 flex items-center justify-center">
              <img
                src={SCHOOL_LOGO_URL}
                alt="Logo SMK IT LQBS"
                className="w-full h-full object-contain"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold tracking-tight text-white truncate">SMK IT LQBS</p>
              <p className="text-[11px] text-[#F0C75E] truncate">SIM Asrama Pesantren</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-emerald-100 hover:bg-white/10"
            aria-label="Tutup menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
          {groups.map((group) => (
            <div key={group}>
              <p className="px-3 mb-1.5 text-[11px] font-medium text-emerald-200/70">{group}</p>
              <div className="space-y-0.5">
                {visibleNav
                  .filter((item) => item.group === group)
                  .map((item) => {
                    const Icon = item.icon;
                    const active = activeModule === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => handleSelect(item.key)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm rounded-lg transition-colors text-left whitespace-nowrap ${
                          active
                            ? 'bg-white text-[#064E3B] font-semibold'
                            : 'text-emerald-50/90 hover:bg-white/10 hover:text-white font-medium'
                        }`}
                      >
                        <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#B8860B]' : 'text-emerald-200/80'}`} />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
              </div>
            </div>
          ))}
        </nav>

        {/* Bottom User Summary & Logout */}
        <div className="p-3 border-t border-white/10 bg-[#053F30]">
          <div className="flex items-center justify-between gap-2 px-2 py-1.5">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">{profile?.displayName || 'Pengguna'}</p>
              <p className="text-[11px] text-[#F0C75E] truncate">{getRoleLabel(effectiveRole)}</p>
            </div>
            <button
              type="button"
              onClick={logout}
              title="Keluar"
              aria-label="Keluar"
              className="p-2 rounded-lg text-emerald-100 hover:bg-white/10 hover:text-white shrink-0 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="no-print sticky top-0 z-30 bg-white border-b border-[#E0E7E4] px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka navigasi"
              className="lg:hidden p-2 rounded-lg text-[#0B2A4A] hover:bg-[#F1F5F3]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-[#0B2A4A] truncate whitespace-nowrap">
                {settings.namaLembaga}
              </p>
              <p className="text-[11px] text-[#52655F] truncate hidden sm:block whitespace-nowrap">
                {settings.judulAplikasi} · TA {settings.tahunAjaran} ({settings.semester})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {isTrueSuperadmin && (
              <div className="hidden md:flex items-center gap-2 bg-[#F5F7F6] border border-[#D4DFDA] rounded-lg px-2.5 py-1.5">
                <Eye className="w-3.5 h-3.5 text-[#046C4E] shrink-0" />
                <select
                  aria-label="Simulasi tampilan peran"
                  value={previewRole ?? 'superadmin'}
                  onChange={(e) => {
                    const val = e.target.value as ActiveUserRole;
                    setPreviewRole(val === 'superadmin' ? null : val);
                    onSelectModule('dashboard');
                  }}
                  className="text-xs font-medium bg-transparent text-[#0B2A4A] focus:outline-none"
                >
                  {ROLE_LIST.map((r) => (
                    <option key={r.code} value={r.code}>
                      Tampilan: {r.shortLabel}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="button"
              onClick={() => onSelectModule('akun')}
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-[#F1F5F3] transition-colors shrink-0"
            >
              <div className="w-7 h-7 rounded-full bg-[#046C4E] text-white text-xs font-bold flex items-center justify-center shrink-0">
                {(profile?.displayName || 'U').slice(0, 1).toUpperCase()}
              </div>
              <span className="hidden sm:inline text-xs font-medium text-[#0B2A4A] max-w-[120px] truncate">
                {profile?.displayName}
              </span>
            </button>
          </div>
        </header>

        {/* Preview Role Notice */}
        {isTrueSuperadmin && previewRole && (
          <div className="no-print bg-[#FBF6E9] border-b border-[#E7D4A0] px-4 sm:px-6 py-2 flex items-center justify-between gap-3 text-xs text-[#6B4F06]">
            <span>
              Anda sedang melihat pratinjau antarmuka sebagai <strong>{getRoleLabel(previewRole)}</strong>. Hak akses basis data tetap menggunakan akun Superadmin Anda.
            </span>
            <button
              type="button"
              onClick={() => { setPreviewRole(null); onSelectModule('dashboard'); }}
              className="font-semibold underline whitespace-nowrap shrink-0"
            >
              Kembali ke Superadmin
            </button>
          </div>
        )}

        {/* Active Module Content */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div className="no-print fixed bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`flex items-start gap-2.5 p-3.5 rounded-xl border text-xs font-medium shadow-sm ${
                t.type === 'success'
                  ? 'bg-white border-emerald-200 text-emerald-900'
                  : t.type === 'error'
                  ? 'bg-white border-red-200 text-red-900'
                  : 'bg-white border-[#D4DFDA] text-[#0B2A4A]'
              }`}
            >
              {t.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-[#046C4E] shrink-0 mt-0.5" />
              ) : t.type === 'error' ? (
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              ) : (
                <Info className="w-4 h-4 text-[#B8860B] shrink-0 mt-0.5" />
              )}
              <span className="flex-1 leading-relaxed">{t.text}</span>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="text-[#647872] hover:text-[#0B2A4A]"
                aria-label="Tutup notifikasi"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
