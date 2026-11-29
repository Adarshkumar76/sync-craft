'use client';

import { useState, useEffect, useRef } from 'react';
import * as Y from 'yjs';
import { MonacoBinding } from 'y-monaco';
import { documentRegistry, UserPresence } from './documentRegistry';

export interface UseYjsMonacoOptions {
  workspaceId: string;
  filePath: string;
  editor: any;
  monaco: any;
  user?: UserPresence;
  wsUrl?: string;
  wsTicket?: string;
  enabled?: boolean;
}

export interface UseYjsMonacoResult {
  isConnected: boolean;
  isSynced: boolean;
  isOffline: boolean;
  connectedPeers: number;
  yDoc: Y.Doc | null;
  undoManager: Y.UndoManager | null;
  forceSync: () => void;
}

/**
 * Custom React hook binding Monaco Editor to Yjs, WebSockets, and browser IndexedDB.
 * Implements Tasks 2.3, 2.4, 2.5, 2.6, 2.8, and Gotchas 2, 3, 4, 10.
 */
export function useYjsMonaco({
  workspaceId,
  filePath,
  editor,
  monaco,
  user = { name: 'Anonymous', color: '#CCCCCC' },
  wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:5000',
  wsTicket,
  enabled = true
}: UseYjsMonacoOptions): UseYjsMonacoResult {
  const [isConnected, setIsConnected] = useState(false);
  const [isSynced, setIsSynced] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [connectedPeers, setConnectedPeers] = useState(1);
  const [activeDoc, setActiveDoc] = useState<Y.Doc | null>(null);
  const [activeUndoManager, setActiveUndoManager] = useState<Y.UndoManager | null>(null);

  const bindingRef = useRef<MonacoBinding | null>(null);

  useEffect(() => {
    if (!enabled || !editor || !monaco || !workspaceId || !filePath) {
      return;
    }

    // 1. Activate connection via DocumentRegistry (Tasks 2.5, 2.6, 2.8)
    // Lazily connects WebSocket for this active file while preserving cached Y.Docs and UndoManagers
    const entry = documentRegistry.activateFileConnection(
      workspaceId,
      filePath,
      wsUrl,
      user,
      (connected) => {
        setIsConnected(connected);
        setIsOffline(!connected);
      },
      (peerCount) => {
        setConnectedPeers(peerCount);
      },
      wsTicket
    );

    setActiveDoc(entry.doc);
    setActiveUndoManager(entry.undoManager);
    setIsSynced(entry.isIdbSynced);

    if (entry.idbProvider && !entry.isIdbSynced) {
      entry.idbProvider.on('synced', () => {
        setIsSynced(true);
      });
    }

    // 2. Monaco-to-Yjs Binding (Task 2.3)
    const model = editor.getModel();
    if (model) {
      const binding = new MonacoBinding(
        entry.yText,
        model,
        new Set([editor]),
        entry.wsProvider?.awareness
      );
      bindingRef.current = binding;
    }

    // 3. Bind Scoped Undo/Redo commands to Monaco Editor (Task 2.5)
    const undoDisposable = editor.addAction({
      id: 'sync-craft-scoped-undo',
      label: 'Scoped Undo',
      keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyZ],
      run: () => {
        entry.undoManager.undo();
      }
    });

    const redoDisposable = editor.addAction({
      id: 'sync-craft-scoped-redo',
      label: 'Scoped Redo',
      keybindings: [
        monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.KeyZ,
        monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyY
      ],
      run: () => {
        entry.undoManager.redo();
      }
    });

    // 4. StrictMode and Tab Switch Lifecycle Cleanup (Task 2.4 & Task 2.8)
    return () => {
      undoDisposable?.dispose();
      redoDisposable?.dispose();

      // Destroy Monaco binding to detach listeners
      if (bindingRef.current) {
        bindingRef.current.destroy();
        bindingRef.current = null;
      }

      // Lazily deactivate WebSocket for this file to avoid socket explosion (Task 2.8)
      // Note: In-memory Y.Doc, UndoManager, and IndexedDB persistence remain safely cached in documentRegistry!
      documentRegistry.deactivateActiveFile(workspaceId);

      setIsConnected(false);
    };
  }, [enabled, editor, monaco, workspaceId, filePath, wsUrl, wsTicket, user.name, user.color]);

  const forceSync = () => {
    const entry = documentRegistry.getOrCreateDocument(workspaceId, filePath);
    if (entry.wsProvider && !entry.wsProvider.shouldConnect) {
      entry.wsProvider.connect();
    }
  };

  return {
    isConnected,
    isSynced,
    isOffline,
    connectedPeers,
    yDoc: activeDoc,
    undoManager: activeUndoManager,
    forceSync
  };
}
