'use client';

import React, { useState } from 'react';
import {
  FileText,
  Image as ImageIcon,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import type { BatchSummary, StagedAttachment } from '@/lib/attachment-queue';

interface AttachmentTrayProps {
  attachments: StagedAttachment[];
  summary: BatchSummary;
  isProcessing?: boolean;
  columns?: 1 | 2;
  onRemove: (id: string) => void;
  onRetry?: (id: string) => void;
  onClearAll?: () => void;
  className?: string;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const AttachmentTray: React.FC<AttachmentTrayProps> = ({
  attachments,
  summary,
  isProcessing = false,
  columns = 2,
  onRemove,
  onRetry,
  onClearAll,
  className = '',
}) => {
  const [brokenPreviews, setBrokenPreviews] = useState<Record<string, boolean>>({});

  if (attachments.length === 0) return null;

  return (
    <div className={`space-y-2 ${className}`}>
      {/* Tray Summary Header */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <span className="text-[11px] font-medium text-munshi-muted">
          Attachments ({summary.count}/{summary.maxCount} · {summary.totalPages}/{summary.maxPages} pages)
        </span>

        {attachments.length > 1 && onClearAll && !isProcessing && (
          <button
            type="button"
            onClick={onClearAll}
            className="text-[11px] font-medium text-munshi-muted hover:text-munshi-foreground transition-colors cursor-pointer whitespace-nowrap"
          >
            Clear all
          </button>
        )}
      </div>

      {/* Responsive Attachment Card Grid (bounded height on short screens) */}
      <div
        className={`grid gap-2 max-h-56 sm:max-h-none overflow-y-auto pr-0.5 ${
          columns === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
        }`}
      >
        {attachments.map((item) => {
          const isActive =
            item.status === 'preparing' ||
            item.status === 'uploading' ||
            item.status === 'processing';
          const isFailed = item.status === 'failed';
          const isReady = item.status === 'ready';
          const showImgPreview = Boolean(item.previewUrl && !brokenPreviews[item.id]);

          return (
            <div
              key={item.id}
              className={`flex items-center gap-2.5 rounded-xl border px-2.5 py-2 transition-colors min-w-0 ${
                isFailed
                  ? 'border-munshi-danger/40 bg-munshi-danger-soft/70'
                  : isActive
                    ? 'border-munshi-accent/40 bg-munshi-accent-soft/35'
                    : 'border-munshi-border bg-munshi-surface-subtle/85'
              }`}
            >
              {/* Thumbnail or File Icon */}
              {showImgPreview ? (
                <img
                  src={item.previewUrl}
                  alt=""
                  onError={() =>
                    setBrokenPreviews((prev) => ({ ...prev, [item.id]: true }))
                  }
                  className="h-9 w-9 shrink-0 rounded-lg object-cover border border-munshi-border bg-munshi-surface"
                />
              ) : (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-munshi-accent-soft text-munshi-accent">
                  {item.isPdf ? (
                    <FileText className="h-4 w-4" />
                  ) : (
                    <ImageIcon className="h-4 w-4" />
                  )}
                </div>
              )}

              {/* File Name & Status Metadata */}
              <div className="min-w-0 flex-1">
                <p
                  title={item.name}
                  className="text-xs font-semibold text-munshi-foreground truncate"
                >
                  {item.name}
                </p>

                <div className="flex items-center gap-1.5 text-[11px] mt-0.5 min-w-0">
                  <span className="text-munshi-muted shrink-0">
                    {formatFileSize(item.size)}
                    {item.isPdf ? ` · ${item.pages}p` : ''}
                  </span>
                  <span className="text-munshi-border shrink-0">·</span>

                  {item.status === 'staged' && (
                    <span className="text-munshi-muted truncate">Queued</span>
                  )}

                  {isActive && (
                    <span className="inline-flex items-center gap-1 text-munshi-accent-strong font-medium truncate">
                      <Loader2 className="h-3 w-3 animate-spin shrink-0" />
                      <span className="truncate">
                        {item.status === 'preparing'
                          ? 'Preparing...'
                          : item.status === 'uploading'
                            ? 'Uploading...'
                            : `Reading ${item.progress}%`}
                      </span>
                    </span>
                  )}

                  {isReady && (
                    <span className="inline-flex items-center gap-1 text-munshi-success-strong font-medium truncate">
                      <CheckCircle2 className="h-3 w-3 shrink-0" />
                      <span className="truncate">Extracted</span>
                    </span>
                  )}

                  {isFailed && (
                    <span
                      title={item.error || 'Could not read document'}
                      className="inline-flex items-center gap-1 text-munshi-danger font-medium truncate"
                    >
                      <AlertCircle className="h-3 w-3 shrink-0" />
                      <span className="truncate">Failed</span>
                    </span>
                  )}
                </div>

                {isFailed && item.error && (
                  <p className="text-[10px] text-munshi-danger mt-0.5 line-clamp-1">
                    {item.error}
                  </p>
                )}
              </div>

              {/* Retry / Remove Controls */}
              <div className="flex items-center gap-0.5 shrink-0">
                {isFailed && onRetry && (
                  <button
                    type="button"
                    onClick={() => onRetry(item.id)}
                    title={`Retry ${item.name}`}
                    aria-label={`Retry ${item.name}`}
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-munshi-danger hover:bg-munshi-danger/10 transition-colors cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onRemove(item.id)}
                  title={`Remove ${item.name}`}
                  aria-label={`Remove ${item.name}`}
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-munshi-muted hover:text-munshi-foreground hover:bg-munshi-surface transition-colors cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
