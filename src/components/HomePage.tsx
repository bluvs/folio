import { useEffect, useState } from 'react';
import { ArrowRight, Moon, Sun } from 'lucide-react';
import type { AppTheme } from '../hooks/useAppTheme';
import { useInView } from '../hooks/useInView';
import { useBuilderStore } from '../store/useBuilderStore';
import { Logo } from './Logo';

interface HomePageProps {
  theme: AppTheme;
  toggleTheme: () => void;
}

function ScrollMotionIllustration() {
  return (
    <svg
      viewBox="0 0 280 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-auto w-full"
      aria-hidden="true"
    >
      <rect
        x="16"
        y="18"
        width="248"
        height="104"
        rx="18"
        fill="var(--home-svg-frame)"
        stroke="var(--home-svg-stroke)"
      />
      <rect
        x="34"
        y="38"
        width="96"
        height="12"
        rx="6"
        fill="var(--home-accent)"
        opacity="0.9"
      />
      <rect
        x="34"
        y="58"
        width="150"
        height="8"
        rx="4"
        fill="var(--home-svg-accent-soft)"
      />
      <rect
        x="34"
        y="76"
        width="66"
        height="28"
        rx="8"
        fill="var(--home-svg-surface)"
        className="motion-svg-part svg-block-1"
      />
      <rect
        x="110"
        y="70"
        width="66"
        height="34"
        rx="8"
        fill="var(--home-svg-accent-soft)"
        opacity="0.65"
        className="motion-svg-part svg-block-2"
      />
      <rect
        x="186"
        y="64"
        width="60"
        height="40"
        rx="8"
        fill="var(--home-accent)"
        opacity="0.2"
        className="motion-svg-part svg-block-3"
      />
      <path
        d="M42 108C92 108 118 82 170 68C202 59 224 52 242 40"
        stroke="var(--home-accent)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="4 4"
        className="motion-svg-part svg-motion-curve opacity-75"
      />
      <circle
        cx="242"
        cy="40"
        r="4"
        fill="var(--home-accent)"
        className="motion-svg-part svg-motion-dot"
      />
    </svg>
  );
}

function DesignTokensIllustration() {
  return (
    <svg
      viewBox="0 0 280 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-auto w-full"
      aria-hidden="true"
    >
      <rect
        x="16"
        y="18"
        width="248"
        height="104"
        rx="18"
        fill="var(--home-svg-frame)"
        stroke="var(--home-svg-stroke)"
      />
      <circle
        cx="56"
        cy="54"
        r="18"
        fill="var(--home-accent)"
        className="motion-svg-part svg-swatch-1"
      />
      <circle
        cx="100"
        cy="54"
        r="18"
        fill="var(--home-svg-accent-soft)"
        className="motion-svg-part svg-swatch-2"
      />
      <circle
        cx="144"
        cy="54"
        r="18"
        fill="var(--home-svg-swatch-dark)"
        className="motion-svg-part svg-swatch-3"
      />
      <circle
        cx="188"
        cy="54"
        r="18"
        fill="var(--home-svg-surface)"
        stroke="var(--home-svg-stroke)"
        className="motion-svg-part svg-swatch-4"
      />
      <circle
        cx="228"
        cy="54"
        r="12"
        fill="var(--home-badge-bg)"
        stroke="var(--home-accent)"
        strokeWidth="1.5"
        className="motion-svg-part svg-swatch-5"
      />
      <rect x="38" y="88" width="120" height="14" rx="7" fill="var(--home-svg-surface)" />
      <rect
        x="38"
        y="88"
        width="76"
        height="14"
        rx="7"
        fill="var(--home-accent)"
        opacity="0.85"
        className="motion-svg-part svg-slider-pill"
      />
      <rect
        x="172"
        y="88"
        width="70"
        height="14"
        rx="7"
        fill="var(--home-svg-surface-alt)"
        stroke="var(--home-svg-stroke)"
      />
    </svg>
  );
}

