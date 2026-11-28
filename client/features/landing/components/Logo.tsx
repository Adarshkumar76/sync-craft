import React from 'react';

/**
 * Exact unified SVG Logo for Sync-Craft.
 * Features two synchronized brackets converging on a central deterministic core.
 */
export function SyncCraftLogo({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
      <rect width="48" height="48" rx="10" fill="#0A0A0A" stroke="#262626" strokeWidth="1.5" />
      <path d="M18 16L11 24L18 32" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M30 16L37 24L30 32" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M24 19L28 24L24 29L20 24Z" fill="#FFFFFF" />
    </svg>
  );
}
