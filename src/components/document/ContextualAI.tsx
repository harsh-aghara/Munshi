'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { MunshiApiClient } from '@/lib/api-client';
import { VoiceRecorder, formatTime } from '@/lib/audio';
import { exportToPdf } from '@/lib/pdf';
import { getDocTypeById } from '@/config/doctypes';
import { t } from '@/lib/i18n';
import {
  PenTool,
  Mic,
  Square,
  Send,
  Loader2,
  ChevronUp,
  ChevronDown,
  RotateCcw,
  Languages,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { CommandResult } from '@/contracts';

export const ContextualAI: React.FC = () => {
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
    setIsPlayingTTS,
  } = useMunshiStore();

  const [commandText, setCommandText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);

  const recorderRef = useRef<VoiceRecorder | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (recorderRef.current) recorderRef.current.cancel();
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  if (!draft) return null;

  const quickRefinements = [
    { label: 'Make more formal', prompt: 'Make the wording more formal and professional' },
    { label: 'Shorten & tighten', prompt: 'Make it more concise while keeping all facts' },
    { label: 'Improve clarity', prompt: 'Improve clarity and flow of the text' },
    {
      label: draft.lang === 'en-IN' ? 'Translate to Hindi' : 'Translate to English',
      prompt: draft.lang === 'en-IN' ? 'Translate to Hindi' : 'Translate to English',
    },
  ];

  // Voice recording toggle
  const toggleVoiceCommand = async () => {
    if (isRecording) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setIsRecording(false);

      if (!recorderRef.current) return;

      try {
        setIsExecuting(true);
        setLoading(true, t('capture.processing_audio', prefs.uiLang));
        const blob = await recorderRef.current.stop();

        if (blob.size >= 500) {
          const { segments } = await MunshiApiClient.speechToText(
            blob,
            prefs.dictationLang || 'auto'
          );
          const text = segments.map((s) => s.text).join(' ').trim();
          if (text) {
            setCommandText(text);
            await executeCommand(text);
          }
        }
      } catch (err: any) {
        setError(err);
      } finally {
        setIsExecuting(false);
        setLoading(false);
      }
    } else {
      try {
        setFeedback(null);
        const recorder = new VoiceRecorder();
        recorderRef.current = recorder;
        setRecordSeconds(0);
        setIsRecording(true);
        setIsExpanded(true);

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

  const executeCommand = async (textToRun: string) => {
    if (!textToRun.trim() || !draft) return;

    try {
      setIsExecuting(true);
      setLoading(true, 'Consulting Munshi...');
      setFeedback(null);

      const result: CommandResult = await MunshiApiClient.executeCommand({
        text: textToRun.trim(),
        draft,
        case: caseState || undefined,
      });

      await handleResult(result);
      setCommandText('');
    } catch (err: any) {
      setError(err);
    } finally {
      setIsExecuting(false);
      setLoading(false);
    }
  };

  const handleResult = async (result: CommandResult) => {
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

      case 'SET_DOCTYPE': {
        setPrefs({ lastDocType: result.docType });
        if (caseState) {
          setCaseState({ ...caseState, docType: result.docType });
        }
        setFeedback(`Changed type to ${result.docType}`);
        break;
      }

      case 'EXPORT': {
        exportToPdf(draft.layout, draft.lang);
        setFeedback('Exporting PDF...');
        break;
      }

      case 'SEND': {
        const docTypeDef = getDocTypeById(draft.docType);
        if (docTypeDef?.sendable) {
          setShowSendModal(true);
        } else {
          setFeedback('This writing type does not have an email handoff.');
        }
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

      case 'READ_ALOUD': {
        setFeedback('Reading aloud...');
        break;
      }

      case 'SET_RECIPIENT': {
        setFeedback(`Finding recipient: ${result.hint.org}...`);
        try {
          const lookup = await MunshiApiClient.lookupRecipient({ hint: result.hint });
          if (lookup.candidates && lookup.candidates.length > 0) {
            useMunshiStore.setState((s) => ({
              contacts: [...s.contacts, ...lookup.candidates],
            }));
            setShowSendModal(true);
          } else {
            setFeedback(
              `No email found. ${lookup.portalUrl ? `Portal: ${lookup.portalUrl}` : ''}`
            );
          }
        } catch (e: any) {
          setError(e);
        }
        break;
      }

      case 'UNKNOWN':
      default: {
        setFeedback(
          "Try commands like: 'make it firmer', 'translate to Hindi', 'shorten closing', or 'undo'."
        );
        break;
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeCommand(commandText);
  };

  return (
    <div
      id="contextual-ai-bar"
      className="sticky bottom-6 z-20 mx-auto max-w-[760px] w-full px-2 sm:px-4 mt-6 select-none"
    >
      <div className="rounded-2xl border border-munshi-border bg-munshi-surface/95 backdrop-blur-md shadow-modal overflow-hidden transition-all duration-200">
        {/* Feedback strip if active */}
        {feedback && (
          <div className="flex items-center justify-between px-4 py-2 bg-munshi-accent-soft border-b border-munshi-accent/30 text-xs text-munshi-accent-strong">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-munshi-accent" />
              <span className="font-medium">{feedback}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-munshi-accent-strong hover:text-munshi-foreground text-xs font-semibold cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Main Refine Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 p-3 sm:px-4">
          <div className="flex items-center gap-1.5 text-xs font-bold text-munshi-foreground">
            <PenTool className="h-4 w-4 text-munshi-accent" />
            <span className="font-editorial text-sm">Refine Document:</span>
          </div>

          {/* Quick refinement pills */}
          <div className="flex flex-wrap items-center gap-2">
            {quickRefinements.map((pill) => (
              <button
                key={pill.label}
                type="button"
                disabled={isExecuting}
                onClick={() => executeCommand(pill.prompt)}
                className="px-3 py-1.5 rounded-xl text-xs font-medium bg-munshi-surface-subtle hover:bg-munshi-accent-soft text-munshi-foreground hover:text-munshi-accent-strong border border-munshi-border hover:border-munshi-accent/40 transition-all cursor-pointer disabled:opacity-40 active:scale-95 shadow-xs"
              >
                {pill.label}
              </button>
            ))}
          </div>

          {/* Expand / Collapse Custom Prompt */}
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-xs font-medium text-munshi-muted hover:text-munshi-foreground flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-munshi-surface-subtle transition-colors cursor-pointer ml-auto"
          >
            <span>{isExpanded ? 'Fewer options' : 'Custom instruction'}</span>
            {isExpanded ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronUp className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {/* Expandable conversational command prompt */}
        {isExpanded && (
          <div className="p-3 sm:px-4 border-t border-munshi-border bg-munshi-surface-subtle/40 animate-in fade-in duration-150">
            <form onSubmit={handleSubmit} className="flex items-center gap-2.5">
              {/* Mic button */}
              <button
                type="button"
                onClick={toggleVoiceCommand}
                className={`p-2.5 rounded-xl transition-all cursor-pointer ${
                  isRecording
                    ? 'bg-munshi-accent text-white animate-pulse shadow-sm'
                    : 'bg-munshi-surface text-munshi-foreground border border-munshi-border hover:bg-munshi-surface-subtle'
                }`}
                title={isRecording ? 'Stop voice command' : 'Speak instruction in your language'}
              >
                {isRecording ? (
                  <Square className="h-4 w-4 fill-current" />
                ) : (
                  <Mic className="h-4 w-4 text-munshi-accent" />
                )}
              </button>

              <input
                type="text"
                value={commandText}
                onChange={(e) => setCommandText(e.target.value)}
                placeholder={
                  isRecording
                    ? `Listening (${formatTime(recordSeconds)})...`
                    : "Describe any change (e.g., 'Make it firmer', 'Add mention of 15 days notice', 'Translate to Punjabi')"
                }
                className="flex-1 rounded-xl border border-munshi-border bg-munshi-surface px-3.5 py-2 text-xs sm:text-sm text-munshi-foreground placeholder:text-munshi-muted/60 focus:outline-none focus:border-munshi-accent focus:ring-1 focus:ring-munshi-accent transition-all"
              />

              <Button
                type="submit"
                size="sm"
                variant="primary"
                disabled={!commandText.trim() || isExecuting}
                isLoading={isExecuting}
                className="px-4"
              >
                <span>Apply</span>
              </Button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