function ZeroBloatExportIllustration() {
  return (
    <svg
      viewBox="0 0 280 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-auto w-full"
      aria-hidden="true"
    >
      <rect
        x="16"
        y="18"
        width="248"
        height="104"
        rx="18"
        fill="var(--home-svg-frame)"
        stroke="var(--home-svg-stroke)"
      />
      <rect
        x="34"
        y="34"
        width="112"
        height="72"
        rx="12"
        fill="var(--home-svg-surface-alt)"
        stroke="var(--home-svg-stroke)"
      />
      <g className="motion-svg-part svg-code-lines">
        <rect x="46" y="48" width="44" height="6" rx="3" fill="var(--home-accent)" />
        <rect
          x="46"
          y="62"
          width="84"
          height="5"
          rx="2.5"
          fill="var(--home-svg-accent-soft)"
        />
        <rect x="46" y="74" width="68" height="5" rx="2.5" fill="var(--home-svg-stroke)" />
        <rect x="46" y="86" width="52" height="5" rx="2.5" fill="var(--home-svg-stroke)" />
      </g>
      <path
        d="M158 70H184M184 70L176 62M184 70L176 78"
        stroke="var(--home-accent)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="motion-svg-part svg-export-arrow"
      />
      <g className="motion-svg-part svg-export-badge">
        <rect x="196" y="44" width="50" height="52" rx="12" fill="var(--home-svg-accent-soft)" />
        <rect x="208" y="58" width="26" height="6" rx="3" fill="var(--home-accent)" />
        <rect
          x="208"
          y="70"
          width="26"
          height="4"
          rx="2"
          fill="var(--home-accent)"
          opacity="0.55"
        />
        <rect
          x="208"
          y="80"
          width="18"
          height="4"
          rx="2"
          fill="var(--home-accent)"
          opacity="0.55"
        />
      </g>
    </svg>
  );
}

const FEATURES = [
  {
    title: 'Scroll Motion Engine',
    description:
      'Dial in fade-up, blur-in, slide, and scale transitions with exact easing and delay controls per section, with no heavy animation libraries required.',
    Illustration: ScrollMotionIllustration,
  },
  {
    title: 'Design Tokens',
    description:
      'Keep color polarity, accent hues, typography, and corner radii unified in one serializable schema that updates your entire page consistently.',
    Illustration: DesignTokensIllustration,
  },
  {
    title: 'Clean Zero-Bloat Export',
    description:
      'Export a portable ZIP with semantic HTML, scoped CSS custom properties, and minimal vanilla JS, sanitized and ready to deploy anywhere.',
    Illustration: ZeroBloatExportIllustration,
  },
] as const;

