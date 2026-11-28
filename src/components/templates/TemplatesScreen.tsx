'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMunshiStore } from '@/store/useMunshiStore';
import { docTypes, categories, getDocTypeById } from '@/config/doctypes';
import { t } from '@/lib/i18n';
import { ROUTES } from '@/lib/routes';
import {
  LayoutTemplate,
  Search,
  ArrowRight,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export const TemplatesScreen: React.FC = () => {
  const router = useRouter();
  const { setPrefs, prefs } = useMunshiStore();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const handleUseTemplate = (docTypeId: string) => {
    setPrefs({ lastDocType: docTypeId });
    router.push(ROUTES.home);
  };

  const filteredDocTypes = docTypes.filter((dt) => {
    const matchesCategory = selectedCategory === 'all' || dt.category === selectedCategory;
    const label = t(dt.labelKey, prefs.uiLang).toLowerCase();
    const desc = t(dt.descriptionKey, prefs.uiLang).toLowerCase();
    const q = searchQuery.toLowerCase();
    const matchesSearch = !q || label.includes(q) || desc.includes(q);
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6 select-none">
      {/* Header */}
      <div className="border-b border-munshi-border pb-5">
        <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-munshi-foreground">
          {t('nav.templates', prefs.uiLang)}
        </h1>
        <p className="text-xs sm:text-sm text-munshi-muted mt-1">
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
                ? 'bg-munshi-accent-soft text-munshi-accent-strong border-munshi-accent/50 font-semibold'
                : 'bg-munshi-surface text-munshi-muted border border-munshi-border hover:bg-munshi-surface-subtle'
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
                  ? 'bg-munshi-accent-soft text-munshi-accent-strong border-munshi-accent/50 font-semibold'
                  : 'bg-munshi-surface text-munshi-muted border border-munshi-border hover:bg-munshi-surface-subtle'
              }`}
            >
              {t(cat.labelKey, prefs.uiLang)}
            </button>
          ))}
        </div>
      </div>

      {/* Templates Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredDocTypes.map((dt) => {
          return (
            <div
              key={dt.id}
              className="group flex flex-col justify-between p-5 rounded-2xl border border-munshi-border bg-munshi-surface shadow-2xs hover:border-munshi-accent/40 hover:shadow-paper transition-all"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold uppercase tracking-wider bg-munshi-surface-subtle text-munshi-muted">
                    {dt.layout}
                  </span>
                  {dt.sendable && (
                    <span className="text-[10px] font-medium text-munshi-success bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800/40">
                      Email handoff
                    </span>
                  )}
                </div>

                <div>
                  <h3 className="text-base font-semibold text-munshi-foreground group-hover:text-munshi-accent-strong transition-colors">
                    {t(dt.labelKey, prefs.uiLang)}
                  </h3>
                  <p className="text-xs text-munshi-muted mt-1.5 line-clamp-3 leading-relaxed">
                    {t(dt.descriptionKey, prefs.uiLang)}
                  </p>
                </div>

                {/* Grounding & Upload information */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px] text-munshi-muted">
                  <span className="rounded bg-munshi-surface-subtle px-1.5 py-0.5">
                    Grounding: {dt.grounding}
                  </span>
                  {dt.documentUpload !== 'hidden' && (
                    <span className="rounded bg-munshi-surface-subtle px-1.5 py-0.5">
                      Upload: {dt.documentUpload}
                    </span>
                  )}
                </div>
              </div>

              <div className="pt-5 mt-3 border-t border-munshi-border">
                <Button
                  variant="secondary"
                  size="sm"
                  className="w-full justify-between transition-all"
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