import { Terminal, Code2, Sparkles, Cpu } from "lucide-react";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8 bg-[#090d13] text-[#e6edf3]">
      <div className="max-w-4xl w-full text-center space-y-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-cyan-500/30 bg-cyan-500/10 text-cyan-400 text-xs font-mono tracking-wide mb-2">
          <Sparkles className="w-3.5 h-3.5" />
          <span>PHASE 0 READY: MONOREPO INITIALIZED</span>
        </div>

        <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 via-indigo-300 to-purple-400">
          Sync-Craft
        </h1>

        <p className="text-lg md:text-xl text-neutral-400 max-w-2xl mx-auto leading-relaxed">
          Offline-first, browser-based, real-time collaborative IDE powered by deterministic CRDTs, in-browser streaming terminal, and sandboxed multi-language execution.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-6 text-left">
          <div className="p-5 rounded-xl border border-neutral-800 bg-neutral-900/50 backdrop-blur">
            <div className="w-9 h-9 rounded-lg bg-cyan-500/10 text-cyan-400 flex items-center justify-center mb-3">
              <Code2 className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-semibold text-neutral-200">Monaco & CRDT</h3>
            <p className="text-xs text-neutral-400 mt-1">
              Deterministic Yjs synchronization with client-scoped UndoManager and IndexedDB persistence.
            </p>
          </div>

          <div className="p-5 rounded-xl border border-neutral-800 bg-neutral-900/50 backdrop-blur">
            <div className="w-9 h-9 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center mb-3">
              <Terminal className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-semibold text-neutral-200">Piston Sandbox</h3>
            <p className="text-xs text-neutral-400 mt-1">
              Multi-file execution runner connected to Xterm.js streaming terminal with batch stdin.
            </p>
          </div>

          <div className="p-5 rounded-xl border border-neutral-800 bg-neutral-900/50 backdrop-blur">
            <div className="w-9 h-9 rounded-lg bg-purple-500/10 text-purple-400 flex items-center justify-center mb-3">
              <Cpu className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-semibold text-neutral-200">AI Peer & Replay</h3>
            <p className="text-xs text-neutral-400 mt-1">
              Native CRDT peer node with incremental delta streaming, chaos simulator, and time-travel replay.
            </p>
          </div>
        </div>

        <div className="pt-4 flex items-center justify-center gap-3 text-xs text-neutral-500 font-mono">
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
