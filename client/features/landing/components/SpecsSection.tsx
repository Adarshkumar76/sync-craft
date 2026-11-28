import React from 'react';

export function SpecsSection() {
  return (
    <section id="specs" className="w-full max-w-5xl mx-auto pt-8 border-t border-[#1F1F1F]">
      <div className="text-left mb-6">
        <div className="text-xs font-mono text-[#737373] uppercase tracking-wider mb-1.5">
          Technical Stack
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#FFFFFF]">
          System Specifications
        </h2>
      </div>

      <div className="border border-[#262626] rounded-sm bg-[#0A0A0A] overflow-hidden text-xs font-mono">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#1F1F1F]">
          <div className="p-4">
            <div className="text-[#525252] text-[10px] uppercase">Frontend</div>
            <div className="text-[#FFFFFF] font-medium mt-1">Next.js 14 App Router</div>
            <div className="text-[#737373] text-[11px] mt-0.5">React 18 &bull; Tailwind</div>
          </div>
          <div className="p-4">
            <div className="text-[#525252] text-[10px] uppercase">CRDT Core</div>
            <div className="text-[#FFFFFF] font-medium mt-1">Yjs + y-monaco</div>
            <div className="text-[#737373] text-[11px] mt-0.5">y-indexeddb &bull; y-websocket</div>
          </div>
          <div className="p-4">
            <div className="text-[#525252] text-[10px] uppercase">Editor</div>
            <div className="text-[#FFFFFF] font-medium mt-1">Monaco Editor</div>
            <div className="text-[#737373] text-[11px] mt-0.5">Local offline workers</div>
          </div>
          <div className="p-4">
            <div className="text-[#525252] text-[10px] uppercase">Execution</div>
            <div className="text-[#FFFFFF] font-medium mt-1">Piston Docker</div>
            <div className="text-[#737373] text-[11px] mt-0.5">Xterm.js ANSI terminal</div>
          </div>
        </div>
      </div>
    </section>
  );
}
