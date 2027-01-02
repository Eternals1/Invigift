'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { User, Language, PartnerProfile } from '@/types';
import * as storage from '@/lib/storage';
import {
  fetchMyPartnerProfile,
  getCachedPartnerProfile,
  setCachedPartnerProfile,
} from '@/lib/partners';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

interface AuthContextType {
  user: User | null;
  partner: PartnerProfile | null;
  loading: boolean;
  language: Language;
  isCloud: boolean;
  refreshPartner: () => Promise<PartnerProfile | null>;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  register: (name: string, email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  loginWithGoogle: (
    optionsOrName?: { nextUrl?: string } | string,
    email?: string,
    avatar?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  resetPassword: (email: string) => Promise<{ ok: boolean; error?: string }>;
  updatePassword: (newPassword: string) => Promise<{ ok: boolean; error?: string }>;
  updateProfile: (name: string, lang?: Language) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  setLanguage: (lang: Language) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [partner, setPartner] = useState<PartnerProfile | null>(() => getCachedPartnerProfile());
  const [loading, setLoading] = useState(true);
  const [language, setLang] = useState<Language>('id');

  const refreshPartner = useCallback(
    async (targetUser?: User | null): Promise<PartnerProfile | null> => {
      const u = targetUser ?? user;
      if (!u) {
        setPartner(null);
        setCachedPartnerProfile(null);
        return null;
      }
      const profile = await fetchMyPartnerProfile(u.email, u.id);
      setPartner(profile);
      return profile;
    },
    [user]
  );

  useEffect(() => {
    if (!user) {
      setPartner(null);
      return;
    }
    void fetchMyPartnerProfile(user.email, user.id).then((profile) => {
      setPartner(profile);
    });
  }, [user?.id, user?.email]);

  const syncSupabaseUser = useCallback(async (sbUser: any, savedLang?: Language) => {
    try {
      const { data: userDoc, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', sbUser.id)
        .maybeSingle();

      if (userDoc && !error) {
        const googleAvatar = sbUser.user_metadata?.avatar_url || sbUser.user_metadata?.picture || undefined;
        const resolvedAvatar = userDoc.avatar || googleAvatar;
        const userData: User = {
          id: userDoc.id,
          name: userDoc.name,
          email: userDoc.email,
          password: 'supabase-session',
          avatar: resolvedAvatar,
          createdAt: userDoc.created_at || new Date().toISOString(),
          language: (userDoc.language as Language) || savedLang || 'id',
        };
        if (!userDoc.avatar && googleAvatar) {
          void supabase.from('users').update({ avatar: googleAvatar }).eq('id', sbUser.id);
        }
        setUser(userData);
        storage.setCurrentUser(userData);
      } else {
        const newUser: User = {
          id: sbUser.id,
          name: sbUser.user_metadata?.full_name || sbUser.user_metadata?.name || 'Pengguna Invigift',
          email: sbUser.email || '',
          password: 'supabase-oauth-token',
          avatar: sbUser.user_metadata?.avatar_url || sbUser.user_metadata?.picture || undefined,
          createdAt: new Date().toISOString(),
          language: savedLang || 'id',
        };

        await supabase.from('users').upsert({
          id: newUser.id,
          name: newUser.name,
          email: newUser.email,
          avatar: newUser.avatar,
          created_at: newUser.createdAt,
          language: newUser.language,
        });

        setUser(newUser);
        storage.setCurrentUser(newUser);
      }
    } catch (err) {
      console.error('[Supabase] Error loading user profile:', err);
      const basicUser: User = {
        id: sbUser.id,
        name: sbUser.user_metadata?.full_name || 'Pengguna Invigift',
        email: sbUser.email || '',
        password: 'supabase-token',
        avatar: sbUser.user_metadata?.avatar_url || undefined,
        createdAt: new Date().toISOString(),
        language: savedLang || 'id',
      };
      setUser(basicUser);
      storage.setCurrentUser(basicUser);
    }
  }, []);

  useEffect(() => {
    const savedLang = storage.getLanguage();
    if (savedLang) setLang(savedLang);

    if (isSupabaseConfigured) {
      supabase.auth.getSession().then(async ({ data: { session } }) => {
        if (session?.user) {
          await syncSupabaseUser(session.user, savedLang);
        } else {
          setUser(null);
          storage.clearCurrentUser();
        }
        setLoading(false);
      });

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange(async (_event, session) => {
        if (session?.user) {
          await syncSupabaseUser(session.user, savedLang);
        } else {
          setUser(null);
          storage.clearCurrentUser();
        }
        setLoading(false);
      });

      return () => {
        subscription.unsubscribe();
      };
    } else {
      const currentUser = storage.getCurrentUser();
      if (currentUser) setUser(currentUser);
      setLoading(false);
    }
  }, [syncSupabaseUser]);

  const login = useCallback(
    async (email: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      if (isSupabaseConfigured) {
        try {
          const { error } = await supabase.auth.signInWithPassword({ email, password });
          if (error) {
            console.error('[Supabase Auth] Login error:', error.message);
            if (error.message.includes('Email not confirmed')) {
              return {
                ok: false,
                error:
                  'Email Anda belum dikonfirmasi. Cek kotak masuk email Anda atau konfirmasi pengguna di Supabase Dashboard.',
              };
            }
            return { ok: false, error: 'Email atau kata sandi tidak valid.' };
          }
          return { ok: true };
        } catch (err) {
          console.error('[Supabase Auth] Login exception:', err);
          return { ok: false, error: 'Gagal menghubungi server autentikasi.' };
        }
      } else {
        const users = storage.getUsers();
        const found = users.find((u) => u.email === email && u.password === password);
        if (found) {
          setUser(found);
          storage.setCurrentUser(found);
          return { ok: true };
        }
        return { ok: false, error: 'Email atau kata sandi tidak valid.' };
      }
    },
    []
  );

  const register = useCallback(
    async (
      name: string,
      email: string,
      password: string
    ): Promise<{ ok: boolean; error?: string }> => {
      if (isSupabaseConfigured) {
        try {
          const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
              data: { full_name: name },
            },
          });
          if (error || !data.user) {
            console.error('[Supabase Auth] Register error:', error?.message);
            return { ok: false, error: error?.message || 'Pendaftaran gagal.' };
          }

          const newUser: User = {
            id: data.user.id,
            name,
            email,
            password: 'encrypted-in-supabase',
            createdAt: new Date().toISOString(),
            language,
          };
          await supabase.from('users').upsert({
            id: newUser.id,
            name: newUser.name,
            email: newUser.email,
            created_at: newUser.createdAt,
            language: newUser.language,
          });

          setUser(newUser);
          storage.setCurrentUser(newUser);
          return { ok: true };
        } catch (err) {
          console.error('[Supabase Auth] Register exception:', err);
          return { ok: false, error: 'Terjadi kesalahan saat mendaftar.' };
        }
      } else {
        const users = storage.getUsers();
        const exists = users.find((u) => u.email === email);
        if (exists) return { ok: false, error: 'Email sudah terdaftar.' };

        const newUser: User = {
          id: storage.generateId(),
          name,
          email,
          password,
          createdAt: new Date().toISOString(),
          language,
        };
        storage.saveUser(newUser);
        setUser(newUser);
        storage.setCurrentUser(newUser);
        return { ok: true };
      }
    },
    [language]
  );

