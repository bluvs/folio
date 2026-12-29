import { create } from 'zustand';
import {
  DEFAULT_SECTION_STYLE,
  DEFAULT_SITE_META,
  createSectionId,
  createSectionTemplate,
  createStarterProject,
} from '../data/defaultProject';
import {
  deleteProjectFromDb,
  generateProjectId,
  getProjectById,
  listProjectSummaries,
  migrateLegacyLocalStorage,
  saveProjectToDb,
  type ProjectSummary,
  type StoredProject,
} from '../utils/projectDb';
import type {
  AnimationConfig,
  BentoGridContent,
  CtaContent,
  DesignTokens,
  FooterContent,
  HeroContent,
  MarqueeContent,
  NavbarContent,
  PricingContent,
  SectionData,
  SectionStyle,
  SiteMeta,
  SiteProject,
  StickyShowcaseContent,
} from '../types/builder';

export type AppView = 'home' | 'projects' | 'editor';
export type SaveStatus = 'saved' | 'saving' | 'error';

const MAX_HISTORY = 30;
const PERSIST_DEBOUNCE_MS = 400;

let persistTimer: ReturnType<typeof setTimeout> | null = null;

export function clearPendingPersist(): void {
  if (persistTimer !== null) {
    clearTimeout(persistTimer);
    persistTimer = null;
  }
}

function toStoredProject(project: SiteProject, createdAt?: number): StoredProject {
  const existingCreated = (project as Partial<StoredProject>).createdAt;
  return {
    ...project,
    createdAt: createdAt ?? existingCreated ?? project.updatedAt ?? Date.now(),
  };
}

export function isValidProject(candidate: unknown): candidate is SiteProject {
  if (!candidate || typeof candidate !== 'object') return false;
  const obj = candidate as Partial<SiteProject>;
  return (
    typeof obj.id === 'string' &&
    typeof obj.name === 'string' &&
    typeof obj.updatedAt === 'number' &&
    !!obj.tokens &&
    typeof obj.tokens === 'object' &&
    Array.isArray(obj.sections)
  );
}

export function migrateProject(raw: SiteProject): SiteProject {
  const defaults = createStarterProject().tokens;
  const meta: SiteMeta = {
    ...DEFAULT_SITE_META,
    ...(raw.meta ?? {}),
    title: raw.meta?.title || raw.name || DEFAULT_SITE_META.title,
  };
  const rawTheme = (raw.tokens as { theme?: string } | undefined)?.theme;
  const legacySurface =
    rawTheme === 'liquid-glass'
      ? 'liquid-glass'
      : rawTheme === 'liquid-dark'
        ? 'smoked-glass'
        : undefined;
  const normalizedTheme: DesignTokens['theme'] =
    rawTheme === 'liquid-glass' || rawTheme === 'liquid-dark'
      ? 'midnight'
      : raw.tokens?.theme ?? defaults.theme;

  const tokens: DesignTokens = {
    ...defaults,
    ...(raw.tokens ?? {}),
    theme: normalizedTheme,
    surfaceStyle: legacySurface ?? raw.tokens?.surfaceStyle ?? defaults.surfaceStyle,
    bgPattern: raw.tokens?.bgPattern ?? defaults.bgPattern,
    buttonStyle: raw.tokens?.buttonStyle ?? 'accent',
  };

  const sections: SectionData[] = raw.sections.map((section) => {
    const style: SectionStyle = {
      ...DEFAULT_SECTION_STYLE,
      ...(section.style ?? {}),
    };
    const animation: AnimationConfig = {
      type: section.animation?.type ?? 'none',
      durationMs:
        typeof section.animation?.durationMs === 'number'
          ? section.animation.durationMs
          : 650,
      delayMs:
        typeof section.animation?.delayMs === 'number'
          ? section.animation.delayMs
          : 0,
      easing: section.animation?.easing ?? 'ease-out',
      triggerOnce:
        typeof section.animation?.triggerOnce === 'boolean'
          ? section.animation.triggerOnce
          : true,
    };
    if (section.type === 'hero') {
      const legacyContent = section.content as HeroContent & {
        alignment?: 'left' | 'center';
      };
      return {
        ...section,
        style,
        animation,
        content: {
          ...legacyContent,
          layout: legacyContent.layout ?? 'centered',
        },
      };
    }
    return { ...section, style, animation } as SectionData;
  });

  return { ...raw, meta, tokens, sections };
}

