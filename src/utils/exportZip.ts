import JSZip from 'jszip';
import { compileSiteAssets } from '../engine/compileSite';
import type { SiteProject } from '../types/builder';

export function slugifyProjectName(name: string): string {
  const slug = String(name)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return slug || 'folio-site';
}

export async function exportProjectToZip(project: SiteProject): Promise<void> {
  const assets = compileSiteAssets(project);
  const zip = new JSZip();

  zip.file('index.html', assets.html);
  zip.file('styles.css', assets.css);
  zip.file('motion.js', assets.js);

  if (assets.faviconFile) {
    zip.file(assets.faviconFile.filename, assets.faviconFile.base64, {
      base64: true,
    });
  }

  for (const asset of assets.assetFiles) {
    zip.file(asset.filename, asset.base64, { base64: true });
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const filename = `${slugifyProjectName(project.name)}.zip`;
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
