import React, { createContext, useContext, useState, useEffect } from 'react';
import { AppSettings } from '../types';

export type ThemeType = 'honey-rose' | 'soft-blush' | 'midnight-love' | 'warm-cream';

interface ThemeContextType {
  theme: ThemeType;
  setTheme: (theme: ThemeType) => void;
  soundEnabled: boolean;
  setSoundEnabled: (enabled: boolean) => void;
  themeClasses: {
    bg: string;
    card: string;
    primary: string;
    primaryHover: string;
    accent: string;
    textPrimary: string;
    textSecondary: string;
    border: string;
    bubbleMe: string;
    bubblePartner: string;
    bubbleTextMe: string;
    bubbleTextPartner: string;
    headerBg: string;
    inputBg: string;
  };
}

const THEME_STYLES: Record<ThemeType, ThemeContextType['themeClasses']> = {
  'honey-rose': {
    bg: 'bg-[#FFF8F6]',
    card: 'bg-white/90 backdrop-blur-md',
    primary: 'bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-sm',
    primaryHover: 'hover:from-rose-600 hover:to-pink-600',
    accent: 'text-rose-500',
    textPrimary: 'text-stone-900',
    textSecondary: 'text-stone-500',
    border: 'border-rose-100/80',
    bubbleMe: 'bg-gradient-to-br from-rose-500 to-pink-500 text-white shadow-sm shadow-rose-200/50',
    bubblePartner: 'bg-white text-stone-900 border border-stone-100 shadow-sm shadow-stone-100',
    bubbleTextMe: 'text-white',
    bubbleTextPartner: 'text-stone-800',
    headerBg: 'bg-white/90 backdrop-blur-md border-b border-rose-100/60',
    inputBg: 'bg-stone-50/90 border border-rose-100/80 focus:border-rose-300 focus:bg-white',
  },
  'soft-blush': {
    bg: 'bg-[#FAF5F7]',
    card: 'bg-white/95 backdrop-blur-md',
    primary: 'bg-gradient-to-r from-pink-500 to-rose-400 text-white',
    primaryHover: 'hover:from-pink-600 hover:to-rose-500',
    accent: 'text-pink-500',
    textPrimary: 'text-neutral-900',
    textSecondary: 'text-neutral-500',
    border: 'border-pink-100',
    bubbleMe: 'bg-gradient-to-br from-pink-500 to-rose-400 text-white shadow-sm shadow-pink-200/40',
    bubblePartner: 'bg-white text-neutral-800 border border-pink-50 shadow-sm shadow-neutral-100',
    bubbleTextMe: 'text-white',
    bubbleTextPartner: 'text-neutral-800',
    headerBg: 'bg-white/95 backdrop-blur-md border-b border-pink-100/60',
    inputBg: 'bg-pink-50/40 border border-pink-100 focus:border-pink-300 focus:bg-white',
  },
  'warm-cream': {
    bg: 'bg-[#FCF9F2]',
    card: 'bg-white/90 backdrop-blur-md',
    primary: 'bg-gradient-to-r from-amber-600 to-amber-500 text-white shadow-sm',
    primaryHover: 'hover:from-amber-700 hover:to-amber-600',
    accent: 'text-amber-600',
    textPrimary: 'text-stone-900',
    textSecondary: 'text-stone-500',
    border: 'border-amber-100',
    bubbleMe: 'bg-gradient-to-br from-amber-600 to-amber-500 text-white shadow-sm shadow-amber-200/50',
    bubblePartner: 'bg-white text-stone-900 border border-amber-100/60 shadow-sm shadow-amber-50',
    bubbleTextMe: 'text-white',
    bubbleTextPartner: 'text-stone-800',
    headerBg: 'bg-white/90 backdrop-blur-md border-b border-amber-100/60',
    inputBg: 'bg-amber-50/40 border border-amber-100 focus:border-amber-300 focus:bg-white',
  },
  'midnight-love': {
    bg: 'bg-[#181216]',
    card: 'bg-[#241B22]/90 backdrop-blur-md',
    primary: 'bg-gradient-to-r from-rose-500 to-pink-600 text-white shadow-sm',
    primaryHover: 'hover:from-rose-600 hover:to-pink-700',
    accent: 'text-rose-400',
    textPrimary: 'text-pink-50',
    textSecondary: 'text-pink-200/60',
    border: 'border-rose-950/60',
    bubbleMe: 'bg-gradient-to-br from-rose-600 to-pink-600 text-white shadow-sm shadow-rose-950/60',
    bubblePartner: 'bg-[#2A2027] text-pink-50 border border-rose-900/30 shadow-sm',
    bubbleTextMe: 'text-white',
    bubbleTextPartner: 'text-pink-50',
    headerBg: 'bg-[#20171F]/90 backdrop-blur-md border-b border-rose-950/60',
    inputBg: 'bg-[#2A2027] border border-rose-950/80 focus:border-rose-700 text-pink-50',
  },
};

const ThemeContext = createContext<ThemeContextType | null>(null);

export function ThemeProvider({ children, initialSettings }: { children: React.ReactNode; initialSettings?: AppSettings }) {
  const [theme, setThemeState] = useState<ThemeType>(() => {
    try {
      const saved = localStorage.getItem('hb_theme') as ThemeType;
      return saved || initialSettings?.theme || 'honey-rose';
    } catch {
      return initialSettings?.theme || 'honey-rose';
    }
  });

  const [soundEnabled, setSoundEnabledState] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('hb_sound');
      return saved !== null ? saved === 'true' : (initialSettings?.soundEnabled ?? true);
    } catch {
      return initialSettings?.soundEnabled ?? true;
    }
  });

  const setTheme = (newTheme: ThemeType) => {
    setThemeState(newTheme);
    try {
      localStorage.setItem('hb_theme', newTheme);
    } catch {}
  };

  const setSoundEnabled = (enabled: boolean) => {
    setSoundEnabledState(enabled);
    try {
      localStorage.setItem('hb_sound', String(enabled));
    } catch {}
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        setTheme,
        soundEnabled,
        setSoundEnabled,
        themeClasses: THEME_STYLES[theme] || THEME_STYLES['honey-rose'],
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