function loadInitialProject(): SiteProject {
  return createStarterProject();
}

function readInitialView(): AppView {
  if (typeof window === 'undefined') return 'home';
  if (window.location.hash === '#editor') return 'editor';
  if (window.location.hash === '#projects') return 'projects';
  return 'home';
}

function cloneProject(project: SiteProject): SiteProject {
  return structuredClone(project);
}

function pushHistory(history: SiteProject[], current: SiteProject): SiteProject[] {
  const next = [...history, cloneProject(current)];
  if (next.length > MAX_HISTORY) {
    return next.slice(next.length - MAX_HISTORY);
  }
  return next;
}

type SectionContentPatch =
  | Partial<NavbarContent>
  | Partial<HeroContent>
  | Partial<MarqueeContent>
  | Partial<BentoGridContent>
  | Partial<StickyShowcaseContent>
  | Partial<PricingContent>
  | Partial<CtaContent>
  | Partial<FooterContent>;

export interface BuilderState {
  view: AppView;
  project: SiteProject;
  activeProjectId: string | null;
  projectSummaries: ProjectSummary[];
  saveStatus: SaveStatus;
  dbReady: boolean;
  selectedSectionId: string | null;
  history: SiteProject[];
  future: SiteProject[];

  setView: (view: AppView) => void;
  hydrateFromDb: () => Promise<void>;
  refreshSummaries: () => Promise<void>;
  openProject: (id: string) => Promise<void>;
  createNewProject: (name?: string) => Promise<void>;
  duplicateProject: (id: string) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  selectSection: (id: string | null) => void;
  updateProjectName: (name: string) => void;
  updateMeta: (patch: Partial<SiteMeta>) => void;
  updateTokens: (patch: Partial<DesignTokens>) => void;
  addSection: (type: SectionData['type']) => void;
  duplicateSection: (id: string) => void;
  removeSection: (id: string) => void;
  toggleSectionVisibility: (id: string) => void;
  reorderSections: (fromIndex: number, toIndex: number) => void;
  updateSectionContent: (id: string, patch: SectionContentPatch) => void;
  updateSectionStyle: (id: string, patch: Partial<SectionStyle>) => void;
  updateSectionAnimation: (id: string, patch: Partial<AnimationConfig>) => void;
  undo: () => void;
  redo: () => void;
  loadProject: (project: SiteProject) => void;
  resetProject: () => void;
}

const initialProject = loadInitialProject();

