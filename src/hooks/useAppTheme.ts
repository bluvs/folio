import { useCallback, useEffect, useState } from 'react';

export type AppTheme = 'light' | 'dark';

const STORAGE_KEY = 'folio_home_theme';

function readStoredTheme(): AppTheme | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.localStorage.getItem(STORAGE_KEY);
    if (val === 'light' || val === 'dark') return val;
  } catch {
    // Ignore storage access errors
  }
  return null;
}

function getSystemOrTimeTheme(): AppTheme {
  if (typeof window === 'undefined') return 'light';
  const prefersDark =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  const hour = new Date().getHours();
  const isNight = hour >= 20 || hour < 6;
  return prefersDark || isNight ? 'dark' : 'light';
}

function resolveInitialTheme(): AppTheme {
  const initial = readStoredTheme() ?? getSystemOrTimeTheme();
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', initial);
  }
  return initial;
}

export function useAppTheme(): { theme: AppTheme; toggleTheme: () => void } {
  const [theme, setTheme] = useState<AppTheme>(resolveInitialTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: AppTheme = prev === 'dark' ? 'light' : 'dark';
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    if (readStoredTheme() !== null) {
      return;
    }

    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (event: MediaQueryListEvent) => {
      if (readStoredTheme() !== null) return;
      setTheme(event.matches ? 'dark' : getSystemOrTimeTheme());
    };

    mq.addEventListener('change', handleChange);
    return () => {
      mq.removeEventListener('change', handleChange);
    };
  }, [theme]);

  return { theme, toggleTheme };
}
