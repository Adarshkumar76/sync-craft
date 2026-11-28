'use client';

import React from 'react';
import {
  Navbar,
  HeroSection,
  InteractiveCodeDemo,
  HowItWorksSection,
  ArchitectureSection,
  SpecsSection,
  Footer
} from '@/features/landing';

export default function Home() {
  return (
    <div className="min-h-screen bg-[#000000] text-[#EDEDED] font-sans selection:bg-[#262626] selection:text-[#FFFFFF] flex flex-col justify-between">
      {/* 1. Responsive Navigation Bar */}
      <Navbar />

      {/* 2. Main Body Content (Expansive max-w-6xl container with smooth responsive spacing) */}
      <main className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 sm:space-y-16 py-6 sm:py-10 flex-1">
        <HeroSection />
        <InteractiveCodeDemo />
        <HowItWorksSection />
        <ArchitectureSection />
        <SpecsSection />
      </main>

      {/* 3. Minimalist Open Source Footer */}
      <Footer />
    </div>
  );
}
