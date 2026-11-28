'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { MunshiApiClient } from '@/lib/api-client';
import { VoiceRecorder, globalAudioPlayer, formatTime } from '@/lib/audio';
import { isAbortError, runDraftStreamWithActivity } from '@/lib/draft-stream-activity';
import { getDocTypeById } from '@/config/doctypes';
import { getLanguageByCode } from '@/config/languages';
import { t } from '@/lib/i18n';
import {
  HelpCircle,
  Volume2,
  Square,
  Mic,
  ArrowRight,
  CheckCircle2,
  FileText,
  Clock,
  Layers,
  ShieldCheck,
  ChevronRight,
  SkipForward,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { MissingFact, CaseState, Draft } from '@/contracts';

interface PreDraftConsultationProps {
  onDraftGenerated: (draft: Draft) => void;
}

export const PreDraftConsultation: React.FC<PreDraftConsultationProps> = ({
  onDraftGenerated,
}) => {
  const {
    caseState,
    setCaseState,
    setDraft,
    prefs,
    setLoading,
    setEditorActivity,
    setError,
  } = useMunshiStore();

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [isPlayingAudioKey, setIsPlayingAudioKey] = useState<string | null>(null);
  const [recordingKey, setRecordingKey] = useState<string | null>(null);
  const [transcribingKey, setTranscribingKey] = useState<string | null>(null);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [isDrafting, setIsDrafting] = useState(false);
  const [additionalNote, setAdditionalNote] = useState('');

  const recorderRef = useRef<VoiceRecorder | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const toggleMicRef = useRef<() => void>(() => {});

  useEffect(() => {
    const onGlobalToggleMic = () => {
      toggleMicRef.current();
    };
    window.addEventListener('munshi:toggle-mic', onGlobalToggleMic);
    return () => {
      window.removeEventListener('munshi:toggle-mic', onGlobalToggleMic);
      globalAudioPlayer.stop();
      if (recorderRef.current) recorderRef.current.cancel();
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  if (!caseState) {
    return null;
  }

  const docTypeDef = getDocTypeById(caseState.docType);
  const missingQuestions: MissingFact[] = caseState.missing || [];
  const inputLangDef = getLanguageByCode(caseState.inputLang || prefs.dictationLang || 'en-IN');
  const targetDocTypeTitle = docTypeDef ? t(docTypeDef.labelKey, prefs.uiLang) : 'Document';

  // Bulbul TTS for follow-up question
  const handlePlayQuestion = async (mf: MissingFact) => {
    if (isPlayingAudioKey === mf.key) {
      globalAudioPlayer.stop();
      setIsPlayingAudioKey(null);
      return;
    }

    try {
      globalAudioPlayer.stop();
      setIsPlayingAudioKey(mf.key);
      const dictationLang =
        prefs.dictationLang === 'auto'
          ? caseState.inputLang || 'hi-IN'
          : prefs.dictationLang;
      const audioChunks = await MunshiApiClient.textToSpeech(mf.question, dictationLang);
      await globalAudioPlayer.playBase64Chunks(audioChunks);
    } catch (err) {
      console.warn('TTS playback error', err);
    } finally {
      setIsPlayingAudioKey(null);
    }
  };

  // Voice recording for answering questions
  const handleStartVoice = async (key: string) => {
    try {
      const recorder = new VoiceRecorder();
      recorderRef.current = recorder;
      setRecordingKey(key);
      setRecordSeconds(0);
      timerRef.current = setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
      await recorder.start();
    } catch (err: any) {
      if (timerRef.current) clearInterval(timerRef.current);
      setError(err);
      setRecordingKey(null);
    }
  };

  const handleStopVoice = async (key: string) => {
    if (!recorderRef.current || recordingKey !== key) return;

    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    try {
      setRecordingKey(null);
      setTranscribingKey(key);
      const blob = await recorderRef.current.stop();

      const lang = prefs.dictationLang || 'auto';
      const { segments } = await MunshiApiClient.speechToText(blob, lang);

      const transcribed = segments.map((s) => s.text).join(' ').trim();
      if (transcribed) {
        if (key === '__additional_note__') {
          setAdditionalNote((prev) => (prev ? `${prev} ${transcribed}` : transcribed));
        } else {
          setAnswers((prev) => ({
            ...prev,
            [key]: prev[key] ? `${prev[key]} ${transcribed}` : transcribed,
          }));
        }
      }
    } catch (err: any) {
      setError(err);
    } finally {
      setTranscribingKey(null);
    }
  };

  toggleMicRef.current = () => {
    if (recordingKey) {
      handleStopVoice(recordingKey);
      return;
    }
    const firstUnanswered = missingQuestions.find((q) => !answers[q.key]?.trim());
    const targetKey = firstUnanswered ? firstUnanswered.key : '__additional_note__';
    handleStartVoice(targetKey);
  };

  // Core stream drafting execution
  const executeDraftGeneration = async (effectiveCase: CaseState) => {
    setIsDrafting(true);
    const controller = new AbortController();

    try {
      const letterLang =
        prefs.letterLang === 'same'
          ? effectiveCase.inputLang || 'en-IN'
          : prefs.letterLang;

      const initialDraft: Draft = {
        caseId: effectiveCase.caseId,
        version: 1,
        lang: letterLang,
        docType: effectiveCase.docType,
        layout: docTypeDef?.layout || 'letter',
        tone: prefs.tone || { id: 'formal' },
        blocks: [],
      };
      setDraft(initialDraft, false);

      const { draft: finalDraft, aborted } = await runDraftStreamWithActivity({
        payload: {
          case: effectiveCase,
          letterLang,
          tone: prefs.tone || { id: 'formal' },
          params: effectiveCase.params || {},
          today: new Date().toISOString().split('T')[0],
        },
        snapshotDraft: initialDraft,
        initialOrbState: 'solving',
        initialText: `Drafting ${targetDocTypeTitle}...`,
        controller,
        setDraft,
        setEditorActivity,
      });

      setEditorActivity(null);
      if (aborted || !finalDraft) {
        setDraft(null, false);
        return;
      }

      setDraft(finalDraft, true);
      onDraftGenerated(finalDraft);
    } catch (err: unknown) {
      setEditorActivity(null);
      if (!isAbortError(err)) {
        setError(err as any);
      }
    } finally {
      setIsDrafting(false);
      setLoading(false);
    }
  };

  // Flow A: User chooses to answer questions and include those facts
  const handleProceedWithAnswers = async () => {
    const formattedAnswers = Object.entries(answers)
      .filter(([_, ans]) => ans.trim().length > 0)
      .map(([key, answer]) => ({ key, answer: answer.trim() }));

    let effectiveCase = caseState;

    // If answers provided or additional notes provided, update understanding
    if (formattedAnswers.length > 0 || additionalNote.trim()) {
      try {
        setLoading(true, 'Incorporating facts into your case...');
        const customBriefCombined = additionalNote.trim()
          ? `${caseState.customBrief || ''}\n[Additional Detail]: ${additionalNote.trim()}`
          : caseState.customBrief;

        effectiveCase = await MunshiApiClient.understand({
          docTypeId: caseState.docType,
          customBrief: customBriefCombined,
          params: caseState.params,
          segments: caseState.segments,
          docs: caseState.docs,
          inputLang: caseState.inputLang,
          previousCase: caseState,
          answers: formattedAnswers.length > 0 ? formattedAnswers : undefined,
        });

        setCaseState(effectiveCase);
      } catch (err: any) {
        console.warn('Understanding update with answers had issue, drafting with current case', err);
      }
    }

    await executeDraftGeneration(effectiveCase);
  };

  // Flow B: User prefers not to answer them and moves forward directly with draft
  const handleSkipAndDraft = async () => {
    await executeDraftGeneration(caseState);
  };

  const hasAnyAnswerFilled =
    Object.values(answers).some((val) => val.trim().length > 0) ||
    additionalNote.trim().length > 0;

  return (
    <div className="w-full max-w-2xl mx-auto py-6 px-4 space-y-6 animate-in fade-in duration-200">
      {/* Editorial Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-munshi-accent-soft text-munshi-accent-strong text-xs font-semibold">
          <FileText className="w-3.5 h-3.5 text-munshi-accent" />
          <span>Before Munshi Drafts Your Document</span>
        </div>
        <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-munshi-foreground">
          Follow-up Questions for {targetDocTypeTitle}
        </h1>
        <p className="text-xs sm:text-sm text-munshi-muted max-w-md mx-auto leading-relaxed">
          Munshi extracted initial facts from your prompt. Answer these details to make your document legally grounded and complete, or skip ahead to draft immediately.
        </p>
      </div>

      {/* Main Questions Container */}
      <div className="rounded-2xl border border-munshi-border bg-munshi-surface p-5 sm:p-6 shadow-paper space-y-5">
        {missingQuestions.length > 0 ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-munshi-border pb-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-munshi-muted flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4 text-munshi-accent shrink-0" />
                <span>Recommended Details ({missingQuestions.length})</span>
              </span>
              <span className="text-[11px] text-munshi-muted font-sans">
                Spoken in {inputLangDef?.nativeLabel || 'your language'}
              </span>
            </div>

            {missingQuestions.map((mf, idx) => {
              const isRecording = recordingKey === mf.key;
              const isTranscribing = transcribingKey === mf.key;
              const isPlaying = isPlayingAudioKey === mf.key;

              return (
                <div
                  key={mf.key || idx}
                  className="rounded-xl border border-munshi-border bg-munshi-surface-subtle/50 p-3.5 sm:p-4 space-y-2.5 transition-all"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="text-xs font-bold text-munshi-foreground flex items-center gap-1.5">
                        <span className="w-5 h-5 shrink-0 rounded-full bg-munshi-accent-soft text-munshi-accent-strong text-[11px] flex items-center justify-center font-bold">
                          {idx + 1}
                        </span>
                        <span>{mf.label}</span>
                      </div>
                      <p className="text-xs sm:text-sm font-medium text-munshi-foreground/90 pl-0 sm:pl-6">
                        {mf.question}
                      </p>
                    </div>

                    {/* Audio listen button */}
                    <button
                      type="button"
                      onClick={() => handlePlayQuestion(mf)}
                      className={`p-2 rounded-xl transition-all shrink-0 cursor-pointer ${
                        isPlaying
                          ? 'bg-munshi-accent text-white animate-pulse'
                          : 'text-munshi-accent hover:bg-munshi-accent-soft border border-munshi-border bg-munshi-surface'
                      }`}
                      title={isPlaying ? 'Stop audio' : 'Listen to question'}
                    >
                      {isPlaying ? (
                        <Square className="w-3.5 h-3.5 fill-current" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>

                  {/* Input row with speech and text */}
                  <div className="flex items-center gap-2 pl-0 sm:pl-6 min-w-0">
                    <input
                      type="text"
                      disabled={isTranscribing}
                      value={answers[mf.key] || ''}
                      onChange={(e) =>
                        setAnswers({ ...answers, [mf.key]: e.target.value })
                      }
                      placeholder={
                        isTranscribing
                          ? 'Transcribing audio...'
                          : t('consultation.answer_placeholder', prefs.uiLang)
                      }
                      className={`flex-1 rounded-xl border bg-munshi-surface px-3 py-2 text-xs text-munshi-foreground transition-all ${
                        isTranscribing
                          ? 'border-munshi-accent/40 bg-munshi-accent-soft/20 text-munshi-muted'
                          : 'border-munshi-border placeholder:text-munshi-muted/60 focus:border-munshi-accent focus:outline-none focus:ring-1 focus:ring-munshi-accent'
                      }`}
                    />

                    {isTranscribing ? (
                      <div
                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-munshi-accent-soft border border-munshi-accent/30 text-munshi-accent-strong text-xs font-medium animate-pulse shrink-0 select-none"
                        title="Transcribing audio..."
                      >
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-munshi-accent" />
                        <span className="text-[11px] font-medium">Transcribing...</span>
                      </div>
                    ) : !isRecording ? (
                      <button
                        type="button"
                        onClick={() => handleStartVoice(mf.key)}
                        className="flex h-9 w-9 items-center justify-center rounded-xl bg-munshi-surface border border-munshi-border text-munshi-accent hover:bg-munshi-accent-soft hover:border-munshi-accent/30 transition-all cursor-pointer shrink-0 shadow-2xs active:scale-95"
                        title="Speak answer in your language"
                        aria-label="Speak answer in your language"
                      >
                        <Mic className="w-4 h-4" />
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="flex items-center gap-1 rounded-xl bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-900 px-2.5 py-1.5 text-[11px] font-mono font-bold text-red-600 dark:text-red-300 animate-pulse">
                          <span className="h-1.5 w-1.5 rounded-full bg-red-600 animate-ping" />
                          {formatTime(recordSeconds)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleStopVoice(mf.key)}
                          className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-600 text-white animate-pulse cursor-pointer shadow-xs active:scale-95 hover:bg-red-700 transition-colors"
                          title="Stop recording"
                          aria-label="Stop recording"
                        >
                          <Square className="w-3.5 h-3.5 fill-current" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 px-3.5 py-2.5 rounded-xl">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>All essential facts were identified from your prompt!</span>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-munshi-muted">
                Any specific dates, reference IDs, or notes you want included? (Optional)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  disabled={transcribingKey === '__additional_note__'}
                  value={additionalNote}
                  onChange={(e) => setAdditionalNote(e.target.value)}
                  placeholder={
                    transcribingKey === '__additional_note__'
                      ? 'Transcribing audio...'
                      : 'e.g., Meter No. 493021, Date of occurrence: 12th October...'
                  }
                  className={`flex-1 rounded-xl border bg-munshi-surface px-3 py-2 text-xs text-munshi-foreground transition-all ${
                    transcribingKey === '__additional_note__'
                      ? 'border-munshi-accent/40 bg-munshi-accent-soft/20 text-munshi-muted'
                      : 'border-munshi-border placeholder:text-munshi-muted/60 focus:border-munshi-accent focus:outline-none focus:ring-1 focus:ring-munshi-accent'
                  }`}
                />
                {transcribingKey === '__additional_note__' ? (
                  <div
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-munshi-accent-soft border border-munshi-accent/30 text-munshi-accent-strong text-xs font-medium animate-pulse shrink-0 select-none"
                    title="Transcribing audio..."
                  >
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-munshi-accent" />
                    <span className="text-[11px] font-medium">Transcribing...</span>
                  </div>
                ) : recordingKey !== '__additional_note__' ? (
                  <button
                    type="button"
                    onClick={() => handleStartVoice('__additional_note__')}
                    className="flex h-9 w-9 items-center justify-center rounded-xl bg-munshi-surface border border-munshi-border text-munshi-accent hover:bg-munshi-accent-soft hover:border-munshi-accent/30 transition-all cursor-pointer shrink-0 shadow-2xs active:scale-95"
                    title="Speak notes in your language"
                    aria-label="Speak notes in your language"
                  >
                    <Mic className="w-4 h-4" />
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="flex items-center gap-1 rounded-xl bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-900 px-2.5 py-1.5 text-[11px] font-mono font-bold text-red-600 dark:text-red-300 animate-pulse">
                      <span className="h-1.5 w-1.5 rounded-full bg-red-600 animate-ping" />
                      {formatTime(recordSeconds)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleStopVoice('__additional_note__')}
                      className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-600 text-white animate-pulse cursor-pointer shadow-xs active:scale-95 hover:bg-red-700 transition-colors"
                      title="Stop recording"
                      aria-label="Stop recording"
                    >
                      <Square className="w-3.5 h-3.5 fill-current" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Known Facts Accordion / Preview */}
        {caseState.facts.length > 0 && (
          <div className="pt-2 border-t border-munshi-border space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-munshi-muted">
              Identified Facts ({caseState.facts.length})
            </span>
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
              {caseState.facts.map((f) => (
                <span
                  key={f.key}
                  className="inline-flex items-center gap-1 rounded-lg bg-munshi-surface-subtle px-2 py-1 text-[11px] text-munshi-foreground border border-munshi-border"
                >
                  <span className="font-semibold text-munshi-muted">{f.label}:</span>
                  <span className="truncate max-w-[180px]">{f.value}</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Clear Action Footers */}
        <div className="pt-4 border-t border-munshi-border flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Secondary: Skip & Move forward */}
          <Button
            type="button"
            variant="secondary"
            size="md"
            disabled={isDrafting}
            onClick={handleSkipAndDraft}
            icon={<SkipForward className="w-4 h-4 text-munshi-muted" />}
            iconPosition="left"
            className="w-full sm:w-auto px-4 py-2.5 text-munshi-muted hover:text-munshi-foreground"
          >
            Skip to Draft
          </Button>

          {/* Primary: Include facts and draft */}
          <Button
            type="button"
            variant="primary"
            size="md"
            disabled={isDrafting}
            isLoading={isDrafting}
            onClick={handleProceedWithAnswers}
            icon={<ArrowRight className="w-4 h-4" />}
            iconPosition="right"
            className="w-full sm:w-auto px-6 py-2.5 font-medium"
          >
            {hasAnyAnswerFilled
              ? 'Include Details & Draft'
              : 'Draft Document'}
          </Button>
        </div>
      </div>
    </div>
  );
};
