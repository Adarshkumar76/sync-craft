'use client';

import React from 'react';
import { X } from 'lucide-react';

export interface TabBarProps {
  openTabs: string[];
  activeFilePath: string;
  onSelectTab: (path: string) => void;
  onCloseTab: (path: string) => void;
}

/**
 * Multi-file tab bar preserving per-file CRDT and Monaco view state across switches (Task 5.2).
 */
export function TabBar({ openTabs, activeFilePath, onSelectTab, onCloseTab }: TabBarProps) {
  return (
    <div className="flex items-center h-8 bg-[#0D0D0D] border-b border-[#1E1E1E] text-xs font-mono overflow-x-auto shrink-0 select-none">
      {openTabs.length === 0 ? (
        <span className="px-3 text-[11px] text-[#555555]">No open files</span>
      ) : (
        openTabs.map((filePath) => {
          const isActive = filePath === activeFilePath;
          const fileName = filePath.split('/').pop() || filePath;
          return (
            <div
              key={filePath}
              className={`group flex items-center gap-1.5 h-full pl-3 pr-2 border-r border-[#1A1A1A] transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#000000] text-[#FFFFFF] border-t-2 border-t-[#FFFFFF]'
                  : 'text-[#555555] hover:text-[#CCCCCC] hover:bg-[#111111]'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectTab(filePath)}
                title={filePath}
                className="truncate max-w-[140px] text-left"
              >
                {fileName}
              </button>
              {openTabs.length > 1 && (
                <button
                  type="button"
                  title={`Close ${fileName}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onCloseTab(filePath);
                  }}
                  className="p-0.5 rounded-sm text-[#555555] hover:text-[#FFFFFF] hover:bg-[#1E1E1E] opacity-70 group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}

export default TabBar;
