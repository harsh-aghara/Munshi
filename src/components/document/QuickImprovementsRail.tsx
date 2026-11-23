'use client';

import React, { useState } from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { MunshiApiClient } from '@/lib/api-client';
import { globalAudioPlayer } from '@/lib/audio';
import { t } from '@/lib/i18n';
import {
  PenTool,
  ShieldCheck,
  Scissors,
  CheckCheck,
  Volume2,
  Square,
  Globe2,
  UserCheck,
  UserX,
  Split,
  Eye,
  ChevronRight,
  ChevronLeft,
  Layers,
} from 'lucide-react';
import type { CommandResult } from '@/contracts';

interface QuickImprovementsRailProps {
  onToggleFactsDrawer: () => void;
  showFactsDrawer: boolean;
  onCollapse?: () => void;
}

export const QuickImprovementsRail: React.FC<QuickImprovementsRailProps> = ({
  onToggleFactsDrawer,
  showFactsDrawer,
  onCollapse,
}) => {
  const {
    draft,
    setDraft,
    caseState,
    setCaseState,
    prefs,
    setLoading,
    setError,
    isPlayingTTS,
    setIsPlayingTTS,
    editorViewMode,
    setEditorViewMode,
    userProfile,
    setShowProfileModal,
    setShowLangChangeDialog,
  } = useMunshiStore();

  const [executingLabel, setExecutingLabel] = useState<string | null>(null);

  if (!draft) return null;

  const runQuickImprovement = async (label: string, promptText: string) => {
    try {
      setExecutingLabel(label);
      setLoading(true, `Applying: ${label}...`);

      const result: CommandResult = await MunshiApiClient.executeCommand({
        text: promptText,
        draft,
        case: caseState || undefined,
      });

      if (result.intent === 'EDIT' && caseState && draft) {
        const targetLang =
          prefs.letterLang === 'same'
            ? caseState.inputLang || 'en-IN'
            : prefs.letterLang;

        const updatedDraft = await MunshiApiClient.streamDraft(
          {
            case: caseState,
            letterLang: targetLang,
            tone: prefs.tone || { id: 'formal' },
            params: caseState.params || {},
            today: new Date().toISOString().split('T')[0],
            instruction: result.instruction,
            currentDraft: draft,
          },
          () => {}
        );
        setDraft(updatedDraft, true);
      }
    } catch (err: any) {
      setError(err);
    } finally {
      setExecutingLabel(null);
      setLoading(false);
    }
  };

  const handleApplyProfile = () => {
    if (!userProfile.fullName) {
      setShowProfileModal(true);
      return;
    }

    // Auto-fill sender block if letter layout
    const senderBlock = draft.blocks.find(
      (b) => b.type === 'sender' || b.id === 'sender' || b.id.includes('sender')
    );

    const profileText = [
      userProfile.fullName,
      userProfile.designation,
      userProfile.organization,
      userProfile.address,
      userProfile.phone ? `Phone: ${userProfile.phone}` : null,
      userProfile.email ? `Email: ${userProfile.email}` : null,
    ]
      .filter(Boolean)
      .join('\n');

    if (senderBlock) {
      const updatedBlocks = draft.blocks.map((b) =>
        b.id === senderBlock.id ? { ...b, text: profileText } : b
      );
      setDraft({ ...draft, version: (draft.version || 1) + 1, blocks: updatedBlocks }, true);
    } else {
      // Run quick command to apply sender profile
      runQuickImprovement(
        'Apply Sender Profile',
        `Update the sender information of this letter to: ${userProfile.fullName}, ${userProfile.designation || ''}, ${userProfile.address || ''}, Phone: ${userProfile.phone || ''}, Email: ${userProfile.email || ''}`
      );
    }
  };

  const handleToggleAudio = async () => {
    if (isPlayingTTS) {
      globalAudioPlayer.stop();
      setIsPlayingTTS(false, null);
      return;
    }

    if (draft.blocks.length === 0) return;
    globalAudioPlayer.stop();
    setIsPlayingTTS(true);

    try {
      for (const block of draft.blocks) {
        if (!block.text.trim()) continue;
        if (!useMunshiStore.getState().isPlayingTTS) break;

        setIsPlayingTTS(true, block.id);
        const audioChunks = await MunshiApiClient.textToSpeech(block.text, draft.lang);
        if (!useMunshiStore.getState().isPlayingTTS) break;

        for (const chunk of audioChunks) {
          if (!useMunshiStore.getState().isPlayingTTS) break;
          await globalAudioPlayer.playBase64(chunk);
        }
      }
    } catch (err: any) {
      console.warn('TTS playback error', err);
    } finally {
      setIsPlayingTTS(false, null);
    }
  };

  return (
    <aside
      aria-label="Quick Improvements"
      className="flex flex-col w-48 xl:w-52 shrink-0 p-3 bg-munshi-surface rounded-2xl border border-munshi-border shadow-xs sticky top-2 self-start space-y-3.5 select-none"
    >
      <div className="flex items-center justify-between pb-2 border-b border-munshi-border">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-munshi-muted">
          <PenTool className="h-3.5 w-3.5 text-munshi-accent" />
          <span>Quick Actions</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="text-[10px] text-munshi-muted/80 bg-munshi-surface-subtle px-1.5 py-0.5 rounded font-mono">
            AI
          </span>
          {onCollapse && (
            <button
              type="button"
              onClick={onCollapse}
              className="p-1 rounded-md text-munshi-muted hover:text-munshi-foreground hover:bg-munshi-surface-subtle transition-colors cursor-pointer"
              title="Collapse Quick Actions"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Primary Tone & Polish Actions */}
      <div className="space-y-1">
        <button
          type="button"
          disabled={!!executingLabel}
          onClick={() => runQuickImprovement('Make more formal', 'Make the tone more formal, dignified, and official')}
          className="w-full flex items-center justify-between px-2.5 py-2 text-xs font-medium rounded-xl text-munshi-foreground hover:bg-munshi-accent-soft hover:text-munshi-accent-strong transition-all cursor-pointer disabled:opacity-50 text-left"
        >
          <span className="flex items-center gap-2">
            <ShieldCheck className="h-3.5 w-3.5 text-munshi-accent" />
            <span>Make more formal</span>
          </span>
          <ChevronRight className="h-3 w-3 opacity-40" />
        </button>

        <button
          type="button"
          disabled={!!executingLabel}
          onClick={() => runQuickImprovement('Shorten & tighten', 'Condense and shorten the document while keeping all core facts and points')}
          className="w-full flex items-center justify-between px-2.5 py-2 text-xs font-medium rounded-xl text-munshi-foreground hover:bg-munshi-accent-soft hover:text-munshi-accent-strong transition-all cursor-pointer disabled:opacity-50 text-left"
        >
          <span className="flex items-center gap-2">
            <Scissors className="h-3.5 w-3.5 text-munshi-accent" />
            <span>Shorten & tighten</span>
          </span>
          <ChevronRight className="h-3 w-3 opacity-40" />
        </button>

        <button
          type="button"
          disabled={!!executingLabel}
          onClick={() => runQuickImprovement('Improve clarity', 'Improve paragraph flow, clarity, and readability for maximum impact')}
          className="w-full flex items-center justify-between px-2.5 py-2 text-xs font-medium rounded-xl text-munshi-foreground hover:bg-munshi-accent-soft hover:text-munshi-accent-strong transition-all cursor-pointer disabled:opacity-50 text-left"
        >
          <span className="flex items-center gap-2">
            <CheckCheck className="h-3.5 w-3.5 text-munshi-accent" />
            <span>Improve clarity</span>
          </span>
          <ChevronRight className="h-3 w-3 opacity-40" />
        </button>

        <button
          type="button"
          disabled={!!executingLabel}
          onClick={() => runQuickImprovement('Polite closing & signoff', 'Add a respectful, complete closing, signoff block, and proper enclosures notation')}
          className="w-full flex items-center justify-between px-2.5 py-2 text-xs font-medium rounded-xl text-munshi-foreground hover:bg-munshi-accent-soft hover:text-munshi-accent-strong transition-all cursor-pointer disabled:opacity-50 text-left"
        >
          <span className="flex items-center gap-2">
            <CheckCheck className="h-3.5 w-3.5 text-munshi-accent" />
            <span>Polite closing</span>
          </span>
          <ChevronRight className="h-3 w-3 opacity-40" />
        </button>
      </div>

      {/* Sender Profile Autofill vs On Behalf */}
      <div className="pt-2 border-t border-munshi-border space-y-1.5">
        <div className="text-[10px] font-bold uppercase tracking-wider text-munshi-muted px-1">
          Sender Details
        </div>
        <button
          type="button"
          onClick={handleApplyProfile}
          title={userProfile.fullName ? `Fill as ${userProfile.fullName}` : 'Set up sender profile'}
          className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium rounded-xl bg-munshi-accent-soft text-munshi-accent-strong hover:bg-munshi-accent hover:text-white transition-all cursor-pointer text-left"
        >
          <UserCheck className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">
            {userProfile.fullName ? `Fill: ${userProfile.fullName.split(' ')[0]}` : 'Use My Profile'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            alert('You are writing on behalf of someone else. You can directly edit the sender name and address on the document.');
          }}
          className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium rounded-xl text-munshi-muted hover:bg-munshi-surface-subtle hover:text-munshi-foreground transition-all cursor-pointer text-left"
        >
          <UserX className="h-3.5 w-3.5 shrink-0" />
          <span>Write for another person</span>
        </button>
      </div>

      {/* Verification & View Controls */}
      <div className="pt-2 border-t border-munshi-border space-y-1">
        <div className="text-[10px] font-bold uppercase tracking-wider text-munshi-muted px-1">
          Review & Tools
        </div>

        <button
          type="button"
          onClick={handleToggleAudio}
          className={`w-full flex items-center justify-between px-2.5 py-1.5 text-xs font-medium rounded-xl transition-all cursor-pointer text-left ${
            isPlayingTTS
              ? 'bg-munshi-accent text-white font-semibold'
              : 'text-munshi-foreground hover:bg-munshi-surface-subtle'
          }`}
        >
          <span className="flex items-center gap-2">
            {isPlayingTTS ? (
              <Square className="h-3.5 w-3.5 fill-current" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-munshi-accent" />
            )}
            <span>{isPlayingTTS ? 'Stop reading' : 'Read aloud'}</span>
          </span>
        </button>

        <button
          type="button"
          onClick={() =>
            setEditorViewMode(editorViewMode === 'side-by-side' ? 'single' : 'side-by-side')
          }
          className={`w-full flex items-center justify-between px-2.5 py-1.5 text-xs font-medium rounded-xl transition-all cursor-pointer text-left ${
            editorViewMode === 'side-by-side'
              ? 'bg-munshi-surface-subtle text-munshi-accent-strong font-semibold'
              : 'text-munshi-foreground hover:bg-munshi-surface-subtle'
          }`}
        >
          <span className="flex items-center gap-2">
            <Split className="h-3.5 w-3.5 text-munshi-accent" />
            <span>Side-by-side view</span>
          </span>
          <span className="text-[10px] font-mono text-munshi-muted">◫</span>
        </button>

        <button
          type="button"
          onClick={onToggleFactsDrawer}
          className={`w-full flex items-center justify-between px-2.5 py-1.5 text-xs font-medium rounded-xl transition-all cursor-pointer text-left ${
            showFactsDrawer
              ? 'bg-munshi-surface-subtle text-munshi-accent-strong font-semibold'
              : 'text-munshi-foreground hover:bg-munshi-surface-subtle'
          }`}
        >
          <span className="flex items-center gap-2">
            <Layers className="h-3.5 w-3.5 text-munshi-accent" />
            <span>Facts & Evidence</span>
          </span>
          {caseState && caseState.facts.length > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-munshi-accent/20 text-munshi-accent-strong text-[10px] font-bold">
              {caseState.facts.length}
            </span>
          )}
        </button>
      </div>
    </aside>
  );
};
