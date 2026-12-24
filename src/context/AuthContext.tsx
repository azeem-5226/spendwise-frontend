import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { registerUnauthorizedHandler, setAuthTokens } from '../services/api';
import { authService, userService } from '../services/endpoints';
import { User, UserSettings } from '../types';
import { SupportedCurrency } from '../utils/currency';
import { useTheme } from './ThemeContext';

interface AuthContextValue {
  user: User | null;
  settings: UserSettings | null;
  currency: SupportedCurrency;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<void>;
  register: (
    fullName: string,
    email: string,
    password: string,
    confirmPassword: string
  ) => Promise<{ verificationTokenPreview?: string }>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateSettingsLocal: (next: UserSettings) => void;
  setUserLocal: (next: User) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

let inflightBootstrap: Promise<{ accessToken: string; csrfToken: string }> | null = null;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const { setTheme } = useTheme();

  const clearSession = useCallback(() => {
    setAuthTokens(null, null);
    setUser(null);
    setSettings(null);
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(clearSession);
  }, [clearSession]);

  const refreshProfile = useCallback(async () => {
    const me = await userService.getMe();
    setUser(me.user);
    setSettings(me.settings);
    if (me.settings.theme) {
      setTheme(me.settings.theme);
    }
  }, [setTheme]);

  useEffect(() => {
    let active = true;
    async function bootstrapSession() {
      try {
        if (!inflightBootstrap) {
          inflightBootstrap = authService.refresh().finally(() => {
            setTimeout(() => {
              inflightBootstrap = null;
            }, 500);
          });
        }
        const refreshed = await inflightBootstrap;
        if (!active) return;
        setAuthTokens(refreshed.accessToken, refreshed.csrfToken);
        await refreshProfile();
      } catch {
        if (active) clearSession();
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void bootstrapSession();
    return () => {
      active = false;
    };
  }, [clearSession, refreshProfile]);

  const login = async (email: string, password: string, rememberMe = false) => {
    const res = await authService.login({ email, password, rememberMe });
    setAuthTokens(res.accessToken, res.csrfToken);
    setUser(res.user);
    await refreshProfile();
  };

  const register = async (
    fullName: string,
    email: string,
    password: string,
    confirmPassword: string
  ) => {
    const res = await authService.register({ fullName, email, password, confirmPassword });
    setAuthTokens(res.accessToken, res.csrfToken);
    setUser(res.user);
    await refreshProfile();
    return { verificationTokenPreview: res.verificationTokenPreview };
  };

  const logout = async () => {
    try {
      await authService.logout();
    } finally {
      clearSession();
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        settings,
        currency: settings?.currency ?? 'INR',
        isLoading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshProfile,
        updateSettingsLocal: (next) => setSettings(next),
        setUserLocal: (next) => setUser(next),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
