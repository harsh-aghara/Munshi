'use client';

import React, { useState, useRef } from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { MunshiApiClient } from '@/lib/api-client';
import { t } from '@/lib/i18n';
import {
  Upload,
  Camera,
  FileText,
  CheckCircle2,
  AlertCircle,
  X,
  RefreshCw,
  Loader2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type { CaseDoc, Contact, Fact } from '@/contracts';
import { validateDocumentFile } from '@/lib/document-validation';
import { downscaleImageIfNeeded } from '@/lib/image';

interface UploadItem {
  id: string;
  file: File;
  name: string;
  size: number;
  progress: number;
  status: 'uploading' | 'processing' | 'completed' | 'failed';
  error?: string;
  jobId?: string;
  controller?: AbortController;
}

interface DocumentUploadProps {
  uploadMode: 'expected' | 'optional' | 'hidden';
  onDocumentProcessed: (doc: CaseDoc, fields?: Fact[], contacts?: Contact[]) => void;
}

export const DocumentUpload: React.FC<DocumentUploadProps> = ({
  uploadMode,
  onDocumentProcessed,
}) => {
  const { prefs, setError } = useMunshiStore();
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(uploadMode === 'optional');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  // Hidden mode: don't render anything
  if (uploadMode === 'hidden') {
    return null;
  }

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    const filesArray = Array.from(fileList);

    for (const rawFile of filesArray) {
      const validation = validateDocumentFile(rawFile);
      if (!validation.valid) {
        setError({
          code: 'FILE_UNSUPPORTED',
          message: validation.error || `${rawFile.name}: Unsupported file.`,
          retryable: false,
          requestId: '',
        });
        continue;
      }

      if (uploads.some((u) => u.name === rawFile.name && u.status === 'completed')) {
        continue;
      }

      const file = await downscaleImageIfNeeded(rawFile);
      const uploadId = `upl_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const controller = new AbortController();

      const item: UploadItem = {
        id: uploadId,
        file,
        name: file.name,
        size: file.size,
        progress: 10,
        status: 'uploading',
        controller,
      };

      setUploads((prev) => [...prev, item]);
      processUpload(item);
    }
  };

  const processUpload = async (item: UploadItem) => {
    try {
      // 1. Upload to /api/vision to get jobId
      const { jobId } = await MunshiApiClient.uploadDocument(
        item.file,
        item.controller?.signal
      );

      setUploads((prev) =>
        prev.map((u) =>
          u.id === item.id ? { ...u, jobId, status: 'processing', progress: 30 } : u
        )
      );

      // 2. Poll status with backoff
      const result = await MunshiApiClient.pollVisionStatus(
        jobId,
        (progress) => {
          setUploads((prev) =>
            prev.map((u) => (u.id === item.id ? { ...u, progress: Math.max(30, progress) } : u))
          );
        },
        item.controller?.signal
      );

      // 3. Mark completed and notify callback
      setUploads((prev) =>
        prev.map((u) => (u.id === item.id ? { ...u, status: 'completed', progress: 100 } : u))
      );

      const caseDoc: CaseDoc = {
        id: item.id,
        name: item.name,
        pages: result.pages || 1,
        markdown: result.markdown || '',
      };

      onDocumentProcessed(caseDoc, result.fields, result.contacts);
    } catch (err: any) {
      if (err.name === 'AbortError') return;

      setUploads((prev) =>
        prev.map((u) =>
          u.id === item.id
            ? {
                ...u,
                status: 'failed',
                error: err.message || 'Vision processing failed',
              }
            : u
        )
      );
    }
  };

  const cancelUpload = (id: string) => {
    const item = uploads.find((u) => u.id === id);
    if (item && item.controller) {
      item.controller.abort();
    }
    setUploads((prev) => prev.filter((u) => u.id !== id));
  };

  const retryUpload = (id: string) => {
    const item = uploads.find((u) => u.id === id);
    if (!item) return;

    const controller = new AbortController();
    const updated: UploadItem = {
      ...item,
      status: 'uploading',
      progress: 10,
      error: undefined,
      controller,
    };

    setUploads((prev) => prev.map((u) => (u.id === id ? updated : u)));
    processUpload(updated);
  };

  return (
    <div className="rounded-2xl border border-munshi-border bg-munshi-surface p-4 shadow-soft">
      {/* Header if optional */}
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
            <div className="mb-2 text-xs font-semibold text-munshi-foreground">
              {t('capture.upload_expected', prefs.uiLang)}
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
              {t('capture.upload_dropzone', prefs.uiLang)}
            </p>
            <p className="text-[11px] text-munshi-muted mt-0.5">
              PDF, PNG, JPG, WebP (max 10 pages)
            </p>

            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="rounded-lg bg-munshi-accent-soft px-3 py-1 text-xs font-medium text-munshi-accent-strong hover:bg-munshi-accent-soft/80 transition-colors cursor-pointer"
              >
                Browse files
              </button>
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="flex items-center gap-1 rounded-lg border border-munshi-border px-3 py-1 text-xs font-medium text-munshi-foreground hover:bg-munshi-surface-subtle transition-colors cursor-pointer"
              >
                <Camera className="h-3 w-3" />
                Camera
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="application/pdf,image/png,image/jpeg,image/webp"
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

          {/* List of uploaded / processing files */}
          {uploads.length > 0 && (
            <div className="mt-3 space-y-2">
              {uploads.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-munshi-border bg-munshi-surface-subtle px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2 truncate">
                    <FileText className="h-4 w-4 shrink-0 text-munshi-muted" />
                    <div className="truncate">
                      <div className="font-medium text-munshi-foreground truncate">{item.name}</div>
                      <div className="text-[10px] text-munshi-muted">
                        {(item.size / 1024).toFixed(0)} KB
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {item.status === 'uploading' && (
                      <span className="flex items-center gap-1 text-[11px] text-munshi-accent-strong">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        Uploading
                      </span>
                    )}

                    {item.status === 'processing' && (
                      <span className="flex items-center gap-1 text-[11px] text-munshi-accent-strong font-medium">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        Vision {item.progress}%
                      </span>
                    )}

                    {item.status === 'completed' && (
                      <span className="flex items-center gap-1 text-[11px] text-munshi-success font-medium">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Ready
                      </span>
                    )}

                    {item.status === 'failed' && (
                      <span className="flex items-center gap-1 text-[11px] text-munshi-danger">
                        <AlertCircle className="h-3.5 w-3.5" />
                        Failed
                      </span>
                    )}

                    {item.status === 'failed' && (
                      <button
                        type="button"
                        onClick={() => retryUpload(item.id)}
                        className="rounded p-1 text-munshi-muted hover:text-munshi-foreground cursor-pointer"
                        title="Retry"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => cancelUpload(item.id)}
                      className="rounded p-1 text-munshi-muted hover:text-munshi-foreground cursor-pointer"
                      title="Cancel/Remove"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
