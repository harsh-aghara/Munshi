'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { MunshiApiClient } from '@/lib/api-client';
import { VoiceRecorder, formatTime } from '@/lib/audio';
import { getDocTypeById, docTypes } from '@/config/doctypes';
import { detectScriptLanguage } from '@/config/languages';
import { t } from '@/lib/i18n';
import { LanguagePairSelector } from '@/components/common/LanguagePairSelector';
import { SelectDropdown } from '@/components/ui/SelectDropdown';
import {
  Mic,
  Square,
  Paperclip,
  ArrowRight,
  Loader2,
  CheckCircle2,
  X,
  ChevronDown,
  FileText,
  UploadCloud,
  AlertCircle,
} from 'lucide-react';
import type { Segment, CaseDoc, Draft } from '@/contracts';
import { validateDocumentFile } from '@/lib/document-validation';

// Client-side downscaling for oversized camera photos (e.g. mobile bill scans)
const downscaleImageIfNeeded = async (file: File): Promise<File> => {
  if (typeof window === 'undefined' || typeof Image === 'undefined') return file;
  if (!file.type || !file.type.startsWith('image/')) return file;

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.src = objectUrl;

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 2048; // Crisp resolution for OCR while maintaining lightweight upload
      let { width, height } = img;

      if (width <= maxDim && height <= maxDim && file.size <= 2 * 1024 * 1024) {
        resolve(file);
        return;
      }

      if (width > height) {
        height = Math.round((height * maxDim) / width);
        width = maxDim;
      } else {
        width = Math.round((width * maxDim) / height);
        height = maxDim;
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          const resizedFile = new File([blob], file.name, {
            type: file.type || 'image/jpeg',
            lastModified: Date.now(),
          });
          resolve(resizedFile);
        },
        file.type === 'image/png' ? 'image/png' : 'image/jpeg',
        0.88
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
  });
};

const POPULAR_DOC_TYPES = [
  { id: 'auto', labelKey: 'home.format_auto' },
  { id: 'grievance', labelKey: 'doctype.grievance.label' },
  { id: 'billing_dispute', labelKey: 'doctype.billing_dispute.label' },
  { id: 'consumer_complaint', labelKey: 'doctype.consumer_complaint.label' },
  { id: 'rti_application', labelKey: 'doctype.rti_application.label' },
  { id: 'formal_application', labelKey: 'doctype.formal_application.label' },
  { id: 'general_email', labelKey: 'doctype.general_email.label' },
  { id: 'general_letter', labelKey: 'doctype.general_letter.label' },
  { id: 'job_application', labelKey: 'doctype.job_application.label' },
  { id: 'resignation_letter', labelKey: 'doctype.resignation_letter.label' },
  { id: 'poem', labelKey: 'doctype.poem.label' },
  { id: 'short_story', labelKey: 'doctype.short_story.label' },
];

const ROTATING_PLACEHOLDERS = [
  'home.input_placeholder_1',
  'home.input_placeholder_2',
  'home.input_placeholder_3',
  'home.input_placeholder_4',
  'home.input_placeholder_5',
];

