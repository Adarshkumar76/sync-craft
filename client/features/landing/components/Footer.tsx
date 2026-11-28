import React from 'react';
import Link from 'next/link';
import { SyncCraftLogo } from './Logo';

export function Footer() {
  return (
    <footer className="border-t border-[#1F1F1F] bg-[#050505] text-xs font-mono text-[#737373] py-10 px-4 md:px-8">
      <div className="max-w-5xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-2.5 text-[#FFFFFF] font-medium font-sans">
          <SyncCraftLogo className="w-5 h-5" />
          <span>Sync-Craft</span>
          <span className="text-[#525252]">&bull;</span>
          <span className="text-xs text-[#737373] font-normal">Offline-first collaborative IDE</span>
        </div>

        <div className="flex items-center gap-6 text-[#A3A3A3]">
          <Link href="/workspace/demo-sandbox" className="hover:text-[#FFFFFF] transition-colors">
            Sandbox IDE
          </Link>
          <a
            href="https://github.com/Adarshkumar76/sync-craft"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#FFFFFF] transition-colors"
          >
            GitHub
          </a>
          <span className="text-[#525252]">MIT License</span>
        </div>
      </div>
    </footer>
  );
}
