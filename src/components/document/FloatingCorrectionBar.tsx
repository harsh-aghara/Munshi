'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { MunshiApiClient } from '@/lib/api-client';
import { VoiceRecorder, formatTime } from '@/lib/audio';
import { exportToPdf } from '@/lib/pdf';
import {
  PenTool,
  Mic,
  Square,
  ArrowUp,
  Loader2,
  Check,
  X,
} from 'lucide-react';
import type { CommandResult } from '@/contracts';

export const FloatingCorrectionBar: React.FC = () => {
  const {
    draft,
    setDraft,
    caseState,
    prefs,
    setPrefs,
    undoDraft,
    redoDraft,
    setShowSendModal,
    setLoading,
    notifySuccess,
    setError,
  } = useMunshiStore();

  const [prompt, setPrompt] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [isExecuting, setIsExecuting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const recorderRef = useRef<VoiceRecorder | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (recorderRef.current) recorderRef.current.cancel();
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  if (!draft) return null;

  // Toggle voice dictation for corrections
  const toggleRecording = async () => {
    if (isRecording) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setIsRecording(false);

      if (!recorderRef.current) return;

      try {
        setIsTranscribing(true);
        setIsExecuting(true);
        setLoading(true, 'Transcribing voice input...');
        const blob = await recorderRef.current.stop();

        if (blob.size >= 500) {
          const { segments } = await MunshiApiClient.speechToText(
            blob,
            prefs.dictationLang || 'auto'
          );
          const text = segments.map((s) => s.text).join(' ').trim();
          setIsTranscribing(false);
          if (text) {
            setPrompt(text);
            await executeCorrection(text);
          } else {
            setLoading(false);
          }
        } else {
          setLoading(false);
        }
      } catch (err: any) {
        setLoading(false);
        setError(err);
      } finally {
        setIsTranscribing(false);
        setIsExecuting(false);
      }
    } else {
      try {
        setFeedback(null);
        const recorder = new VoiceRecorder();
        recorderRef.current = recorder;
        setRecordSeconds(0);
        setIsRecording(true);

        timerRef.current = setInterval(() => {
          setRecordSeconds((s) => s + 1);
        }, 1000);

        await recorder.start();
      } catch (err: any) {
        setIsRecording(false);
        if (timerRef.current) clearInterval(timerRef.current);
        setError(err);
      }
    }
  };

  const executeCorrection = async (textToRun: string) => {
    if (!textToRun.trim() || !draft) return;

    let loadingDesc = `Applying: "${textToRun.length > 28 ? textToRun.slice(0, 25) + '...' : textToRun}"...`;
    if (/formal/i.test(textToRun)) loadingDesc = 'Making tone more formal...';
    else if (/shorten|condense|concise|brief/i.test(textToRun)) loadingDesc = 'Condensing document...';
    else if (/polite|respectful|courteous/i.test(textToRun)) loadingDesc = 'Applying polite tone...';
    else if (/translate/i.test(textToRun)) loadingDesc = 'Translating document...';

    try {
      setIsExecuting(true);
      setLoading(true, loadingDesc);
      setFeedback(null);

      const result: CommandResult = await MunshiApiClient.executeCommand({
        text: textToRun.trim(),
        draft,
        case: caseState || undefined,
      });

      switch (result.intent) {
        case 'EDIT': {
          if (!caseState || !draft) {
            setLoading(false);
            break;
          }
          setFeedback(`Applied edit: "${result.instruction}"`);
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
          notifySuccess(`Applied edit · v${updatedDraft.version}`);
          break;
        }

        case 'TRANSLATE': {
          if (!draft) {
            setLoading(false);
            break;
          }
          setFeedback(`Translated to ${result.targetLang}`);
          const translated = await MunshiApiClient.translateDraft(draft, result.targetLang);
          setDraft(translated, true);
          setPrefs({ letterLang: result.targetLang });
          notifySuccess(`Translated to ${result.targetLang} · v${translated.version}`);
          break;
        }

        case 'SET_TONE': {
          if (!caseState || !draft) {
            setLoading(false);
            break;
          }
          setPrefs({ tone: result.tone });
          const toneName = 'id' in result.tone ? result.tone.id : result.tone.custom;
          setFeedback(`Set tone to: ${toneName}`);

          const targetLang =
            prefs.letterLang === 'same'
              ? caseState.inputLang || 'en-IN'
              : prefs.letterLang;

          const updatedDraft = await MunshiApiClient.streamDraft(
            {
              case: caseState,
              letterLang: targetLang,
              tone: result.tone,
              params: caseState.params || {},
              today: new Date().toISOString().split('T')[0],
              toneChange: result.tone,
              currentDraft: draft,
            },
            () => {}
          );
          setDraft(updatedDraft, true);
          notifySuccess(`Applied ${toneName} tone · v${updatedDraft.version}`);
          break;
        }

        case 'UNDO': {
          undoDraft();
          setFeedback('Undo applied.');
          notifySuccess('Undo applied');
          break;
        }

        case 'REDO': {
          redoDraft();
          setFeedback('Redo applied.');
          notifySuccess('Redo applied');
          break;
        }

        case 'EXPORT': {
          exportToPdf(draft.layout, draft.lang);
          setFeedback('Exporting PDF...');
          notifySuccess('Exported PDF');
          break;
        }

        case 'SEND': {
          setShowSendModal(true);
          setLoading(false);
          break;
        }

        case 'UNKNOWN':
        default: {
          // General edit instruction
          if (caseState && draft) {
            setFeedback(`Applying: "${textToRun}"`);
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
                instruction: textToRun,
                currentDraft: draft,
              },
              () => {}
            );
            setDraft(updatedDraft, true);
            notifySuccess(`Applied edit · v${updatedDraft.version}`);
          } else {
            setLoading(false);
          }
          break;
        }
      }

      setPrompt('');
      setTimeout(() => setFeedback(null), 3500);
    } catch (err: any) {
      setError(err);
      setLoading(false);
    } finally {
      setIsExecuting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeCorrection(prompt);
  };

  return (
    <div className="sticky bottom-4 z-30 mx-auto w-full max-w-lg px-3 select-none">
      {/* 5. Bottom Refinement Bar: 2-3 Subtle One-Click Refinement Chips (ZERO Sparkle Icons) */}
      <div className="flex items-center justify-center gap-2 mb-2 no-scrollbar">
        <button
          type="button"
          disabled={isExecuting}
          onClick={() =>
            executeCorrection('Make the tone more formal, dignified, and official')
          }
          className="px-3 py-1 rounded-full text-xs font-medium border border-munshi-border bg-munshi-surface hover:bg-munshi-surface-subtle text-munshi-muted hover:text-munshi-foreground transition-all cursor-pointer whitespace-nowrap shadow-2xs disabled:opacity-50"
        >
          More formal
        </button>

        <button
          type="button"
          disabled={isExecuting}
          onClick={() =>
            executeCorrection('Condense and shorten the document while retaining all essential facts')
          }
          className="px-3 py-1 rounded-full text-xs font-medium border border-munshi-border bg-munshi-surface hover:bg-munshi-surface-subtle text-munshi-muted hover:text-munshi-foreground transition-all cursor-pointer whitespace-nowrap shadow-2xs disabled:opacity-50"
        >
          Shorter
        </button>

        <button
          type="button"
          disabled={isExecuting}
          onClick={() =>
            executeCorrection('Adopt a respectful, polite tone and proper courteous closing')
          }
          className="px-3 py-1 rounded-full text-xs font-medium border border-munshi-border bg-munshi-surface hover:bg-munshi-surface-subtle text-munshi-muted hover:text-munshi-foreground transition-all cursor-pointer whitespace-nowrap shadow-2xs disabled:opacity-50"
        >
          Polite tone
        </button>
      </div>

      <div className="rounded-xl border border-munshi-border bg-munshi-surface/98 backdrop-blur-md shadow-modal p-1.5 transition-all focus-within:border-munshi-accent focus-within:ring-1 focus-within:ring-munshi-accent/20">
        {/* Subtle Feedback Strip */}
        {feedback && (
          <div className="flex items-center justify-between px-3 py-1 bg-munshi-accent-soft rounded-lg text-[11px] font-medium text-munshi-accent-strong mb-1 animate-in fade-in">
            <div className="flex items-center gap-1.5">
              <Check className="h-3 w-3 text-munshi-accent" />
              <span>{feedback}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-munshi-accent-strong hover:text-munshi-foreground p-0.5 cursor-pointer"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )}

        {/* Compact Floating Input Form (ZERO Sparkle Icons) */}
        <form onSubmit={handleSubmit} className="flex items-center gap-1.5">
          <div className="pl-2">
            <PenTool className="h-3.5 w-3.5 text-munshi-muted shrink-0" />
          </div>

          {/* Text Input */}
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            disabled={isExecuting}
            placeholder={
              isTranscribing
                ? 'Transcribing audio...'
                : isRecording
                ? `Listening (${formatTime(recordSeconds)})...`
                : 'Ask Munshi to edit or refine...'
            }
            className="flex-1 bg-transparent border-0 px-2 py-1.5 text-xs sm:text-sm text-munshi-foreground placeholder:text-munshi-muted/60 focus:outline-none focus:ring-0 leading-normal"
          />

          {/* Voice Mic Button */}
          <button
            type="button"
            disabled={isTranscribing}
            onClick={toggleRecording}
            className={`p-2 rounded-lg transition-all cursor-pointer shrink-0 ${
              isTranscribing
                ? 'bg-munshi-accent-soft text-munshi-accent-strong border border-munshi-accent/30 animate-pulse'
                : isRecording
                ? 'bg-red-600 text-white animate-pulse'
                : 'text-munshi-muted hover:text-munshi-foreground hover:bg-munshi-surface-subtle'
            }`}
            title={
              isTranscribing
                ? 'Transcribing audio...'
                : isRecording
                ? 'Stop voice recording'
                : 'Speak change in your language'
            }
          >
            {isTranscribing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-munshi-accent" />
            ) : isRecording ? (
              <Square className="h-3.5 w-3.5 fill-current" />
            ) : (
              <Mic className="h-3.5 w-3.5" />
            )}
          </button>

          {/* Send / Apply Button */}
          <button
            type="submit"
            disabled={!prompt.trim() || isExecuting}
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-munshi-accent text-white hover:bg-munshi-accent-strong active:scale-95 disabled:opacity-30 transition-all cursor-pointer shrink-0 shadow-2xs"
            title="Apply change"
          >
            {isExecuting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <ArrowUp className="h-3.5 w-3.5 stroke-[2.4]" />
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