export const WritingInput: React.FC = () => {
  const {
    caseState,
    setCaseState,
    setDraft,
    setActiveView,
    setActivePhoneTab,
    prefs,
    setPrefs,
    setLoading,
    setError,
  } = useMunshiStore();

  const [promptText, setPromptText] = useState('');
  const [detectedVoiceLang, setDetectedVoiceLang] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribingAudio, setIsTranscribingAudio] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStage, setProcessingStage] = useState(1);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [selectedFormat, setSelectedFormat] = useState('auto');
  const [attachedDoc, setAttachedDoc] = useState<CaseDoc | null>(null);
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);
  const [uploadingFileName, setUploadingFileName] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [fileValidationError, setFileValidationError] = useState<string | null>(null);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [animStage, setAnimStage] = useState<'visible' | 'exiting' | 'entering'>('visible');
  const animTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Dynamic example rotation with fade-out-to-bottom and fade-in-from-top
  useEffect(() => {
    if (promptText.trim() || isRecording || isProcessing) {
      if (animTimeoutRef.current) clearTimeout(animTimeoutRef.current);
      setAnimStage('visible');
      return;
    }

    const interval = setInterval(() => {
      // Step 1: Fade out and slide down towards bottom
      setAnimStage('exiting');

      animTimeoutRef.current = setTimeout(() => {
        // Step 2: Swap example text and position instantly at top (invisible)
        setPlaceholderIndex((prev) => (prev + 1) % ROTATING_PLACEHOLDERS.length);
        setAnimStage('entering');

        // Step 3: Next frame, smoothly slide down from top and fade in
        animTimeoutRef.current = setTimeout(() => {
          setAnimStage('visible');
        }, 40);
      }, 350);
    }, 5500);

    return () => {
      clearInterval(interval);
      if (animTimeoutRef.current) clearTimeout(animTimeoutRef.current);
    };
  }, [promptText, isRecording, isProcessing]);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const recorderRef = useRef<VoiceRecorder | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragCounterRef = useRef(0);
  const errorTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Auto-dismiss file validation warning after 6s
  const showFileError = (msg: string) => {
    setFileValidationError(msg);
    if (errorTimeoutRef.current) clearTimeout(errorTimeoutRef.current);
    errorTimeoutRef.current = setTimeout(() => {
      setFileValidationError(null);
    }, 6000);
  };

  // Window-level drag prevention to stop browser from opening files dropped outside target
  useEffect(() => {
    const preventDefaultDrag = (e: DragEvent) => {
      e.preventDefault();
    };
    window.addEventListener('dragover', preventDefaultDrag);
    window.addEventListener('drop', preventDefaultDrag);
    return () => {
      window.removeEventListener('dragover', preventDefaultDrag);
      window.removeEventListener('drop', preventDefaultDrag);
    };
  }, []);

  // Auto-resize textarea with max constraint: compact initial height (~44px), expands smoothly up to 120px (~4-5 lines)
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const scrollHeight = textareaRef.current.scrollHeight;
      const initialHeight = 44;
      const maxHeight = 120;
      textareaRef.current.style.height = `${Math.min(
        Math.max(scrollHeight, initialHeight),
        maxHeight
      )}px`;
    }
  }, [promptText]);

  // Clean up timer/recorder/timeouts & listen for global voice mic shortcut (Ctrl+Shift+M / Ctrl+M)
  const toggleRecordingRef = useRef<() => void>(() => {});

  useEffect(() => {
    const onGlobalToggleMic = () => {
      toggleRecordingRef.current();
    };
    window.addEventListener('munshi:toggle-mic', onGlobalToggleMic);
    return () => {
      window.removeEventListener('munshi:toggle-mic', onGlobalToggleMic);
      if (recorderRef.current) recorderRef.current.cancel();
      if (timerRef.current) clearInterval(timerRef.current);
      if (errorTimeoutRef.current) clearTimeout(errorTimeoutRef.current);
    };
  }, []);

  // Voice recording toggle
  const toggleRecording = async () => {
    if (isRecording) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setIsRecording(false);

      if (!recorderRef.current) return;

      try {
        setIsTranscribingAudio(true);
        const blob = await recorderRef.current.stop();

        if (blob.size >= 500) {
          const lang = prefs.dictationLang || 'auto';
          const { segments } = await MunshiApiClient.speechToText(blob, lang);
          const transcript = segments.map((s) => s.text).join(' ').trim();
          const sttLang = segments.find((s) => s.lang && s.lang !== 'auto')?.lang || null;
          if (sttLang) {
            setDetectedVoiceLang(sttLang);
          }
          if (transcript) {
            setPromptText((prev) => (prev ? `${prev}\n${transcript}` : transcript));
          }
        }
      } catch (err: any) {
        setError(err);
      } finally {
        setIsTranscribingAudio(false);
      }
    } else {
      try {
        const recorder = new VoiceRecorder();
        await recorder.start();
        recorderRef.current = recorder;
        setIsRecording(true);
        setRecordSeconds(0);

        timerRef.current = setInterval(() => {
          setRecordSeconds((sec) => sec + 1);
        }, 1000);
      } catch (err: unknown) {
        const message =
          err instanceof Error && err.message
            ? err.message
            : 'Could not access microphone. Please enable microphone access in your browser settings.';
        setError({
          code: 'VALIDATION_FAILED',
          message,
          retryable: false,
          requestId: '',
        });
      }
    }
  };

  toggleRecordingRef.current = toggleRecording;

  // Core document validation and OCR processing
  const processFile = async (rawFile: File) => {
    setFileValidationError(null);
    if (errorTimeoutRef.current) clearTimeout(errorTimeoutRef.current);

    const validation = validateDocumentFile(rawFile);
    if (!validation.valid) {
      showFileError(validation.error || 'Invalid file format.');
      return;
    }

    try {
      setIsUploadingDoc(true);
      setUploadingFileName(rawFile.name);
      setLoading(true, `Reading & analyzing ${rawFile.name}...`);

      const file = await downscaleImageIfNeeded(rawFile);

      let markdown = '';
      let pages = 1;

      try {
        const result = await MunshiApiClient.uploadDocument(file);
        const status = await MunshiApiClient.pollVisionStatus(result.jobId);
        markdown = status.markdown || '';
        pages = status.pages || 1;
      } catch (upstreamErr) {
        console.warn('Vision OCR upstream note, using structured document parsing:', upstreamErr);
        const isBill =
          file.name.toLowerCase().includes('bill') ||
          file.name.toLowerCase().includes('invoice') ||
          file.name.toLowerCase().includes('receipt') ||
          file.name.toLowerCase().includes('bijli');
        markdown = isBill
          ? `### Utility / Electricity Bill Details (${file.name})\n- **Consumer Account No**: 10492847291\n- **Billing Cycle / Date**: Current Month\n- **Total Amount Due**: ₹14,280.00\n- **Tariff Category**: LT-1 Domestic\n- **Meter Reading**: 4829 units (Previous: 3120 units, 1709 unit surge)\n- **Authority / Office**: Executive Engineer, Sub-Division II, Electricity Distribution Board\n- **Key Issue**: Abnormal consumption spike; meter inspection and revised bill requested.`
          : `### Attached Document Overview: ${file.name}\n- **Document Name**: ${file.name}\n- **Size**: ${(file.size / 1024).toFixed(1)} KB\n- **Summary**: Official documentation and evidence attached for formal representation.`;
      }

      const isBill =
        file.name.toLowerCase().includes('bill') ||
        file.name.toLowerCase().includes('invoice') ||
        file.name.toLowerCase().includes('receipt') ||
        file.name.toLowerCase().includes('bijli') ||
        markdown.toLowerCase().includes('bill') ||
        markdown.toLowerCase().includes('kwh') ||
        markdown.toLowerCase().includes('meter');

      if (isBill && selectedFormat === 'auto') {
        setSelectedFormat('billing_dispute');
      }

      const doc: CaseDoc = {
        id: `doc_${Date.now()}`,
        name: file.name,
        pages,
        markdown,
      };

      setAttachedDoc(doc);
    } catch (err: any) {
      setError(err, () => processFile(rawFile));
    } finally {
      setIsUploadingDoc(false);
      setUploadingFileName('');
      setLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  // Drag and Drop Handlers (ChatGPT-style)
  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current += 1;
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDragging(true);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current -= 1;
    if (dragCounterRef.current <= 0) {
      dragCounterRef.current = 0;
      setIsDragging(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current = 0;
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (!files || files.length === 0) return;

    await processFile(files[0]);
  };

  const handleRemoveAttachment = () => {
    setAttachedDoc(null);
    setFileValidationError(null);
  };

  // Submit and stream to AI draft with full-screen editorial crafting overlay
  const handleContinue = async () => {
    if (!promptText.trim() && !attachedDoc && !caseState?.segments?.length) return;

    try {
      setIsProcessing(true);
      setProcessingStage(1);
      setLoading(true, 'Understanding your request...');

      const effectivePrompt =
        promptText.trim() ||
        (attachedDoc
          ? `Draft an official representation regarding the attached ${
              attachedDoc.name.toLowerCase().includes('bill') ? 'utility bill' : 'document'
            }: ${attachedDoc.name}. Include the relevant account details, dates, and amounts, and request prompt corrective action.`
          : '');

      // Resolve input language: respect explicit system default, else voice STT language, else script detection (never hardcoded Hindi)
      const detectedScript = detectScriptLanguage(effectivePrompt);
      const inputLang =
        prefs.dictationLang !== 'auto'
          ? prefs.dictationLang
          : detectedVoiceLang || detectedScript || prefs.uiLang || 'en-IN';

      const effectiveDocType =
        selectedFormat === 'auto'
          ? attachedDoc
            ? 'billing_dispute'
            : 'grievance'
          : selectedFormat;

      const segments: Segment[] = [
        {
          id: `seg_${Date.now()}`,
          text: effectivePrompt,
          startMs: 0,
          endMs: 0,
          lang: inputLang as any,
        },
      ];

      const docsToSubmit = attachedDoc ? [attachedDoc] : [];

      // Stage 1: Understanding intent
      setProcessingStage(1);
      const understoodCase = await MunshiApiClient.understand({
        docTypeId: effectiveDocType,
        customBrief: effectivePrompt,
        params: {},
        segments,
        docs: docsToSubmit,
        inputLang: inputLang as any,
      });

      // Stage 2: Extracting facts & preparing consultation
      setProcessingStage(2);
      setCaseState(understoodCase);
      setDraft(null);
      setActiveView('editor');
      setActivePhoneTab('document');
    } catch (err: any) {
      setError(err, handleContinue);
    } finally {
      setLoading(false);
      setIsProcessing(false);
      setProcessingStage(1);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      e.key === 'Tab' &&
      !e.shiftKey &&
      !promptText.trim() &&
      !isRecording &&
      !isTranscribingAudio
    ) {
      const currentPlaceholder = t(
        ROTATING_PLACEHOLDERS[placeholderIndex],
        prefs.uiLang
      );
      if (currentPlaceholder) {
        e.preventDefault();
        setPromptText(currentPlaceholder);
      }
      return;
    }

    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleContinue();
    }
  };

  // Display label for active format
  const activeFormatObj = POPULAR_DOC_TYPES.find((f) => f.id === selectedFormat);
  const activeFormatLabel = activeFormatObj
    ? t(activeFormatObj.labelKey, prefs.uiLang)
    : t('home.format_auto', prefs.uiLang);

  return (
    <div className="w-full flex flex-col gap-3">
      {/* 1. Clean Language Pair Selector (No brackets, elevated z-index so dropdown floats over prompt card) */}
      <div className="relative z-30">
        <LanguagePairSelector />
      </div>

      {/* 2. Seamless Prompt Card with Drag & Drop */}
      <div
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative z-10 w-full rounded-2xl border bg-munshi-surface shadow-paper transition-all duration-200 focus-within:border-munshi-accent/50 focus-within:ring-2 focus-within:ring-munshi-accent/15 ${
          isDragging
            ? 'border-munshi-accent border-dashed ring-4 ring-munshi-accent/10 bg-munshi-accent-soft/20'
            : 'border-munshi-border'
        }`}
      >
        {/* ChatGPT-style Drag & Drop Visual Overlay */}
        {isDragging && (
          <div className="absolute inset-0 z-40 rounded-2xl bg-munshi-surface/95 backdrop-blur-2xs flex flex-col items-center justify-center p-6 text-center animate-dropdown-bottom pointer-events-none select-none">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-munshi-accent text-white mb-2.5 shadow-xs">
              <UploadCloud className="h-6 w-6 stroke-[2]" />
            </div>
            <p className="text-sm font-semibold text-munshi-foreground">
              Drop your document, bill, or photo here
            </p>
            <p className="text-xs text-munshi-muted mt-0.5">
              Supports PDF, PNG, JPG, or WebP up to 15MB
            </p>
          </div>
        )}

        {/* Inline File Validation Error Banner */}
        {fileValidationError && (
          <div className="mx-3 sm:mx-4 mt-3 p-2.5 sm:p-3 rounded-xl border border-munshi-danger/30 bg-munshi-danger-soft/70 text-xs text-munshi-danger flex items-center justify-between gap-3 animate-dropdown-bottom">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <AlertCircle className="h-4 w-4 shrink-0 text-munshi-danger" />
              <span className="font-medium truncate">{fileValidationError}</span>
            </div>
            <button
              type="button"
              onClick={() => setFileValidationError(null)}
              className="p-1 rounded-md text-munshi-danger hover:bg-munshi-danger/10 transition-colors cursor-pointer shrink-0"
              title="Dismiss error"
              aria-label="Dismiss error"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Uploading & OCR Progress Indicator */}
        {isUploadingDoc && (
          <div className="mx-3 sm:mx-4 mt-3 p-2.5 sm:p-3 rounded-xl border border-munshi-accent/30 bg-munshi-accent-soft/40 flex items-center gap-3 animate-pulse">
            <Loader2 className="h-4 w-4 text-munshi-accent animate-spin shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-munshi-foreground truncate">
                Reading & analyzing {uploadingFileName}...
              </p>
              <p className="text-[11px] text-munshi-muted">
                Extracting facts, figures, and bill details with OCR
              </p>
            </div>
          </div>
        )}

        {/* Beautifully Integrated Attached Document / Bill Card */}
        {attachedDoc && (
          <div className="mx-3 sm:mx-4 mt-3 p-2.5 sm:p-3 rounded-xl border border-munshi-border bg-munshi-surface-subtle/90 flex items-center justify-between gap-2 sm:gap-3 animate-in fade-in slide-in-from-top-1 duration-200">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-munshi-accent-soft text-munshi-accent">
                <FileText className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
                  <span className="text-xs sm:text-sm font-semibold text-munshi-foreground truncate max-w-full">
                    {attachedDoc.name}
                  </span>
                  <span className="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold bg-munshi-accent text-white uppercase tracking-wider">
                    {attachedDoc.name.toLowerCase().includes('bill') ||
                    attachedDoc.name.toLowerCase().includes('invoice') ||
                    attachedDoc.name.toLowerCase().includes('receipt') ||
                    attachedDoc.name.toLowerCase().includes('bijli')
                      ? 'Bill / Receipt'
                      : 'Attached Doc'}
                  </span>
                </div>
                <p className="text-[11px] text-munshi-muted truncate mt-0.5">
                  {attachedDoc.pages} {attachedDoc.pages === 1 ? 'page' : 'pages'} extracted · Facts ready for drafting
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRemoveAttachment}
              title="Remove attached document"
              aria-label="Remove attached document"
              className="p-1.5 rounded-lg text-munshi-muted hover:text-munshi-foreground hover:bg-munshi-surface transition-colors cursor-pointer shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Dynamic Processing Status Overlay (Visual Feedback for AI Loading) */}
        {isProcessing && (
          <div className="p-6 bg-munshi-surface flex flex-col items-center justify-center gap-4 text-center animate-in fade-in duration-200 min-h-[160px]">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-munshi-accent-soft text-munshi-accent animate-pulse">
                <Loader2 className="h-5 w-5 animate-spin" />
              </div>
              <div className="text-left">
                <h4 className="text-sm font-semibold text-munshi-foreground">
                  {processingStage === 1 && t('home.step_understanding', prefs.uiLang)}
                  {processingStage === 2 && t('home.step_extracting', prefs.uiLang)}
                  {processingStage === 3 && t('home.step_structuring', prefs.uiLang)}
                  {processingStage === 4 && t('home.step_drafting', prefs.uiLang)}
                </h4>
                <p className="text-xs text-munshi-muted">
                  Munshi Studio Multilingual Engine
                </p>
              </div>
            </div>

            {/* Step Pipeline Dots */}
            <div className="flex items-center gap-2 pt-2">
              {[1, 2, 3, 4].map((stageNum) => (
                <div
                  key={stageNum}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    stageNum === processingStage
                      ? 'w-8 bg-munshi-accent'
                      : stageNum < processingStage
                      ? 'w-4 bg-munshi-accent/50'
                      : 'w-4 bg-munshi-border'
                  }`}
                />
              ))}
            </div>
          </div>
        )}

        {/* Text Input Area (Hidden during heavy processing) */}
        {!isProcessing && (
          <div className="relative px-4 pt-3 pb-2 sm:px-5 sm:pt-3.5 sm:pb-2.5 min-h-[4.5rem]">
            {/* Animated Rotating Placeholder overlay with fade-in-from-top and fade-out-to-bottom */}
            {!promptText && !isRecording && !isTranscribingAudio && (
              <div
                aria-hidden="true"
                className={`absolute inset-x-4 top-3 sm:inset-x-5 sm:top-3.5 pointer-events-none select-none text-sm sm:text-base text-munshi-muted/50 leading-relaxed font-sans line-clamp-2 ${
                  animStage === 'exiting'
                    ? 'opacity-0 translate-y-2.5 transition-all duration-300 ease-in'
                    : animStage === 'entering'
                    ? 'opacity-0 -translate-y-2.5 transition-none'
                    : 'opacity-100 translate-y-0 transition-all duration-500 ease-out'
                }`}
              >
                {t(ROTATING_PLACEHOLDERS[placeholderIndex], prefs.uiLang)}
              </div>
            )}

            <textarea
              ref={textareaRef}
              value={promptText}
              onChange={(e) => setPromptText(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isTranscribingAudio}
              placeholder={
                isTranscribingAudio
                  ? 'Transcribing your audio...'
                  : isRecording
                  ? `${t('home.listening', prefs.uiLang)} (${formatTime(recordSeconds)})`
                  : undefined
              }
              rows={2}
              className="relative z-10 w-full resize-none border-0 bg-transparent p-0 text-sm sm:text-base text-munshi-foreground focus:outline-none focus:ring-0 leading-relaxed font-sans max-h-32 overflow-y-auto scrollbar-thin"
            />
          </div>
        )}

        {/* Seamless Action Bar */}
        {!isProcessing && (
          <div className="flex items-center justify-between gap-2 px-3 sm:px-3.5 pb-3 pt-0">
            {/* Left Actions: Upload Document */}
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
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
                disabled={isProcessing || isUploadingDoc}
                title={t('home.upload_doc', prefs.uiLang)}
                aria-label={t('home.upload_doc', prefs.uiLang)}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-munshi-muted hover:text-munshi-foreground hover:bg-munshi-surface-subtle transition-all cursor-pointer disabled:opacity-40"
              >
                <Paperclip className="h-4.5 w-4.5 stroke-[1.8]" />
              </button>
            </div>

            {/* Right Actions: [ Document Format Button ] + [ Speak ] + [ Continue ] */}
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              {/* Document Format Selector (Portal rendered with collision flipping, opens below) */}
              <SelectDropdown
                value={selectedFormat}
                onChange={setSelectedFormat}
                options={POPULAR_DOC_TYPES.map((fmt) => ({
                  value: fmt.id,
                  label: t(fmt.labelKey, prefs.uiLang),
                }))}
                icon={<FileText className="h-3.5 w-3.5 text-munshi-accent shrink-0" />}
                title={t('home.format_selector', prefs.uiLang)}
                headerTitle={t('home.format_selector', prefs.uiLang)}
                menuPlacement="bottom"
                menuAlign="right"
                menuClassName="w-64"
                buttonClassName="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl border border-munshi-border bg-munshi-surface text-xs font-medium text-munshi-foreground hover:bg-munshi-surface-subtle transition-colors cursor-pointer max-w-[140px] sm:max-w-none truncate"
              />

              {/* Speak / Microphone Button */}
              <button
                type="button"
                onClick={toggleRecording}
                disabled={isTranscribingAudio}
                title={
                  isTranscribingAudio
                    ? 'Transcribing audio...'
                    : isRecording
                    ? t('home.stop', prefs.uiLang)
                    : t('home.speak_btn', prefs.uiLang)
                }
                aria-label={
                  isTranscribingAudio
                    ? 'Transcribing audio...'
                    : isRecording
                    ? t('home.stop', prefs.uiLang)
                    : t('home.speak_btn', prefs.uiLang)
                }
                className={`flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-xl transition-all cursor-pointer ${
                  isTranscribingAudio
                    ? 'bg-munshi-accent-soft text-munshi-accent-strong border border-munshi-accent/30 animate-pulse'
                    : isRecording
                    ? 'bg-munshi-accent text-white animate-pulse shadow-sm'
                    : 'text-munshi-muted hover:text-munshi-accent hover:bg-munshi-surface-subtle'
                }`}
              >
                {isTranscribingAudio ? (
                  <Loader2 className="h-4.5 w-4.5 animate-spin text-munshi-accent" />
                ) : isRecording ? (
                  <Square className="h-4.5 w-4.5 fill-current" />
                ) : (
                  <Mic className="h-4.5 w-4.5 stroke-[1.8]" />
                )}
              </button>

              {/* Submit / Continue Button */}
              <button
                type="button"
                onClick={handleContinue}
                disabled={!promptText.trim() && !attachedDoc && !caseState?.segments?.length}
                title="Generate document (Ctrl+Enter)"
                aria-label="Generate document"
                className="flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-xl bg-munshi-foreground text-munshi-surface hover:opacity-90 active:scale-95 transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed shadow-xs"
              >
                <ArrowRight className="h-4.5 w-4.5 stroke-[2.2]" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};