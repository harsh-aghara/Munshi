'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { signIn } from '@/lib/auth-client';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { LogIn, AlertCircle } from 'lucide-react';

const SIGN_IN_TIMEOUT_MS = 10_000;

export const SignInModal: React.FC = () => {
  const { showSignInModal, setShowSignInModal } = useMunshiStore();
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearPendingTimeout = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  useEffect(() => {
    if (!showSignInModal) {
      clearPendingTimeout();
      setIsLoading(false);
      setErrorMsg(null);
      return;
    }

    // Reset spinner if the user navigates Back from Google's account chooser (bfcache restore)
    const handlePageShow = () => {
      clearPendingTimeout();
      setIsLoading(false);
    };

    window.addEventListener('pageshow', handlePageShow);
    return () => {
      window.removeEventListener('pageshow', handlePageShow);
      clearPendingTimeout();
    };
  }, [showSignInModal]);

  if (!showSignInModal) return null;

  const handleClose = () => {
    clearPendingTimeout();
    setIsLoading(false);
    setErrorMsg(null);
    setShowSignInModal(false);
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setIsLoading(true);
    clearPendingTimeout();

    timeoutRef.current = setTimeout(() => {
      setIsLoading(false);
      setErrorMsg('Sign-in timed out or was cancelled. Please try again.');
    }, SIGN_IN_TIMEOUT_MS);

    try {
      const res = await signIn.social({
        provider: 'google',
        callbackURL: typeof window !== 'undefined' ? window.location.pathname : '/',
      });
      if (res?.error) {
        clearPendingTimeout();
        setErrorMsg(res.error.message || 'Could not start Google sign-in.');
        setIsLoading(false);
      }
    } catch (err) {
      clearPendingTimeout();
      setErrorMsg(err instanceof Error ? err.message : 'Sign-in failed. Please try again.');
      setIsLoading(false);
    }
  };

  return (
    <Dialog
      open={showSignInModal}
      onClose={handleClose}
      maxWidth="sm"
      title="Sign in to Munshi"
      description="Sign in to draft documents, use voice dictation or OCR, and sync your saved drafts across devices."
    >
      <div className="space-y-4 pt-1">
        {errorMsg && (
          <div className="flex items-start gap-2 rounded-xl border border-munshi-danger/30 bg-munshi-danger-soft/50 p-3 text-xs text-munshi-danger">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <Button
          type="button"
          variant="primary"
          size="md"
          isLoading={isLoading}
          onClick={handleGoogleSignIn}
          icon={<LogIn className="h-4 w-4" />}
          className="w-full justify-center py-2.5"
        >
          <span>Continue with Google</span>
        </Button>

        <p className="text-[11px] text-center text-munshi-muted leading-relaxed">
          Your drafts and profile stay private to your account. On shared computers, remember to sign out when finished.
        </p>
      </div>
    </Dialog>
  );
};
