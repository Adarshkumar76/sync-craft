'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import {
  createProjectFile,
  deleteProjectFile,
  renameProjectFile,
  type ProjectFileRecord,
} from '@/features/projects';
import { documentRegistry } from './documentRegistry';
import { modelManager } from './modelManager';

export interface WorkspaceTreeMeta {
  id: string;
  name: string;
  path: string;
  updatedAt: string;
}

export interface UseWorkspaceTreeOptions {
  workspaceId: string;
  initialFiles: ProjectFileRecord[];
  wsTicket: string | null;
  wsUrl?: string;
}

/**
 * Maintains a single background WebSocket connection to `workspace:<id>:tree`
 * synchronizing the hierarchical file tree via a shared `Y.Map('files')` (Task 5.1, Gotcha 10).
 */
export function useWorkspaceTree({
  workspaceId,
  initialFiles,
  wsTicket,
  wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:5000',
}: UseWorkspaceTreeOptions) {
  const [files, setFiles] = useState<ProjectFileRecord[]>(initialFiles);
  const [treeConnected, setTreeConnected] = useState(false);

  // Preserve initial content by path for files not yet opened in DocumentRegistry
  const contentCacheRef = useRef<Map<string, string>>(new Map());

  useEffect(() => {
    const nextCache = new Map<string, string>();
    for (const f of initialFiles) {
      nextCache.set(f.path, f.content ?? '');
    }
    contentCacheRef.current = nextCache;
    setFiles(initialFiles);
  }, [initialFiles]);

  useEffect(() => {
    if (!workspaceId || !wsTicket || typeof window === 'undefined') {
      return;
    }

    const doc = new Y.Doc();
    const yFiles = doc.getMap<WorkspaceTreeMeta>('files');
    const roomName = `workspace:${workspaceId}:tree`;

    const cleanWsUrl = wsUrl.replace(/\/$/, '');
    const provider = new WebsocketProvider(cleanWsUrl, roomName, doc, {
      params: { ticket: wsTicket },
    });

    const syncFromYMap = () => {
      if (yFiles.size === 0) return;

      const next: ProjectFileRecord[] = [];
      yFiles.forEach((meta) => {
        if (!meta || !meta.path) return;
        next.push({
          id: meta.id || meta.path,
          name: meta.name || meta.path.split('/').pop() || meta.path,
          path: meta.path,
          content: contentCacheRef.current.get(meta.path) ?? '',
          updatedAt: meta.updatedAt || new Date().toISOString(),
        });
      });

      next.sort((a, b) => a.path.localeCompare(b.path));
      setFiles(next);
    };

    const handleStatus = (event: { status: string }) => {
      setTreeConnected(event.status === 'connected');
    };

    const handleSync = (isSynced: boolean) => {
      if (isSynced) {
        syncFromYMap();
      }
    };

    yFiles.observe(syncFromYMap);
    provider.on('status', handleStatus);
    provider.on('sync', handleSync);

    return () => {
      yFiles.unobserve(syncFromYMap);
      provider.off('status', handleStatus);
      provider.off('sync', handleSync);
      provider.disconnect();
      provider.destroy();
      doc.destroy();
      setTreeConnected(false);
    };
  }, [workspaceId, wsTicket, wsUrl]);

  const createFile = useCallback(
    async (path: string, content = '') => {
      const created = await createProjectFile(workspaceId, { path, content });
      contentCacheRef.current.set(created.path, created.content ?? '');
      setFiles((prev) => {
        if (prev.some((f) => f.path === created.path)) return prev;
        return [...prev, created].sort((a, b) => a.path.localeCompare(b.path));
      });
      return created;
    },
    [workspaceId]
  );

  const renameFile = useCallback(
    async (oldPath: string, newPath: string) => {
      const updated = await renameProjectFile(workspaceId, { oldPath, newPath });
      const cachedContent =
        documentRegistry.getLiveContent(workspaceId, oldPath) ??
        contentCacheRef.current.get(oldPath) ??
        updated.content ??
        '';
      contentCacheRef.current.delete(oldPath);
      contentCacheRef.current.set(updated.path, cachedContent);

      documentRegistry.disposeDocument(workspaceId, oldPath);
      modelManager.deleteModel(oldPath);

      setFiles((prev) =>
        prev
          .map((f) => (f.path === oldPath ? { ...updated, content: cachedContent } : f))
          .sort((a, b) => a.path.localeCompare(b.path))
      );
      return updated;
    },
    [workspaceId]
  );

  const deleteFile = useCallback(
    async (path: string) => {
      await deleteProjectFile(workspaceId, path);
      contentCacheRef.current.delete(path);
      documentRegistry.disposeDocument(workspaceId, path);
      modelManager.deleteModel(path);
      setFiles((prev) => prev.filter((f) => f.path !== path));
    },
    [workspaceId]
  );

  return {
    files,
    treeConnected,
    createFile,
    renameFile,
    deleteFile,
  };
}
