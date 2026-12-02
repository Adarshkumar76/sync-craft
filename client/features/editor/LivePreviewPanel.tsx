'use client';

import React, { useState } from 'react';
import { ExternalLink, Globe, RefreshCw, Square, X } from 'lucide-react';

export interface LivePreviewPanelProps {
  previewUrl: string;
  onRefresh?: () => void;
  onStop: () => void;
  onClose: () => void;
}

/**
 * Isolated Live Web Preview panel (Task 5.7 / Invariant 5 / Gotcha 9).
 * Uses a separate server-managed port and omits `allow-same-origin` from the iframe
 * sandbox so previewed code cannot access editor cookies, tokens, or Yjs state.
 */
export function LivePreviewPanel({
  previewUrl,
  onRefresh,
  onStop,
  onClose,
}: LivePreviewPanelProps) {
  const [reloadNonce, setReloadNonce] = useState(0);

  const handleRefresh = () => {
    setReloadNonce((n) => n + 1);
    onRefresh?.();
  };

  return (
    <section className="w-[380px] lg:w-[440px] shrink-0 flex flex-col h-full bg-[#050505] border-l border-[#1E1E1E]">
      {/* Preview Toolbar */}
      <div className="flex items-center justify-between h-8 px-3 bg-[#0D0D0D] border-b border-[#1E1E1E] shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <Globe className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
          <span className="text-[11px] font-mono text-[#CCCCCC] truncate">{previewUrl}</span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            title="Refresh preview"
            onClick={handleRefresh}
            className="p-1 text-[#737373] hover:text-[#FFFFFF] transition-colors"
          >
            <RefreshCw className="w-3 h-3" />
          </button>
          <a
            href={previewUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Open in new tab"
            className="p-1 text-[#737373] hover:text-[#FFFFFF] transition-colors"
          >
            <ExternalLink className="w-3 h-3" />
          </a>
          <button
            type="button"
            title="Stop preview server"
            onClick={onStop}
            className="p-1 text-[#737373] hover:text-[#EF4444] transition-colors"
          >
            <Square className="w-3 h-3" />
          </button>
          <button
            type="button"
            title="Close preview panel"
            onClick={onClose}
            className="p-1 text-[#737373] hover:text-[#FFFFFF] transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Isolated Sandbox Iframe */}
      <div className="flex-1 bg-[#FFFFFF] min-h-0">
        <iframe
          key={`${previewUrl}-${reloadNonce}`}
          src={previewUrl}
          title="Sync-Craft Isolated Live Preview"
          sandbox="allow-scripts allow-forms"
          referrerPolicy="no-referrer"
          className="w-full h-full border-0"
        />
      </div>
    </section>
  );
}

export default LivePreviewPanel;
