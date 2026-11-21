'use client';

import React from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import {
  PenLine,
  Files,
  LayoutTemplate,
  Settings,
  FileEdit,
} from 'lucide-react';

export const MobileNavigation: React.FC = () => {
  const { activeView, setActiveView, draft, caseState } = useMunshiStore();

  const hasActiveSession = !!(draft || caseState);

  const items = [
    {
      id: 'home' as const,
      label: 'New',
      icon: PenLine,
      onClick: () => setActiveView('home'),
    },
    ...(hasActiveSession
      ? [
          {
            id: 'editor' as const,
            label: draft ? 'Editor' : 'Capture',
            icon: FileEdit,
            badge: draft ? `v${draft.version}` : undefined,
            onClick: () => setActiveView('editor'),
          },
        ]
      : []),
    {
      id: 'documents' as const,
      label: 'Docs',
      icon: Files,
      onClick: () => setActiveView('documents'),
    },
    {
      id: 'templates' as const,
      label: 'Templates',
      icon: LayoutTemplate,
      onClick: () => setActiveView('templates'),
    },
    {
      id: 'settings' as const,
      label: 'Settings',
      icon: Settings,
      onClick: () => setActiveView('settings'),
    },
  ];

  return (
    <nav
      id="mobile-navigation"
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[#E7E3DC] bg-[#FFFFFF]/95 backdrop-blur-md px-2 py-1.5 flex items-center justify-around select-none shadow-md"
    >
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = activeView === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={item.onClick}
            className={`flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-all relative ${
              isActive
                ? 'text-[#8B4F35] font-semibold'
                : 'text-[#77736D] hover:text-[#25231F]'
            }`}
          >
            <Icon className="h-5 w-5 stroke-[1.8]" />
            <span className="text-[10px] mt-0.5">{item.label}</span>
            {item.badge && (
              <span className="absolute top-0.5 right-2 flex h-3.5 min-w-3.5 px-0.5 items-center justify-center rounded-full bg-[#B66B45] text-[8px] font-bold text-white">
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
};
