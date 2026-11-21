'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { MunshiApiClient } from '@/lib/api-client';
import { VoiceRecorder, formatTime } from '@/lib/audio';
import { exportToPdf } from '@/lib/pdf';
import {
  Sparkles,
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
    setCaseState,
    prefs,
    setPrefs,
    undoDraft,
    redoDraft,
    setShowSendModal,
    setLoading,
    setError,
  } = useMunshiStore();

  const [prompt, setPrompt] = useState('');
  const [isRecording, setIsRecording] = useState(false);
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
        setIsExecuting(true);
        const blob = await recorderRef.current.stop();

        if (blob.size >= 500) {
          const { segments } = await MunshiApiClient.speechToText(
            blob,
            prefs.dictationLang || 'auto'
          );
          const text = segments.map((s) => s.text).join(' ').trim();
          if (text) {
            setPrompt(text);
            await executeCorrection(text);
          }
        }
      } catch (err: any) {
        setError(err);
      } finally {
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

    try {
      setIsExecuting(true);
      setFeedback(null);

      const result: CommandResult = await MunshiApiClient.executeCommand({
        text: textToRun.trim(),
        draft,
        case: caseState || undefined,
      });

      switch (result.intent) {
        case 'EDIT': {
          if (!caseState || !draft) break;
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
          break;
        }

        case 'TRANSLATE': {
          if (!draft) break;
          setFeedback(`Translated to ${result.targetLang}`);
          const translated = await MunshiApiClient.translateDraft(draft, result.targetLang);
          setDraft(translated, true);
          setPrefs({ letterLang: result.targetLang });
          break;
        }

        case 'SET_TONE': {
          if (!caseState || !draft) break;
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
          break;
        }

        case 'UNDO': {
          undoDraft();
          setFeedback('Undo applied.');
          break;
        }

        case 'REDO': {
          redoDraft();
          setFeedback('Redo applied.');
          break;
        }

        case 'EXPORT': {
          exportToPdf(draft.layout, draft.lang);
          setFeedback('Exporting PDF...');
          break;
        }

        case 'SEND': {
          setShowSendModal(true);
          break;
        }

        case 'UNKNOWN':
        default: {
          // If not recognized as fixed command, treat as general edit instruction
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
          }
          break;
        }
      }

      setPrompt('');
      // Auto-hide feedback after 3.5 seconds
      setTimeout(() => setFeedback(null), 3500);
    } catch (err: any) {
      setError(err);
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
      <div className="rounded-2xl border-2 border-munshi-accent/80 dark:border-munshi-accent bg-munshi-surface/98 backdrop-blur-md shadow-modal p-1.5 transition-all hover:border-munshi-accent focus-within:border-munshi-accent focus-within:ring-2 focus-within:ring-munshi-accent/20">
        {/* Subtle Feedback Strip */}
        {feedback && (
          <div className="flex items-center justify-between px-3 py-1 bg-munshi-accent-soft rounded-xl text-[11px] font-medium text-munshi-accent-strong mb-1 animate-in fade-in">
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

        {/* Compact Floating Input Form */}
        <form onSubmit={handleSubmit} className="flex items-center gap-1.5">
          {/* Subtle Sparkles icon */}
          <div className="pl-2">
            <Sparkles className="h-4 w-4 text-munshi-accent shrink-0" />
          </div>

          {/* Text Input */}
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            disabled={isExecuting}
            placeholder={
              isRecording
                ? `Listening (${formatTime(recordSeconds)})...`
                : 'Ask Munshi to improve, add details, or correct...'
            }
            className="flex-1 bg-transparent border-0 px-2 py-1.5 text-xs sm:text-sm text-munshi-foreground placeholder:text-munshi-muted/60 focus:outline-none focus:ring-0 leading-normal"
          />

          {/* Voice Mic Button */}
          <button
            type="button"
            onClick={toggleRecording}
            className={`p-2 rounded-xl transition-all cursor-pointer shrink-0 ${
              isRecording
                ? 'bg-red-600 text-white animate-pulse'
                : 'text-munshi-muted hover:text-munshi-accent hover:bg-munshi-surface-subtle'
            }`}
            title={isRecording ? 'Stop voice recording' : 'Speak change in your language'}
          >
            {isRecording ? (
              <Square className="h-3.5 w-3.5 fill-current" />
            ) : (
              <Mic className="h-3.5 w-3.5" />
            )}
          </button>

          {/* Send / Apply Button */}
          <button
            type="submit"
            disabled={!prompt.trim() || isExecuting}
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-munshi-accent text-white hover:bg-munshi-accent-strong active:scale-95 disabled:opacity-30 transition-all cursor-pointer shrink-0 shadow-2xs"
            title="Apply change"
          >
            {isExecuting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <ArrowUp className="h-4 w-4 stroke-[2.4]" />
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
