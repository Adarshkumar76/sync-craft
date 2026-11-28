import React from 'react';

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="w-full max-w-5xl mx-auto pt-8 border-t border-[#1F1F1F]">
      <div className="text-left mb-8">
        <div className="text-xs font-mono text-[#737373] uppercase tracking-wider mb-1.5">
          Core Mechanics
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#FFFFFF]">
          How Sync-Craft Works
        </h2>
        <p className="text-xs sm:text-sm text-[#888888] mt-1 max-w-xl">
          A deterministic collaboration model that guarantees document consistency under any network condition.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-6 text-xs">
        {/* Pillar 1 */}
        <div className="p-4 sm:p-5 rounded-sm border border-[#262626] bg-[#0A0A0A] flex flex-col justify-between">
          <div>
            <div className="text-xs font-mono font-bold text-[#FFFFFF] mb-2.5 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-[#171717] border border-[#333333] inline-flex items-center justify-center text-[10px]">1</span>
              <span>Local-First Write</span>
            </div>
            <p className="text-[#888888] leading-relaxed">
              Every keystroke writes directly into browser IndexedDB (<code className="text-[#FFFFFF]">y-indexeddb</code>) before network dispatch. If your connection drops, you keep typing with zero latency.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-[#1F1F1F] font-mono text-[10px] text-[#525252]">
            Sub-millisecond write log
          </div>
        </div>

        {/* Pillar 2 */}
        <div className="p-4 sm:p-5 rounded-sm border border-[#262626] bg-[#0A0A0A] flex flex-col justify-between">
          <div>
            <div className="text-xs font-mono font-bold text-[#FFFFFF] mb-2.5 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-[#171717] border border-[#333333] inline-flex items-center justify-center text-[10px]">2</span>
              <span>Binary Vector Sync</span>
            </div>
            <p className="text-[#888888] leading-relaxed">
              Edits stream through binary WebSockets as compact <code className="text-[#FFFFFF]">Uint8Array</code> state vectors. Yjs CRDTs guarantee mathematical convergence without central lock contention.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-[#1F1F1F] font-mono text-[10px] text-[#525252]">
            Deterministic convergence
          </div>
        </div>

        {/* Pillar 3 */}
        <div className="p-4 sm:p-5 rounded-sm border border-[#262626] bg-[#0A0A0A] flex flex-col justify-between">
          <div>
            <div className="text-xs font-mono font-bold text-[#FFFFFF] mb-2.5 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-[#171717] border border-[#333333] inline-flex items-center justify-center text-[10px]">3</span>
              <span>Sandboxed Execution</span>
            </div>
            <p className="text-[#888888] leading-relaxed">
              When you run code, all project files and entrypoints are packaged and dispatched to self-hosted Piston Docker containers with strict memory limits and batch stdin.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-[#1F1F1F] font-mono text-[10px] text-[#525252]">
            Isolated cgroup sandbox
          </div>
        </div>
      </div>
    </section>
  );
}
