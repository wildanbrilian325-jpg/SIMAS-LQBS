import React, { createContext, useContext, useState, useCallback } from 'react';
import { apiRequest, setAuthToken } from '../lib/api.ts';
import { DEFAULT_PENGATURAN } from '../lib/constants.ts';
import type { ActiveUserRole, Pengaturan, UserProfile, UserRole } from '../types/index.ts';

interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface AuthContextValue {
  firebaseUser: { uid: string; email: string } | null;
  profile: UserProfile | null;
  effectiveRole: UserRole;
  previewRole: ActiveUserRole | null;
  setPreviewRole: (role: ActiveUserRole | null) => void;
  authReady: boolean;
  settings: Pengaturan;
  refreshSettings: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  loginWithSession: (token: string, user: UserProfile) => Promise<void>;
  logout: () => Promise<void>;
  notify: (text: string, type?: 'success' | 'error' | 'info') => void;
  toasts: ToastMessage[];
  dismissToast: (id: number) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [previewRole, setPreviewRole] = useState<ActiveUserRole | null>(null);
  const [settings, setSettings] = useState<Pengaturan>(DEFAULT_PENGATURAN);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((text: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const loadSettings = useCallback(async () => {
    try {
      const res = await apiRequest<{ item: Pengaturan }>('/api/data/pengaturan/main');
      if (res?.item) {
        setSettings(res.item);
      }
    } catch {
      // Fallback to default settings
    }
  }, []);

  const loginWithSession = useCallback(
    async (token: string, user: UserProfile) => {
      setAuthToken(token);
      setProfile(user);
      setPreviewRole(null);
      if (user.role !== 'pending') {
        await loadSettings();
      }
    },
    [loadSettings],
  );

  const refreshProfile = useCallback(async () => {
    try {
      const res = await apiRequest<{ user: UserProfile }>('/api/auth/me');
      if (res.user) setProfile(res.user);
    } catch {
      setAuthToken(null);
      setProfile(null);
    }
  }, []);

  const handleLogout = useCallback(async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors during logout
    }
    setAuthToken(null);
    setProfile(null);
    setPreviewRole(null);
    setSettings(DEFAULT_PENGATURAN);
  }, []);

  const effectiveRole: UserRole =
    profile?.role === 'superadmin' && previewRole ? previewRole : (profile?.role ?? 'pending');

  return (
    <AuthContext.Provider
      value={{
        firebaseUser: profile ? { uid: profile.uid, email: profile.email } : null,
        profile,
        effectiveRole,
        previewRole,
        setPreviewRole,
        authReady: true,
        settings,
        refreshSettings: loadSettings,
        refreshProfile,
        loginWithSession,
        logout: handleLogout,
        notify,
        toasts,
        dismissToast,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus digunakan di dalam AuthProvider.');
  return ctx;
}
