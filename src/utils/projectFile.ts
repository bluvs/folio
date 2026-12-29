import { isValidProject, migrateProject } from '../store/useBuilderStore';
import type { SiteProject } from '../types/builder';
import { slugifyProjectName } from './exportZip';

const MAX_PROJECT_FILE_BYTES = 1024 * 1024; // 1MB
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function downloadProjectJson(project: SiteProject): void {
  const json = JSON.stringify(project, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const filename = `${slugifyProjectName(project.name)}.folio.json`;
  const url = URL.createObjectURL(blob);

  try {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function parseProjectJsonFile(file: File): Promise<SiteProject> {
  const lowerName = file.name.toLowerCase();
  const isJsonExt = lowerName.endsWith('.json') || lowerName.endsWith('.folio.json');
  if (!isJsonExt && file.type !== 'application/json') {
    throw new Error('Please select a valid .folio.json or .json project file.');
  }

  if (file.size > MAX_PROJECT_FILE_BYTES) {
    throw new Error('Project file exceeds the 1MB size limit.');
  }

  const rawText = await file.text();
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText, (key, value: unknown) => {
      if (FORBIDDEN_KEYS.has(key)) {
        return undefined;
      }
      return value;
    });
  } catch {
    throw new Error('File contains invalid JSON and could not be imported.');
  }

  if (!isValidProject(parsed)) {
    throw new Error('Invalid Folio project structure (missing tokens or sections).');
  }

  return migrateProject(parsed);
}
