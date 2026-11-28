'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { EditorContainer } from '@/features/editor/EditorContainer';
import { FileCode, Play, Plus, ArrowLeft, Layers } from 'lucide-react';

interface WorkspacePageProps {
  params: {
    id: string;
  };
}

interface WorkspaceFileTab {
  name: string;
  path: string;
  language: string;
  initialContent: string;
}

const DEFAULT_WORKSPACE_FILES: WorkspaceFileTab[] = [
  {
    name: 'main.py',
    path: 'main.py',
    language: 'python',
    initialContent: `# Sync-Craft Collaborative Workspace
import sys

def main():
    print(f"Executing inside Sync-Craft Python runtime")
    print(f"Python Version: {sys.version.split()[0]}")

if __name__ == "__main__":
    main()
`
  },
  {
    name: 'utils.py',
    path: 'utils.py',
    language: 'python',
    initialContent: `# Utility functions for Sync-Craft
def format_output(message: str) -> str:
    return f"[Sync-Craft] {message.strip()}"
`
  },
  {
    name: 'config.json',
    path: 'config.json',
    language: 'json',
    initialContent: `{
  "name": "sync-craft-project",
  "version": "1.0.0",
  "runtime": "python:3.10",
  "offline_first": true,
  "crdt": "yjs"
}
`
  }
];

export default function WorkspacePage({ params }: WorkspacePageProps) {
  const workspaceId = params.id;
  const [files, setFiles] = useState<WorkspaceFileTab[]>(DEFAULT_WORKSPACE_FILES);
  const [activeFile, setActiveFile] = useState<string>('main.py');
  const [executionOutput, setExecutionOutput] = useState<string | null>(null);

  const currentFile = files.find((f) => f.path === activeFile) || files[0];

  const handleTabClick = (filePath: string) => {
    setActiveFile(filePath);
  };

  const handleRunCode = () => {
    setExecutionOutput(`[Client Sandbox] Triggering execution for ${currentFile.path}...\n(Backend execution runner ready in Phase 6)`);
  };

  return (
    <div className="flex flex-col h-screen w-screen bg-[#000000] text-[#EDEDED] font-sans overflow-hidden">
      {/* Top Workspace Header */}
      <header className="flex items-center justify-between h-10 px-3 bg-[#0A0A0A] border-b border-[#262626] text-xs">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex items-center gap-2 text-[#888888] hover:text-[#FFFFFF] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <svg viewBox="0 0 48 48" fill="none" className="w-4 h-4" xmlns="http://www.w3.org/2000/svg">
              <rect width="48" height="48" rx="10" fill="#0A0A0A" stroke="#262626" strokeWidth="1.5"/>
              <path d="M18 16L11 24L18 32" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M30 16L37 24L30 32" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M24 19L28 24L24 29L20 24Z" fill="#FFFFFF"/>
            </svg>
            <span className="font-semibold tracking-wide text-[#EDEDED]">SYNC-CRAFT</span>
          </Link>
          <span className="text-[#333333]">/</span>
          <div className="flex items-center gap-1.5 font-mono text-[#CCCCCC]">
            <Layers className="w-3.5 h-3.5 text-[#737373]" />
            <span className="text-[#888888]">project:</span>
            <span className="text-[#FFFFFF] font-medium">{workspaceId}</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleRunCode}
            className="flex items-center gap-1.5 px-2.5 py-1 bg-[#1E1E1E] hover:bg-[#2A2A2A] text-[#FFFFFF] rounded-sm text-xs font-mono font-medium border border-[#333333] transition-colors"
          >
            <Play className="w-3 h-3 fill-current" />
            <span>RUN CODE</span>
          </button>
        </div>
      </header>

      {/* Multi-File Tab Bar (Tasks 2.7 & 2.8) */}
      <div className="flex items-center h-8 bg-[#0D0D0D] border-b border-[#262626] px-1 text-xs font-mono overflow-x-auto select-none">
        {files.map((file) => {
          const isActive = file.path === activeFile;
          return (
            <button
              key={file.path}
              onClick={() => handleTabClick(file.path)}
              className={`flex items-center gap-2 h-full px-3 border-r border-[#222222] transition-colors ${
                isActive
                  ? 'bg-[#000000] text-[#FFFFFF] border-t-2 border-t-[#FFFFFF]'
                  : 'text-[#737373] hover:text-[#CCCCCC] hover:bg-[#141414]'
              }`}
            >
              <FileCode className={`w-3.5 h-3.5 ${isActive ? 'text-[#FFFFFF]' : 'text-[#555555]'}`} />
              <span>{file.name}</span>
            </button>
          );
        })}
      </div>

      {/* Dynamic Monaco Editor Core (SSR disabled) */}
      <main className="flex-1 w-full min-h-0 relative">
        <EditorContainer
          workspaceId={workspaceId}
          activeFilePath={currentFile.path}
          initialContent={currentFile.initialContent}
          onRunCode={handleRunCode}
        />
      </main>

      {/* Execution Diagnostics Panel (Ephemeral) */}
      {executionOutput && (
        <div className="h-28 bg-[#0A0A0A] border-t border-[#262626] p-2.5 font-mono text-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-[11px] text-[#737373] border-b border-[#1E1E1E] pb-1">
            <span>EXECUTION OUTPUT</span>
            <button
              onClick={() => setExecutionOutput(null)}
              className="hover:text-[#FFFFFF] transition-colors"
            >
              &times; Close
            </button>
          </div>
          <pre className="text-[#A3A3A3] overflow-y-auto whitespace-pre-wrap flex-1 py-1">
            {executionOutput}
          </pre>
        </div>
      )}
    </div>
  );
}
