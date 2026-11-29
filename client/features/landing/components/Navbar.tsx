'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { SyncCraftLogo } from './Logo';
import { ArrowRight, ExternalLink, Menu, X } from 'lucide-react';

export function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <nav className="sticky top-0 z-50 w-full bg-[#000000]/90 backdrop-blur-md border-b border-[#262626]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">
          {/* Brand Logo & Title */}
          <Link href="/" className="flex items-center gap-2.5 text-[#FFFFFF] group">
            <SyncCraftLogo className="w-6 h-6 group-hover:scale-105 transition-transform" />
            <span className="font-semibold text-sm tracking-tight">Sync-Craft</span>
          </Link>

          {/* Desktop Center Links */}
          <div className="hidden md:flex items-center gap-6 text-xs font-mono text-[#888888]">
            <a href="#" className="hover:text-[#FFFFFF] transition-colors">Home</a>
            <a href="#how-it-works" className="hover:text-[#FFFFFF] transition-colors">How It Works</a>
            <a href="#architecture" className="hover:text-[#FFFFFF] transition-colors">Architecture</a>
            <a href="#specs" className="hover:text-[#FFFFFF] transition-colors">Specs</a>
          </div>

          {/* Desktop Right Actions */}
          <div className="hidden sm:flex items-center gap-3">
            <a
              href="https://github.com/Adarshkumar76/sync-craft"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-2.5 py-1 text-xs text-[#888888] hover:text-[#FFFFFF] hover:bg-[#141414] border border-transparent hover:border-[#262626] rounded-sm transition-all"
              title="GitHub Repository"
            >
              <span>GitHub</span>
              <ExternalLink className="w-3 h-3 text-[#666666]" />
            </a>

            <Link
              href="/auth"
              className="px-3 py-1.5 bg-[#0A0A0A] hover:bg-[#141414] text-[#EDEDED] font-medium text-xs border border-[#262626] hover:border-[#404040] rounded-sm transition-colors font-sans"
            >
              Sign In
            </Link>

            <Link
              href="/dashboard"
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#FFFFFF] hover:bg-[#E5E5E5] text-[#000000] font-semibold text-xs rounded-sm transition-all shadow-sm font-sans"
            >
              <span>Open IDE</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex sm:hidden items-center gap-2">
            <Link
              href="/auth"
              className="px-2.5 py-1 bg-[#0A0A0A] text-[#EDEDED] border border-[#262626] font-medium text-xs rounded-sm"
            >
              Sign In
            </Link>
            <Link
              href="/dashboard"
              className="px-2.5 py-1 bg-[#FFFFFF] text-[#000000] font-semibold text-xs rounded-sm"
            >
              IDE
            </Link>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-1.5 text-[#888888] hover:text-[#FFFFFF] rounded-sm focus:outline-none"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Dropdown Menu */}
      {mobileMenuOpen && (
        <div className="sm:hidden border-b border-[#262626] bg-[#0A0A0A] px-4 pt-2 pb-4 space-y-2 font-mono text-xs text-[#A3A3A3]">
          <a
            href="#"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-1.5 hover:text-[#FFFFFF]"
          >
            Home
          </a>
          <a
            href="#how-it-works"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-1.5 hover:text-[#FFFFFF]"
          >
            How It Works
          </a>
          <a
            href="#architecture"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-1.5 hover:text-[#FFFFFF]"
          >
            Architecture
          </a>
          <a
            href="#specs"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-1.5 hover:text-[#FFFFFF]"
          >
            Specs
          </a>
          <a
            href="https://github.com/Adarshkumar76/sync-craft"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 pt-2 border-t border-[#1F1F1F] text-[#888888] hover:text-[#FFFFFF]"
          >
            <span>GitHub Repository</span>
            <ExternalLink className="w-3 h-3 text-[#666666]" />
          </a>
        </div>
      )}
    </nav>
  );
}
