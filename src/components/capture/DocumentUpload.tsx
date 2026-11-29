'use client';

import React, { useState, useRef } from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { t } from '@/lib/i18n';
import {
  Upload,
  Camera,
  FileText,
  AlertCircle,
  X,
  ChevronDown,
  ChevronUp,
  ArrowRight,
} from 'lucide-react';
import type { CaseDoc, Contact, Fact } from '@/contracts';
import { useAttachmentStaging } from '@/hooks/useAttachmentStaging';
import { AttachmentTray } from './AttachmentTray';
import { Button } from '@/components/ui/Button';
import {
  MAX_ATTACHMENTS_PER_CASE,
  MAX_PDF_PAGES_PER_DOC,
} from '@/lib/document-validation';

interface DocumentUploadProps {
  uploadMode: 'expected' | 'optional' | 'hidden';
  existingDocs?: CaseDoc[];
  onDocumentProcessed: (doc: CaseDoc, fields?: Fact[], contacts?: Contact[]) => void;
  onBatchComplete?: (docs: CaseDoc[], contacts: Contact[]) => void;
}

export const DocumentUpload: React.FC<DocumentUploadProps> = ({
  uploadMode,
  existingDocs = [],
  onDocumentProcessed,
  onBatchComplete,
}) => {
  const { prefs } = useMunshiStore();
  const [isDragging, setIsDragging] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(uploadMode === 'optional');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const externalBaseline = {
    count: existingDocs.length,
    bytes: 0,
    pages: existingDocs.reduce((sum, d) => sum + (d.pages || 1), 0),
  };

  const {
    attachments,
    summary,
    notice,
    isProcessingBatch,
    addFiles,
    removeAttachment,
    clearAll,
    dismissNotice,
    processAllStaged,
    retryAttachment,
  } = useAttachmentStaging({ externalBaseline });

  if (uploadMode === 'hidden') {
    return null;
  }

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    await addFiles(fileList);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (cameraInputRef.current) cameraInputRef.current.value = '';
  };

  const handleConfirmProcess = async () => {
    if (attachments.length === 0 || isProcessingBatch) return;
    const result = await processAllStaged();
    if (result.aborted) return;

    if (result.allSucceeded && result.docs.length > 0) {
      if (onBatchComplete) {
        onBatchComplete(result.docs, result.contacts);
      } else {
        for (const doc of result.docs) {
          onDocumentProcessed(doc, undefined, result.contacts);
        }
      }
      clearAll();
    }
  };

  return (
    <div className="rounded-2xl border border-munshi-border bg-munshi-surface p-4 shadow-soft">
      {uploadMode === 'optional' && (
        <button
          type="button"
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="flex w-full items-center justify-between text-xs font-semibold text-munshi-foreground hover:text-munshi-accent-strong cursor-pointer"
        >
          <span className="flex items-center gap-1.5">
            <FileText className="h-4 w-4 text-munshi-accent" />
            {t('capture.upload_optional', prefs.uiLang)}
          </span>
          {isCollapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
        </button>
      )}

      {(!isCollapsed || uploadMode === 'expected') && (
        <div className={uploadMode === 'optional' ? 'mt-3' : ''}>
          {uploadMode === 'expected' && (
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-munshi-foreground">
                {t('capture.upload_expected', prefs.uiLang)}
              </span>
              <span className="text-[11px] text-munshi-muted">
                {summary.count}/{MAX_ATTACHMENTS_PER_CASE}
              </span>
            </div>
          )}

          {notice && (
            <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-munshi-danger/30 bg-munshi-danger-soft/80 px-3 py-2 text-xs text-munshi-danger">
              <div className="flex items-center gap-2 min-w-0">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{notice}</span>
              </div>
              <button
                type="button"
                onClick={dismissNotice}
                className="p-0.5 rounded hover:bg-munshi-danger/10 cursor-pointer shrink-0"
                aria-label="Dismiss"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Drag & drop zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              handleFiles(e.dataTransfer.files);
            }}
            className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-4 text-center transition-colors ${
              isDragging
                ? 'border-munshi-accent bg-munshi-accent-soft/50'
                : 'border-munshi-border hover:border-munshi-accent/60 hover:bg-munshi-surface-subtle/50'
            }`}
          >
            <Upload className="h-6 w-6 text-munshi-accent mb-1.5" />
            <p className="text-xs text-munshi-foreground font-medium">
              {summary.atCapacity
                ? `Attachment limit reached (${MAX_ATTACHMENTS_PER_CASE}/${MAX_ATTACHMENTS_PER_CASE})`
                : t('capture.upload_dropzone', prefs.uiLang)}
            </p>
            <p className="text-[11px] text-munshi-muted mt-0.5">
              PDF, PNG, JPG, WebP (max {MAX_PDF_PAGES_PER_DOC} pages/PDF · max {MAX_ATTACHMENTS_PER_CASE} files)
            </p>

            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                disabled={summary.atCapacity || isProcessingBatch}
                onClick={() => fileInputRef.current?.click()}
                className="rounded-lg bg-munshi-accent-soft px-3 py-1 text-xs font-medium text-munshi-accent-strong hover:bg-munshi-accent-soft/80 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Browse files
              </button>
              <button
                type="button"
                disabled={summary.atCapacity || isProcessingBatch}
                onClick={() => cameraInputRef.current?.click()}
                className="flex items-center gap-1 rounded-lg border border-munshi-border px-3 py-1 text-xs font-medium text-munshi-foreground hover:bg-munshi-surface-subtle transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Camera className="h-3 w-3" />
                Camera
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.png,.jpg,.jpeg,.webp"
              onChange={(e) => handleFiles(e.target.files)}
              className="hidden"
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => handleFiles(e.target.files)}
              className="hidden"
            />
          </div>

          {attachments.length > 0 && (
            <div className="mt-3 space-y-3">
              <AttachmentTray
                attachments={attachments}
                summary={summary}
                isProcessing={isProcessingBatch}
                columns={1}
                onRemove={removeAttachment}
                onRetry={retryAttachment}
                onClearAll={clearAll}
              />

              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="accent"
                  size="sm"
                  isLoading={isProcessingBatch}
                  disabled={isProcessingBatch || attachments.length === 0}
                  onClick={handleConfirmProcess}
                  icon={<ArrowRight className="h-3.5 w-3.5" />}
                  iconPosition="right"
                >
                  {isProcessingBatch
                    ? 'Reading attachments...'
                    : `Analyze & Attach (${attachments.length})`}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
