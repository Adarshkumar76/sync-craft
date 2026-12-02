import path from 'node:path';
import * as Y from 'yjs';
import { parseWorkspaceRoomName } from '../collaboration/roomAuth.js';
import { HYDRATION_ORIGIN } from './hydration.js';

export const DEFAULT_FLUSH_INTERVAL_MS = 20_000;

/**
 * Debounced PostgreSQL snapshot worker for two-tier workspace persistence.
 *
 * Queues dirty rooms on Y.Doc updates and flushes both plain-text `content`
 * and binary `crdtState` (BYTEA) on a periodic interval, on room empty, and
 * during graceful process shutdown.
 */
export class SnapshotWorker {
  constructor({ prisma, roomManager, flushIntervalMs = DEFAULT_FLUSH_INTERVAL_MS } = {}) {
    if (!prisma) {
      throw new Error('SnapshotWorker requires a Prisma client');
    }
    if (!roomManager) {
      throw new Error('SnapshotWorker requires a RoomManager');
    }

    this.prisma = prisma;
    this.roomManager = roomManager;
    this.flushIntervalMs = flushIntervalMs;
    this.dirtyRooms = new Set();
    this.inFlightFlushes = new Map();
    this.timer = null;
  }

  /**
   * Attach a Y.Doc update listener to a Room so local/peer mutations mark it dirty.
   * Ignores initial hydration transactions tagged with HYDRATION_ORIGIN.
   */
  attachRoom(room) {
    if (!room || room._snapshotAttached) {
      return;
    }
    const parsed = parseWorkspaceRoomName(room.name);
    if (!parsed || parsed.kind !== 'file') {
      return;
    }

    room._snapshotAttached = true;
    room.doc.on('update', (_update, origin) => {
      if (origin !== HYDRATION_ORIGIN) {
        this.markDirty(room.name);
      }
    });
  }

  /**
   * Mark a workspace file room as having unpersisted CRDT mutations.
   */
  markDirty(roomName) {
    const parsed = parseWorkspaceRoomName(roomName);
    if (parsed && parsed.kind === 'file') {
      this.dirtyRooms.add(roomName);
    }
  }

  /**
   * Check whether a room currently has unpersisted edits queued.
   */
  isDirty(roomName) {
    return this.dirtyRooms.has(roomName);
  }

  /**
   * Flush a single dirty room to PostgreSQL (`content` + binary `crdt_state`).
   */
  async flushRoom(roomName, { force = false } = {}) {
    if (!roomName) return false;

    if (this.inFlightFlushes.has(roomName)) {
      return this.inFlightFlushes.get(roomName);
    }

    if (!force && !this.dirtyRooms.has(roomName)) {
      return false;
    }

    const room = this.roomManager.getRoom(roomName);
    if (!room || room.doc.isDestroyed) {
      this.dirtyRooms.delete(roomName);
      return false;
    }

    const parsed = parseWorkspaceRoomName(roomName);
    if (!parsed || !this.prisma?.workspaceFile) {
      this.dirtyRooms.delete(roomName);
      return false;
    }

    const flushPromise = (async () => {
      this.dirtyRooms.delete(roomName);

      // CRDT Wire Protocol Invariant: keep crdtState as raw binary Buffer (BYTEA)
      const crdtState = Buffer.from(Y.encodeStateAsUpdate(room.doc));
      const content = room.doc.getText('monaco').toString();
      const fileName = path.posix.basename(parsed.filePath) || parsed.filePath;

      await this.prisma.workspaceFile.upsert({
        where: {
          projectId_path: {
            projectId: parsed.projectId,
            path: parsed.filePath,
          },
        },
        update: {
          content,
          crdtState,
        },
        create: {
          projectId: parsed.projectId,
          name: fileName,
          path: parsed.filePath,
          content,
          crdtState,
        },
      });

      return true;
    })()
      .catch((err) => {
        this.dirtyRooms.add(roomName);
        console.error(`[SnapshotWorker] Failed to flush room "${roomName}":`, err);
        throw err;
      })
      .finally(() => {
        this.inFlightFlushes.delete(roomName);
      });

    this.inFlightFlushes.set(roomName, flushPromise);
    return flushPromise;
  }

  /**
   * Flush all currently dirty (and in-flight) rooms to PostgreSQL.
   */
  async flushAll() {
    const targets = new Set([...this.dirtyRooms, ...this.inFlightFlushes.keys()]);
    if (targets.size === 0) {
      return { flushed: 0, failed: 0 };
    }

    const results = await Promise.allSettled(
      Array.from(targets).map((roomName) => this.flushRoom(roomName))
    );

    let flushed = 0;
    let failed = 0;
    for (const res of results) {
      if (res.status === 'fulfilled' && res.value === true) {
        flushed++;
      } else if (res.status === 'rejected') {
        failed++;
      }
    }

    return { flushed, failed };
  }

  /**
   * Start the periodic debounced flush timer.
   */
  start() {
    if (this.timer) {
      return;
    }
    this.timer = setInterval(() => {
      this.flushAll().catch((err) => {
        console.error('[SnapshotWorker] Periodic flush error:', err);
      });
    }, this.flushIntervalMs);

    if (typeof this.timer.unref === 'function') {
      this.timer.unref();
    }
  }

  /**
   * Stop the periodic flush timer.
   */
  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}
