import React from 'react';
import { X, Search, Inbox } from 'lucide-react';

export const StatCard: React.FC<{
  label: string;
  value: string | number;
  subtext?: string;
  accent?: 'emerald' | 'gold' | 'navy' | 'red' | 'amber';
  icon?: React.ReactNode;
}> = ({ label, value, subtext, accent = 'emerald', icon }) => {
  const iconTone: Record<string, string> = {
    emerald: 'bg-[#ECF7F3] text-[#046C4E]',
    gold: 'bg-[#FBF6E9] text-[#A4770A]',
    navy: 'bg-[#EEF3F8] text-[#0B2A4A]',
    red: 'bg-[#FEF2F2] text-[#B91C1C]',
    amber: 'bg-[#FFFBEB] text-[#B45309]',
  };
  return (
    <div className="bg-white border border-[#E0E7E4] rounded-xl p-4 flex items-start justify-between gap-3 hover:border-[#C5D2CD] transition-colors">
      <div className="min-w-0">
        <p className="text-xs font-medium text-[#52655F] truncate">{label}</p>
        <p className="text-2xl font-bold text-[#0B2A4A] mt-1 font-mono tabular-nums tracking-tight truncate">
          {value}
        </p>
        {subtext && <p className="text-xs text-[#647872] mt-1 truncate">{subtext}</p>}
      </div>
      {icon && (
        <div className={`w-9 h-9 rounded-lg shrink-0 flex items-center justify-center ${iconTone[accent]}`}>
          {icon}
        </div>
      )}
    </div>
  );
};

export const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}> = ({ title, subtitle, actions }) => (
  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
    <div className="min-w-0">
      <h1 className="text-xl sm:text-2xl font-bold text-[#0B2A4A] tracking-tight">{title}</h1>
      {subtitle && <p className="text-sm text-[#52655F] mt-0.5">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
  </div>
);

export const StatusText: React.FC<{
  label: string;
  tone?: 'success' | 'warning' | 'danger' | 'info' | 'neutral';
}> = ({ label, tone = 'neutral' }) => {
  const tones: Record<string, string> = {
    success: 'text-[#046C4E] font-medium',
    warning: 'text-[#B45309] font-medium',
    danger: 'text-[#B91C1C] font-medium',
    info: 'text-[#0B2A4A] font-medium',
    neutral: 'text-[#52655F] font-medium',
  };
  return <span className={`text-xs whitespace-nowrap ${tones[tone]}`}>{label}</span>;
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, maxWidth = 'max-w-2xl', children }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B2A4A]/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
    >
      <div className={`w-full ${maxWidth} bg-white border border-[#E0E7E4] rounded-xl max-h-[90vh] flex flex-col overflow-hidden`}>
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[#E0E7E4]">
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-[#0B2A4A]">{title}</h3>
            {subtitle && <p className="text-xs text-[#52655F] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="p-1.5 rounded-lg text-[#52655F] hover:bg-[#F1F5F3] hover:text-[#0B2A4A] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

export const SearchInput: React.FC<{
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}> = ({ value, onChange, placeholder = 'Cari data...', className = '' }) => (
  <div className={`relative ${className}`}>
    <Search className="w-4 h-4 text-[#647872] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#D4DFDA] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#046C4E]/25 focus:border-[#046C4E] transition-colors"
    />
  </div>
);

export const EmptyState: React.FC<{
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <div className="py-12 px-4 text-center flex flex-col items-center justify-center">
    <div className="w-11 h-11 rounded-lg bg-[#F1F5F3] text-[#647872] flex items-center justify-center mb-3">
      <Inbox className="w-5 h-5" />
    </div>
    <p className="text-sm font-semibold text-[#0B2A4A]">{title}</p>
    <p className="text-xs text-[#647872] max-w-sm mt-1 mb-4">{description}</p>
    {action}
  </div>
);

export const LoadingRows: React.FC<{ rows?: number }> = ({ rows = 5 }) => (
  <div className="p-5 space-y-3" aria-busy="true" aria-label="Memuat data">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="h-9 bg-[#EFF3F1] rounded-md animate-pulse" />
    ))}
  </div>
);

export const Field: React.FC<{
  label: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}> = ({ label, required, children, className = '' }) => (
  <label className={`block ${className}`}>
    <span className="block text-xs font-medium text-[#334640] mb-1">
      {label} {required && <span className="text-red-600">*</span>}
    </span>
    {children}
  </label>
);

export const inputCls =
  'w-full px-3 py-2 text-sm bg-white border border-[#D4DFDA] rounded-lg text-[#11221D] focus:outline-none focus:ring-2 focus:ring-[#046C4E]/25 focus:border-[#046C4E] transition-colors';

export const btnPrimaryCls =
  'inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium bg-[#046C4E] text-white rounded-lg hover:bg-[#064E3B] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0';

export const btnSecondaryCls =
  'inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-sm font-medium bg-white border border-[#D4DFDA] text-[#11221D] rounded-lg hover:bg-[#F3F6F5] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0';

export const btnGoldCls =
  'inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium bg-[#B8860B] text-white rounded-lg hover:bg-[#996F08] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0';

export const btnDangerCls =
  'inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-red-50 text-red-700 border border-red-200 rounded-lg hover:bg-red-100 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0';
