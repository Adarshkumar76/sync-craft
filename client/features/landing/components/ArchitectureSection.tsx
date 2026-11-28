import React from 'react';
import { Code2, Database, Laptop, FolderTree } from 'lucide-react';

export function ArchitectureSection() {
  return (
    <section id="architecture" className="w-full max-w-5xl mx-auto pt-8 border-t border-[#1F1F1F]">
      <div className="text-left mb-8">
        <div className="text-xs font-mono text-[#737373] uppercase tracking-wider mb-1.5">
          Architecture
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#FFFFFF]">
          Non-Negotiable Engineering Invariants
        </h2>
        <p className="text-xs sm:text-sm text-[#888888] mt-1">
          Built to avoid the classic failure modes of collaborative web editors.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6 text-xs">
        {/* Card 1 */}
        <div className="p-4 sm:p-5 rounded-sm border border-[#262626] bg-[#0A0A0A] flex flex-col justify-between">
          <div>
            <div className="w-7 h-7 rounded-sm bg-[#171717] border border-[#333333] flex items-center justify-center text-[#FFFFFF] mb-3">
              <Code2 className="w-3.5 h-3.5" />
            </div>
            <h3 className="text-xs sm:text-sm font-semibold text-[#FFFFFF] uppercase tracking-wider font-mono">
              Client-Scoped Undo Isolation
            </h3>
            <p className="text-xs text-[#737373] mt-1.5 leading-relaxed">
              <code className="text-[#EDEDED]">Y.UndoManager</code> is strictly bounded to the local client ID via <code className="text-[#EDEDED]">trackedOrigins: new Set([doc.clientID])</code>. Pressing Ctrl+Z reverts only your own typing and never deletes a collaborator&apos;s code.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-[#1F1F1F] font-mono text-[10px] text-[#525252]">
            Invariant 4 &bull; Verified in CI
          </div>
        </div>

        {/* Card 2 */}
        <div className="p-4 sm:p-5 rounded-sm border border-[#262626] bg-[#0A0A0A] flex flex-col justify-between">
          <div>
            <div className="w-7 h-7 rounded-sm bg-[#171717] border border-[#333333] flex items-center justify-center text-[#FFFFFF] mb-3">
              <Database className="w-3.5 h-3.5" />
            </div>
            <h3 className="text-xs sm:text-sm font-semibold text-[#FFFFFF] uppercase tracking-wider font-mono">
              IndexedDB Write-Ahead Persistence
            </h3>
            <p className="text-xs text-[#737373] mt-1.5 leading-relaxed">
              Every keystroke saves immediately to browser IndexedDB before network dispatch. Airplane mode, accidental browser reload, or power loss: workspaces rehydrate instantly with zero loss.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-[#1F1F1F] font-mono text-[10px] text-[#525252]">
            Invariant 2 &bull; Verified in CI
          </div>
        </div>

        {/* Card 3 */}
        <div className="p-4 sm:p-5 rounded-sm border border-[#262626] bg-[#0A0A0A] flex flex-col justify-between">
          <div>
            <div className="w-7 h-7 rounded-sm bg-[#171717] border border-[#333333] flex items-center justify-center text-[#FFFFFF] mb-3">
              <Laptop className="w-3.5 h-3.5" />
            </div>
            <h3 className="text-xs sm:text-sm font-semibold text-[#FFFFFF] uppercase tracking-wider font-mono">
              Zero-CDN Local Monaco Runtime
            </h3>
            <p className="text-xs text-[#737373] mt-1.5 leading-relaxed">
              Monaco editor workers are loaded exclusively from local application assets in <code className="text-[#EDEDED]">/public/monaco-editor/min/vs</code>. Never relies on third-party CDNs to start editing.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-[#1F1F1F] font-mono text-[10px] text-[#525252]">
            Invariant 1 &bull; Air-gap safe
          </div>
        </div>

        {/* Card 4 */}
        <div className="p-4 sm:p-5 rounded-sm border border-[#262626] bg-[#0A0A0A] flex flex-col justify-between">
          <div>
            <div className="w-7 h-7 rounded-sm bg-[#171717] border border-[#333333] flex items-center justify-center text-[#FFFFFF] mb-3">
              <FolderTree className="w-3.5 h-3.5" />
            </div>
            <h3 className="text-xs sm:text-sm font-semibold text-[#FFFFFF] uppercase tracking-wider font-mono">
              Lazy Socket Connection Control
            </h3>
            <p className="text-xs text-[#737373] mt-1.5 leading-relaxed">
              Opening 10 files in a workspace maintains exactly 1 active WebSocket connection. Connections are swapped lazily while preserving in-memory Yjs documents and cursor view-states.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-[#1F1F1F] font-mono text-[10px] text-[#525252]">
            Task 2.8 &bull; Verified in CI
          </div>
        </div>
      </div>
    </section>
  );
}
