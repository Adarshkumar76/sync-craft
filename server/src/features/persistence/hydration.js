import * as Y from 'yjs';
import { parseWorkspaceRoomName } from '../collaboration/roomAuth.js';

/**
 * Transaction origin tag used when hydrating a Room's Y.Doc from PostgreSQL
 * so the SnapshotWorker does not immediately re-queue an unmodified room.
 */
export const HYDRATION_ORIGIN = Symbol('sync-craft-hydration');

/**
 * Hydrate a collaborative Room's Y.Doc from PostgreSQL (`workspace_files`).
 *
 * Uses a per-room promise mutex (`room.hydrationPromise`) so concurrent WebSocket
 * upgrades to the same cold room wait for the single database read to finish
 * before `SyncStep1` is sent.
 */
export async function hydrateRoom(room, prisma) {
  if (!room) {
    throw new Error('Room instance is required for hydration');
  }
  if (room.isHydrated) {
    return room;
  }
  if (room.hydrationPromise) {
    return room.hydrationPromise;
  }

  room.hydrationPromise = (async () => {
    const parsed = parseWorkspaceRoomName(room.name);
    if (!parsed || !prisma?.workspaceFile) {
      room.isHydrated = true;
      return room;
    }

    const { projectId, kind, filePath } = parsed;

    if (kind === 'tree') {
      const files = await prisma.workspaceFile.findMany({
        where: { projectId },
      });
      room.doc.transact(() => {
        const yFiles = room.doc.getMap('files');
        for (const f of files) {
          if (!yFiles.has(f.path)) {
            yFiles.set(f.path, {
              id: f.id,
              name: f.name,
              path: f.path,
              updatedAt: f.updatedAt instanceof Date ? f.updatedAt.toISOString() : String(f.updatedAt || ''),
            });
          }
        }
      }, HYDRATION_ORIGIN);

      room.isHydrated = true;
      return room;
    }

    const file = await prisma.workspaceFile.findUnique({
      where: {
        projectId_path: {
          projectId,
          path: filePath,
        },
      },
    });

    if (file) {
      if (file.crdtState && file.crdtState.length > 0) {
        Y.applyUpdate(room.doc, new Uint8Array(file.crdtState), HYDRATION_ORIGIN);
      } else if (file.content && file.content.length > 0) {
        room.doc.transact(() => {
          const yText = room.doc.getText('monaco');
          if (yText.length === 0) {
            yText.insert(0, file.content);
          }
        }, HYDRATION_ORIGIN);
      }
    }

    room.isHydrated = true;
    return room;
  })().finally(() => {
    room.hydrationPromise = null;
  });

  return room.hydrationPromise;
}
