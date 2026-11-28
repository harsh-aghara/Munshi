'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ThinkingOrb } from 'thinking-orbs';
import { useMunshiStore, type EditorOrbState } from '@/store/useMunshiStore';
import { MunshiApiClient } from '@/lib/api-client';
import { VoiceRecorder, formatTime } from '@/lib/audio';
import { exportToPdf } from '@/lib/pdf';
import { getLanguageByCode } from '@/config/languages';
import {
  isAbortError,
  runDraftStreamWithActivity,
  runTranslateStreamWithActivity,
} from '@/lib/draft-stream-activity';
import {
  PenTool,
  Mic,
  Square,
  ArrowUp,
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
    theme,
    undoDraft,
    redoDraft,
    setShowSendModal,
    editorActivity,
    setEditorActivity,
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
  const abortControllerRef = useRef<AbortController | null>(null);
  const lastSubmittedPromptRef = useRef<string>('');

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) abortControllerRef.current.abort();
      if (recorderRef.current) recorderRef.current.cancel();
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const toggleRecordingRef = useRef<() => void>(() => {});

  useEffect(() => {
    const onGlobalToggleMic = () => {
      toggleRecordingRef.current();
    };
    window.addEventListener('munshi:toggle-mic', onGlobalToggleMic);
    return () => window.removeEventListener('munshi:toggle-mic', onGlobalToggleMic);
  }, []);

  const handleCancel = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    if (editorActivity?.cancel) {
      editorActivity.cancel();
    }
    setEditorActivity(null);
    setIsExecuting(false);
    setIsTranscribing(false);
    if (lastSubmittedPromptRef.current && !prompt) {
      setPrompt(lastSubmittedPromptRef.current);
    }
  };

  // Allow Esc key anywhere in editor to cancel an active command/stream
  const isBusy = isExecuting || isTranscribing || Boolean(editorActivity);
  useEffect(() => {
    if (!isBusy) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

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

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        setIsTranscribing(true);
        setIsExecuting(true);
        setEditorActivity({
          orbState: 'listening',
          text: 'Transcribing voice...',
          cancel: () => controller.abort(),
        });

        const blob = await recorderRef.current.stop();

        if (blob.size >= 500) {
          const { segments } = await MunshiApiClient.speechToText(
            blob,
            'auto',
            controller.signal,
          );
          const text = segments.map((s) => s.text).join(' ').trim();
          setIsTranscribing(false);
          if (text) {
            setPrompt(text);
            await executeCorrection(text);
            return;
          }
        }
        setEditorActivity(null);
      } catch (err: unknown) {
        setEditorActivity(null);
        if (!isAbortError(err)) {
          setError(err as any);
        }
      } finally {
        abortControllerRef.current = null;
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
      } catch (err: unknown) {
        setIsRecording(false);
        if (timerRef.current) clearInterval(timerRef.current);
        setError(err as any);
      }
    }
  };

  toggleRecordingRef.current = toggleRecording;

  const executeCorrection = async (textToRun: string) => {
    const trimmed = textToRun.trim();
    if (!trimmed || !draft) return;

    const controller = new AbortController();
    abortControllerRef.current = controller;
    lastSubmittedPromptRef.current = trimmed;
    const cancel = () => controller.abort();
    const snapshotDraft = draft;

    try {
      setIsExecuting(true);
      setFeedback(null);
      setEditorActivity({
        orbState: 'searching',
        text: 'Understanding your command...',
        cancel,
      });

      const result: CommandResult = await MunshiApiClient.executeCommand(
        {
          text: trimmed,
          draft: snapshotDraft,
          case: caseState || undefined,
        },
        controller.signal,
      );

      if (controller.signal.aborted) return;

      switch (result.intent) {
        case 'EDIT': {
          if (!caseState) break;
          const targetLang =
            prefs.letterLang === 'same'
              ? caseState.inputLang || 'en-IN'
              : prefs.letterLang;
          const shortInstr =
            result.instruction.length > 36
              ? `${result.instruction.slice(0, 33)}...`
              : result.instruction;

          const { draft: updatedDraft, aborted } = await runDraftStreamWithActivity({
            payload: {
              case: caseState,
              letterLang: targetLang,
              tone: prefs.tone || { id: 'formal' },
              params: caseState.params || {},
              today: new Date().toISOString().split('T')[0],
              instruction: result.instruction,
              currentDraft: snapshotDraft,
            },
            snapshotDraft,
            initialOrbState: 'solving',
            initialText: `Planning edit: "${shortInstr}"`,
            controller,
            setDraft,
            setEditorActivity,
          });

          if (aborted || !updatedDraft) {
            setEditorActivity(null);
            return;
          }

          setDraft(updatedDraft, true);
          setFeedback(result.instruction);
          notifySuccess(`Applied edit · v${updatedDraft.version}`);
          break;
        }

        case 'TRANSLATE': {
          const langDef = getLanguageByCode(result.targetLang);
          const langLabel = langDef?.nativeLabel || result.targetLang;

          const { draft: translated, aborted } = await runTranslateStreamWithActivity({
            currentDraft: snapshotDraft,
            targetLang: result.targetLang,
            initialText: `Translating to ${langLabel}...`,
            controller,
            setDraft,
            setEditorActivity,
          });

          if (aborted || !translated) {
            setEditorActivity(null);
            return;
          }

          setDraft(translated, true);
          setPrefs({ letterLang: result.targetLang });
          setFeedback(`Translated to ${langLabel}`);
          notifySuccess(`Translated to ${langLabel} · v${translated.version}`);
          break;
        }

        case 'SET_TONE': {
          if (!caseState) break;
          setPrefs({ tone: result.tone });
          const toneName = 'id' in result.tone ? result.tone.id : result.tone.custom;
          const targetLang =
            prefs.letterLang === 'same'
              ? caseState.inputLang || 'en-IN'
              : prefs.letterLang;

          const { draft: updatedDraft, aborted } = await runDraftStreamWithActivity({
            payload: {
              case: caseState,
              letterLang: targetLang,
              tone: result.tone,
              params: caseState.params || {},
              today: new Date().toISOString().split('T')[0],
              toneChange: result.tone,
              currentDraft: snapshotDraft,
            },
            snapshotDraft,
            initialOrbState: 'solving',
            initialText: `Adjusting tone to ${toneName}...`,
            controller,
            setDraft,
            setEditorActivity,
          });

          if (aborted || !updatedDraft) {
            setEditorActivity(null);
            return;
          }

          setDraft(updatedDraft, true);
          setFeedback(`Tone set to ${toneName}`);
          notifySuccess(`Applied ${toneName} tone · v${updatedDraft.version}`);
          break;
        }

        case 'SET_DOCTYPE': {
          if (!caseState) break;
          const nextCase = { ...caseState, docType: result.docType };
          setCaseState(nextCase);
          const targetLang =
            prefs.letterLang === 'same'
              ? nextCase.inputLang || 'en-IN'
              : prefs.letterLang;

          const { draft: updatedDraft, aborted } = await runDraftStreamWithActivity({
            payload: {
              case: nextCase,
              letterLang: targetLang,
              tone: prefs.tone || { id: 'formal' },
              params: nextCase.params || {},
              today: new Date().toISOString().split('T')[0],
              currentDraft: snapshotDraft,
            },
            snapshotDraft,
            initialOrbState: 'solving',
            initialText: `Reformatting as ${result.docType}...`,
            controller,
            setDraft,
            setEditorActivity,
          });

          if (aborted || !updatedDraft) {
            setEditorActivity(null);
            return;
          }

          setDraft(updatedDraft, true);
          setFeedback(`Switched to ${result.docType}`);
          notifySuccess(`${result.docType} · v${updatedDraft.version}`);
          break;
        }

        case 'SET_RECIPIENT': {
          if (!caseState) break;
          const nextCase = { ...caseState, recipientHint: result.hint };
          setCaseState(nextCase);
          const targetLang =
            prefs.letterLang === 'same'
              ? nextCase.inputLang || 'en-IN'
              : prefs.letterLang;

          const { draft: updatedDraft, aborted } = await runDraftStreamWithActivity({
            payload: {
              case: nextCase,
              letterLang: targetLang,
              tone: prefs.tone || { id: 'formal' },
              params: nextCase.params || {},
              today: new Date().toISOString().split('T')[0],
              instruction: `Address the document to ${result.hint.org}${result.hint.location ? `, ${result.hint.location}` : ''}`,
              currentDraft: snapshotDraft,
            },
            snapshotDraft,
            initialOrbState: 'solving',
            initialText: `Addressing to ${result.hint.org}...`,
            controller,
            setDraft,
            setEditorActivity,
          });

          if (aborted || !updatedDraft) {
            setEditorActivity(null);
            return;
          }

          setDraft(updatedDraft, true);
          setFeedback(`Addressed to ${result.hint.org}`);
          notifySuccess(`${result.hint.org} · v${updatedDraft.version}`);
          break;
        }

        case 'UNDO': {
          undoDraft();
          setEditorActivity(null);
          notifySuccess('Undo applied');
          break;
        }

        case 'REDO': {
          redoDraft();
          setEditorActivity(null);
          notifySuccess('Redo applied');
          break;
        }

        case 'EXPORT': {
          setEditorActivity(null);
          exportToPdf(snapshotDraft.layout, snapshotDraft.lang);
          notifySuccess('Exported PDF');
          break;
        }

        case 'SEND': {
          setEditorActivity(null);
          setShowSendModal(true);
          break;
        }

        case 'UNKNOWN':
        default: {
          if (!caseState) break;
          const targetLang =
            prefs.letterLang === 'same'
              ? caseState.inputLang || 'en-IN'
              : prefs.letterLang;
          const shortPrompt =
            trimmed.length > 36 ? `${trimmed.slice(0, 33)}...` : trimmed;

          const { draft: updatedDraft, aborted } = await runDraftStreamWithActivity({
            payload: {
              case: caseState,
              letterLang: targetLang,
              tone: prefs.tone || { id: 'formal' },
              params: caseState.params || {},
              today: new Date().toISOString().split('T')[0],
              instruction: trimmed,
              currentDraft: snapshotDraft,
            },
            snapshotDraft,
            initialOrbState: 'solving',
            initialText: `Applying "${shortPrompt}"...`,
            controller,
            setDraft,
            setEditorActivity,
          });

          if (aborted || !updatedDraft) {
            setEditorActivity(null);
            return;
          }

          setDraft(updatedDraft, true);
          setFeedback(trimmed);
          notifySuccess(`Applied edit · v${updatedDraft.version}`);
          break;
        }
      }

      setEditorActivity(null);
      setPrompt('');
      lastSubmittedPromptRef.current = '';
      setTimeout(() => setFeedback(null), 3500);
    } catch (err: unknown) {
      setEditorActivity(null);
      if (!isAbortError(err)) {
        setError(err as any, () => executeCorrection(trimmed));
      }
    } finally {
      abortControllerRef.current = null;
      setIsExecuting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeCorrection(prompt);
  };

  const showOrb = isRecording || isBusy;
  const activeOrbState: EditorOrbState = isRecording
    ? 'listening'
    : editorActivity?.orbState || 'working';
  const liveProcessText = editorActivity?.text || '';
  const isDarkTheme =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);
  const accentColor = isDarkTheme ? '#D97E52' : '#B66B45';

  return (
    <div className="mx-auto w-full max-w-lg select-none">
      <div className="rounded-[22px] border border-munshi-border dark:border-white/12 bg-munshi-surface dark:bg-munshi-surface-subtle shadow-[0_6px_24px_-6px_rgba(37,35,31,0.12),0_1px_3px_rgba(37,35,31,0.06)] dark:shadow-[0_12px_32px_-6px_rgba(0,0,0,0.65),0_0_0_1px_rgba(255,255,255,0.05)] px-2 py-1.5 transition-all focus-within:border-munshi-accent/60 focus-within:ring-2 focus-within:ring-munshi-accent/15">
        {/* Subtle Feedback Strip */}
        {feedback && !isBusy && (
          <div className="flex items-center justify-between px-3 py-1 bg-munshi-accent-soft rounded-lg text-[11px] font-medium text-munshi-accent-strong mb-1 animate-in fade-in">
            <div className="flex items-center gap-1.5 min-w-0">
              <Check className="h-3 w-3 text-munshi-accent shrink-0" />
              <span className="truncate">{feedback}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-munshi-accent-strong hover:text-munshi-foreground p-0.5 cursor-pointer shrink-0"
              aria-label="Dismiss"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )}

        {/* Compact Bottom Pill: Pen seamlessly transitions to ThinkingOrb with live process readout */}
        <form onSubmit={handleSubmit} className="flex items-center gap-1.5 min-w-0">
          <div className="pl-2 flex items-center justify-center w-7 h-7 shrink-0">
            {showOrb ? (
              <div className="animate-in fade-in zoom-in-75 duration-200 flex items-center justify-center">
                <ThinkingOrb
                  state={activeOrbState}
                  size={20}
                  color={accentColor}
                  theme={isDarkTheme ? 'dark' : 'light'}
                  aria-label={liveProcessText || activeOrbState}
                />
              </div>
            ) : (
              <PenTool className="h-3.5 w-3.5 text-munshi-muted animate-in fade-in duration-150 shrink-0" />
            )}
          </div>

          {isBusy ? (
            /* Live thinking / streaming process readout beside the ThinkingOrb (no hardcoded state strings) */
            <div
              role="status"
              aria-live="polite"
              title={liveProcessText}
              className="flex-1 min-w-0 px-2 py-1.5 text-xs sm:text-sm text-munshi-foreground truncate font-sans animate-in fade-in duration-150"
            >
              {liveProcessText}
            </div>
          ) : (
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              disabled={isRecording}
              placeholder={
                isRecording
                  ? `Listening (${formatTime(recordSeconds)})...`
                  : 'Ask Munshi to edit or refine...'
              }
              className="flex-1 min-w-0 bg-transparent border-0 px-2 py-1.5 text-xs sm:text-sm text-munshi-foreground placeholder:text-munshi-muted/60 focus:outline-none focus:ring-0 leading-normal"
            />
          )}

          {isBusy ? (
            /* Inline Cancel (Esc / AbortController) */
            <button
              type="button"
              onClick={handleCancel}
              title="Cancel (Esc)"
              aria-label="Cancel (Esc)"
              className="flex items-center gap-1 px-2 py-1 rounded-lg border border-munshi-border bg-munshi-surface-subtle hover:bg-munshi-danger-soft hover:text-munshi-danger hover:border-munshi-danger/30 text-xs font-medium text-munshi-muted transition-colors cursor-pointer shrink-0"
            >
              <X className="h-3.5 w-3.5" />
              <span className="hidden sm:inline text-[10px] font-mono">Esc</span>
            </button>
          ) : (
            <>
              {/* Voice Mic Button */}
              <button
                type="button"
                onClick={toggleRecording}
                className={`p-2 rounded-lg transition-all cursor-pointer shrink-0 ${
                  isRecording
                    ? 'bg-red-600 text-white animate-pulse'
                    : 'text-munshi-muted hover:text-munshi-foreground hover:bg-munshi-surface-subtle'
                }`}
                title={
                  isRecording
                    ? 'Stop voice recording'
                    : 'Speak change in your language'
                }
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
                disabled={!prompt.trim()}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-munshi-accent text-white hover:bg-munshi-accent-strong active:scale-95 disabled:opacity-30 transition-all cursor-pointer shrink-0 shadow-2xs"
                title="Apply change"
              >
                <ArrowUp className="h-3.5 w-3.5 stroke-[2.4]" />
              </button>
            </>
          )}
        </form>
      </div>
    </div>
  );
};
