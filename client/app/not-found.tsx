import React from 'react';
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#000000] text-[#EDEDED] font-mono px-4 text-center selection:bg-[#262626]">
      <div className="inline-flex items-center gap-2 mb-4 px-2.5 py-1 rounded-sm bg-[#141414] border border-[#262626] text-xs text-[#888888]">
        <span>ERROR 404</span>
      </div>
      <h1 className="text-3xl sm:text-4xl font-bold text-[#FFFFFF] mb-3 font-sans">
        Page Not Found
      </h1>
      <p className="text-xs sm:text-sm text-[#737373] max-w-sm mb-6 leading-relaxed">
        The requested workspace or URL does not exist or has been moved.
      </p>
      <div className="flex items-center gap-3">
        <Link
          href="/"
          className="px-4 py-2 bg-[#FFFFFF] hover:bg-[#E5E5E5] text-[#000000] text-xs font-semibold rounded-sm transition-colors font-sans"
        >
          Return Home
        </Link>
        <Link
          href="/workspace/demo-sandbox"
          className="px-4 py-2 bg-[#0A0A0A] hover:bg-[#141414] text-[#EDEDED] text-xs font-medium rounded-sm border border-[#262626] transition-colors font-sans"
        >
          Launch Sandbox
        </Link>
      </div>
    </div>
  );
}
