'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  api,
  ApiUser,
  clearTokens,
  getAuthToken,
  setAuthToken,
  setOnAuthFailure,
  setRefreshToken,
} from '@/lib/api';

interface AuthContextValue {
  user: ApiUser | null;
  loading: boolean;
  login: (payload: { identifier?: string; email?: string; phone?: string; password: string }) => Promise<ApiUser>;
  register: (payload: { name: string; email?: string; phone?: string; password: string }) => Promise<ApiUser>;
  sendOtp: (payload: { phone?: string; email?: string }) => Promise<{ success: boolean; message?: string }>;
  verifyOtp: (payload: { phone?: string; email?: string; otp: string; name?: string }) => Promise<ApiUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<ApiUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const refreshUser = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const me = await api.auth.me();
      setUser(me);
    } catch {
      clearTokens();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setOnAuthFailure(() => {
      setUser(null);
    });
    refreshUser();
    return () => setOnAuthFailure(null);
  }, [refreshUser]);

  const applyAuthResult = (res: { accessToken?: string; refreshToken?: string; user: ApiUser }) => {
    if (res.accessToken) setAuthToken(res.accessToken);
    if (res.refreshToken) setRefreshToken(res.refreshToken);
    setUser(res.user);
    return res.user;
  };

  const login = async (payload: { identifier?: string; email?: string; phone?: string; password: string }) => {
    const res = await api.auth.login(payload);
    return applyAuthResult(res);
  };

  const register = async (payload: { name: string; email?: string; phone?: string; password: string }) => {
    const res = await api.auth.register(payload);
    return applyAuthResult(res);
  };

  const sendOtp = async (payload: { phone?: string; email?: string }) => {
    return api.auth.sendOtp(payload);
  };

  const verifyOtp = async (payload: { phone?: string; email?: string; otp: string; name?: string }) => {
    const res = await api.auth.verifyOtp(payload);
    return applyAuthResult(res);
  };

  const logout = async () => {
    await api.auth.logout();
    clearTokens();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, sendOtp, verifyOtp, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
