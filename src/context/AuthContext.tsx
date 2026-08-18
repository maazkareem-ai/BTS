import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { UserProfile, AppSettings } from '../types';
import { api, tokenStorage } from '../services/api';
import { realtime } from '../services/socket';

interface AuthContextType {
  isLoading: boolean;
  isInitialized: boolean;
  user: UserProfile | null;
  partner: UserProfile | null;
  settings: AppSettings | null;
  inviteTokenFromUrl: string | null;
  inviteInfo: { valid: boolean; expiresAt?: string; error?: string } | null;
  setupBee: (password: string, email?: string) => Promise<void>;
  loginBee: (password: string) => Promise<void>;
  claimHoneyInvite: (displayName?: string, avatar?: string) => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  updateSettings: (newSettings: Partial<AppSettings>) => Promise<void>;
  logout: () => Promise<void>;
  refreshAuth: () => Promise<void>;
  setPartner: React.Dispatch<React.SetStateAction<UserProfile | null>>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [isInitialized, setIsInitialized] = useState(true);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [partner, setPartner] = useState<UserProfile | null>(null);
  const [settings, setSettings] = useState<AppSettings | null>(null);

  // Check URL for invitation token (?token=... or /invite?token=...)
  const [inviteTokenFromUrl, setInviteTokenFromUrl] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    return params.get('token') || null;
  });

  const [inviteInfo, setInviteInfo] = useState<{ valid: boolean; expiresAt?: string; error?: string } | null>(null);

  // Load session or check invite
  const refreshAuth = useCallback(async () => {
    try {
      // First check app status
      const status = await api.getStatus();
      setIsInitialized(status.initialized);

      // If invite token is present in URL, validate it
      if (inviteTokenFromUrl) {
        try {
          const inv = await api.validateInvite(inviteTokenFromUrl);
          setInviteInfo(inv);
        } catch (err: any) {
          setInviteInfo({ valid: false, error: err.message });
        }
      }

      // Check for existing session token
      const token = tokenStorage.get();
      if (token) {
        try {
          const me = await api.getMe();
          setUser(me.user);
          setPartner(me.partner);
          setSettings(me.settings);
          realtime.connect();
        } catch {
          // Token invalid
          tokenStorage.clear();
          setUser(null);
          setPartner(null);
        }
      }
    } catch (err) {
      console.error('Failed to initialize auth:', err);
    } finally {
      setIsLoading(false);
    }
  }, [inviteTokenFromUrl]);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  // Listen to realtime presence updates and profile changes
  useEffect(() => {
    if (!user) return;

    const unsubscribe = realtime.subscribe(({ type, payload }) => {
      if (type === 'presence:update') {
        const { userId, isOnline, lastSeen } = payload;
        setPartner((prev) => {
          if (!prev || prev.id !== userId) return prev;
          return {
            ...prev,
            isOnline,
            lastSeen: lastSeen || prev.lastSeen,
          };
        });
      } else if (type === 'auth:success') {
        if (payload.partner) {
          setPartner(payload.partner);
        }
        if (payload.settings) {
          setSettings(payload.settings);
        }
      }
    });

    return () => {
      unsubscribe();
    };
  }, [user]);

  const setupBee = async (password: string, email?: string) => {
    setIsLoading(true);
    try {
      const res = await api.setupBee(password, email);
      setUser(res.user);
      setIsInitialized(true);
      const me = await api.getMe();
      setPartner(me.partner);
      setSettings(me.settings);
      realtime.connect();
    } finally {
      setIsLoading(false);
    }
  };

  const loginBee = async (password: string) => {
    setIsLoading(true);
    try {
      const res = await api.loginBee(password);
      setUser(res.user);
      const me = await api.getMe();
      setPartner(me.partner);
      setSettings(me.settings);
      realtime.connect();
    } finally {
      setIsLoading(false);
    }
  };

  const claimHoneyInvite = async (displayName?: string, avatar?: string) => {
    if (!inviteTokenFromUrl) {
      throw new Error('No invitation token found in URL.');
    }
    setIsLoading(true);
    try {
      const res = await api.claimInvite(inviteTokenFromUrl, displayName, avatar);
      setUser(res.user);
      // Clean query parameter from URL without reloading
      const url = new URL(window.location.href);
      url.searchParams.delete('token');
      window.history.replaceState({}, document.title, url.pathname);
      setInviteTokenFromUrl(null);
      setInviteInfo(null);

      const me = await api.getMe();
      setPartner(me.partner);
      setSettings(me.settings);
      realtime.connect();
    } finally {
      setIsLoading(false);
    }
  };

  const updateProfile = async (updates: Partial<UserProfile>) => {
    const res = await api.updateProfile(updates);
    setUser(res.user);
  };

  const updateSettings = async (newSettings: Partial<AppSettings>) => {
    const res = await api.updateSettings(newSettings);
    setSettings(res.settings);
  };

  const logout = async () => {
    await api.logout();
    realtime.disconnect();
    setUser(null);
    setPartner(null);
  };

  return (
    <AuthContext.Provider
      value={{
        isLoading,
        isInitialized,
        user,
        partner,
        settings,
        inviteTokenFromUrl,
        inviteInfo,
        setupBee,
        loginBee,
        claimHoneyInvite,
        updateProfile,
        updateSettings,
        logout,
        refreshAuth,
        setPartner,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
