'use client';

import dynamic from 'next/dynamic';
import React from 'react';
import type { MonacoWorkspaceProps } from './MonacoWorkspace';

/**
 * Dynamic wrapper for MonacoWorkspace with SSR disabled.
 * Enforces Invariant 2 (SSR Invariant): Monaco, y-monaco, y-indexeddb, and browser APIs
 * must never execute during server rendering.
 */
export const EditorContainer = dynamic<MonacoWorkspaceProps>(
  () => import('./MonacoWorkspace').then((mod) => mod.MonacoWorkspace),
  {
    ssr: false,
    loading: () => (
      <div className="flex flex-col h-full w-full bg-[#000000] border border-[#262626] text-[#EDEDED] font-mono select-none">
        {/* Skeleton Top Bar */}
        <div className="flex items-center justify-between h-9 px-3 bg-[#0A0A0A] border-b border-[#262626] text-xs">
          <div className="flex items-center gap-2">
            <div className="h-3 w-16 bg-[#1A1A1A] animate-pulse rounded" />
            <span className="text-[#333333]">/</span>
            <div className="h-3 w-24 bg-[#262626] animate-pulse rounded" />
          </div>
          <div className="flex items-center gap-3">
            <div className="h-3 w-12 bg-[#1A1A1A] animate-pulse rounded" />
            <div className="h-4 w-16 bg-[#1F1F1F] animate-pulse rounded" />
          </div>
        </div>

        {/* Skeleton Editor Body */}
        <div className="flex-1 flex flex-col justify-center items-center gap-2 bg-[#000000]">
          <div className="text-xs text-[#737373] tracking-wider uppercase">
            Initializing Sync-Craft Offline Core...
          </div>
          <div className="text-[11px] text-[#404040]">
            Local Monaco workers &bull; CRDT Yjs doc
          </div>
        </div>

        {/* Skeleton Bottom Bar */}
        <div className="flex items-center justify-between h-6 px-3 bg-[#0A0A0A] border-t border-[#262626] text-[11px] text-[#555555]">
          <div>Loading assets...</div>
          <div>UTF-8</div>
        </div>
      </div>
    )
  }
);

export default EditorContainer;
