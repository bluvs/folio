import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { BuilderLayout } from './components/BuilderLayout';
import { HomePage } from './components/HomePage';
import { ProjectsDashboard } from './components/ProjectsDashboard';
import { useAppTheme } from './hooks/useAppTheme';
import {
  clearPendingPersist,
  useBuilderStore,
  type AppView,
} from './store/useBuilderStore';

function supportsViewTransition(): boolean {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return false;
  }
  const prefersReduced =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return !prefersReduced && 'startViewTransition' in document;
}

function transitionRoute(updateFn: () => void): void {
  if (supportsViewTransition()) {
    const doc = document as Document & {
      startViewTransition: (cb: () => void) => unknown;
    };
    doc.startViewTransition(() => {
      flushSync(() => {
        updateFn();
      });
      window.scrollTo(0, 0);
    });
    return;
  }

  updateFn();
  window.scrollTo(0, 0);
}

export function App() {
  const storeView = useBuilderStore((state) => state.view);
  const setView = useBuilderStore((state) => state.setView);
  const hydrateFromDb = useBuilderStore((state) => state.hydrateFromDb);
  const { theme, toggleTheme } = useAppTheme();
  const [renderedView, setRenderedView] = useState<AppView>(storeView);
  const useFallback =
    typeof document !== 'undefined' && !('startViewTransition' in document);

  useEffect(() => {
    void hydrateFromDb();
  }, [hydrateFromDb]);

  // Animate any route change (internal buttons or browser history) via View Transitions API
  useEffect(() => {
    if (storeView === renderedView) return;
    transitionRoute(() => {
      setRenderedView(storeView);
    });
  }, [storeView, renderedView]);

  useEffect(() => {
    const syncFromHash = () => {
      const hash = window.location.hash;
      const target: AppView =
        hash === '#editor'
          ? 'editor'
          : hash === '#projects'
            ? 'projects'
            : 'home';
      setView(target);
    };

    window.addEventListener('hashchange', syncFromHash);
    return () => {
      window.removeEventListener('hashchange', syncFromHash);
      clearPendingPersist();
    };
  }, [setView]);

  const content =
    renderedView === 'editor' ? (
      <BuilderLayout theme={theme} toggleTheme={toggleTheme} />
    ) : renderedView === 'projects' ? (
      <ProjectsDashboard theme={theme} toggleTheme={toggleTheme} />
    ) : (
      <HomePage theme={theme} toggleTheme={toggleTheme} />
    );

  if (useFallback) {
    return (
      <div key={renderedView} className="route-enter-fallback">
        {content}
      </div>
    );
  }

  return content;
}

export default App;
