import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import { IndexeddbPersistence } from 'y-indexeddb';

/**
 * Metadata and instances for an open file inside a workspace.
 */
export interface WorkspaceDocumentEntry {
  workspaceId: string;
  filePath: string;
  roomName: string;
  doc: Y.Doc;
  yText: Y.Text;
  undoManager: Y.UndoManager;
  idbProvider: IndexeddbPersistence | null;
  wsProvider: WebsocketProvider | null;
  isActive: boolean;
  isIdbSynced: boolean;
}

export interface UserPresence {
  name: string;
  color?: string;
}

class DocumentRegistry {
  // Key format: `${workspaceId}:${normalizePath(filePath)}`
  private documents = new Map<string, WorkspaceDocumentEntry>();

  /**
   * Normalize path to a clean forward-slash relative path without leading slashes.
   */
  normalizePath(filePath: string): string {
    return filePath.replace(/\\/g, '/').replace(/^\/+/, '');
  }

  private getDocKey(workspaceId: string, filePath: string): string {
    return `${workspaceId}:${this.normalizePath(filePath)}`;
  }

  /**
   * Retrieve an existing document entry or initialize a new one.
   * Keeps Y.Doc, client-scoped UndoManager, and IndexedDB persistence cached in memory across tab switches.
   */
  getOrCreateDocument(
    workspaceId: string,
    filePath: string,
    initialText?: string
  ): WorkspaceDocumentEntry {
    const key = this.getDocKey(workspaceId, filePath);
    let entry = this.documents.get(key);

    if (entry && !entry.doc.isDestroyed) {
      return entry;
    }

    const cleanPath = this.normalizePath(filePath);
    const roomName = `workspace:${workspaceId}:file:${cleanPath}`;

    // 1. Initialize local in-memory Y.Doc
    const doc = new Y.Doc();
    const yText = doc.getText('monaco');

    if (initialText && yText.length === 0) {
      yText.insert(0, initialText);
    }

    // 2. Client-Scoped UndoManager (Task 2.5 / Invariant 4)
    // Only tracks mutations originating from this specific clientID
    const undoManager = new Y.UndoManager(yText, {
      trackedOrigins: new Set([doc.clientID])
    });

    // 3. Browser IndexedDB offline persistence (Task 2.6 / Invariant 2)
    let idbProvider: IndexeddbPersistence | null = null;
    let isIdbSynced = false;

    if (typeof window !== 'undefined' && typeof indexedDB !== 'undefined') {
      try {
        idbProvider = new IndexeddbPersistence(roomName, doc);
        idbProvider.on('synced', () => {
          if (entry) {
            entry.isIdbSynced = true;
          }
        });
      } catch (err) {
        console.warn(`[DocumentRegistry] IndexedDB persistence unavailable:`, err);
      }
    }

    entry = {
      workspaceId,
      filePath: cleanPath,
      roomName,
      doc,
      yText,
      undoManager,
      idbProvider,
      wsProvider: null,
      isActive: false,
      isIdbSynced
    };

    this.documents.set(key, entry);
    return entry;
  }

