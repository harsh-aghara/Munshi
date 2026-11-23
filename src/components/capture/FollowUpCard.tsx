'use client';

import React, { useState } from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { MunshiApiClient } from '@/lib/api-client';
import { VoiceRecorder, globalAudioPlayer, formatTime } from '@/lib/audio';
import { t } from '@/lib/i18n';
import {
  HelpCircle,
  Volume2,
  Mic,
  Square,
  Send,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import type { MissingFact } from '@/contracts';

export const FollowUpCard: React.FC = () => {
  const { caseState, setCaseState, prefs, setLoading, setError } = useMunshiStore();
  const [activeAnswers, setActiveAnswers] = useState<Record<string, string>>({});
  const [isPlayingAudio, setIsPlayingAudio] = useState<string | null>(null);
  const [recordingKey, setRecordingKey] = useState<string | null>(null);
  const [transcribingKey, setTranscribingKey] = useState<string | null>(null);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const recorderRef = React.useRef<VoiceRecorder | null>(null);
  const timerRef = React.useRef<NodeJS.Timeout | null>(null);

  React.useEffect(() => {
    return () => {
      globalAudioPlayer.stop();
      if (recorderRef.current) {
        recorderRef.current.cancel();
      }
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  if (!caseState || !caseState.missing || caseState.missing.length === 0) {
    return null;
  }

  // Max 2 questions per round per PRD BE-9 / FE-10
  const activeQuestions = caseState.missing.slice(0, 2);

  // Play spoken question using Bulbul via POST /api/tts (PRD FE-10, BE-16)
  const handlePlayQuestion = async (mf: MissingFact) => {
    if (isPlayingAudio === mf.key) {
      globalAudioPlayer.stop();
      setIsPlayingAudio(null);
      return;
    }

    try {
      globalAudioPlayer.stop();
      setIsPlayingAudio(mf.key);
      const dictationLang = prefs.dictationLang === 'auto'
        ? (caseState?.inputLang || 'hi-IN')
        : prefs.dictationLang;
      const audioChunks = await MunshiApiClient.textToSpeech(mf.question, dictationLang);

      await globalAudioPlayer.playBase64Chunks(audioChunks);
    } catch (err) {
      console.warn('TTS playback failed', err);
    } finally {
      setIsPlayingAudio(null);
    }
  };

  // Voice answer recording
  const handleStartVoiceAnswer = async (key: string) => {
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

  const handleStopVoiceAnswer = async (key: string) => {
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

      const transcribedText = segments.map((s) => s.text).join(' ').trim();
      if (transcribedText) {
        setActiveAnswers((prev) => ({ ...prev, [key]: transcribedText }));
      }
    } catch (err: any) {
      setError(err);
    } finally {
      setTranscribingKey(null);
    }
  };

  const handleSubmitAnswers = async () => {
    const formattedAnswers = Object.entries(activeAnswers)
      .filter(([_, ans]) => ans.trim().length > 0)
      .map(([key, answer]) => ({ key, answer: answer.trim() }));

    if (formattedAnswers.length === 0) return;

    try {
      setIsSubmitting(true);
      setLoading(true, t('capture.extracting_facts', prefs.uiLang));

      const updatedCaseState = await MunshiApiClient.understand({
        docTypeId: caseState.docType,
        customBrief: caseState.customBrief,
        params: caseState.params,
        segments: caseState.segments,
        docs: caseState.docs,
        inputLang: caseState.inputLang,
        previousCase: caseState,
        answers: formattedAnswers,
      });

      setCaseState(updatedCaseState);
      setActiveAnswers({});
    } catch (err: any) {
      setError(err);
    } finally {
      setIsSubmitting(false);
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-munshi-border bg-munshi-surface p-4 shadow-paper space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-semibold text-munshi-foreground flex items-center gap-1.5">
          <HelpCircle className="h-4 w-4 text-munshi-accent" />
          <span>Follow-up questions ({activeQuestions.length})</span>
        </h4>
        <span className="text-[10px] text-munshi-accent-strong bg-munshi-accent-soft px-2 py-0.5 rounded-full font-medium">
          Round {caseState.round + 1} of 2 · Spoken in {caseState.inputLang || 'your language'}
        </span>
      </div>

      <div className="space-y-3">
        {activeQuestions.map((mf) => {
          const isRecordingThis = recordingKey === mf.key;
          const isPlayingThis = isPlayingAudio === mf.key;

          return (
            <div
              key={mf.key}
              className="rounded-xl border border-munshi-border bg-munshi-surface-subtle/50 p-3.5 space-y-2 text-xs shadow-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-semibold text-munshi-foreground">{mf.label}: </span>
                  <span className="text-munshi-foreground/90 font-medium">{mf.question}</span>
                </div>

                {/* Bulbul TTS button (click to play or click to stop) */}
                <button
                  type="button"
                  onClick={() => handlePlayQuestion(mf)}
                  className={`rounded-lg p-1.5 transition-colors shrink-0 cursor-pointer ${
                    isPlayingThis
                      ? 'bg-munshi-accent text-white animate-pulse'
                      : 'text-munshi-accent hover:bg-munshi-accent-soft'
                  }`}
                  title={isPlayingThis ? 'Stop read aloud' : 'Listen to question'}
                >
                  {isPlayingThis ? (
                    <Square className="h-4 w-4 fill-current text-white" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                </button>
              </div>

              {/* Answer input (Typed or Voice) */}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  disabled={transcribingKey === mf.key}
                  value={activeAnswers[mf.key] || ''}
                  onChange={(e) =>
                    setActiveAnswers({ ...activeAnswers, [mf.key]: e.target.value })
                  }
                  placeholder={
                    transcribingKey === mf.key
                      ? 'Transcribing audio...'
                      : t('consultation.answer_placeholder', prefs.uiLang)
                  }
                  className={`flex-1 rounded-xl border bg-munshi-surface px-3 py-1.5 text-xs text-munshi-foreground transition-all ${
                    transcribingKey === mf.key
                      ? 'border-munshi-accent/40 bg-munshi-accent-soft/20 text-munshi-muted'
                      : 'border-munshi-border focus:border-munshi-accent focus:outline-none focus:ring-1 focus:ring-munshi-accent'
                  }`}
                />

                {/* Voice input button for this question */}
                {transcribingKey === mf.key ? (
                  <div
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-munshi-accent-soft border border-munshi-accent/30 text-munshi-accent-strong text-xs font-medium animate-pulse shrink-0 select-none"
                    title="Transcribing audio..."
                  >
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-munshi-accent" />
                    <span className="text-[11px]">Transcribing...</span>
                  </div>
                ) : !isRecordingThis ? (
                  <button
                    type="button"
                    onClick={() => handleStartVoiceAnswer(mf.key)}
                    className="flex h-8 w-8 items-center justify-center rounded-xl bg-munshi-surface border border-munshi-border text-munshi-foreground hover:bg-munshi-accent-soft hover:text-munshi-accent-strong transition-colors cursor-pointer shrink-0"
                    title="Speak answer in your language"
                  >
                    <Mic className="h-4 w-4" />
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="flex items-center gap-1 rounded-md bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-900 px-2 py-1 text-[11px] font-mono font-bold text-red-600 dark:text-red-300 animate-pulse">
                      <span className="h-1.5 w-1.5 rounded-full bg-red-600 animate-ping" />
                      {formatTime(recordSeconds)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleStopVoiceAnswer(mf.key)}
                      className="flex h-8 w-8 items-center justify-center rounded-xl bg-red-600 text-white animate-pulse cursor-pointer shrink-0"
                      title="Stop recording"
                    >
                      <Square className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex justify-end pt-1">
        <button
          type="button"
          onClick={handleSubmitAnswers}
          disabled={isSubmitting || Object.values(activeAnswers).every((v) => !v.trim())}
          className="flex items-center gap-1.5 rounded-xl bg-munshi-foreground px-4 py-2 text-xs font-semibold text-munshi-surface shadow-xs hover:opacity-90 active:scale-95 disabled:opacity-40 transition-all cursor-pointer"
        >
          {isSubmitting ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Send className="h-3.5 w-3.5" />
          )}
          <span>Submit answers & update facts</span>
        </button>
      </div>
    </div>
  );
};