  const loginWithGoogle = useCallback(
    async (
      optionsOrName?: { nextUrl?: string } | string,
      email = 'user.google@gmail.com',
      avatar?: string
    ): Promise<{ ok: boolean; error?: string }> => {
      const nextUrl =
        typeof optionsOrName === 'object' && optionsOrName?.nextUrl
          ? optionsOrName.nextUrl
          : '/dashboard';
      const safeNext =
        nextUrl.startsWith('/') && !nextUrl.startsWith('//') ? nextUrl : '/dashboard';

      if (isSupabaseConfigured) {
        try {
          if (typeof window !== 'undefined') {
            try {
              window.sessionStorage.setItem('invigift_oauth_next', safeNext);
            } catch {
              // Ignore storage quota issues
            }
          }

          const redirectTo =
            typeof window !== 'undefined'
              ? `${window.location.origin}/auth/callback`
              : undefined;

          const { data, error } = await supabase.auth.signInWithOAuth({
            provider: 'google',
            options: {
              redirectTo,
              queryParams: {
                access_type: 'offline',
                prompt: 'select_account',
              },
            },
          });

          if (error) {
            console.error('[Supabase Google OAuth] Error:', error.message);
            const msg = error.message.toLowerCase();
            if (msg.includes('provider') || msg.includes('unsupported')) {
              return {
                ok: false,
                error:
                  'Login Google belum diaktifkan di Supabase Dashboard (Authentication → Providers → Google).',
              };
            }
            return { ok: false, error: error.message };
          }

          // Supabase triggers window redirect automatically; ensure redirect fires if URL returned
          if (data?.url && typeof window !== 'undefined') {
            window.location.assign(data.url);
          }

          return { ok: true };
        } catch (err) {
          console.error('[Supabase Google OAuth] Exception:', err);
          return {
            ok: false,
            error: 'Gagal menghubungkan ke Google. Silakan coba lagi.',
          };
        }
      } else {
        const name = typeof optionsOrName === 'string' && optionsOrName ? optionsOrName : 'Pengguna Google';
        const users = storage.getUsers();
        let existing = users.find((u) => u.email === email);
        if (!existing) {
          existing = {
            id: storage.generateId(),
            name,
            email,
            password: 'google-oauth-token',
            avatar,
            createdAt: new Date().toISOString(),
            language,
          };
          storage.saveUser(existing);
        } else if (avatar && !existing.avatar) {
          existing.avatar = avatar;
          storage.saveUser(existing);
        }
        setUser(existing);
        storage.setCurrentUser(existing);
        return { ok: true };
      }
    },
    [language]
  );

