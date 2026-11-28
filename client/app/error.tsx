'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[Sync-Craft Runtime Error]:', error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#000000] text-[#EDEDED] font-mono px-4 text-center selection:bg-[#262626]">
      <div className="inline-flex items-center gap-2 mb-4 px-2.5 py-1 rounded-sm bg-[#141414] border border-[#262626] text-xs text-[#888888]">
        <span>APPLICATION ERROR</span>
      </div>
      <h1 className="text-2xl sm:text-3xl font-bold text-[#FFFFFF] mb-3 font-sans">
        Something went wrong
      </h1>
      <p className="text-xs text-[#737373] max-w-md mb-6 leading-relaxed">
        {error.message || 'An unexpected error occurred during client execution.'}
      </p>
      <div className="flex items-center gap-3">
        <button
          onClick={() => reset()}
          className="px-4 py-2 bg-[#1E1E1E] hover:bg-[#2A2A2A] text-[#FFFFFF] text-xs font-semibold rounded-sm border border-[#333333] transition-colors font-sans"
        >
          Try Again
        </button>
        <Link
          href="/"
          className="px-4 py-2 bg-[#FFFFFF] hover:bg-[#E5E5E5] text-[#000000] text-xs font-semibold rounded-sm transition-colors font-sans"
        >
          Return Home
        </Link>
      </div>
    </div>
  );
}
