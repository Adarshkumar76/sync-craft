import JSZip from 'jszip';
import type { ProjectFileRecord } from '@/features/projects';
import { documentRegistry } from './documentRegistry';

function buildZipInstance({
  workspaceId,
  files,
  getLiveContent,
}: {
  workspaceId: string;
  files: Array<Pick<ProjectFileRecord, 'path' | 'content'>>;
  getLiveContent?: (filePath: string) => string | null;
}): JSZip {
  const zip = new JSZip();
  const resolveLive =
    getLiveContent ?? ((filePath: string) => documentRegistry.getLiveContent(workspaceId, filePath));

  for (const file of files) {
    const cleanPath = documentRegistry.normalizePath(file.path);
    if (!cleanPath) continue;
    const live = resolveLive(cleanPath);
    const content = live !== null ? live : file.content ?? '';
    zip.file(cleanPath, content);
  }

  return zip;
}

/**
 * Generate a raw Uint8Array ZIP archive for all synchronized workspace files (Task 5.6).
 */
export async function buildWorkspaceZipBytes(options: {
  workspaceId: string;
  files: Array<Pick<ProjectFileRecord, 'path' | 'content'>>;
  getLiveContent?: (filePath: string) => string | null;
}): Promise<Uint8Array> {
  const zip = buildZipInstance(options);
  return zip.generateAsync({ type: 'uint8array' });
}

/**
 * Package the full synchronized workspace file tree as a ZIP and trigger browser download (Task 5.6).
 */
export async function downloadWorkspaceZip({
  projectName,
  workspaceId,
  files,
  getLiveContent,
}: {
  projectName: string;
  workspaceId: string;
  files: Array<Pick<ProjectFileRecord, 'path' | 'content'>>;
  getLiveContent?: (filePath: string) => string | null;
}): Promise<void> {
  const zip = buildZipInstance({ workspaceId, files, getLiveContent });
  const blob = await zip.generateAsync({ type: 'blob' });

  const safeName =
    projectName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'sync-craft-project';

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeName}.zip`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
