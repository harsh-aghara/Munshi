'use client';

import React, { useState } from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { docTypes, categories, getDocTypeById } from '@/config/doctypes';
import { t } from '@/lib/i18n';
import {
  FileText,
  AlertCircle,
  Mail,
  BookOpen,
  Sparkles,
  Sliders,
  ChevronRight,
} from 'lucide-react';

interface WritingTypeSelectorProps {
  onSelect?: (typeId: string) => void;
}

export const WritingTypeSelector: React.FC<WritingTypeSelectorProps> = ({ onSelect }) => {
  const { prefs, setPrefs, caseState, setCaseState, setShowCustomTypeModal } =
    useMunshiStore();

  const [showAll, setShowAll] = useState(false);

  const activeDocTypeId = caseState?.docType || prefs.lastDocType || 'grievance';

  // Quick primary picks
  const quickPicks = [
    { id: 'grievance', label: 'Complaint / Grievance', icon: AlertCircle },
    { id: 'official_letter', label: 'Official Letter', icon: FileText },
    { id: 'general_email', label: 'Professional Email', icon: Mail },
    { id: 'poem', label: 'Creative / Verse', icon: Sparkles },
    { id: 'academic_essay', label: 'Academic Essay', icon: BookOpen },
  ];

  const handleSelect = (id: string) => {
    if (id === 'custom') {
      setShowCustomTypeModal(true);
      return;
    }

    setPrefs({ lastDocType: id });
    const def = getDocTypeById(id);
    if (def) {
      setPrefs({ tone: { id: def.defaultTone } });
    }
    if (caseState) {
      setCaseState({ ...caseState, docType: id, docTypeSource: 'user' });
    }
    if (onSelect) {
      onSelect(id);
    }
  };

  return (
    <div className="w-full space-y-3">
      <div className="flex items-center justify-between text-xs text-[#77736D]">
        <span className="font-semibold uppercase tracking-wider text-[11px] text-[#77736D]">
          Choose a writing type
        </span>
        <button
          type="button"
          onClick={() => setShowAll(!showAll)}
          className="text-xs text-[#8B4F35] hover:underline font-medium cursor-pointer"
        >
          {showAll ? 'Show less' : 'View all types'}
        </button>
      </div>

      {/* Quick Picks */}
      <div className="flex flex-wrap gap-2">
        {quickPicks.map((item) => {
          const Icon = item.icon;
          const isSelected = activeDocTypeId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                isSelected
                  ? 'bg-[#25231F] text-[#FFFFFF] shadow-xs'
                  : 'bg-[#FFFFFF] text-[#25231F] border border-[#E7E3DC] hover:bg-[#F7F6F2] hover:border-[#D5D0C7]'
              }`}
            >
              <Icon
                className={`h-3.5 w-3.5 ${
                  isSelected ? 'text-[#FFFFFF]' : 'text-[#8B4F35]'
                }`}
              />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Expanded list by category if toggled */}
      {showAll && (
        <div className="mt-4 pt-4 border-t border-[#E7E3DC] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 animate-in fade-in duration-200">
          {docTypes.map((docDef) => {
            const isSelected = activeDocTypeId === docDef.id;
            return (
              <button
                key={docDef.id}
                type="button"
                onClick={() => handleSelect(docDef.id)}
                className={`flex flex-col text-left p-3 rounded-xl border transition-all cursor-pointer ${
                  isSelected
                    ? 'border-[#25231F] bg-[#FFFFFF] ring-1 ring-[#25231F]'
                    : 'border-[#E7E3DC] bg-[#FFFFFF] hover:border-[#D5D0C7] hover:bg-[#F7F6F2]'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-xs font-semibold text-[#25231F]">
                    {t(docDef.labelKey, prefs.uiLang)}
                  </span>
                  <span className="text-[10px] text-[#77736D] uppercase font-mono">
                    {docDef.layout}
                  </span>
                </div>
                <p className="text-[11px] text-[#77736D] mt-1 line-clamp-2">
                  {t(docDef.descriptionKey, prefs.uiLang)}
                </p>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
