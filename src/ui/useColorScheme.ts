import { useCallback, useEffect, useState } from 'react';

export type ColorSchemePref = 'system' | 'light' | 'dark';

export interface ColorSchemeController {
  pref: ColorSchemePref;
  resolvedScheme: 'light' | 'dark';
  systemScheme: 'light' | 'dark';
  setPref: (next: ColorSchemePref) => void;
  cyclePref: () => void;
}

const STORAGE_KEY = 'color-scheme';

function readStoredPref(): ColorSchemePref {
  if (typeof window === 'undefined') return 'system';
  try {
    const val = window.localStorage.getItem(STORAGE_KEY);
    if (val === 'light' || val === 'dark') return val;
  } catch {
    // Ignore storage access errors (e.g., privacy-restricted contexts)
  }
  return 'system';
}

function readSystemScheme(): 'light' | 'dark' {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'light';
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

function applyMetaColorScheme(pref: ColorSchemePref): void {
  if (typeof document === 'undefined') return;
  let meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'color-scheme';
    document.head.appendChild(meta);
  }
  meta.content = pref === 'system' ? 'light dark' : pref;
}

/**
 * Manages Light / System / Dark theme preference via `<meta name="color-scheme">`
 * and `localStorage`, staying synced with OS changes and other tabs.
 */
export function useColorScheme(): ColorSchemeController {
  const [pref, setPrefState] = useState<ColorSchemePref>(() => readStoredPref());
  const [systemScheme, setSystemScheme] = useState<'light' | 'dark'>(() =>
    readSystemScheme(),
  );

  useEffect(() => {
    applyMetaColorScheme(pref);
  }, [pref]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onMediaChange = (e: MediaQueryListEvent) => {
      setSystemScheme(e.matches ? 'dark' : 'light');
    };
    mq.addEventListener('change', onMediaChange);
    return () => mq.removeEventListener('change', onMediaChange);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === STORAGE_KEY) {
        setPrefState(readStoredPref());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const setPref = useCallback((next: ColorSchemePref) => {
    setPrefState(next);
    applyMetaColorScheme(next);
    if (typeof window !== 'undefined') {
      try {
        if (next === 'system') {
          window.localStorage.removeItem(STORAGE_KEY);
        } else {
          window.localStorage.setItem(STORAGE_KEY, next);
        }
      } catch {
        // Ignore storage write failures; meta still applies for this session
      }
    }
  }, []);

  const cyclePref = useCallback(() => {
    setPref(pref === 'system' ? 'dark' : pref === 'dark' ? 'light' : 'system');
  }, [pref, setPref]);

  const resolvedScheme: 'light' | 'dark' =
    pref === 'system' ? systemScheme : pref;

  return {
    pref,
    resolvedScheme,
    systemScheme,
    setPref,
    cyclePref,
  };
}
