'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/features/auth';
import { SyncCraftLogo } from './Logo';
import { ArrowRight, ExternalLink, LogOut, Menu, Settings, User, X } from 'lucide-react';

export function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const desktopMenuRef = useRef<HTMLDivElement | null>(null);
  const mobileUserMenuRef = useRef<HTMLDivElement | null>(null);
  const { user, isLoading, logout } = useAuth();
  const avatarLetter = (user?.username || user?.email || '').trim().charAt(0).toUpperCase();

  useEffect(() => {
    if (!userMenuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const inDesktop = desktopMenuRef.current?.contains(target);
      const inMobile = mobileUserMenuRef.current?.contains(target);
      if (!inDesktop && !inMobile) {
        setUserMenuOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setUserMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [userMenuOpen]);

  const handleLogout = async () => {
    setUserMenuOpen(false);
    setMobileMenuOpen(false);
    await logout();
  };

  const renderUserMenuCard = () => {
    if (!user || !userMenuOpen) return null;
    return (
      <div
        role="menu"
        className="absolute right-0 top-10 w-56 bg-[#0A0A0A] border border-[#262626] rounded-sm shadow-2xl py-1 z-50"
      >
        <div className="px-3 py-2 border-b border-[#1E1E1E]">
          <p className="text-xs font-semibold text-[#FFFFFF] truncate">{user.username}</p>
          <p className="text-[11px] font-mono text-[#737373] truncate">{user.email}</p>
        </div>

        <div className="py-1">
          <Link
            href="/dashboard"
            role="menuitem"
            onClick={() => setUserMenuOpen(false)}
            className="flex items-center gap-2 px-3 py-1.5 text-xs text-[#CCCCCC] hover:text-[#FFFFFF] hover:bg-[#141414] transition-colors"
          >
            <User className="w-3.5 h-3.5 text-[#888888]" />
            <span>Profile</span>
          </Link>
          <Link
            href="/dashboard"
            role="menuitem"
            onClick={() => setUserMenuOpen(false)}
            className="flex items-center gap-2 px-3 py-1.5 text-xs text-[#CCCCCC] hover:text-[#FFFFFF] hover:bg-[#141414] transition-colors"
          >
            <Settings className="w-3.5 h-3.5 text-[#888888]" />
            <span>Settings</span>
          </Link>
        </div>

        <div className="border-t border-[#1E1E1E] pt-1">
          <button
            type="button"
            role="menuitem"
            onClick={() => void handleLogout()}
            className="flex items-center gap-2 w-full px-3 py-1.5 text-left text-xs text-[#EF4444] hover:bg-[#141414] transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Log out</span>
          </button>
        </div>
      </div>
    );
  };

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

            {user ? (
              <div className="relative" ref={desktopMenuRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((prev) => !prev)}
                  title={`Account menu (${user.username})`}
                  aria-label={`Account menu (${user.username})`}
                  aria-expanded={userMenuOpen}
                  className="flex items-center justify-center w-7 h-7 rounded-full bg-[#141414] hover:bg-[#1E1E1E] text-[#FFFFFF] font-mono font-semibold text-xs border border-[#333333] hover:border-[#FFFFFF] transition-colors"
                >
                  {avatarLetter}
                </button>
                {renderUserMenuCard()}
              </div>
            ) : !isLoading ? (
              <Link
                href="/auth"
                className="px-3 py-1.5 bg-[#0A0A0A] hover:bg-[#141414] text-[#EDEDED] font-medium text-xs border border-[#262626] hover:border-[#404040] rounded-sm transition-colors font-sans"
              >
                Sign In
              </Link>
            ) : null}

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
            {user ? (
              <div className="relative" ref={mobileUserMenuRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((prev) => !prev)}
                  title={`Account menu (${user.username})`}
                  aria-label={`Account menu (${user.username})`}
                  aria-expanded={userMenuOpen}
                  className="flex items-center justify-center w-7 h-7 rounded-full bg-[#141414] text-[#FFFFFF] border border-[#333333] font-mono font-semibold text-xs"
                >
                  {avatarLetter}
                </button>
                {renderUserMenuCard()}
              </div>
            ) : !isLoading ? (
              <Link
                href="/auth"
                className="px-2.5 py-1 bg-[#0A0A0A] text-[#EDEDED] border border-[#262626] font-medium text-xs rounded-sm"
              >
                Sign In
              </Link>
            ) : null}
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
