'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Editor from '@monaco-editor/react';
import {
  configureLocalMonaco,
  registerMonochromeThemes,
  defaultEditorOptions
} from './monacoConfig';
import { modelManager } from './modelManager';
import { useYjsMonaco } from './useYjsMonaco';
import { Wifi, WifiOff, Users, Database } from 'lucide-react';

// Configure local worker loader on initialization
configureLocalMonaco();

export interface MonacoWorkspaceProps {
  workspaceId: string;
  activeFilePath?: string;
  initialContent?: string;
  wsTicket?: string;
  readOnly?: boolean;
  user?: {
    name: string;
    color?: string;
  };
  onRunCode?: () => void;
  className?: string;
}

export function MonacoWorkspace({
  workspaceId,
  activeFilePath = 'main.py',
  initialContent = '# Welcome to Sync-Craft Offline-First IDE\nprint("Hello, Sync-Craft!")\n',
  wsTicket,
  readOnly = false,
  user = { name: 'Collaborator', color: '#FFFFFF' },
  onRunCode,
  className = ''
}: MonacoWorkspaceProps) {
  const [editor, setEditor] = useState<any>(null);
  const [monaco, setMonaco] = useState<any>(null);
  const [cursorPos, setCursorPos] = useState({ line: 1, col: 1 });

  // Switch Monaco model (and language) BEFORE useYjsMonaco binds to editor.getModel()
  useEffect(() => {
    if (!monaco || !editor || !activeFilePath) {
      return;
    }

    modelManager.switchActiveModel(monaco, editor, activeFilePath, initialContent);

    return () => {
      modelManager.saveViewState(activeFilePath, editor);
    };
  }, [monaco, editor, activeFilePath, initialContent]);

  // Hook into Yjs CRDT + IndexedDB + WebSocket Gateway
  const {
    isConnected,
    isSynced,
    isOffline,
    connectedPeers
  } = useYjsMonaco({
    workspaceId,
    filePath: activeFilePath,
    editor,
    monaco,
    wsTicket,
    user
  });

  // Handle Monaco Editor mount
  const handleEditorDidMount = useCallback((editorInstance: any, monacoInstance: any) => {
    registerMonochromeThemes(monacoInstance);
    monacoInstance.editor.setTheme('sync-craft-dark');

    // Switch/create model with view-state preservation
    modelManager.switchActiveModel(
      monacoInstance,
      editorInstance,
      activeFilePath,
      initialContent
    );

    // Track cursor coordinates for status bar
    editorInstance.onDidChangeCursorPosition((e: any) => {
      setCursorPos({
        line: e.position.lineNumber,
        col: e.position.column
      });
    });

    setEditor(editorInstance);
    setMonaco(monacoInstance);
  }, [activeFilePath, initialContent]);

  return (
    <div className={`flex flex-col h-full w-full bg-[#000000] text-[#EDEDED] select-none font-sans ${className}`}>
      {/* Top File / Session Bar */}
      <div className="flex items-center justify-between h-9 px-3 bg-[#0A0A0A] border-b border-[#262626] text-xs">
        {/* Left: Active File Breadcrumb */}
        <div className="flex items-center gap-2 font-mono">
          <span className="text-[#666666]">workspace:</span>
          <span className="text-[#A3A3A3]">{workspaceId}</span>
          <span className="text-[#666666]">/</span>
          <span className="text-[#FFFFFF] font-semibold">{activeFilePath}</span>
        </div>

        {/* Right: Real-Time Sync & Offline Indicators */}
        <div className="flex items-center gap-4 text-[11px] font-mono">
          {/* IndexedDB Offline Storage Status */}
          <div className="flex items-center gap-1.5 text-[#A3A3A3]">
            <Database className="w-3.5 h-3.5 text-[#888888]" />
            <span>IDB: {isSynced ? 'Synced' : 'Buffering'}</span>
          </div>

          {/* Connected Peers Status */}
          <div className="flex items-center gap-1.5 text-[#A3A3A3]">
            <Users className="w-3.5 h-3.5 text-[#888888]" />
            <span>{connectedPeers} {connectedPeers === 1 ? 'Peer' : 'Peers'}</span>
          </div>

          {/* Connection Status Pill */}
          <div
            className={`flex items-center gap-1.5 px-2 py-0.5 rounded-sm border ${isConnected
              ? 'bg-[#141414] border-[#333333] text-[#EDEDED]'
              : 'bg-[#181818] border-[#444444] text-[#888888]'
              }`}
          >
            {isConnected ? (
              <>
                <Wifi className="w-3 h-3 text-[#FFFFFF]" />
                <span className="font-semibold">ONLINE</span>
              </>
            ) : (
              <>
                <WifiOff className="w-3 h-3 text-[#777777]" />
                <span>OFFLINE (SAVED)</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Editor Body */}
      <div className="relative flex-1 w-full h-full min-h-0 bg-[#000000]">
        <Editor
          height="100%"
          width="100%"
          theme="sync-craft-dark"
          options={{ ...defaultEditorOptions, readOnly }}
          onMount={handleEditorDidMount}
        />
      </div>

      {/* Bottom Status Bar */}
      <div className="flex items-center justify-between h-6 px-3 bg-[#0A0A0A] border-t border-[#262626] text-[11px] font-mono text-[#888888]">
        <div className="flex items-center gap-3">
          <span>Ln {cursorPos.line}, Col {cursorPos.col}</span>
          <span>•</span>
          <span>Spaces: 2</span>
          <span>•</span>
          <span>UTF-8</span>
        </div>

        <div className="flex items-center gap-3">
          {readOnly && (
            <>
              <span className="text-[#EDEDED] font-semibold">READ-ONLY (VIEWER)</span>
              <span>•</span>
            </>
          )}
          <span>Isolated Undo: Active</span>
          <span>•</span>
          <span>CRDT: Yjs</span>
        </div>
      </div>
    </div>
  );
}

export default MonacoWorkspace;

