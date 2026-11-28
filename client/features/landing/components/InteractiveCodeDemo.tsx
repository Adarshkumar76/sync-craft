import React from 'react';
import {
  FolderOpen,
  FileCode,
  FileText,
  ChevronDown,
  Terminal,
  Files,
  Search,
  GitBranch,
  Settings,
  X,
  Maximize2,
  Minus,
  Square
} from 'lucide-react';

export function InteractiveCodeDemo() {
  return (
    <section id="demo" className="w-full max-w-5xl mx-auto select-none pointer-events-none">
      {/* Outer Mock Window Container */}
      <div className="rounded-sm border border-[#262626] bg-[#0A0A0A] overflow-hidden shadow-2xl">
        {/* 1. Top Window Frame Header */}
        <div className="flex items-center justify-between h-9 px-3.5 bg-[#0D0D0D] border-b border-[#262626] text-xs font-mono">
          {/* Window Control Dots */}
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#262626] border border-[#404040]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#262626] border border-[#404040]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#262626] border border-[#404040]" />
            <span className="text-[#333333] mx-1">|</span>
            <span className="text-[#888888] text-[11px] font-sans font-medium">sync-craft-ide</span>
          </div>

          {/* Centered Breadcrumb / Project Identifier */}
          <div className="hidden md:flex items-center gap-1.5 text-[11px] text-[#737373]">
            <span>workspace</span>
            <span>/</span>
            <span>src</span>
            <span>/</span>
            <span className="text-[#EDEDED] font-semibold">main.py</span>
          </div>

          {/* Right Status Indicator */}
          <div className="flex items-center gap-2 text-[10px] text-[#A3A3A3]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#FFFFFF] animate-pulse" />
            <span className="font-mono text-[#888888] hidden sm:inline">2 PEERS ONLINE &bull; CRDT SYNCED</span>
          </div>
        </div>

        {/* 2. Main IDE Workspace Body (Activity Bar + Sidebar + Editor/Terminal) */}
        <div className="flex flex-col lg:flex-row min-h-[460px]">
          {/* Left Vertical Activity Bar (Slim icon strip) */}
          <div className="hidden sm:flex flex-col justify-between items-center w-10 bg-[#080808] border-r border-[#1F1F1F] py-3 text-[#525252]">
            <div className="flex flex-col items-center gap-4 w-full">
              <div className="w-full flex justify-center py-1 text-[#FFFFFF] border-l-2 border-[#FFFFFF]">
                <Files className="w-4 h-4" />
              </div>
              <div className="w-full flex justify-center py-1 hover:text-[#888888]">
                <Search className="w-4 h-4" />
              </div>
              <div className="w-full flex justify-center py-1 hover:text-[#888888]">
                <GitBranch className="w-4 h-4" />
              </div>
            </div>
            <div className="w-full flex justify-center py-1 hover:text-[#888888]">
              <Settings className="w-4 h-4" />
            </div>
          </div>

          {/* Left File Explorer Sidebar */}
          <div className="w-full lg:w-52 bg-[#090909] border-b lg:border-b-0 lg:border-r border-[#1F1F1F] flex flex-col justify-between font-mono text-xs">
            <div>
              {/* Explorer Header */}
              <div className="px-3.5 py-2.5 text-[10px] text-[#737373] uppercase tracking-wider font-semibold border-b border-[#1A1A1A]">
                Explorer: Workspace
              </div>

              {/* File Tree */}
              <div className="py-2 text-[11px] space-y-0.5">
                {/* Folder: src */}
                <div className="px-3 py-1 flex items-center gap-1.5 text-[#A3A3A3] font-medium">
                  <ChevronDown className="w-3 h-3 text-[#525252]" />
                  <FolderOpen className="w-3.5 h-3.5 text-[#EDEDED]" />
                  <span>src</span>
                </div>

                {/* File: main.py (Active File) */}
                <div className="pl-7 pr-3 py-1.5 flex items-center justify-between bg-[#141414] border-l-2 border-[#FFFFFF] text-[#FFFFFF] font-semibold">
                  <div className="flex items-center gap-1.5">
                    <FileCode className="w-3.5 h-3.5 text-[#FFFFFF]" />
                    <span>main.py</span>
                  </div>
                  <span className="w-1.5 h-1.5 rounded-full bg-[#EDEDED]" title="Active File" />
                </div>

                {/* File: crdt_sync.py */}
                <div className="pl-7 pr-3 py-1 flex items-center gap-1.5 text-[#737373] hover:text-[#EDEDED]">
                  <FileCode className="w-3.5 h-3.5 text-[#525252]" />
                  <span>crdt_sync.py</span>
                </div>

                {/* File: utils.py */}
                <div className="pl-7 pr-3 py-1 flex items-center gap-1.5 text-[#737373] hover:text-[#EDEDED]">
                  <FileCode className="w-3.5 h-3.5 text-[#525252]" />
                  <span>utils.py</span>
                </div>

                {/* Root Files */}
                <div className="pl-4 pr-3 py-1 flex items-center gap-1.5 text-[#737373]">
                  <FileText className="w-3.5 h-3.5 text-[#525252]" />
                  <span>piston.json</span>
                </div>
                <div className="pl-4 pr-3 py-1 flex items-center gap-1.5 text-[#737373]">
                  <FileText className="w-3.5 h-3.5 text-[#525252]" />
                  <span>README.md</span>
                </div>
              </div>
            </div>

            {/* Collaborators Roster in Sidebar */}
            <div className="p-3 border-t border-[#1A1A1A] bg-[#070707] text-[10px]">
              <div className="text-[#525252] uppercase tracking-wider mb-2 font-semibold">
                Collaborators (2)
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-[#EDEDED]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FFFFFF]" />
                  <span>Adarsh (You)</span>
                  <span className="text-[#525252] text-[9px] ml-auto">Host</span>
                </div>
                <div className="flex items-center gap-2 text-[#A3A3A3]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#888888]" />
                  <span>Alex (Peer)</span>
                  <span className="text-[#525252] text-[9px] ml-auto">Ln 7</span>
                </div>
              </div>
            </div>
          </div>

          {/* Center/Right: Monaco Editor Buffer + Bottom Terminal */}
          <div className="flex-1 flex flex-col bg-[#000000]">
            {/* Editor Tabs Bar */}
            <div className="flex items-center justify-between bg-[#0A0A0A] border-b border-[#1F1F1F] font-mono text-xs">
              <div className="flex items-center">
                {/* Active Tab */}
                <div className="flex items-center gap-2 px-3.5 py-2 bg-[#000000] border-t-2 border-[#FFFFFF] border-r border-[#1F1F1F] text-[#FFFFFF] font-medium">
                  <FileCode className="w-3.5 h-3.5 text-[#FFFFFF]" />
                  <span>main.py</span>
                  <X className="w-3 h-3 text-[#525252] ml-1" />
                </div>
                {/* Inactive Tab */}
                <div className="hidden sm:flex items-center gap-2 px-3.5 py-2 bg-[#0A0A0A] border-r border-[#1F1F1F] text-[#737373]">
                  <FileCode className="w-3.5 h-3.5 text-[#525252]" />
                  <span>crdt_sync.py</span>
                </div>
                {/* Inactive Tab 2 */}
                <div className="hidden md:flex items-center gap-2 px-3.5 py-2 bg-[#0A0A0A] border-r border-[#1F1F1F] text-[#737373]">
                  <FileCode className="w-3.5 h-3.5 text-[#525252]" />
                  <span>utils.py</span>
                </div>
              </div>

              {/* Breadcrumb Info on Right */}
              <div className="px-3 text-[10px] text-[#525252] hidden sm:block">
                UTF-8 &bull; Python 3.10 &bull; Spaces: 4
              </div>
            </div>

            {/* Stylized Code Editor Area (Non-clickable, Pristine Syntax Presentation) */}
            <div className="p-4 sm:p-5 font-mono text-xs sm:text-sm leading-relaxed overflow-x-auto flex-1 bg-[#000000]">
              <div className="table w-full">
                {/* Line 1 */}
                <div className="table-row">
                  <span className="table-cell pr-4 text-right text-[#404040] select-none w-8">1</span>
                  <span className="table-cell text-[#525252]"># Sync-Craft: Offline-first CRDT collaborative workspace</span>
                </div>

                {/* Line 2 */}
                <div className="table-row">
                  <span className="table-cell pr-4 text-right text-[#404040] select-none">2</span>
                  <span className="table-cell">
                    <span className="text-[#888888]">from</span> <span className="text-[#EDEDED]">crdt_sync</span> <span className="text-[#888888]">import</span> <span className="text-[#FFFFFF]">IndexedDbSync</span>, <span className="text-[#FFFFFF]">PeerConnection</span>
                  </span>
                </div>

                {/* Line 3 */}
                <div className="table-row">
                  <span className="table-cell pr-4 text-right text-[#404040] select-none">3</span>
                  <span className="table-cell text-transparent select-none">.</span>
                </div>

                {/* Line 4 */}
                <div className="table-row">
                  <span className="table-cell pr-4 text-right text-[#404040] select-none">4</span>
                  <span className="table-cell">
                    <span className="text-[#888888]">def</span> <span className="text-[#FFFFFF] font-semibold">execute_collaborative_run</span>(room_id: <span className="text-[#A3A3A3]">str</span>):
                  </span>
                </div>

                {/* Line 5 */}
                <div className="table-row">
                  <span className="table-cell pr-4 text-right text-[#404040] select-none">5</span>
                  <span className="table-cell pl-4 text-[#737373]">
                    <span className="text-[#525252]">&quot;&quot;&quot;Local write-ahead store persists keystrokes before network dispatch.&quot;&quot;&quot;</span>
                  </span>
                </div>

                {/* Line 6 */}
                <div className="table-row">
                  <span className="table-cell pr-4 text-right text-[#404040] select-none">6</span>
                  <span className="table-cell pl-4">
                    <span className="text-[#EDEDED]">session</span> = <span className="text-[#FFFFFF]">IndexedDbSync</span>(room_id=room_id, write_ahead=<span className="text-[#EDEDED]">True</span>)
                  </span>
                </div>

                {/* Line 7 - Collaborative Peer Cursor on Alex */}
                <div className="table-row bg-[#111111]/60">
                  <span className="table-cell pr-4 text-right text-[#737373] select-none">7</span>
                  <span className="table-cell pl-4">
                    <span className="text-[#888888]">return</span> session.<span className="text-[#FFFFFF]">dispatch_payload</span>(entrypoint=<span className="text-[#A3A3A3]">&quot;src/main.py&quot;</span>)
                    {/* Collaborative cursor marker */}
                    <span className="inline-flex items-center ml-1 relative">
                      <span className="w-0.5 h-4 bg-[#FFFFFF] animate-pulse inline-block align-middle" />
                      <span className="inline-block px-1 py-0.2 bg-[#262626] text-[9px] text-[#EDEDED] rounded-sm font-sans uppercase font-bold ml-0.5 select-none">
                        Alex
                      </span>
                    </span>
                  </span>
                </div>

                {/* Line 8 */}
                <div className="table-row">
                  <span className="table-cell pr-4 text-right text-[#404040] select-none">8</span>
                  <span className="table-cell text-transparent select-none">.</span>
                </div>

                {/* Line 9 */}
                <div className="table-row">
                  <span className="table-cell pr-4 text-right text-[#404040] select-none">9</span>
                  <span className="table-cell">
                    <span className="text-[#888888]">if</span> __name__ == <span className="text-[#A3A3A3]">&quot;__main__&quot;</span>:
                  </span>
                </div>

                {/* Line 10 */}
                <div className="table-row">
                  <span className="table-cell pr-4 text-right text-[#404040] select-none">10</span>
                  <span className="table-cell pl-4">
                    <span className="text-[#FFFFFF]">execute_collaborative_run</span>(<span className="text-[#A3A3A3]">&quot;demo-sandbox&quot;</span>)
                  </span>
                </div>
              </div>
            </div>

            {/* 3. Bottom Mock Terminal Panel */}
            <div className="border-t border-[#1F1F1F] bg-[#070707] font-mono text-xs">
              {/* Terminal Header Bar */}
              <div className="flex items-center justify-between px-3.5 py-1.5 bg-[#0C0C0C] border-b border-[#1A1A1A] text-[11px]">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1.5 text-[#FFFFFF] font-semibold border-b-2 border-[#FFFFFF] pb-0.5">
                    <Terminal className="w-3.5 h-3.5" />
                    <span>TERMINAL</span>
                  </div>
                  <div className="text-[#666666] hover:text-[#A3A3A3] pb-0.5">
                    OUTPUT
                  </div>
                  <div className="text-[#666666] hover:text-[#A3A3A3] pb-0.5">
                    PROBLEMS <span className="text-[10px] text-[#525252]">(0)</span>
                  </div>
                  <div className="hidden sm:block text-[#666666] hover:text-[#A3A3A3] pb-0.5">
                    CRDT DEBUG
                  </div>
                </div>

                {/* Window Min/Max Actions */}
                <div className="flex items-center gap-2 text-[#525252]">
                  <Minus className="w-3 h-3 hover:text-[#EDEDED]" />
                  <Square className="w-2.5 h-2.5 hover:text-[#EDEDED]" />
                  <X className="w-3 h-3 hover:text-[#EDEDED]" />
                </div>
              </div>

              {/* Terminal Log Console */}
              <div className="p-3.5 text-[11px] leading-relaxed space-y-1 text-[#888888] overflow-x-auto">
                <div className="text-[#FFFFFF] font-semibold flex items-center gap-1.5">
                  <span className="text-[#737373]">sync-craft@sandbox:~/workspace$</span>
                  <span>python src/main.py</span>
                </div>
                <div className="text-[#737373]">
                  [Piston Sandbox] Bundling 3 workspace files: main.py, crdt_sync.py, utils.py
                </div>
                <div className="text-[#888888]">
                  [CRDT Wire] State vector synchronized across 2 connected peers (42 B Uint8Array)
                </div>
                <div className="text-[#EDEDED]">
                  [Execution] Local write-ahead store hydrated: demo-sandbox
                </div>
                <div className="text-[#737373]">
                  [Process finished with exit code 0]
                </div>
                <div className="flex items-center gap-1 text-[#FFFFFF] pt-0.5">
                  <span className="text-[#737373]">sync-craft@sandbox:~/workspace$</span>
                  <span className="w-2 h-3.5 bg-[#FFFFFF] animate-pulse inline-block" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
