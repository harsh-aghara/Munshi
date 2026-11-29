'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { MunshiApiClient } from '@/lib/api-client';
import { preflightInspectFile } from '@/lib/document-validation';
import { downscaleImageIfNeeded } from '@/lib/image';
import {
  applyValidatedBatchAdditions,
  computeBatchSummary,
  getCachedOcrResult,
  setCachedOcrResult,
  summarizeProcessedAttachments,
  type ExternalUsageBaseline,
  type ProcessedAttachmentsSummary,
  type StagedAttachment,
} from '@/lib/attachment-queue';
import type { CaseDoc } from '@/contracts';

export interface UseAttachmentStagingOptions {
  externalBaseline?: ExternalUsageBaseline;
  concurrency?: number;
}

export type ProcessAttachmentsResult = ProcessedAttachmentsSummary;

function revokePreviewIfPresent(url?: string) {
  if (url && typeof URL !== 'undefined') {
    try {
      URL.revokeObjectURL(url);
    } catch {
      // Ignore revoke errors
    }
  }
}

function createSafeImagePreview(file: File): string | undefined {
  if (typeof URL === 'undefined' || !file.type.startsWith('image/')) return undefined;
  try {
    return URL.createObjectURL(file);
  } catch {
    return undefined;
  }
}

export function useAttachmentStaging(options: UseAttachmentStagingOptions = {}) {
  const { externalBaseline, concurrency = 2 } = options;

  const [attachments, setAttachments] = useState<StagedAttachment[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [isProcessingBatch, setIsProcessingBatch] = useState(false);

  const attachmentsRef = useRef<StagedAttachment[]>([]);

  const applyAttachmentsUpdate = useCallback(
    (updater: (prev: StagedAttachment[]) => StagedAttachment[]) => {
      // Keep the ref synchronously up to date so async batch readers never see pre-render state in React 19
      const next = updater(attachmentsRef.current);
      attachmentsRef.current = next;
      setAttachments(next);
      return next;
    },
    [],
  );

  const itemControllersRef = useRef<Map<string, AbortController>>(new Map());
  const batchControllerRef = useRef<AbortController | null>(null);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showNotice = useCallback((msg: string) => {
    setNotice(msg);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setNotice(null), 6500);
  }, []);

  const dismissNotice = useCallback(() => {
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    setNotice(null);
  }, []);

  // Cleanup ObjectURLs & active requests on unmount
  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
      if (batchControllerRef.current) batchControllerRef.current.abort();
      for (const ctrl of itemControllersRef.current.values()) {
        ctrl.abort();
      }
      for (const item of attachmentsRef.current) {
        revokePreviewIfPresent(item.previewUrl);
      }
    };
  }, []);

  const addFiles = useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList || []);
      if (files.length === 0) return { addedCount: 0 };

      dismissNotice();

      const inspections = await Promise.all(
        files.map(async (file) => {
          const res = await preflightInspectFile(file);
          return {
            file,
            valid: res.valid,
            error: res.error,
            pages: res.pages,
            isPdf: res.isPdf,
          };
        }),
      );

      const current = attachmentsRef.current;
      const { nextItems, addedCount, skippedMessages } = applyValidatedBatchAdditions({
        existing: current,
        candidates: inspections,
        external: externalBaseline,
        createPreviewUrl: createSafeImagePreview,
      });

      if (addedCount > 0) {
        attachmentsRef.current = nextItems;
        setAttachments(nextItems);
      }

      if (skippedMessages.length > 0) {
        const prefix =
          addedCount > 0
            ? `Added ${addedCount} ${addedCount === 1 ? 'file' : 'files'}. `
            : '';
        showNotice(`${prefix}${skippedMessages[0]}`);
      }

      return { addedCount };
    },
    [externalBaseline, dismissNotice, showNotice],
  );

  const removeAttachment = useCallback(
    (id: string) => {
      const ctrl = itemControllersRef.current.get(id);
      if (ctrl) {
        ctrl.abort();
        itemControllersRef.current.delete(id);
      }
      const target = attachmentsRef.current.find((a) => a.id === id);
      if (target) {
        revokePreviewIfPresent(target.previewUrl);
      }
      applyAttachmentsUpdate((prev) => prev.filter((a) => a.id !== id));
    },
    [applyAttachmentsUpdate],
  );

  const clearAll = useCallback(() => {
    for (const ctrl of itemControllersRef.current.values()) {
      ctrl.abort();
    }
    itemControllersRef.current.clear();
    for (const item of attachmentsRef.current) {
      revokePreviewIfPresent(item.previewUrl);
    }
    applyAttachmentsUpdate(() => []);
    dismissNotice();
  }, [applyAttachmentsUpdate, dismissNotice]);

  const cancelBatchProcessing = useCallback(() => {
    if (batchControllerRef.current) {
      batchControllerRef.current.abort();
      batchControllerRef.current = null;
    }
    for (const ctrl of itemControllersRef.current.values()) {
      ctrl.abort();
    }
    itemControllersRef.current.clear();
    applyAttachmentsUpdate((prev) =>
      prev.map((item) =>
        item.status === 'preparing' ||
        item.status === 'uploading' ||
        item.status === 'processing'
          ? { ...item, status: 'staged', progress: 0, error: undefined }
          : item,
      ),
    );
    setIsProcessingBatch(false);
  }, [applyAttachmentsUpdate]);

  const updateItem = useCallback(
    (id: string, patch: Partial<StagedAttachment>) => {
      applyAttachmentsUpdate((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
      );
    },
    [applyAttachmentsUpdate],
  );

  const processSingleItem = useCallback(
    async (
      item: StagedAttachment,
      parentSignal?: AbortSignal,
    ): Promise<{ ok: boolean; aborted: boolean }> => {
      const cached = getCachedOcrResult(item.fingerprint);
      if (cached) {
        updateItem(item.id, {
          status: 'ready',
          progress: 100,
          error: undefined,
          doc: cached.doc,
          contacts: cached.contacts,
        });
        return { ok: true, aborted: false };
      }

      const itemCtrl = new AbortController();
      itemControllersRef.current.set(item.id, itemCtrl);

      const onParentAbort = () => itemCtrl.abort();
      if (parentSignal) {
        if (parentSignal.aborted) {
          itemCtrl.abort();
        } else {
          parentSignal.addEventListener('abort', onParentAbort, { once: true });
        }
      }

      try {
        updateItem(item.id, { status: 'preparing', progress: 5, error: undefined });
        const preparedFile = await downscaleImageIfNeeded(item.file);
        if (itemCtrl.signal.aborted) throw new DOMException('Aborted', 'AbortError');

        updateItem(item.id, { status: 'uploading', progress: 15 });
        const { jobId } = await MunshiApiClient.uploadDocument(preparedFile, itemCtrl.signal);

        updateItem(item.id, { status: 'processing', progress: 30 });
        const status = await MunshiApiClient.pollVisionStatus(
          jobId,
          (progress) => {
            updateItem(item.id, { progress: Math.max(30, progress) });
          },
          itemCtrl.signal,
        );

        const doc: CaseDoc = {
          id: `doc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: item.name,
          pages: status.pages || item.pages || 1,
          markdown: status.markdown || '',
        };
        const contacts = status.contacts || [];
        setCachedOcrResult(item.fingerprint, { doc, contacts });

        updateItem(item.id, {
          status: 'ready',
          progress: 100,
          pages: doc.pages,
          error: undefined,
          doc,
          contacts,
        });

        return { ok: true, aborted: false };
      } catch (err: unknown) {
        const isAbort =
          itemCtrl.signal.aborted ||
          (err instanceof DOMException && err.name === 'AbortError') ||
          (err instanceof Error && err.name === 'AbortError');

        if (isAbort) {
          updateItem(item.id, { status: 'staged', progress: 0, error: undefined });
          return { ok: false, aborted: true };
        }

        const msg =
          err && typeof err === 'object' && 'message' in err
            ? String((err as { message: unknown }).message)
            : err instanceof Error
              ? err.message
              : `Could not read "${item.name}".`;

        updateItem(item.id, { status: 'failed', progress: 0, error: msg });
        return { ok: false, aborted: false };
      } finally {
        parentSignal?.removeEventListener('abort', onParentAbort);
        itemControllersRef.current.delete(item.id);
      }
    },
    [updateItem],
  );

  const processAllStaged = useCallback(
    async (externalSignal?: AbortSignal): Promise<ProcessAttachmentsResult> => {
      const snapshot = [...attachmentsRef.current];
      if (snapshot.length === 0) {
        return { docs: [], contacts: [], allSucceeded: true, aborted: false, failedCount: 0 };
      }

      const batchCtrl = new AbortController();
      batchControllerRef.current = batchCtrl;
      const onExtAbort = () => batchCtrl.abort();
      if (externalSignal) {
        if (externalSignal.aborted) batchCtrl.abort();
        else externalSignal.addEventListener('abort', onExtAbort, { once: true });
      }

      setIsProcessingBatch(true);
      dismissNotice();

      try {
        const pending = snapshot.filter(
          (item) => !(item.status === 'ready' && item.doc),
        );

        let nextIdx = 0;
        let wasAborted = false;

        const worker = async () => {
          while (nextIdx < pending.length) {
            if (batchCtrl.signal.aborted) {
              wasAborted = true;
              return;
            }
            const currentItem = pending[nextIdx++];
            const res = await processSingleItem(currentItem, batchCtrl.signal);
            if (res.aborted) wasAborted = true;
          }
        };

        const workerCount = Math.min(concurrency, Math.max(1, pending.length));
        await Promise.all(Array.from({ length: workerCount }, () => worker()));

        return summarizeProcessedAttachments(
          attachmentsRef.current,
          wasAborted || batchCtrl.signal.aborted,
        );
      } finally {
        externalSignal?.removeEventListener('abort', onExtAbort);
        batchControllerRef.current = null;
        setIsProcessingBatch(false);
      }
    },
    [concurrency, dismissNotice, processSingleItem],
  );

  const retryAttachment = useCallback(
    async (id: string) => {
      const target = attachmentsRef.current.find((a) => a.id === id);
      if (!target) return;
      setIsProcessingBatch(true);
      try {
        await processSingleItem(target);
      } finally {
        setIsProcessingBatch(false);
      }
    },
    [processSingleItem],
  );

  const summary = computeBatchSummary(attachments, externalBaseline);

  return {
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
    cancelBatchProcessing,
  };
}
