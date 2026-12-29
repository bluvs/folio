import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, ComponentType } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Copy,
  CreditCard,
  Download,
  Eye,
  EyeOff,
  FolderOpen,
  GripVertical,
  Layers,
  LayoutGrid,
  Megaphone,
  Monitor,
  Moon,
  MoveHorizontal,
  PanelBottom,
  PanelTop,
  Plus,
  Redo2,
  Save,
  Smartphone,
  Sparkles,
  Sun,
  Tablet,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { SECTION_CATALOG } from '../data/defaultProject';
import type { AppTheme } from '../hooks/useAppTheme';
import { useBuilderStore } from '../store/useBuilderStore';
import type { SectionType } from '../types/builder';
import { exportProjectToZip } from '../utils/exportZip';
import { downloadProjectJson, parseProjectJsonFile } from '../utils/projectFile';
import { InspectorPanel } from './InspectorPanel';
import { Logo } from './Logo';
import {
  PreviewCanvas,
  type CanvasMode,
  type ReplayRequest,
  type ViewportMode,
} from './PreviewCanvas';

const SECTION_ICONS: Record<SectionType, ComponentType<{ className?: string }>> = {
  navbar: PanelTop,
  hero: Sparkles,
  marquee: MoveHorizontal,
  'bento-grid': LayoutGrid,
  'sticky-showcase': Layers,
  pricing: CreditCard,
  cta: Megaphone,
  footer: PanelBottom,
};

interface BuilderLayoutProps {
  theme: AppTheme;
  toggleTheme: () => void;
}

