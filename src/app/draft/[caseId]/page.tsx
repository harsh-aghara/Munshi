'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { FileWarning, Loader2, LogIn, PenLine, Files } from 'lucide-react';
import { EditorWorkspace } from '@/components/document/EditorWorkspace';
import { Button } from '@/components/ui/Button';
import { useMunshiStore } from '@/store/useMunshiStore';
import { ROUTES } from '@/lib/routes';

export default function DraftCasePage() {
  const params = useParams<{ caseId: string }>();
  const router = useRouter();
  const rawCaseId = params?.caseId || '';
  const caseId = decodeURIComponent(rawCaseId);

  const { authStatus, activeCaseId, openCloudCase, setShowSignInModal } = useMunshiStore();
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isFetchingCase, setIsFetchingCase] = useState(false);

  const isAlreadyLoaded = activeCaseId === caseId;

  useEffect(() => {
    if (!caseId || isAlreadyLoaded || authStatus !== 'authenticated') return;

    let cancelled = false;
    setLoadError(null);
    setIsFetchingCase(true);

    void openCloudCase(caseId)
      .catch((err) => {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : 'Unable to open this saved draft.';
        setLoadError(msg);
      })
      .finally(() => {
        if (!cancelled) setIsFetchingCase(false);
      });

    return () => {
      cancelled = true;
    };
  }, [caseId, isAlreadyLoaded, authStatus, openCloudCase]);

  if (isAlreadyLoaded) {
    return <EditorWorkspace />;
  }

  if (authStatus === 'loading' || isFetchingCase) {
    return (
      <div className="flex-1 h-full flex flex-col items-center justify-center gap-3 px-4 text-center bg-munshi-bg">
        <Loader2 className="h-6 w-6 animate-spin text-munshi-accent" />
        <p className="text-sm text-munshi-muted">Opening your draft...</p>
      </div>
    );
  }

  if (authStatus === 'unauthenticated') {
    return (
      <div className="flex-1 h-full flex items-center justify-center px-4 bg-munshi-bg">
        <div className="max-w-md w-full rounded-2xl border border-munshi-border bg-munshi-surface p-6 text-center space-y-4 shadow-sm">
          <div className="mx-auto w-11 h-11 rounded-xl bg-munshi-accent-soft text-munshi-accent-strong flex items-center justify-center">
            <LogIn className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h1 className="font-editorial text-xl font-semibold text-munshi-foreground">
              Sign in to open this draft
            </h1>
            <p className="text-xs sm:text-sm text-munshi-muted">
              Saved drafts are private to your Munshi account. Sign in to view or continue editing.
            </p>
          </div>
          <div className="flex items-center justify-center gap-2.5 pt-1">
            <Button variant="secondary" size="sm" onClick={() => router.push(ROUTES.home)}>
              Home
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={<LogIn className="h-3.5 w-3.5" />}
              onClick={() => setShowSignInModal(true)}
            >
              Sign in with Google
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex-1 h-full flex items-center justify-center px-4 bg-munshi-bg">
        <div className="max-w-md w-full rounded-2xl border border-munshi-border bg-munshi-surface p-6 text-center space-y-4 shadow-sm">
          <div className="mx-auto w-11 h-11 rounded-xl bg-munshi-danger/10 text-munshi-danger flex items-center justify-center">
            <FileWarning className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h1 className="font-editorial text-xl font-semibold text-munshi-foreground">
              Draft not available
            </h1>
            <p className="text-xs sm:text-sm text-munshi-muted">{loadError}</p>
          </div>
          <div className="flex items-center justify-center gap-2.5 pt-1">
            <Button
              variant="secondary"
              size="sm"
              icon={<Files className="h-3.5 w-3.5" />}
              onClick={() => router.push(ROUTES.documents)}
            >
              All Drafts
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={<PenLine className="h-3.5 w-3.5" />}
              onClick={() => router.push(ROUTES.home)}
            >
              Start New Draft
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return <EditorWorkspace />;
}
