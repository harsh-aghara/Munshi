'use client';

import React, { useState } from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { LANGUAGES, getDocumentLanguages, getDictationLanguages } from '@/config/languages';
import { TONES } from '@/config/tones';
import { t } from '@/lib/i18n';
import {
  Settings,
  Languages,
  Mic,
  FileText,
  PenTool,
  Key,
  ShieldCheck,
  Check,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export const SettingsScreen: React.FC = () => {
  const { prefs, setPrefs, accessCode, setAccessCode } = useMunshiStore();
  const [codeInputValue, setCodeInputValue] = useState(accessCode || '');
  const [codeSaved, setCodeSaved] = useState(false);

  const handleSaveAccessCode = (e: React.FormEvent) => {
    e.preventDefault();
    setAccessCode(codeInputValue.trim());
    setCodeSaved(true);
    setTimeout(() => setCodeSaved(false), 2000);
  };

  return (
    <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      {/* Header */}
      <div className="border-b border-[#E7E3DC] pb-5">
        <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#25231F]">
          Preferences & Settings
        </h1>
        <p className="text-xs sm:text-sm text-[#77736D] mt-1">
          Customize your default languages, dictation behaviors, and writing tone for Munshi.
        </p>
      </div>

      <div className="space-y-6">
        {/* 1. Interface Language */}
        <div className="p-5 rounded-2xl border border-[#E7E3DC] bg-[#FFFFFF] shadow-2xs space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#25231F]">
            <Languages className="h-4 w-4 text-[#B66B45]" />
            <span>Interface Language</span>
          </div>
          <p className="text-xs text-[#77736D]">
            Select the primary language for buttons, labels, and system notifications.
          </p>
          <div className="flex gap-2 pt-1">
            {[
              { code: 'en-IN', label: 'English (India)' },
              { code: 'hi-IN', label: 'हिन्दी (Hindi)' },
            ].map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => setPrefs({ uiLang: lang.code as any })}
                className={`px-4 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                  prefs.uiLang === lang.code
                    ? 'bg-[#25231F] text-white border-[#25231F]'
                    : 'bg-[#FFFFFF] text-[#25231F] border-[#E7E3DC] hover:bg-[#F7F6F2]'
                }`}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </div>

        {/* 2. Default Dictation Language */}
        <div className="p-5 rounded-2xl border border-[#E7E3DC] bg-[#FFFFFF] shadow-2xs space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#25231F]">
            <Mic className="h-4 w-4 text-[#B66B45]" />
            <span>Default Speech-to-Text Language</span>
          </div>
          <p className="text-xs text-[#77736D]">
            Language expected when recording spoken thoughts (Saaras v3 model).
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
            <button
              type="button"
              onClick={() => setPrefs({ dictationLang: 'auto' })}
              className={`p-2.5 rounded-xl text-xs font-medium border text-left transition-colors cursor-pointer ${
                prefs.dictationLang === 'auto'
                  ? 'bg-[#F3E8E0] text-[#8B4F35] border-[#E0D0C5]'
                  : 'bg-[#FFFFFF] text-[#25231F] border-[#E7E3DC] hover:bg-[#F7F6F2]'
              }`}
            >
              <div className="font-semibold">Auto-Detect</div>
              <div className="text-[10px] text-[#77736D]">Multilingual</div>
            </button>
            {getDictationLanguages().map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => setPrefs({ dictationLang: lang.code as any })}
                className={`p-2.5 rounded-xl text-xs font-medium border text-left transition-colors cursor-pointer ${
                  prefs.dictationLang === lang.code
                    ? 'bg-[#F3E8E0] text-[#8B4F35] border-[#E0D0C5]'
                    : 'bg-[#FFFFFF] text-[#25231F] border-[#E7E3DC] hover:bg-[#F7F6F2]'
                }`}
              >
                <div className="font-semibold">{lang.label}</div>
                <div className="text-[10px] text-[#77736D]">{lang.nativeLabel}</div>
              </button>
            ))}
          </div>
        </div>

        {/* 3. Default Document Output Language */}
        <div className="p-5 rounded-2xl border border-[#E7E3DC] bg-[#FFFFFF] shadow-2xs space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#25231F]">
            <FileText className="h-4 w-4 text-[#B66B45]" />
            <span>Default Document Output Language</span>
          </div>
          <p className="text-xs text-[#77736D]">
            The language in which your final letter, complaint, or article is written.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
            <button
              type="button"
              onClick={() => setPrefs({ letterLang: 'same' })}
              className={`p-2.5 rounded-xl text-xs font-medium border text-left transition-colors cursor-pointer ${
                prefs.letterLang === 'same'
                  ? 'bg-[#F3E8E0] text-[#8B4F35] border-[#E0D0C5]'
                  : 'bg-[#FFFFFF] text-[#25231F] border-[#E7E3DC] hover:bg-[#F7F6F2]'
              }`}
            >
              <div className="font-semibold">Same as input</div>
              <div className="text-[10px] text-[#77736D]">Preserve spoken tongue</div>
            </button>
            {getDocumentLanguages().map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => setPrefs({ letterLang: lang.code as any })}
                className={`p-2.5 rounded-xl text-xs font-medium border text-left transition-colors cursor-pointer ${
                  prefs.letterLang === lang.code
                    ? 'bg-[#F3E8E0] text-[#8B4F35] border-[#E0D0C5]'
                    : 'bg-[#FFFFFF] text-[#25231F] border-[#E7E3DC] hover:bg-[#F7F6F2]'
                }`}
              >
                <div className="font-semibold">{lang.label}</div>
                <div className="text-[10px] text-[#77736D]">{lang.nativeLabel}</div>
              </button>
            ))}
          </div>
        </div>

        {/* 4. Default Tone */}
        <div className="p-5 rounded-2xl border border-[#E7E3DC] bg-[#FFFFFF] shadow-2xs space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#25231F]">
            <PenTool className="h-4 w-4 text-[#B66B45]" />
            <span>Default Writing Tone</span>
          </div>
          <p className="text-xs text-[#77736D]">
            The stylistic demeanor applied to new drafts.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            {TONES.map((tone) => (
              <button
                key={tone.id}
                type="button"
                onClick={() => setPrefs({ tone: { id: tone.id } })}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium border capitalize transition-colors cursor-pointer ${
                  prefs.tone && 'id' in prefs.tone && prefs.tone.id === tone.id
                    ? 'bg-[#25231F] text-white border-[#25231F]'
                    : 'bg-[#FFFFFF] text-[#25231F] border-[#E7E3DC] hover:bg-[#F7F6F2]'
                }`}
              >
                {tone.id}
              </button>
            ))}
          </div>
        </div>

        {/* 5. Access Code / Security */}
        <div className="p-5 rounded-2xl border border-[#E7E3DC] bg-[#FFFFFF] shadow-2xs space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#25231F]">
            <Key className="h-4 w-4 text-[#B66B45]" />
            <span>Instance Access Code</span>
          </div>
          <p className="text-xs text-[#77736D]">
            If your Munshi deployment requires an access code to prevent unauthorized API usage, configure it here.
          </p>
          <form onSubmit={handleSaveAccessCode} className="flex gap-2 max-w-md pt-1">
            <Input
              type="password"
              placeholder="Enter access code..."
              value={codeInputValue}
              onChange={(e) => setCodeInputValue(e.target.value)}
            />
            <Button variant="primary" size="sm" type="submit">
              {codeSaved ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : 'Save'}
            </Button>
          </form>
        </div>

        {/* About & Engine attribution */}
        <div className="p-5 rounded-2xl border border-[#E7E3DC] bg-[#F7F6F2]/60 text-xs text-[#77736D] space-y-2">
          <div className="flex items-center gap-1.5 font-semibold text-[#25231F]">
            <Sparkles className="h-3.5 w-3.5 text-[#B66B45]" />
            <span>Munshi (मुंशी) — Multilingual Writing Studio</span>
          </div>
          <p>
            Powered by Sarvam AI (Saaras v3 Speech, Vision OCR, Sarvam-105B LLM, and Bulbul TTS).
            Designed for thoughtful Indian language writing and formal correspondence.
          </p>
        </div>
      </div>
    </div>
  );
};