export function BuilderLayout({ theme, toggleTheme }: BuilderLayoutProps) {
  const [viewport, setViewport] = useState<ViewportMode>('desktop');
  const [canvasMode, setCanvasMode] = useState<CanvasMode>('preview');
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [replayRequest, setReplayRequest] = useState<ReplayRequest | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropTarget, setDropTarget] = useState<{
    index: number;
    edge: 'top' | 'bottom';
  } | null>(null);
  const [exportState, setExportState] = useState<'idle' | 'exporting' | 'exported'>(
    'idle',
  );
  const [toastError, setToastError] = useState<string | null>(null);
  const addMenuRef = useRef<HTMLDivElement | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const exportTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const project = useBuilderStore((s) => s.project);
  const saveStatus = useBuilderStore((s) => s.saveStatus);
  const selectedSectionId = useBuilderStore((s) => s.selectedSectionId);
  const historyLen = useBuilderStore((s) => s.history.length);
  const futureLen = useBuilderStore((s) => s.future.length);

  const setView = useBuilderStore((s) => s.setView);
  const selectSection = useBuilderStore((s) => s.selectSection);
  const updateProjectName = useBuilderStore((s) => s.updateProjectName);
  const addSection = useBuilderStore((s) => s.addSection);
  const duplicateSection = useBuilderStore((s) => s.duplicateSection);
  const removeSection = useBuilderStore((s) => s.removeSection);
  const toggleSectionVisibility = useBuilderStore((s) => s.toggleSectionVisibility);
  const reorderSections = useBuilderStore((s) => s.reorderSections);
  const loadProject = useBuilderStore((s) => s.loadProject);
  const undo = useBuilderStore((s) => s.undo);
  const redo = useBuilderStore((s) => s.redo);

  useEffect(() => {
    return () => {
      if (exportTimerRef.current !== null) {
        window.clearTimeout(exportTimerRef.current);
      }
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showError = (message: string) => {
    setToastError(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = null;
      setToastError(null);
    }, 4000);
  };

  const handleExportZip = async () => {
    if (exportState === 'exporting') return;
    setExportState('exporting');
    try {
      await exportProjectToZip(project);
      setExportState('exported');
      if (exportTimerRef.current !== null) {
        window.clearTimeout(exportTimerRef.current);
      }
      exportTimerRef.current = window.setTimeout(() => {
        exportTimerRef.current = null;
        setExportState('idle');
      }, 1500);
    } catch {
      setExportState('idle');
      showError('Failed to export ZIP archive.');
    }
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const imported = await parseProjectJsonFile(file);
      loadProject(imported);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Could not import project file.';
      showError(message);
    }
  };

  useEffect(() => {
    if (!showAddMenu) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (addMenuRef.current && !addMenuRef.current.contains(event.target as Node)) {
        setShowAddMenu(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowAddMenu(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [showAddMenu]);

  const handleAddSection = (type: SectionType) => {
    addSection(type);
    setShowAddMenu(false);
  };

  const handleReplayAnimation = (sectionId: string) => {
    setReplayRequest({ sectionId, nonce: Date.now() });
  };

  return (
    <div className="builder-shell flex h-screen flex-col overflow-hidden bg-white text-[#1f1f1f]">
      {/* Top Toolbar (56px) */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-[#e3e3e3] bg-white px-3 sm:px-4">
        {/* Left: Back + Logo + Project name */}
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <button
            type="button"
            onClick={() => setView('projects')}
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#444746] transition-colors hover:bg-[#f0f4f9] hover:text-[#1f1f1f]"
            title="Back to Projects"
            aria-label="Back to Projects"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <Logo size={24} className="hidden shrink-0 sm:block" />
          <input
            type="text"
            value={project.name}
            onChange={(e) => updateProjectName(e.target.value)}
            aria-label="Project name"
            className="min-w-[180px] max-w-[320px] flex-1 rounded-lg border border-transparent bg-transparent px-2 py-1 text-sm font-medium text-[#1f1f1f] transition-colors hover:border-[#e3e3e3] hover:bg-[#f8f9fa] focus:border-[#0b57d0] focus:bg-white focus:outline-none"
          />
          <span
            className={`hidden shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium lg:inline-flex ${
              saveStatus === 'error'
                ? 'bg-red-50 text-red-600'
                : 'bg-[#f0f4f9] text-[#444746]'
            }`}
          >
            {saveStatus === 'saving'
              ? 'Saving...'
              : saveStatus === 'error'
                ? 'Save failed'
                : 'Saved'}
          </span>
        </div>

        {/* Center: Viewport Switcher (hidden while in Code view) */}
        <div
          className={`hidden items-center gap-1 rounded-full bg-[#f0f4f9] p-1 md:flex transition-opacity ${
            canvasMode === 'code' ? 'pointer-events-none opacity-40' : ''
          }`}
          role="group"
          aria-label="Preview viewport"
          aria-hidden={canvasMode === 'code'}
        >
          {(
            [
              { id: 'desktop', icon: Monitor, label: 'Desktop' },
              { id: 'tablet', icon: Tablet, label: 'Tablet' },
              { id: 'mobile', icon: Smartphone, label: 'Mobile' },
            ] as const
          ).map(({ id, icon: Icon, label }) => {
            const active = viewport === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setViewport(id)}
                title={label}
                aria-label={`${label} viewport`}
                aria-pressed={active}
                className={`inline-flex h-7 w-9 cursor-pointer items-center justify-center rounded-full transition-colors ${
                  active
                    ? 'bg-white text-[#0b57d0] shadow-xs'
                    : 'text-[#444746] hover:text-[#1f1f1f]'
                }`}
              >
                <Icon className="h-4 w-4" />
              </button>
            );
          })}
        </div>

        {/* Right: Undo / Redo / Save / Import / Export */}
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={undo}
            disabled={historyLen === 0}
            title="Undo"
            aria-label="Undo"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#444746] transition-colors hover:bg-[#f0f4f9] hover:text-[#1f1f1f] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={futureLen === 0}
            title="Redo"
            aria-label="Redo"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#444746] transition-colors hover:bg-[#f0f4f9] hover:text-[#1f1f1f] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent"
          >
            <Redo2 className="h-4 w-4" />
          </button>
          <div className="mx-1 hidden h-5 w-px bg-[#e3e3e3] sm:block" />
          <button
            type="button"
            onClick={() => downloadProjectJson(project)}
            title="Save project (.folio.json)"
            aria-label="Save project (.folio.json)"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#444746] transition-colors hover:bg-[#f0f4f9] hover:text-[#1f1f1f]"
          >
            <Save className="h-4 w-4" />
          </button>
          <input
            ref={importInputRef}
            type="file"
            accept=".json,.folio.json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            title="Import project (.folio.json)"
            aria-label="Import project (.folio.json)"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#444746] transition-colors hover:bg-[#f0f4f9] hover:text-[#1f1f1f]"
          >
            <FolderOpen className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            aria-label="Toggle color theme"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#444746] transition-colors hover:bg-[#f0f4f9] hover:text-[#1f1f1f]"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
          <div className="mx-1 hidden h-5 w-px bg-[#e3e3e3] sm:block" />
          <button
            type="button"
            onClick={handleExportZip}
            disabled={exportState === 'exporting'}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition-colors disabled:cursor-wait ${
              exportState === 'exported'
                ? 'bg-emerald-600 text-white'
                : 'bg-[#0b57d0] text-white hover:bg-[#0842a0]'
            }`}
          >
            {exportState === 'exported' ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            {exportState === 'exporting'
              ? 'Exporting...'
              : exportState === 'exported'
                ? 'Exported'
                : 'Export ZIP'}
          </button>
        </div>
      </header>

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

      {/* 3-Pane Workspace */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left Sidebar: Sections (272px) */}
        <aside className="flex w-[272px] shrink-0 flex-col border-r border-[#e3e3e3] bg-[#f8f9fa]">
          <div className="flex items-center justify-between border-b border-[#e3e3e3] px-4 py-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#444746]">
              Sections
            </h2>
            <span className="rounded-full bg-[#e3e3e3]/70 px-2 py-0.5 text-[11px] font-medium text-[#444746]">
              {project.sections.length}
            </span>
          </div>

          <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
            {project.sections.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#e3e3e3] bg-white p-4 text-center text-xs text-[#444746]">
                No sections yet. Add one below to start building.
              </div>
            ) : (
              project.sections.map((section, index) => {
                const isSelected = section.id === selectedSectionId;
                const isDragging = dragIndex === index;
                const showTopLine =
                  dropTarget?.index === index &&
                  dropTarget.edge === 'top' &&
                  dragIndex !== index;
                const showBottomLine =
                  dropTarget?.index === index &&
                  dropTarget.edge === 'bottom' &&
                  dragIndex !== index;

                return (
                  <div
                    key={section.id}
                    draggable
                    onDragStart={(e) => {
                      setDragIndex(index);
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/plain', String(index));
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      if (dragIndex === null || dragIndex === index) {
                        setDropTarget(null);
                        return;
                      }
                      const rect = e.currentTarget.getBoundingClientRect();
                      const midpoint = rect.top + rect.height / 2;
                      const edge: 'top' | 'bottom' =
                        e.clientY < midpoint ? 'top' : 'bottom';
                      if (
                        dropTarget?.index !== index ||
                        dropTarget?.edge !== edge
                      ) {
                        setDropTarget({ index, edge });
                      }
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const from = dragIndex;
                      const target = dropTarget;
                      setDragIndex(null);
                      setDropTarget(null);
                      if (from === null || !target) return;
                      let to =
                        target.edge === 'bottom'
                          ? target.index + 1
                          : target.index;
                      if (from < to) to -= 1;
                      if (from !== to) {
                        reorderSections(from, to);
                      }
                    }}
                    onDragEnd={() => {
                      setDragIndex(null);
                      setDropTarget(null);
                    }}
                    onClick={() => selectSection(section.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.altKey && e.key === 'ArrowUp' && index > 0) {
                        e.preventDefault();
                        reorderSections(index, index - 1);
                      } else if (
                        e.altKey &&
                        e.key === 'ArrowDown' &&
                        index < project.sections.length - 1
                      ) {
                        e.preventDefault();
                        reorderSections(index, index + 1);
                      } else if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        selectSection(section.id);
                      }
                    }}
                    className={`group relative cursor-pointer rounded-2xl border px-3 py-2.5 transition-colors ${
                      isDragging ? 'opacity-45' : ''
                    } ${
                      isSelected
                        ? 'border-[#0b57d0]/35 bg-[#d3e3fd]/60 text-[#0842a0]'
                        : 'border-transparent bg-white text-[#1f1f1f] hover:border-[#e3e3e3]'
                    }`}
                  >
                    {showTopLine && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-[5px] left-2 right-2 h-[2px] rounded-full bg-[#1a73e8] drop-indicator-line"
                      />
                    )}
                    {showBottomLine && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-[5px] left-2 right-2 h-[2px] rounded-full bg-[#1a73e8] drop-indicator-line"
                      />
                    )}
                    <div className="flex items-start justify-between gap-2">
                      <span
                        aria-hidden="true"
                        className="mt-0.5 shrink-0 cursor-grab text-[#444746]/60 active:cursor-grabbing"
                      >
                        <GripVertical className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-sm font-medium leading-snug ${
                            section.visible ? '' : 'line-through opacity-50'
                          }`}
                        >
                          {section.label}
                        </p>
                        <div className="mt-1 flex items-center gap-1.5">
                          <span className="rounded-full bg-[#f0f4f9] px-2 py-0.5 font-mono text-[10px] font-medium text-[#444746]">
                            {section.type}
                          </span>
                          <span className="text-[10px] text-[#444746]">
                            {section.animation.type}
                          </span>
                        </div>
                      </div>
                      {!section.visible && (
                        <EyeOff className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#444746] opacity-60" />
                      )}
                    </div>

                    <div
                      draggable={false}
                      onDragStart={(e) => e.stopPropagation()}
                      className={`mt-2 items-center justify-end gap-0.5 border-t border-[#e3e3e3]/60 pt-1.5 ${
                        isSelected ? 'flex' : 'hidden group-hover:flex'
                      }`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => reorderSections(index, index - 1)}
                        disabled={index === 0}
                        title="Move up"
                        aria-label={`Move ${section.label} up`}
                        className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-[#444746] hover:bg-white/80 disabled:cursor-not-allowed disabled:opacity-25"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => reorderSections(index, index + 1)}
                        disabled={index === project.sections.length - 1}
                        title="Move down"
                        aria-label={`Move ${section.label} down`}
                        className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-[#444746] hover:bg-white/80 disabled:cursor-not-allowed disabled:opacity-25"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => duplicateSection(section.id)}
                        title="Duplicate section"
                        aria-label={`Duplicate ${section.label}`}
                        className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-[#444746] hover:bg-white/80"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleSectionVisibility(section.id)}
                        title={section.visible ? 'Hide section' : 'Show section'}
                        aria-label={
                          section.visible
                            ? `Hide ${section.label}`
                            : `Show ${section.label}`
                        }
                        className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-[#444746] hover:bg-white/80"
                      >
                        {section.visible ? (
                          <Eye className="h-3.5 w-3.5" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeSection(section.id)}
                        title="Delete section"
                        aria-label={`Delete ${section.label}`}
                        className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-[#444746] hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Add Section Popover */}
          <div ref={addMenuRef} className="relative border-t border-[#e3e3e3] p-3">
            {showAddMenu && (
              <div className="absolute bottom-[calc(100%-4px)] left-3 right-3 z-30 max-h-[380px] overflow-y-auto rounded-2xl border border-[#e3e3e3] bg-white p-2 shadow-lg">
                <p className="px-2.5 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-wider text-[#444746]">
                  Insert section
                </p>
                <div className="space-y-0.5">
                  {SECTION_CATALOG.map((item) => {
                    const Icon = SECTION_ICONS[item.type];
                    return (
                      <button
                        key={item.type}
                        type="button"
                        onClick={() => handleAddSection(item.type)}
                        className="flex w-full cursor-pointer items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-[#f0f4f9]"
                      >
                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#f0f4f9] text-[#0b57d0]">
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium text-[#1f1f1f]">
                            {item.label}
                          </span>
                          <span className="block truncate text-[11px] text-[#444746]">
                            {item.description}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={() => setShowAddMenu((prev) => !prev)}
              aria-expanded={showAddMenu}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0b57d0] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#0842a0]"
            >
              <Plus className="h-4 w-4" />
              Add Section
            </button>
          </div>
        </aside>

        {/* Center Canvas: Sandboxed Live Iframe / Code View */}
        <PreviewCanvas
          viewport={viewport}
          canvasMode={canvasMode}
          onCanvasModeChange={setCanvasMode}
          replayRequest={replayRequest}
        />

        {/* Right Inspector: Live Content, Style & Design Tokens */}
        <InspectorPanel onReplayAnimation={handleReplayAnimation} />
      </div>
    </div>
  );
}
