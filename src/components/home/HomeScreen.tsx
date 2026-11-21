'use client';

import React, { useState, useEffect } from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { WritingInput } from './WritingInput';
import { WritingTypeSelector } from './WritingTypeSelector';
import { RecentDocuments } from './RecentDocuments';
import { ChevronDown, Sparkles } from 'lucide-react';

export const HomeScreen: React.FC = () => {
  const { userProfile } = useMunshiStore();

  const [heading, setHeading] = useState('What would you like to write today?');
  const [subheading, setSubheading] = useState(
    'Speak or write in your mother tongue — Munshi transforms it into an official document.'
  );

  useEffect(() => {
    const firstName = userProfile.fullName ? userProfile.fullName.trim().split(' ')[0] : '';

    const personalizedHeadings = firstName
      ? [
          `What would you like to draft today, ${firstName}?`,
          `Good day, ${firstName}. What shall we write?`,
          `Ready to craft your next document, ${firstName}?`,
          `Speak your mind, ${firstName} — Munshi will handle the rest.`,
        ]
      : [
          'What would you like to write today?',
          'From a rough thought to an official document.',
          'Speak in your language — draft in formal English.',
          'Boliye, dikhaiye, likhiye — Speak it, show it, write it.',
          'Grievances, RTI requests & formal letters made simple.',
        ];

    const subheadings = [
      'Speak or write in your mother tongue — Munshi transforms it into an official document.',
      'From a spoken voice note or a photo of a notice to an authoritative, ready-to-send document.',
      'Describe your issue in everyday words. Munshi structures facts, discovers recipients, and drafts.',
      'Powered by Sarvam AI: Saaras speech recognition, Vision OCR, and Bulbul text-to-speech.',
    ];

    const randomHeading =
      personalizedHeadings[Math.floor(Math.random() * personalizedHeadings.length)];
    const randomSubheading = subheadings[Math.floor(Math.random() * subheadings.length)];

    setHeading(randomHeading);
    setSubheading(randomSubheading);
  }, [userProfile.fullName]);

  const scrollToRecent = () => {
    const el = document.getElementById('home-recent-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="w-full flex flex-col items-center">
      {/* 1. Full-Height Hero Chat & Prompt Surface (Initial Viewport) */}
      <section
        id="home-hero-section"
        className="w-full min-h-[calc(100vh-3.5rem)] flex flex-col items-center justify-between px-4 sm:px-6 py-6 sm:py-8 max-w-[840px] mx-auto select-none"
      >
        <div className="w-full flex-1 flex flex-col items-center justify-center gap-6 sm:gap-8">
          {/* Dynamic Personalized Editorial Header */}
          <div className="text-center space-y-2 max-w-xl mx-auto animate-in fade-in duration-300">
            <h1 className="font-editorial text-3xl sm:text-4xl md:text-5xl font-medium tracking-tight text-munshi-foreground leading-tight">
              {heading}
            </h1>
            <p className="text-xs sm:text-sm md:text-base text-munshi-muted max-w-md mx-auto font-sans leading-relaxed">
              {subheading}
            </p>
          </div>

          {/* Central Seamless Writing Input & Language Selector */}
          <div className="w-full">
            <WritingInput />
          </div>
        </div>

        {/* Scroll Indicator Prompt */}
        <button
          type="button"
          onClick={scrollToRecent}
          className="flex items-center gap-1.5 text-xs text-munshi-muted hover:text-munshi-accent transition-colors pt-4 pb-2 cursor-pointer group"
        >
          <span>Scroll down for recent documents and templates</span>
          <ChevronDown className="h-3.5 w-3.5 transition-transform group-hover:translate-y-0.5" />
        </button>
      </section>

      {/* 2. Below-the-fold Content (Revealed only on scroll) */}
      <section
        id="home-recent-section"
        className="w-full max-w-[840px] px-4 sm:px-6 py-12 space-y-12 border-t border-munshi-border"
      >
        {/* Writing-Type Choices */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-munshi-accent" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-munshi-muted">
              Explore Document Formats
            </h2>
          </div>
          <WritingTypeSelector />
        </div>

        {/* Recent Documents Section */}
        <div className="space-y-3">
          <RecentDocuments />
        </div>
      </section>
    </div>
  );
};
