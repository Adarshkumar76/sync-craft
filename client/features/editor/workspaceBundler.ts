import type { ProjectFileRecord } from '@/features/projects';
import { documentRegistry } from './documentRegistry';

export interface BundledWorkspaceFile {
  name: string;
  content: string;
}

export interface WorkspaceExecutionBundle {
  language: string;
  entrypoint: string;
  files: BundledWorkspaceFile[];
}

const EXTENSION_TO_PISTON_LANGUAGE: Record<string, string> = {
  py: 'python',
  js: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  ts: 'typescript',
  tsx: 'typescript',
  cpp: 'c++',
  cc: 'c++',
  cxx: 'c++',
  c: 'c',
  java: 'java',
  go: 'go',
  rs: 'rust',
};

/**
 * Infer the Piston runtime language identifier from an entrypoint file path.
 */
export function detectPistonLanguage(filePath: string): string {
  const ext = filePath.split('.').pop()?.toLowerCase() ?? '';
  return EXTENSION_TO_PISTON_LANGUAGE[ext] ?? 'javascript';
}

/**
 * Collect all synchronized workspace files into `{ name, content }` entries
 * and identify the selected entrypoint for whole-workspace execution (Task 5.5).
 *
 * Reads live CRDT text from `DocumentRegistry` for opened files and falls back
 * to persisted `content` for files not yet opened in memory.
 */
export function buildWorkspaceBundle({
  workspaceId,
  files,
  entrypoint,
  getLiveContent,
}: {
  workspaceId: string;
  files: Array<Pick<ProjectFileRecord, 'path' | 'content'>>;
  entrypoint?: string;
  getLiveContent?: (filePath: string) => string | null;
}): WorkspaceExecutionBundle {
  if (!files || files.length === 0) {
    throw new Error('Cannot bundle an empty workspace');
  }

  const resolveLive =
    getLiveContent ?? ((filePath: string) => documentRegistry.getLiveContent(workspaceId, filePath));

  const bundledFiles: BundledWorkspaceFile[] = files.map((file) => {
    const cleanPath = documentRegistry.normalizePath(file.path);
    const live = resolveLive(cleanPath);
    return {
      name: cleanPath,
      content: live !== null ? live : file.content ?? '',
    };
  });

  const normalizedEntry = entrypoint ? documentRegistry.normalizePath(entrypoint) : '';
  const hasEntrypoint = bundledFiles.some((f) => f.name === normalizedEntry);
  const resolvedEntrypoint = hasEntrypoint ? normalizedEntry : bundledFiles[0].name;

  return {
    language: detectPistonLanguage(resolvedEntrypoint),
    entrypoint: resolvedEntrypoint,
    files: bundledFiles,
  };
}
