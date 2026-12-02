import path from 'node:path';
import express from 'express';
import * as Y from 'yjs';
import { createRequireProjectRole } from './membershipMiddleware.js';
import {
  roomManager as defaultRoomManager,
  getWorkspaceTreeRoomName,
  getWorkspaceFileRoomName,
} from '../collaboration/index.js';

/**
 * Validate and normalize a workspace-relative POSIX file path.
 * Rejects empty paths, traversal segments, backslashes, and control characters.
 */
export function normalizeWorkspaceFilePath(rawPath) {
  if (typeof rawPath !== 'string') return null;
  const trimmed = rawPath.trim();
  if (!trimmed || trimmed.includes('\\') || trimmed.includes('\0')) {
    return null;
  }
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) {
    return null;
  }

  const stripped = trimmed.replace(/^\/+/, '').replace(/\/+$/, '');
  if (!stripped || stripped.length > 512) {
    return null;
  }

  const segments = stripped.split('/');
  if (segments.some((seg) => !seg || seg === '.' || seg === '..')) {
    return null;
  }

  return segments.join('/');
}

function serializeFileMeta(file) {
  return {
    id: file.id,
    name: file.name,
    path: file.path,
    updatedAt: file.updatedAt instanceof Date ? file.updatedAt.toISOString() : String(file.updatedAt || ''),
  };
}

/**
 * Express router for workspace file create, rename, and delete operations
 * (`/api/projects/:id/files`), keeping PostgreSQL and active Yjs rooms aligned.
 */
export function createFileRouter(prisma, { roomManager = defaultRoomManager } = {}) {
  const router = express.Router({ mergeParams: true });
  const requireEditor = createRequireProjectRole(prisma, ['OWNER', 'EDITOR']);

  // Create a new file in PostgreSQL and broadcast to the shared Y.Map tree room
  router.post('/', requireEditor, async (req, res) => {
    try {
      const projectId = req.params.id;
      const filePath = normalizeWorkspaceFilePath(req.body?.path);
      if (!filePath) {
        return res.status(400).json({ error: 'Invalid file path' });
      }

      const content = typeof req.body?.content === 'string' ? req.body.content : '';
      const fileName = path.posix.basename(filePath);

      const existing = await prisma.workspaceFile.findUnique({
        where: { projectId_path: { projectId, path: filePath } },
      });
      if (existing) {
        return res.status(409).json({ error: 'A file already exists at that path' });
      }

      const created = await prisma.workspaceFile.create({
        data: {
          projectId,
          name: fileName,
          path: filePath,
          content,
        },
      });

      const treeRoom = roomManager.getRoom(getWorkspaceTreeRoomName(projectId));
      if (treeRoom) {
        treeRoom.doc.getMap('files').set(created.path, serializeFileMeta(created));
      }

      return res.status(201).json({
        file: {
          ...serializeFileMeta(created),
          content: created.content,
        },
      });
    } catch (err) {
      if (err?.code === 'P2002') {
        return res.status(409).json({ error: 'A file already exists at that path' });
      }
      console.error('[Files] Create error:', err);
      return res.status(500).json({ error: 'Failed to create file' });
    }
  });

  // Rename / move a file in PostgreSQL and align live Yjs file + tree rooms
  router.patch('/', requireEditor, async (req, res) => {
    try {
      const projectId = req.params.id;
      const oldPath = normalizeWorkspaceFilePath(req.body?.oldPath);
      const newPath = normalizeWorkspaceFilePath(req.body?.newPath);

      if (!oldPath || !newPath) {
        return res.status(400).json({ error: 'Valid oldPath and newPath are required' });
      }
      if (oldPath === newPath) {
        return res.status(400).json({ error: 'New path must differ from current path' });
      }

      const existing = await prisma.workspaceFile.findUnique({
        where: { projectId_path: { projectId, path: oldPath } },
      });
      if (!existing) {
        return res.status(404).json({ error: 'Source file not found' });
      }

      const conflict = await prisma.workspaceFile.findUnique({
        where: { projectId_path: { projectId, path: newPath } },
      });
      if (conflict) {
        return res.status(409).json({ error: 'A file already exists at the target path' });
      }

      const updateData = {
        name: path.posix.basename(newPath),
        path: newPath,
      };

      // Preserve any unflushed live Yjs edits from the old room before migrating
      const oldRoomName = getWorkspaceFileRoomName(projectId, oldPath);
      const oldRoom = roomManager.getRoom(oldRoomName);
      if (oldRoom && !oldRoom.doc.isDestroyed) {
        updateData.content = oldRoom.doc.getText('monaco').toString();
        updateData.crdtState = Buffer.from(Y.encodeStateAsUpdate(oldRoom.doc));
      }

      const updated = await prisma.workspaceFile.update({
        where: { projectId_path: { projectId, path: oldPath } },
        data: updateData,
      });

      if (oldRoom) {
        roomManager.deleteRoom(oldRoomName);
      }

      const treeRoom = roomManager.getRoom(getWorkspaceTreeRoomName(projectId));
      if (treeRoom) {
        treeRoom.doc.transact(() => {
          const yFiles = treeRoom.doc.getMap('files');
          yFiles.delete(oldPath);
          yFiles.set(updated.path, serializeFileMeta(updated));
        });
      }

      return res.status(200).json({
        file: {
          ...serializeFileMeta(updated),
          content: updated.content,
        },
      });
    } catch (err) {
      if (err?.code === 'P2002') {
        return res.status(409).json({ error: 'A file already exists at the target path' });
      }
      console.error('[Files] Rename error:', err);
      return res.status(500).json({ error: 'Failed to rename file' });
    }
  });

  // Delete a file from PostgreSQL and remove it from active Yjs rooms
  router.delete('/', requireEditor, async (req, res) => {
    try {
      const projectId = req.params.id;
      const rawPath = req.body?.path ?? req.query?.path;
      const filePath = normalizeWorkspaceFilePath(rawPath);

      if (!filePath) {
        return res.status(400).json({ error: 'Valid file path is required' });
      }

      const existing = await prisma.workspaceFile.findUnique({
        where: { projectId_path: { projectId, path: filePath } },
      });
      if (!existing) {
        return res.status(404).json({ error: 'File not found' });
      }

      await prisma.workspaceFile.delete({
        where: { projectId_path: { projectId, path: filePath } },
      });

      roomManager.deleteRoom(getWorkspaceFileRoomName(projectId, filePath));

      const treeRoom = roomManager.getRoom(getWorkspaceTreeRoomName(projectId));
      if (treeRoom) {
        treeRoom.doc.getMap('files').delete(filePath);
      }

      return res.status(200).json({ ok: true, path: filePath });
    } catch (err) {
      console.error('[Files] Delete error:', err);
      return res.status(500).json({ error: 'Failed to delete file' });
    }
  });

  return router;
}
