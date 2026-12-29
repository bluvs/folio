import type { SiteProject, ThemePreset } from '../types/builder';

export interface StoredProject extends SiteProject {
  createdAt: number;
}

export interface ProjectSummary {
  id: string;
  name: string;
  updatedAt: number;
  sectionCount: number;
  bgColor: string;
  accentColor: string;
  theme: ThemePreset;
}

const DB_NAME = 'folio_db';
const DB_VERSION = 1;
const STORE_NAME = 'projects';
const LEGACY_STORAGE_KEY = 'folio_builder_project_v1';

export function generateProjectId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `folio-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB is not available in this browser.'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('Failed to open IndexedDB.'));
  });
}

function toSummary(project: StoredProject): ProjectSummary {
  return {
    id: project.id,
    name: project.name,
    updatedAt: project.updatedAt,
    sectionCount: Array.isArray(project.sections) ? project.sections.length : 0,
    bgColor: project.tokens?.bgColor ?? '#ffffff',
    accentColor: project.tokens?.accentColor ?? '#0b57d0',
    theme: project.tokens?.theme ?? 'clean-light',
  };
}

export async function listProjectSummaries(): Promise<ProjectSummary[]> {
  const db = await openDb();
  try {
    return await new Promise<ProjectSummary[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const summaries: ProjectSummary[] = [];
      const cursorReq = store.openCursor();

      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (cursor) {
          const val = cursor.value as StoredProject | undefined;
          if (val && typeof val.id === 'string') {
            summaries.push(toSummary(val));
          }
          cursor.continue();
        } else {
          summaries.sort((a, b) => b.updatedAt - a.updatedAt);
          resolve(summaries);
        }
      };

      cursorReq.onerror = () =>
        reject(cursorReq.error ?? new Error('Failed to list projects.'));
    });
  } finally {
    db.close();
  }
}

export async function getProjectById(id: string): Promise<StoredProject | null> {
  const db = await openDb();
  try {
    return await new Promise<StoredProject | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(id);

      req.onsuccess = () => {
        resolve((req.result as StoredProject | undefined) ?? null);
      };
      req.onerror = () =>
        reject(req.error ?? new Error('Failed to load project.'));
    });
  } finally {
    db.close();
  }
}

export async function saveProjectToDb(project: StoredProject): Promise<void> {
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(project);

      req.onsuccess = () => resolve();
      req.onerror = () =>
        reject(req.error ?? new Error('Failed to save project.'));
    });
  } finally {
    db.close();
  }
}

export async function deleteProjectFromDb(id: string): Promise<void> {
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(id);

      req.onsuccess = () => resolve();
      req.onerror = () =>
        reject(req.error ?? new Error('Failed to delete project.'));
    });
  } finally {
    db.close();
  }
}

export async function migrateLegacyLocalStorage(
  isValid: (candidate: unknown) => candidate is SiteProject,
  normalize: (raw: SiteProject) => SiteProject,
): Promise<StoredProject | null> {
  if (typeof window === 'undefined') return null;

  const existing = await listProjectSummaries();
  if (existing.length > 0) return null;

  try {
    const raw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isValid(parsed)) return null;

    const normalized = normalize(parsed);
    const now = Date.now();
    const migrated: StoredProject = {
      ...normalized,
      id: generateProjectId(),
      createdAt: now,
      updatedAt: normalized.updatedAt || now,
    };
    await saveProjectToDb(migrated);
    return migrated;
  } catch {
    return null;
  }
}
