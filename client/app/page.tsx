import Link from "next/link";
import { Terminal, Code2, Cpu, ArrowRight } from "lucide-react";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8 bg-[#000000] text-[#EDEDED]">
      <div className="max-w-3xl w-full text-center space-y-8">
        {/* Architecture Pill */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-sm border border-[#333333] bg-[#0A0A0A] text-[#A3A3A3] text-xs font-mono tracking-wider">
          <span>PHASE 2 READY: MONACO CRDT CORE ACTIVE</span>
        </div>

        {/* Headline */}
        <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight text-[#FFFFFF]">
          Sync-Craft
        </h1>

        {/* Mission Statement */}
        <p className="text-base md:text-lg text-[#888888] max-w-xl mx-auto leading-relaxed font-sans">
          Offline-first, browser-based, real-time collaborative IDE powered by deterministic CRDTs, in-browser streaming terminal, and sandboxed multi-language execution.
        </p>

        {/* Call to Action: Open Sandbox Workspace */}
        <div className="pt-2">
          <Link
            href="/workspace/demo-sandbox"
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#FFFFFF] text-[#000000] hover:bg-[#E5E5E5] font-semibold text-sm rounded-sm transition-colors shadow-sm"
          >
            <span>Launch Editor Sandbox</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Feature Highlights - Strict Monochrome */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-6 text-left">
          <div className="p-4 rounded-sm border border-[#262626] bg-[#0A0A0A]">
            <div className="w-8 h-8 rounded-sm bg-[#171717] text-[#FFFFFF] flex items-center justify-center mb-3 border border-[#333333]">
              <Code2 className="w-4 h-4" />
            </div>
            <h3 className="text-xs font-semibold text-[#FFFFFF] uppercase tracking-wider font-mono">Monaco & CRDT</h3>
            <p className="text-xs text-[#737373] mt-1.5 leading-relaxed">
              Deterministic Yjs synchronization with client-scoped UndoManager and IndexedDB offline persistence.
            </p>
          </div>

          <div className="p-4 rounded-sm border border-[#262626] bg-[#0A0A0A]">
            <div className="w-8 h-8 rounded-sm bg-[#171717] text-[#FFFFFF] flex items-center justify-center mb-3 border border-[#333333]">
              <Terminal className="w-4 h-4" />
            </div>
            <h3 className="text-xs font-semibold text-[#FFFFFF] uppercase tracking-wider font-mono">Piston Sandbox</h3>
            <p className="text-xs text-[#737373] mt-1.5 leading-relaxed">
              Multi-file execution runner connected to Xterm.js streaming terminal with batch stdin.
            </p>
          </div>

          <div className="p-4 rounded-sm border border-[#262626] bg-[#0A0A0A]">
            <div className="w-8 h-8 rounded-sm bg-[#171717] text-[#FFFFFF] flex items-center justify-center mb-3 border border-[#333333]">
              <Cpu className="w-4 h-4" />
            </div>
            <h3 className="text-xs font-semibold text-[#FFFFFF] uppercase tracking-wider font-mono">AI Peer & Replay</h3>
            <p className="text-xs text-[#737373] mt-1.5 leading-relaxed">
              Native CRDT peer node with incremental delta streaming, chaos simulator, and time-travel replay.
            </p>
          </div>
        </div>

        {/* Status Bar */}
        <div className="pt-6 flex items-center justify-center gap-4 text-[11px] text-[#555555] font-mono">
          <span>Client: :3000</span>
          <span>•</span>
          <span>Gateway: :5000</span>
          <span>•</span>
          <span>Piston: :2000</span>
        </div>
      </div>
    </main>
  );
}