  /**
   * Lazily swap the active WebSocket provider (Task 2.8 & Gotcha 10).
   * Ensures only the currently active file maintains an open WebSocket connection,
   * preventing socket explosion when multiple tabs are opened.
   */
  activateFileConnection(
    workspaceId: string,
    filePath: string,
    wsUrl: string,
    user: UserPresence,
    onStatusChange?: (connected: boolean) => void,
    onPeersChange?: (peerCount: number) => void,
    wsTicket?: string
  ): WorkspaceDocumentEntry {
    const targetKey = this.getDocKey(workspaceId, filePath);
    const entry = this.getOrCreateDocument(workspaceId, filePath);

    // Deactivate and disconnect any other active file in this workspace
    for (const [key, docEntry] of this.documents.entries()) {
      if (key !== targetKey && docEntry.workspaceId === workspaceId && docEntry.isActive) {
        if (docEntry.wsProvider) {
          docEntry.wsProvider.disconnect();
          docEntry.wsProvider.destroy();
          docEntry.wsProvider = null;
        }
        docEntry.isActive = false;
      }
    }

    // Connect WebSocket provider for the newly active file
    if (!entry.wsProvider) {
      try {
        const wsProvider = new WebsocketProvider(wsUrl, entry.roomName, entry.doc, {
          connect: true,
          params: wsTicket ? { ticket: wsTicket } : undefined
        });

        // Set up awareness user state
        wsProvider.awareness.setLocalStateField('user', {
          name: user.name,
          color: user.color || '#FFFFFF'
        });

        if (onStatusChange) {
          wsProvider.on('status', ({ status }: { status: string }) => {
            onStatusChange(status === 'connected');
          });
        }

        if (onPeersChange) {
          const updatePeers = () => {
            onPeersChange(wsProvider.awareness.getStates().size);
          };
          wsProvider.awareness.on('change', updatePeers);
          updatePeers();
        }

        entry.wsProvider = wsProvider;
      } catch (err) {
        console.warn(`[DocumentRegistry] WebSocket connection failed for "${entry.roomName}":`, err);
      }
    }

    entry.isActive = true;
    return entry;
  }

  /**
   * Deactivate the active file's WebSocket connection without discarding Y.Doc or UndoManager.
   */
  deactivateActiveFile(workspaceId: string): void {
    for (const docEntry of this.documents.values()) {
      if (docEntry.workspaceId === workspaceId && docEntry.isActive) {
        if (docEntry.wsProvider) {
          docEntry.wsProvider.disconnect();
          docEntry.wsProvider.destroy();
          docEntry.wsProvider = null;
        }
        docEntry.isActive = false;
      }
    }
  }

  /**
   * Read live Y.Text contents for a document currently loaded in memory, or null if unopened.
   */
  getLiveContent(workspaceId: string, filePath: string): string | null {
    const key = this.getDocKey(workspaceId, filePath);
    const entry = this.documents.get(key);
    if (!entry || entry.doc.isDestroyed) {
      return null;
    }
    return entry.yText.toString();
  }

  /**
   * Dispose a single file's document and all associated providers.
   */
  disposeDocument(workspaceId: string, filePath: string): void {
    const key = this.getDocKey(workspaceId, filePath);
    const entry = this.documents.get(key);
    if (!entry) return;

    if (entry.wsProvider) {
      entry.wsProvider.disconnect();
      entry.wsProvider.destroy();
      entry.wsProvider = null;
    }

    if (entry.idbProvider) {
      entry.idbProvider.destroy();
      entry.idbProvider = null;
    }

    entry.undoManager.destroy();
    entry.doc.destroy();
    this.documents.delete(key);
  }

  /**
   * Clean up all documents and providers associated with a workspace (Task 2.4).
   */
  disposeWorkspace(workspaceId: string): void {
    for (const [key, entry] of this.documents.entries()) {
      if (entry.workspaceId === workspaceId) {
        if (entry.wsProvider) {
          entry.wsProvider.disconnect();
          entry.wsProvider.destroy();
          entry.wsProvider = null;
        }
        if (entry.idbProvider) {
          entry.idbProvider.destroy();
          entry.idbProvider = null;
        }
        entry.undoManager.destroy();
        entry.doc.destroy();
        this.documents.delete(key);
      }
    }
  }

  /**
   * Count of currently managed documents across all workspaces.
   */
  get size(): number {
    return this.documents.size;
  }

  /**
   * Count of active WebSocket connections.
   */
  get activeConnectionCount(): number {
    let count = 0;
    for (const entry of this.documents.values()) {
      if (entry.isActive && entry.wsProvider) {
        count++;
      }
    }
    return count;
  }
}

export const documentRegistry = new DocumentRegistry();
