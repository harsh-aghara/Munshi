'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { MunshiApiClient } from '@/lib/api-client';
import { VoiceRecorder, formatTime } from '@/lib/audio';
import { getDocTypeById } from '@/config/doctypes';
import { t } from '@/lib/i18n';
import { LanguagePairSelector } from '@/components/common/LanguagePairSelector';
import {
  Mic,
  Square,
  Paperclip,
  FilePlus2,
  ArrowRight,
  Loader2,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  X,
  Languages,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { Segment, CaseDoc, Draft } from '@/contracts';

const RANDOM_PLACEHOLDERS = [
  "e.g., 'Mera bijli ka bill pichle mahine achanak ₹14,000 aa gaya hai. Mujhe electricity board ke executive engineer ko meter inspection aur bill correction ke liye formal complaint letter likhna hai...'",
  "e.g., 'Draft an urgent email to the building management requesting immediate plumbing repair in flat 402 with 3 days deadline...'",
  "e.g., 'File an RTI application with the Public Works Department asking about road maintenance tender and contractor details in Sector 14...'",
  "e.g., 'Customer support is refusing to refund for a damaged delivered refrigerator. Want to send a final formal notice before filing consumer court dispute...'",
  "e.g., 'Main apne college principal ko scholarship verification certificate issue karne ke liye application likhna chahta hoon...'",
  "e.g., 'Draft a formal resignation letter giving 30 days notice period and requesting smooth handover of duties...'",
  "e.g., 'Write a firm email to our landlord asking for return of security deposit following flat handover on 1st November...'",
];

export const WritingInput: React.FC = () => {
  const {
    caseState,
    setCaseState,
    setDraft,
    setActiveView,
    setActivePhoneTab,
    prefs,
    setLoading,
    setError,
  } = useMunshiStore();

  const [promptText, setPromptText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [placeholderText, setPlaceholderText] = useState('');

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const recorderRef = useRef<VoiceRecorder | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeDocTypeId = caseState?.docType || prefs.lastDocType || 'grievance';
  const docTypeDef = getDocTypeById(activeDocTypeId);

  // Pick random placeholder on mount
  useEffect(() => {
    const randomIndex = Math.floor(Math.random() * RANDOM_PLACEHOLDERS.length);
    setPlaceholderText(RANDOM_PLACEHOLDERS[randomIndex]);
  }, []);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(
        Math.max(textareaRef.current.scrollHeight, 130),
        360
      )}px`;
    }
  }, [promptText]);

  // Clean up timer/recorder
  useEffect(() => {
    return () => {
      if (recorderRef.current) recorderRef.current.cancel();
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // Voice recording toggle
  const toggleRecording = async () => {
    if (isRecording) {
      // Stop recording
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setIsRecording(false);

      if (!recorderRef.current) return;

      try {
        setIsProcessing(true);
        setLoading(true, t('capture.processing_audio', prefs.uiLang));
        const blob = await recorderRef.current.stop();

        if (blob.size >= 500) {
          const lang = prefs.dictationLang || 'auto';
          const { segments } = await MunshiApiClient.speechToText(blob, lang);
          const transcript = segments.map((s) => s.text).join(' ').trim();
          if (transcript) {
            setPromptText((prev) => (prev ? `${prev}\n${transcript}` : transcript));
          }
        }
      } catch (err: any) {
        setError(err);
      } finally {
        setIsProcessing(false);
        setLoading(false);
      }
    } else {
      // Start recording
      try {
        const recorder = new VoiceRecorder();
        await recorder.start();
        recorderRef.current = recorder;
        setIsRecording(true);
        setRecordSeconds(0);

        timerRef.current = setInterval(() => {
          setRecordSeconds((sec) => sec + 1);
        }, 1000);
      } catch (err: any) {
        setError({
          type: 'TRANSCRIPTION_FAILED',
          message: 'Could not access microphone. Please check permissions.',
          userGuidance: 'Please enable microphone access in your browser settings.',
        });
      }
    }
  };

  // OCR document upload
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsProcessing(true);
      setUploadStatus(`Reading "${file.name}" with Sarvam Vision OCR...`);
      setLoading(true, `Analyzing ${file.name}...`);

      const result = await MunshiApiClient.uploadDocument(file);

      const newDoc: CaseDoc = {
        id: `doc_${Date.now()}`,
        name: file.name,
        type: file.type.includes('pdf') ? 'pdf' : 'image',
        extractedText: result.extractedText,
        pageCount: result.pageCount,
      };

      setUploadStatus(`Extracted ${result.extractedText.length} characters from ${file.name}`);

      // Append extracted text to prompt
      const summaryText = `[Uploaded Document: ${file.name}]\n${result.extractedText.slice(0, 800)}...`;
      setPromptText((prev) => (prev ? `${prev}\n\n${summaryText}` : summaryText));

      const existingDocs = caseState?.docs || [];
      const updatedCaseState = await MunshiApiClient.understand({
        docTypeId: activeDocTypeId,
        customBrief: promptText,
        params: caseState?.params || {},
        segments: caseState?.segments || [],
        docs: [...existingDocs, newDoc],
        inputLang: caseState?.inputLang || 'en-IN',
      });

      setCaseState(updatedCaseState);
    } catch (err: any) {
      setError(err);
      setUploadStatus(null);
    } finally {
      setIsProcessing(false);
      setLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Start with blank document
  const handleCreateBlankDoc = () => {
    const targetLang = prefs.letterLang === 'same' ? 'en-IN' : prefs.letterLang;
    const blankDraft: Draft = {
      version: 1,
      docType: activeDocTypeId,
      layout: docTypeDef?.defaultLayout || 'letter',
      lang: targetLang,
      tone: prefs.tone || { id: 'formal' },
      isGroundingViolated: false,
      blocks: [
        { id: 'b_sender', role: 'sender', text: 'Sender Name / Details' },
        { id: 'b_date', role: 'date', text: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) },
        { id: 'b_recipient', role: 'recipient', text: 'To:\nRecipient Name / Authority\nDepartment / Address' },
        { id: 'b_subject', role: 'subject', text: 'Subject: Regarding formal representation' },
        { id: 'b_salutation', role: 'salutation', text: 'Respected Sir/Madam,' },
        { id: 'b_body1', role: 'body', text: 'I am writing to formally bring to your immediate attention the matter regarding...' },
        { id: 'b_body2', role: 'body', text: 'In light of the above facts, I kindly request you to look into this matter and take necessary corrective action.' },
        { id: 'b_closing', role: 'closing', text: 'Yours sincerely,\n[Your Name]' },
      ],
    };

    setDraft(blankDraft, true);
    setActiveView('editor');
    setActivePhoneTab('document');
  };

  // Submit and continue to AI drafting
  const handleContinue = async () => {
    if (!promptText.trim()) return;

    try {
      setIsProcessing(true);
      setLoading(true, 'Munshi is understanding your request...');

      const inputLang = prefs.dictationLang === 'auto' ? 'hi-IN' : prefs.dictationLang;

      const segments: Segment[] = [
        {
          id: `seg_${Date.now()}`,
          text: promptText,
          startMs: 0,
          endMs: 0,
          lang: (caseState?.inputLang || inputLang) as any,
        },
      ];

      const understoodCase = await MunshiApiClient.understand({
        docTypeId: activeDocTypeId,
        customBrief: promptText,
        params: caseState?.params || {},
        segments,
        docs: caseState?.docs || [],
        inputLang: (caseState?.inputLang || inputLang) as any,
      });

      setCaseState(understoodCase);

      // Stream draft immediately
      setLoading(true, 'Drafting your document with Sarvam AI...');
      const targetLang =
        prefs.letterLang === 'same'
          ? understoodCase.inputLang || 'en-IN'
          : prefs.letterLang;

      const createdDraft = await MunshiApiClient.streamDraft(
        {
          case: understoodCase,
          letterLang: targetLang,
          tone: prefs.tone || { id: 'formal' },
          params: understoodCase.params || {},
          today: new Date().toISOString().split('T')[0],
        },
        () => {}
      );

      setDraft(createdDraft, true);
      setActiveView('editor');
      setActivePhoneTab('document');
    } catch (err: any) {
      setError(err);
    } finally {
      setIsProcessing(false);
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleContinue();
    }
  };

  return (
    <div className="w-full flex flex-col gap-3">
      {/* 1. Language Pair Selector: I speak in X -> Document drafted in Y */}
      <LanguagePairSelector />

      {/* 2. Seamless Prompt Card */}
      <div className="relative w-full rounded-2xl border border-munshi-border bg-munshi-surface shadow-paper overflow-hidden transition-all duration-200 focus-within:border-munshi-accent/50 focus-within:ring-2 focus-within:ring-munshi-accent/15">
        {/* Upload feedback badge */}
        {uploadStatus && (
          <div className="flex items-center justify-between px-4 py-2 bg-munshi-accent-soft text-xs text-munshi-accent-strong border-b border-munshi-accent/20 animate-in fade-in">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-munshi-accent shrink-0" />
              <span className="font-medium truncate">{uploadStatus}</span>
            </div>
            {!isProcessing && (
              <button
                type="button"
                onClick={() => setUploadStatus(null)}
                className="text-munshi-accent-strong hover:text-munshi-foreground p-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Text Input Area */}
        <div className="p-4 sm:p-5">
          <textarea
            ref={textareaRef}
            value={promptText}
            onChange={(e) => setPromptText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              isRecording
                ? `Listening intently (${formatTime(recordSeconds)})... Speak in your preferred language.`
                : placeholderText
            }
            rows={3}
            className="w-full resize-none border-0 bg-transparent p-0 text-sm sm:text-base text-munshi-foreground placeholder:text-munshi-muted/50 focus:outline-none focus:ring-0 leading-relaxed font-sans"
          />
        </div>

        {/* Seamless Action Bar (No dividing line!) */}
        <div className="flex items-center justify-between px-3.5 pb-3 pt-0">
          {/* Left Actions: Upload Document, Start Blank (Icons only, enlarged) */}
          <div className="flex items-center gap-1 sm:gap-1.5">
            {/* Upload Document Button */}
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.webp"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isProcessing}
              title="Upload document, photo, or bill (Sarvam Vision OCR)"
              aria-label="Upload document"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-munshi-muted hover:text-munshi-foreground hover:bg-munshi-surface-subtle transition-all cursor-pointer disabled:opacity-40"
            >
              <Paperclip className="h-5 w-5 stroke-[1.8]" />
            </button>

            {/* Start Blank Document Button */}
            <button
              type="button"
              onClick={handleCreateBlankDoc}
              title="Start with a blank canvas"
              aria-label="Start blank document"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-munshi-muted hover:text-munshi-foreground hover:bg-munshi-surface-subtle transition-all cursor-pointer"
            >
              <FilePlus2 className="h-5 w-5 stroke-[1.8]" />
            </button>
          </div>

          {/* Right Actions: [ Speak ] and [ Continue ] grouped together! */}
          <div className="flex items-center gap-2">
            {/* Speak / Microphone Button */}
            <button
              type="button"
              onClick={toggleRecording}
              title={isRecording ? 'Stop recording' : 'Speak in your language (Sarvam Saaras STT)'}
              aria-label={isRecording ? 'Stop recording' : 'Speak in your language'}
              className={`flex h-10 w-10 items-center justify-center rounded-xl transition-all cursor-pointer ${
                isRecording
                  ? 'bg-munshi-accent text-white animate-pulse shadow-sm'
                  : 'text-munshi-muted hover:text-munshi-accent hover:bg-munshi-surface-subtle'
              }`}
            >
              {isRecording ? (
                <Square className="h-5 w-5 fill-current" />
              ) : (
                <Mic className="h-5 w-5 stroke-[1.8]" />
              )}
            </button>

            {/* Submit / Continue Button */}
            <button
              type="button"
              onClick={handleContinue}
              disabled={!promptText.trim() && !caseState?.segments?.length}
              title="Generate document (Ctrl+Enter)"
              aria-label="Generate document"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-munshi-foreground text-munshi-surface hover:opacity-90 active:scale-95 transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed shadow-xs"
            >
              {isProcessing ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <ArrowRight className="h-5 w-5 stroke-[2.2]" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
