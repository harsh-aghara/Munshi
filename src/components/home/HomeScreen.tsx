'use client';

import React, { useState, useEffect } from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { WritingInput } from './WritingInput';
import { t } from '@/lib/i18n';
import { HeaderControls } from '@/components/common/HeaderControls';

interface GreetingConfig {
  key: string;
  params?: Record<string, string>;
  subtitleKey: string;
}

const GENERAL_GREETINGS = [
  'home.greeting_1',
  'home.greeting_2',
  'home.greeting_3',
  'home.greeting_4',
  'home.greeting_5',
  'home.greeting_6',
  'home.greeting_7',
];

const SUBTITLES = [
  'home.subtitle_1',
  'home.subtitle_2',
  'home.subtitle_3',
  'home.subtitle_4',
];

export const HomeScreen: React.FC = () => {
  const { prefs, userProfile } = useMunshiStore();

  const [greeting, setGreeting] = useState<GreetingConfig>({
    key: 'home.hero_title',
    subtitleKey: 'home.hero_subtitle',
  });

  useEffect(() => {
    const rawName = userProfile?.fullName?.trim();
    const firstName = rawName ? rawName.split(/\s+/)[0] : '';
    const randomSubtitle = SUBTITLES[Math.floor(Math.random() * SUBTITLES.length)];

    if (firstName) {
      // Time-aware greeting
      const hour = new Date().getHours();
      let timeKey = 'home.greeting_user_welcome';
      if (hour >= 5 && hour < 12) {
        timeKey = 'home.greeting_user_morning';
      } else if (hour >= 12 && hour < 17) {
        timeKey = 'home.greeting_user_afternoon';
      } else {
        timeKey = 'home.greeting_user_evening';
      }

      const userGreetingKeys = [
        timeKey,
        'home.greeting_user_welcome',
        'home.greeting_user_thoughts',
        'home.greeting_user_ready',
      ];

      // 70% probability of personalized greeting when name exists, 30% creative general greeting
      if (Math.random() < 0.7) {
        const chosenKey = userGreetingKeys[Math.floor(Math.random() * userGreetingKeys.length)];
        setGreeting({
          key: chosenKey,
          params: { name: firstName },
          subtitleKey: randomSubtitle,
        });
        return;
      }
    }

    // General creative greeting
    const chosenGeneralKey = GENERAL_GREETINGS[Math.floor(Math.random() * GENERAL_GREETINGS.length)];
    setGreeting({
      key: chosenGeneralKey,
      subtitleKey: randomSubtitle,
    });
  }, [userProfile?.fullName]);

  return (
    <div className="relative w-full min-h-full flex flex-col px-4 sm:px-6 py-4 sm:py-6 select-none">
      {/* Top Row: Mobile Brand + Discreet Corner Controls (Exact same top-6 right-6 coordinates as Editor & Settings) */}
      <div className="w-full flex items-center justify-between md:justify-end gap-3 shrink-0 mb-3 md:mb-0 md:absolute md:top-6 md:right-6 md:w-auto z-20">
        <div className="flex md:hidden items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-munshi-foreground text-munshi-surface font-serif text-sm font-bold">
            मु
          </div>
          <span className="font-serif text-base font-bold text-munshi-foreground tracking-tight">
            Munshi
          </span>
        </div>
        <HeaderControls />
      </div>

      {/* Main Hero & Chat Prompt Surface: Centered vertically and horizontally */}
      <div className="w-full max-w-[760px] mx-auto flex-1 flex flex-col items-center justify-center gap-4 sm:gap-5 py-2">
        {/* Short, specific, localized editorial heading with graceful fade */}
        <div
          key={greeting.key + (greeting.params?.name || '')}
          className="text-center space-y-2 max-w-lg mx-auto animate-in fade-in duration-300 px-1"
        >
          <h1 className="font-editorial text-[1.75rem] sm:text-4xl md:text-5xl font-medium tracking-tight text-munshi-foreground leading-tight">
            {t(greeting.key, prefs.uiLang, greeting.params)}
          </h1>
          <p className="text-xs sm:text-sm text-munshi-muted max-w-md mx-auto font-sans leading-relaxed">
            {t(greeting.subtitleKey, prefs.uiLang)}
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