export const useBuilderStore = create<BuilderState>((set, get) => {
  const scheduleDbPersist = (project: SiteProject) => {
    if (typeof window === 'undefined') return;
    clearPendingPersist();
    set({ saveStatus: 'saving' });
    persistTimer = setTimeout(() => {
      persistTimer = null;
      const stored = toStoredProject(project);
      saveProjectToDb(stored)
        .then(async () => {
          const summaries = await listProjectSummaries().catch(() => null);
          set((s) => ({
            saveStatus: 'saved',
            projectSummaries: summaries ?? s.projectSummaries,
          }));
        })
        .catch(() => {
          set({ saveStatus: 'error' });
        });
    }, PERSIST_DEBOUNCE_MS);
  };

  const commit = (
    updater: (project: SiteProject) => SiteProject,
    nextSelectedId?: (project: SiteProject, currentSelected: string | null) => string | null,
  ) => {
    let nextProject: SiteProject | null = null;
    set((state) => {
      const updated = updater(state.project);
      if (updated === state.project) return state;

      const withTimestamp: SiteProject = {
        ...updated,
        updatedAt: Date.now(),
      };
      nextProject = withTimestamp;

      return {
        project: withTimestamp,
        history: pushHistory(state.history, state.project),
        future: [],
        saveStatus: 'saving',
        selectedSectionId: nextSelectedId
          ? nextSelectedId(withTimestamp, state.selectedSectionId)
          : state.selectedSectionId,
      };
    });

    if (nextProject) {
      scheduleDbPersist(nextProject);
    }
  };

  return {
    view: readInitialView(),
    project: initialProject,
    activeProjectId: initialProject.id,
    projectSummaries: [],
    saveStatus: 'saved',
    dbReady: false,
    selectedSectionId: initialProject.sections[0]?.id ?? null,
    history: [],
    future: [],

    setView: (view) => {
      set({ view });
      if (typeof window !== 'undefined') {
        const targetHash =
          view === 'editor'
            ? '#editor'
            : view === 'projects'
              ? '#projects'
              : '#home';
        if (window.location.hash !== targetHash) {
          window.location.hash = targetHash;
        }
      }
    },

    refreshSummaries: async () => {
      try {
        const summaries = await listProjectSummaries();
        set({ projectSummaries: summaries });
      } catch {
        // Leave existing summaries unchanged
      }
    },

    hydrateFromDb: async () => {
      try {
        const migrated = await migrateLegacyLocalStorage(
          isValidProject,
          migrateProject,
        );
        let summaries = await listProjectSummaries();

        if (summaries.length === 0) {
          const starter = toStoredProject({
            ...createStarterProject(),
            id: generateProjectId(),
            updatedAt: Date.now(),
          });
          await saveProjectToDb(starter);
          summaries = await listProjectSummaries();
          set({
            project: starter,
            activeProjectId: starter.id,
            selectedSectionId: starter.sections[0]?.id ?? null,
            projectSummaries: summaries,
            dbReady: true,
            saveStatus: 'saved',
          });
          return;
        }

        const targetId = migrated?.id ?? summaries[0]?.id;
        const active = targetId ? await getProjectById(targetId) : null;
        if (active) {
          const normalized = migrateProject(active);
          set({
            project: normalized,
            activeProjectId: normalized.id,
            selectedSectionId: normalized.sections[0]?.id ?? null,
            projectSummaries: summaries,
            dbReady: true,
            saveStatus: 'saved',
          });
        } else {
          set({ projectSummaries: summaries, dbReady: true });
        }
      } catch {
        set({ dbReady: true });
      }
    },

    openProject: async (id) => {
      clearPendingPersist();
      try {
        const found = await getProjectById(id);
        if (!found) return;
        const normalized = migrateProject(found);
        set({
          project: normalized,
          activeProjectId: normalized.id,
          selectedSectionId: normalized.sections[0]?.id ?? null,
          history: [],
          future: [],
          saveStatus: 'saved',
        });
        get().setView('editor');
      } catch {
        set({ saveStatus: 'error' });
      }
    },

    createNewProject: async (name) => {
      clearPendingPersist();
      const now = Date.now();
      const fresh: StoredProject = {
        ...createStarterProject(),
        id: generateProjectId(),
        name: name?.trim() || 'Untitled Site',
        createdAt: now,
        updatedAt: now,
      };
      try {
        await saveProjectToDb(fresh);
        const summaries = await listProjectSummaries();
        set({
          project: fresh,
          activeProjectId: fresh.id,
          selectedSectionId: fresh.sections[0]?.id ?? null,
          projectSummaries: summaries,
          history: [],
          future: [],
          saveStatus: 'saved',
        });
        get().setView('editor');
      } catch {
        set({ saveStatus: 'error' });
      }
    },

    duplicateProject: async (id) => {
      try {
        const source = await getProjectById(id);
        if (!source) return;
        const now = Date.now();
        const copy: StoredProject = {
          ...structuredClone(source),
          id: generateProjectId(),
          name: `${source.name} (Copy)`,
          createdAt: now,
          updatedAt: now,
        };
        await saveProjectToDb(copy);
        const summaries = await listProjectSummaries();
        set({ projectSummaries: summaries });
      } catch {
        set({ saveStatus: 'error' });
      }
    },

    deleteProject: async (id) => {
      try {
        if (get().activeProjectId === id) {
          clearPendingPersist();
        }
        await deleteProjectFromDb(id);
        const summaries = await listProjectSummaries();

        if (get().activeProjectId === id) {
          const fallbackId = summaries[0]?.id;
          const fallback = fallbackId ? await getProjectById(fallbackId) : null;
          if (fallback) {
            const normalized = migrateProject(fallback);
            set({
              project: normalized,
              activeProjectId: normalized.id,
              selectedSectionId: normalized.sections[0]?.id ?? null,
              projectSummaries: summaries,
              history: [],
              future: [],
              saveStatus: 'saved',
            });
          } else {
            const starter = createStarterProject();
            set({
              project: starter,
              activeProjectId: null,
              selectedSectionId: starter.sections[0]?.id ?? null,
              projectSummaries: summaries,
              history: [],
              future: [],
              saveStatus: 'saved',
            });
          }
        } else {
          set({ projectSummaries: summaries });
        }
      } catch {
        set({ saveStatus: 'error' });
      }
    },

    selectSection: (id) => set({ selectedSectionId: id }),

    updateProjectName: (name) =>
      commit((project) => ({
        ...project,
        name,
      })),

    updateMeta: (patch) =>
      commit((project) => ({
        ...project,
        meta: {
          ...project.meta,
          ...patch,
        },
      })),

    updateTokens: (patch) =>
      commit((project) => ({
        ...project,
        tokens: {
          ...project.tokens,
          ...patch,
        },
      })),

    addSection: (type) => {
      const newSection = createSectionTemplate(type);
      commit(
        (project) => ({
          ...project,
          sections: [...project.sections, newSection],
        }),
        () => newSection.id,
      );
    },

    duplicateSection: (id) => {
      let clonedId: string | null = null;
      commit(
        (project) => {
          const index = project.sections.findIndex((s) => s.id === id);
          if (index === -1) return project;
          const source = project.sections[index];
          if (!source) return project;

          const clone = structuredClone(source);
          clone.id = createSectionId(clone.type);
          clone.label = `${source.label} (Copy)`;
          clonedId = clone.id;

          const nextSections = [...project.sections];
          nextSections.splice(index + 1, 0, clone);
          return {
            ...project,
            sections: nextSections,
          };
        },
        (_nextProject, currentSelected) => clonedId ?? currentSelected,
      );
    },

    removeSection: (id) =>
      commit(
        (project) => {
          const nextSections = project.sections.filter((s) => s.id !== id);
          if (nextSections.length === project.sections.length) return project;
          return {
            ...project,
            sections: nextSections,
          };
        },
        (nextProject, currentSelected) => {
          if (currentSelected !== id) return currentSelected;
          return nextProject.sections[0]?.id ?? null;
        },
      ),

    toggleSectionVisibility: (id) =>
      commit((project) => ({
        ...project,
        sections: project.sections.map((section) =>
          section.id === id ? { ...section, visible: !section.visible } : section,
        ),
      })),

    reorderSections: (fromIndex, toIndex) =>
      commit((project) => {
        if (
          fromIndex === toIndex ||
          fromIndex < 0 ||
          toIndex < 0 ||
          fromIndex >= project.sections.length ||
          toIndex >= project.sections.length
        ) {
          return project;
        }
        const nextSections = [...project.sections];
        const [moved] = nextSections.splice(fromIndex, 1);
        if (!moved) return project;
        nextSections.splice(toIndex, 0, moved);
        return {
          ...project,
          sections: nextSections,
        };
      }),

    updateSectionContent: (id, patch) =>
      commit((project) => ({
        ...project,
        sections: project.sections.map((section): SectionData => {
          if (section.id !== id) return section;
          switch (section.type) {
            case 'navbar':
              return {
                ...section,
                content: { ...section.content, ...(patch as Partial<NavbarContent>) },
              };
            case 'hero':
              return {
                ...section,
                content: { ...section.content, ...(patch as Partial<HeroContent>) },
              };
            case 'marquee':
              return {
                ...section,
                content: { ...section.content, ...(patch as Partial<MarqueeContent>) },
              };
            case 'bento-grid':
              return {
                ...section,
                content: {
                  ...section.content,
                  ...(patch as Partial<BentoGridContent>),
                },
              };
            case 'sticky-showcase':
              return {
                ...section,
                content: {
                  ...section.content,
                  ...(patch as Partial<StickyShowcaseContent>),
                },
              };
            case 'pricing':
              return {
                ...section,
                content: { ...section.content, ...(patch as Partial<PricingContent>) },
              };
            case 'cta':
              return {
                ...section,
                content: { ...section.content, ...(patch as Partial<CtaContent>) },
              };
            case 'footer':
              return {
                ...section,
                content: { ...section.content, ...(patch as Partial<FooterContent>) },
              };
          }
        }),
      })),

    updateSectionStyle: (id, patch) =>
      commit((project) => ({
        ...project,
        sections: project.sections.map((section) =>
          section.id === id
            ? {
                ...section,
                style: {
                  ...section.style,
                  ...patch,
                },
              }
            : section,
        ),
      })),

    updateSectionAnimation: (id, patch) =>
      commit((project) => ({
        ...project,
        sections: project.sections.map((section) =>
          section.id === id
            ? {
                ...section,
                animation: {
                  ...section.animation,
                  ...patch,
                },
              }
            : section,
        ),
      })),

    undo: () =>
      set((state) => {
        if (state.history.length === 0) return state;
        const previous = state.history[state.history.length - 1];
        if (!previous) return state;
        const nextHistory = state.history.slice(0, -1);
        const nextFuture = [cloneProject(state.project), ...state.future].slice(
          0,
          MAX_HISTORY,
        );
        scheduleDbPersist(previous);

        const stillExists = previous.sections.some(
          (s) => s.id === state.selectedSectionId,
        );
        return {
          project: previous,
          history: nextHistory,
          future: nextFuture,
          selectedSectionId: stillExists
            ? state.selectedSectionId
            : previous.sections[0]?.id ?? null,
        };
      }),

    redo: () =>
      set((state) => {
        if (state.future.length === 0) return state;
        const next = state.future[0];
        if (!next) return state;
        const nextFuture = state.future.slice(1);
        const nextHistory = pushHistory(state.history, state.project);
        scheduleDbPersist(next);

        const stillExists = next.sections.some(
          (s) => s.id === state.selectedSectionId,
        );
        return {
          project: next,
          history: nextHistory,
          future: nextFuture,
          selectedSectionId: stillExists
            ? state.selectedSectionId
            : next.sections[0]?.id ?? null,
        };
      }),

    loadProject: (incoming) => {
      clearPendingPersist();
      const now = Date.now();
      const normalized: StoredProject = {
        ...migrateProject(cloneProject(incoming)),
        id: generateProjectId(),
        createdAt: now,
        updatedAt: now,
      };
      set({
        project: normalized,
        activeProjectId: normalized.id,
        selectedSectionId: normalized.sections[0]?.id ?? null,
        history: [],
        future: [],
        saveStatus: 'saving',
      });
      saveProjectToDb(normalized)
        .then(async () => {
          const summaries = await listProjectSummaries().catch(() => null);
          set((s) => ({
            saveStatus: 'saved',
            projectSummaries: summaries ?? s.projectSummaries,
          }));
        })
        .catch(() => {
          set({ saveStatus: 'error' });
        });
    },

    resetProject: () => {
      const fresh = createStarterProject();
      set((state) => {
        const updated: SiteProject = {
          ...fresh,
          id: state.project.id,
          updatedAt: Date.now(),
        };
        scheduleDbPersist(updated);
        return {
          project: updated,
          selectedSectionId: updated.sections[0]?.id ?? null,
          history: pushHistory(state.history, state.project),
          future: [],
        };
      });
    },
  };
});
