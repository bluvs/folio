import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import {
  Copy,
  FolderOpen,
  Moon,
  Plus,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import type { AppTheme } from '../hooks/useAppTheme';
import { useBuilderStore } from '../store/useBuilderStore';
import { parseProjectJsonFile } from '../utils/projectFile';
import { Logo } from './Logo';

interface ProjectsDashboardProps {
  theme: AppTheme;
  toggleTheme: () => void;
}

function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return new Date(timestamp).toLocaleDateString();
}

export function ProjectsDashboard({ theme, toggleTheme }: ProjectsDashboardProps) {
  const summaries = useBuilderStore((s) => s.projectSummaries);
  const setView = useBuilderStore((s) => s.setView);
  const openProject = useBuilderStore((s) => s.openProject);
  const createNewProject = useBuilderStore((s) => s.createNewProject);
  const duplicateProject = useBuilderStore((s) => s.duplicateProject);
  const deleteProject = useBuilderStore((s) => s.deleteProject);
  const loadProject = useBuilderStore((s) => s.loadProject);
  const refreshSummaries = useBuilderStore((s) => s.refreshSummaries);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [toastError, setToastError] = useState<string | null>(null);
  const importRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    void refreshSummaries();
  }, [refreshSummaries]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showError = (msg: string) => {
    setToastError(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = null;
      setToastError(null);
    }, 4000);
  };

  const handleImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const imported = await parseProjectJsonFile(file);
      loadProject(imported);
      setView('editor');
    } catch (err) {
      showError(
        err instanceof Error ? err.message : 'Failed to import project file.',
      );
    }
  };

  return (
    <div className="builder-shell flex min-h-dvh flex-col bg-[var(--app-bg)] text-[var(--app-ink)]">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-[var(--app-border)] bg-[var(--app-chrome)]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-6">
          <button
            type="button"
            onClick={() => setView('home')}
            className="cursor-pointer"
            aria-label="Back to Folio Home"
          >
            <Logo size={28} showWordmark />
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--app-border)] bg-[var(--app-subtle)] text-[var(--app-ink)] transition-colors hover:bg-[#f0f4f9]"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            <input
              ref={importRef}
              type="file"
              accept=".json,.folio.json"
              onChange={handleImport}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => importRef.current?.click()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--app-border)] bg-[var(--app-card)] px-4 py-2 text-xs font-medium text-[var(--app-ink)] transition-colors hover:bg-[#f0f4f9]"
            >
              <FolderOpen className="h-3.5 w-3.5" />
              Import .folio.json
            </button>

            <button
              type="button"
              onClick={() => void createNewProject('Untitled Site')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#0b57d0] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0842a0]"
            >
              <Plus className="h-3.5 w-3.5" />
              New Project
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-12">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--app-ink)]">
            Projects
          </h1>
          <p className="mt-1 text-sm text-[var(--app-muted)]">
            Stored locally in your browser with automatic background saving.
          </p>
        </div>

        {summaries.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[var(--app-border)] bg-[var(--app-card)] px-6 py-16 text-center">
            <p className="text-sm font-medium text-[var(--app-ink)]">
              No projects yet
            </p>
            <p className="mt-1 text-xs text-[var(--app-muted)]">
              Create a new site or import a saved .folio.json file to begin.
            </p>
            <button
              type="button"
              onClick={() => void createNewProject('My First Site')}
              className="mt-5 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#0b57d0] px-5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0842a0]"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Project
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {summaries.map((item) => {
              const isConfirming = confirmDeleteId === item.id;
              return (
                <article
                  key={item.id}
                  onClick={() => void openProject(item.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      void openProject(item.id);
                    }
                  }}
                  className="group flex cursor-pointer flex-col overflow-hidden rounded-3xl border border-[#e3e3e3] bg-white transition-colors hover:border-[#0b57d0]/50"
                >
                  {/* Mini color palette preview */}
                  <div
                    className="relative flex h-28 items-end p-4"
                    style={{ backgroundColor: item.bgColor }}
                  >
                    <div
                      className="h-2.5 w-20 rounded-full shadow-xs"
                      style={{ backgroundColor: item.accentColor }}
                    />
                    <span className="absolute right-3 top-3 rounded-full bg-black/45 px-2.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-xs">
                      {item.theme}
                    </span>
                  </div>

                  {/* Metadata */}
                  <div className="flex flex-1 flex-col justify-between gap-4 border-t border-[#e3e3e3] p-4">
                    <div>
                      <h2 className="truncate text-base font-semibold text-[#1f1f1f]">
                        {item.name}
                      </h2>
                      <p className="mt-1 text-xs text-[#444746]">
                        {item.sectionCount}{' '}
                        {item.sectionCount === 1 ? 'section' : 'sections'} · Updated{' '}
                        {formatRelativeTime(item.updatedAt)}
                      </p>
                    </div>

                    <div
                      className="flex items-center justify-end gap-1.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => void duplicateProject(item.id)}
                        title="Duplicate project"
                        aria-label={`Duplicate ${item.name}`}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#444746] transition-colors hover:bg-[#f0f4f9] hover:text-[#1f1f1f]"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>

                      {isConfirming ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteId(null);
                              void deleteProject(item.id);
                            }}
                            className="cursor-pointer rounded-full bg-red-600 px-3 py-1 text-[11px] font-medium text-white hover:bg-red-700"
                          >
                            Confirm?
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="cursor-pointer rounded-full border border-[#e3e3e3] px-2.5 py-1 text-[11px] font-medium text-[#444746] hover:bg-[#f0f4f9]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item.id)}
                          title="Delete project"
                          aria-label={`Delete ${item.name}`}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#444746] transition-colors hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {toastError && (
        <div
          role="alert"
          className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-medium text-red-700 shadow-sm"
        >
          <span>{toastError}</span>
          <button
            type="button"
            onClick={() => setToastError(null)}
            aria-label="Dismiss error"
            className="cursor-pointer rounded-full p-0.5 hover:bg-red-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