export function HomePage({ theme, toggleTheme }: HomePageProps) {
  const setView = useBuilderStore((state) => state.setView);
  const resetProject = useBuilderStore((state) => state.resetProject);
  const [isScrolled, setIsScrolled] = useState(false);
  const [bentoRef, bentoInView] = useInView<HTMLElement>({
    threshold: 0.15,
    triggerOnce: true,
  });

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 8);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  // Scroll-linked --card-progress (0..1) updated directly on DOM via rAF (zero re-renders)
  useEffect(() => {
    const el = bentoRef.current;
    if (!el) return;

    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      el.style.setProperty('--card-progress', '1');
      return;
    }

    let rafId: number | null = null;

    const updateProgress = () => {
      rafId = null;
      const rect = el.getBoundingClientRect();
      const viewportHeight = window.innerHeight || 1;
      const start = viewportHeight * 0.95;
      const end = viewportHeight * 0.35;
      const raw = (start - rect.top) / (start - end);
      const clamped = Math.max(0, Math.min(1, raw));
      el.style.setProperty('--card-progress', clamped.toFixed(4));
    };

    const scheduleUpdate = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateProgress);
      }
    };

    updateProgress();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });

    return () => {
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [bentoRef]);

  const handleLoadStarter = () => {
    resetProject();
    setView('editor');
  };

  return (
    <div
      data-home-theme={theme}
      className="home-theme-transition flex min-h-dvh flex-col bg-[var(--home-bg)] text-[var(--home-ink)]"
    >
      {/* Top bar */}
      <header
        className={`home-theme-transition sticky top-0 z-20 border-b ${
          isScrolled
            ? 'border-[var(--home-nav-border)] bg-[var(--home-nav-scrolled)] backdrop-blur-md'
            : 'border-transparent bg-[var(--home-bg)]'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Logo
            size={28}
            showWordmark
            className="[&>span]:text-[var(--home-ink)]"
          />
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setView('projects')}
              className="home-theme-transition cursor-pointer rounded-full px-3.5 py-2 text-sm font-medium text-[var(--home-muted)] hover:bg-[var(--home-btn-sec-bg)] hover:text-[var(--home-ink)]"
            >
              Projects
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="home-theme-transition inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--home-card-border)] bg-[var(--home-btn-sec-bg)] text-[var(--home-ink)] hover:bg-[var(--home-btn-sec-hover)]"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setView('editor')}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#0b57d0] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#0842a0]"
            >
              Open Builder
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 py-16">
        {/* Hero */}
        <section className="mx-auto max-w-3xl text-center">
          <div
            className="animate-hero-in home-theme-transition mb-6 inline-flex items-center gap-2 rounded-full border border-[var(--home-badge-border)] bg-[var(--home-badge-bg)] px-3.5 py-1 text-xs font-medium text-[var(--home-badge-text)]"
            style={{ animationDelay: '0ms' }}
          >
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--home-badge-dot)]"
            />
            Free · No account · ~20 KB export
          </div>
          <h1
            className="animate-hero-in text-4xl font-semibold tracking-[-0.03em] text-[var(--home-ink)] sm:text-6xl sm:leading-[1.08]"
            style={{ animationDelay: '70ms' }}
          >
            <span className="build-selection-frame mx-0.5 -my-0.5 px-2.5 py-0.5">
              <span
                aria-hidden="true"
                className="build-handle -left-[3.5px] -top-[3.5px]"
              />
              <span
                aria-hidden="true"
                className="build-handle -right-[3.5px] -top-[3.5px]"
              />
              <span
                aria-hidden="true"
                className="build-handle -bottom-[3.5px] -left-[3.5px]"
              />
              <span
                aria-hidden="true"
                className="build-handle -bottom-[3.5px] -right-[3.5px]"
              />
              Build
            </span>{' '}
            landing pages that ship as pure code.
          </h1>
          <p
            className="animate-hero-in mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-[var(--home-muted)]"
            style={{ animationDelay: '140ms' }}
          >
            Design visually with scroll animations and live themes. Export a clean ZIP
            of vanilla HTML, CSS, and JS, ready to host anywhere in seconds.
          </p>
          <div
            className="animate-hero-in mt-9 flex flex-wrap items-center justify-center gap-3"
            style={{ animationDelay: '210ms' }}
          >
            <button
              type="button"
              onClick={() => setView('editor')}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#0b57d0] px-7 py-3 text-sm font-medium text-white transition-colors hover:bg-[#0842a0]"
            >
              Start Building
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleLoadStarter}
              className="home-theme-transition inline-flex cursor-pointer items-center rounded-full border border-[var(--home-card-border)] bg-[var(--home-btn-sec-bg)] px-7 py-3 text-sm font-medium text-[var(--home-ink)] hover:bg-[var(--home-btn-sec-hover)]"
            >
              Load Starter Template
            </button>
          </div>
        </section>

        {/* Feature Bento Grid */}
        <section ref={bentoRef} className="mt-20">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {FEATURES.map(({ title, description, Illustration }, index) => (
              <article
                key={title}
                className={`group reveal-up home-theme-transition flex flex-col rounded-3xl border border-[var(--home-card-border)] bg-[var(--home-card)] p-6 hover:border-[var(--home-card-border-hover)] ${
                  bentoInView ? 'is-visible' : ''
                }`}
                style={{ transitionDelay: `${index * 100}ms` }}
              >
                <div className="scroll-parallax-frame mb-6 overflow-hidden rounded-2xl">
                  <Illustration />
                </div>
                <div className="scroll-reveal-copy">
                  <h2 className="text-lg font-semibold tracking-tight text-[var(--home-ink)]">
                    {title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--home-muted)]">
                    {description}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="home-theme-transition mt-auto w-full border-t border-[var(--home-nav-border)] bg-[var(--home-footer-bg)]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-6 py-8 text-sm text-[var(--home-muted)] sm:flex-row">
          <Logo
            size={20}
            showWordmark
            className="[&>span]:text-[var(--home-ink)]"
          />
          <p>Lightweight, local-first visual website builder.</p>
        </div>
      </footer>
    </div>
  );
}
