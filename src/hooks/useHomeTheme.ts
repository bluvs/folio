import { useCallback, useEffect, useState } from 'react';

export type HomeTheme = 'light' | 'dark';

const STORAGE_KEY = 'folio_home_theme';

function readStoredTheme(): HomeTheme | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.localStorage.getItem(STORAGE_KEY);
    if (val === 'light' || val === 'dark') return val;
  } catch {
    // Ignore storage access errors
  }
  return null;
}

function getSystemOrTimeTheme(): HomeTheme {
  if (typeof window === 'undefined') return 'light';
  const prefersDark =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  const hour = new Date().getHours();
  const isNight = hour >= 20 || hour < 6;
  return prefersDark || isNight ? 'dark' : 'light';
}

function resolveInitialTheme(): HomeTheme {
  return readStoredTheme() ?? getSystemOrTimeTheme();
}

export function useHomeTheme(): { theme: HomeTheme; toggleTheme: () => void } {
  const [theme, setTheme] = useState<HomeTheme>(resolveInitialTheme);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: HomeTheme = prev === 'dark' ? 'light' : 'dark';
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
