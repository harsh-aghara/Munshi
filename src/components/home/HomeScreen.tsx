'use client';

import React from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { WritingInput } from './WritingInput';
import { t } from '@/lib/i18n';
import { HeaderControls } from '@/components/common/HeaderControls';

export const HomeScreen: React.FC = () => {
  const { prefs } = useMunshiStore();

  return (
    <div className="w-full h-full flex flex-col justify-center items-center px-4 sm:px-6 py-6 select-none relative overflow-hidden">
      {/* Discreet Top Right Corner Controls (Continuous, clean, borderless) */}
      <HeaderControls className="absolute top-4 right-4 sm:top-6 sm:right-6" />

      {/* Main Hero & Chat Prompt Surface */}
      <div className="w-full max-w-[800px] mx-auto flex flex-col items-center justify-center gap-6 sm:gap-7 my-auto">
        {/* Short, specific, localized editorial heading */}
        <div className="text-center space-y-2 max-w-lg mx-auto animate-in fade-in duration-300">
          <h1 className="font-editorial text-3xl sm:text-4xl md:text-5xl font-medium tracking-tight text-munshi-foreground leading-tight">
            {t('home.hero_title', prefs.uiLang)}
          </h1>
          <p className="text-xs sm:text-sm text-munshi-muted max-w-md mx-auto font-sans leading-relaxed">
            {t('home.hero_subtitle', prefs.uiLang)}
          </p>
        </div>

        {/* Central Seamless Writing Input */}
        <div className="w-full">
          <WritingInput />
        </div>
      </div>
    </div>
  );
};