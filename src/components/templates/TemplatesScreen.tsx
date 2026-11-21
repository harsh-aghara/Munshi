'use client';

import React, { useState } from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { docTypes, categories, getDocTypeById } from '@/config/doctypes';
import { t } from '@/lib/i18n';
import {
  LayoutTemplate,
  Search,
  Sparkles,
  ArrowRight,
  FileText,
  AlertCircle,
  Mail,
  BookOpen,
  Sliders,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export const TemplatesScreen: React.FC = () => {
  const { setPrefs, setActiveView, prefs, setCaseState, setShowCustomTypeModal } =
    useMunshiStore();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const handleUseTemplate = (typeId: string) => {
    if (typeId === 'custom') {
      setShowCustomTypeModal(true);
      return;
    }

    setPrefs({ lastDocType: typeId });
    const def = getDocTypeById(typeId);
    if (def) {
      setPrefs({ tone: { id: def.defaultTone } });
    }
    setActiveView('home');
  };

  const filteredDocTypes = docTypes.filter((dt) => {
    const matchesCategory =
      selectedCategory === 'all' || dt.category === selectedCategory;
    const label = t(dt.labelKey, prefs.uiLang).toLowerCase();
    const desc = t(dt.descriptionKey, prefs.uiLang).toLowerCase();
    const matchesSearch =
      label.includes(searchQuery.toLowerCase()) ||
      desc.includes(searchQuery.toLowerCase()) ||
      dt.id.includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      {/* Header */}
      <div className="border-b border-[#E7E3DC] pb-5">
        <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#25231F]">
          Writing Templates & Document Types
        </h1>
        <p className="text-xs sm:text-sm text-[#77736D] mt-1">
          Explore structured writing types configured for official complaints, business correspondence, legal RTI, and creative expression.
        </p>
      </div>

      {/* Category Tabs & Search */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <div className="w-full sm:flex-1">
          <Input
            icon={<Search className="h-4 w-4" />}
            placeholder="Search templates by title or purpose..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-[#25231F] text-white'
                : 'bg-[#FFFFFF] text-[#77736D] border border-[#E7E3DC] hover:bg-[#F7F6F2]'
            }`}
          >
            All Templates
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                selectedCategory === cat.id
                  ? 'bg-[#25231F] text-white'
                  : 'bg-[#FFFFFF] text-[#77736D] border border-[#E7E3DC] hover:bg-[#F7F6F2]'
              }`}
            >
              {t(cat.labelKey, prefs.uiLang)}
            </button>
          ))}
        </div>
      </div>

      {/* Templates Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredDocTypes.map((dt) => {
          const isGrievance = dt.category === 'complaints';
          return (
            <div
              key={dt.id}
              className="group flex flex-col justify-between p-5 rounded-2xl border border-[#E7E3DC] bg-[#FFFFFF] shadow-2xs hover:border-[#D5D0C7] hover:shadow-paper transition-all"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold uppercase tracking-wider bg-[#F0EFEA] text-[#77736D]">
                    {dt.layout}
                  </span>
                  {dt.sendable && (
                    <span className="text-[10px] font-medium text-[#397A59] bg-[#EDF5F0] px-2 py-0.5 rounded-full">
                      Email handoff
                    </span>
                  )}
                </div>

                <div>
                  <h3 className="text-base font-semibold text-[#25231F] group-hover:text-[#8B4F35] transition-colors">
                    {t(dt.labelKey, prefs.uiLang)}
                  </h3>
                  <p className="text-xs text-[#77736D] mt-1.5 line-clamp-3 leading-relaxed">
                    {t(dt.descriptionKey, prefs.uiLang)}
                  </p>
                </div>

                {/* Grounding & Upload information */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px] text-[#77736D]">
                  <span className="rounded bg-[#F7F6F2] px-1.5 py-0.5">
                    Grounding: {dt.grounding}
                  </span>
                  {dt.documentUpload !== 'hidden' && (
                    <span className="rounded bg-[#F7F6F2] px-1.5 py-0.5">
                      Doc upload: {dt.documentUpload}
                    </span>
                  )}
                </div>
              </div>

              <div className="pt-5 mt-3 border-t border-[#E7E3DC]">
                <Button
                  variant="secondary"
                  size="sm"
                  className="w-full justify-between group-hover:bg-[#25231F] group-hover:text-white group-hover:border-[#25231F] transition-all"
                  icon={<ArrowRight className="h-3.5 w-3.5" />}
                  iconPosition="right"
                  onClick={() => handleUseTemplate(dt.id)}
                >
                  <span>Use Template</span>
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
