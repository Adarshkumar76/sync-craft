'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Copy, ExternalLink } from 'lucide-react';

export function HeroSection() {
  const [copiedCmd, setCopiedCmd] = useState(false);

  const handleCopyCmd = () => {
    navigator.clipboard.writeText('npm run verify');
    setCopiedCmd(true);
    setTimeout(() => setCopiedCmd(false), 2000);
  };

  return (
    <section className="relative pt-12 sm:pt-16 pb-8 sm:pb-12 flex flex-col items-center text-center">
      {/* Subtle dot background */}
      <div className="absolute inset-0 bg-dot-pattern opacity-30 pointer-events-none" />

      {/* Concise Borderless Eyebrow (No borders, clean typography) */}
      <div className="relative inline-flex items-center gap-2 mb-5 text-xs font-mono tracking-wider text-[#888888] uppercase select-none">
        <span>Offline-First Collaborative IDE</span>
      </div>

      {/* Main Headline (Responsive typography scaling) */}
      <h1 className="relative text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#FFFFFF] max-w-4xl leading-[1.12] mb-5 font-sans">
        Code together in real time, with or without internet.
      </h1>

      {/* Concise Subtitle */}
      <p className="relative text-sm sm:text-base text-[#888888] max-w-2xl mx-auto leading-relaxed mb-8">
        Sync-Craft is an offline-first collaborative IDE built with deterministic Yjs CRDT synchronization, local IndexedDB write-ahead storage, isolated client undo, and containerized multi-language execution.
      </p>

      {/* Action Button Row */}
      <div className="relative flex flex-wrap items-center justify-center gap-3 mb-10 w-full sm:w-auto">
        <Link
          href="/workspace/demo-sandbox"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#FFFFFF] hover:bg-[#E5E5E5] text-[#000000] font-semibold text-xs rounded-sm transition-colors shadow-sm font-sans"
        >
          <span>Launch Sandbox IDE</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>

        <a
          href="https://github.com/Adarshkumar76/sync-craft"
          target="_blank"
          rel="noopener noreferrer"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#0A0A0A] hover:bg-[#141414] text-[#EDEDED] font-medium text-xs rounded-sm border border-[#262626] transition-colors font-sans"
        >
          <span>View Documentation</span>
          <ExternalLink className="w-3.5 h-3.5 text-[#888888]" />
        </a>

        <button
          onClick={handleCopyCmd}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3 py-2.5 bg-[#0A0A0A] text-[#A3A3A3] hover:text-[#FFFFFF] text-xs font-mono rounded-sm border border-[#262626] hover:border-[#404040] transition-colors"
          title="Copy test verification command"
        >
          <span className="text-[#525252]">$</span>
          <span>npm run verify</span>
          {copiedCmd ? <Check className="w-3 h-3 text-[#FFFFFF]" /> : <Copy className="w-3 h-3" />}
        </button>
      </div>

      {/* Key Invariant Badges (Wider responsive grid) */}
      <div className="relative grid grid-cols-2 lg:grid-cols-4 gap-3 w-full max-w-3xl text-left border-y border-[#1F1F1F] py-3.5 text-xs font-mono">
        <div className="px-2 border-r border-[#1F1F1F]">
          <div className="text-[#525252] text-[10px] uppercase">Storage</div>
          <div className="text-[#FFFFFF] font-medium mt-0.5">IndexedDB Local</div>
        </div>
        <div className="px-2 lg:border-r border-[#1F1F1F]">
          <div className="text-[#525252] text-[10px] uppercase">Wire Protocol</div>
          <div className="text-[#FFFFFF] font-medium mt-0.5">Uint8Array Binary</div>
        </div>
        <div className="px-2 border-r border-[#1F1F1F]">
          <div className="text-[#525252] text-[10px] uppercase">Undo Scope</div>
          <div className="text-[#FFFFFF] font-medium mt-0.5">Peer Isolated</div>
        </div>
        <div className="px-2">
          <div className="text-[#525252] text-[10px] uppercase">Monaco Workers</div>
          <div className="text-[#FFFFFF] font-medium mt-0.5">Local / Zero CDN</div>
        </div>
      </div>
    </section>
  );
}