  const resetPassword = useCallback(
    async (email: string): Promise<{ ok: boolean; error?: string }> => {
      if (isSupabaseConfigured) {
        try {
          const redirectTo =
            typeof window !== 'undefined'
              ? `${window.location.origin}/auth/reset-password`
              : undefined;
          const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
          if (error) {
            console.error('[Supabase Auth] Reset password error:', error.message);
            return { ok: false, error: error.message };
          }
          return { ok: true };
        } catch (err) {
          console.error('[Supabase Auth] Reset password exception:', err);
          return { ok: false, error: 'Gagal mengirim email reset kata sandi.' };
        }
      }
      return { ok: true };
    },
    []
  );

  const updatePassword = useCallback(
    async (newPassword: string): Promise<{ ok: boolean; error?: string }> => {
      if (newPassword.length < 6) {
        return { ok: false, error: 'Kata sandi minimal 6 karakter.' };
      }
      if (isSupabaseConfigured) {
        try {
          const { error } = await supabase.auth.updateUser({ password: newPassword });
          if (error) return { ok: false, error: error.message };
          return { ok: true };
        } catch (err) {
          console.error('[Supabase Auth] Update password error:', err);
          return { ok: false, error: 'Gagal memperbarui kata sandi.' };
        }
      } else if (user) {
        const updated: User = { ...user, password: newPassword };
        storage.saveUser(updated);
        storage.setCurrentUser(updated);
        setUser(updated);
        return { ok: true };
      }
      return { ok: false, error: 'Sesi pengguna tidak ditemukan.' };
    },
    [user]
  );

  const updateProfile = useCallback(
    async (name: string, nextLang?: Language): Promise<{ ok: boolean; error?: string }> => {
      if (!user) return { ok: false, error: 'Belum masuk.' };
      const trimmed = name.trim();
      if (trimmed.length < 2) return { ok: false, error: 'Nama minimal 2 karakter.' };

      const targetLang = nextLang || language;
      const updatedUser: User = { ...user, name: trimmed, language: targetLang };

      if (isSupabaseConfigured) {
        const { error: dbError } = await supabase
          .from('users')
          .update({ name: trimmed, language: targetLang })
          .eq('id', user.id);
        if (dbError) {
          console.error('[Supabase] Update profile error:', dbError.message);
          return { ok: false, error: dbError.message };
        }
        await supabase.auth.updateUser({ data: { full_name: trimmed } });
      }

      storage.saveUser(updatedUser);
      storage.setCurrentUser(updatedUser);
      storage.setLanguage(targetLang);
      setLang(targetLang);
      setUser(updatedUser);
      return { ok: true };
    },
    [user, language]
  );

  const logout = useCallback(async () => {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setPartner(null);
    setCachedPartnerProfile(null);
    storage.clearCurrentUser();
    storage.clearAllDraftsAndMedia();
  }, []);

  const setLanguage = useCallback(
    (lang: Language) => {
      setLang(lang);
      storage.setLanguage(lang);
      if (user) {
        const updatedUser = { ...user, language: lang };
        setUser(updatedUser);
        storage.saveUser(updatedUser);
        storage.setCurrentUser(updatedUser);
      }
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        partner,
        loading,
        language,
        isCloud: isSupabaseConfigured,
        refreshPartner,
        login,
        register,
        loginWithGoogle,
        resetPassword,
        updatePassword,
        updateProfile,
        logout,
        setLanguage,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
