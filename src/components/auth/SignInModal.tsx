'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { signIn } from '@/lib/auth-client';
import { MunshiApiClient } from '@/lib/api-client';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { LogIn, AlertCircle, KeyRound } from 'lucide-react';

interface FeatureStatus {
  googleAuth: boolean;
  sarvamAi: boolean;
  recipientSearch: boolean;
}

const SIGN_IN_TIMEOUT_MS = 10_000;

export const SignInModal: React.FC = () => {
  const { showSignInModal, setShowSignInModal } = useMunshiStore();
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [features, setFeatures] = useState<FeatureStatus | null>(null);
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

    let cancelled = false;
    setErrorMsg(null);

    MunshiApiClient.health()
      .then((res) => {
        if (!cancelled && res.features) {
          setFeatures(res.features);
        }
      })
      .catch(() => {
        // Ignore transient health check failures
      });

    // Reset spinner if the user navigates Back from Google's account chooser (bfcache restore)
    const handlePageShow = () => {
      clearPendingTimeout();
      setIsLoading(false);
    };

    window.addEventListener('pageshow', handlePageShow);
    return () => {
      cancelled = true;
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

  const googleKeyMissing = features !== null && !features.googleAuth;
  const sarvamKeyMissing = features !== null && !features.sarvamAi;

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    if (googleKeyMissing) {
      setErrorMsg(
        'Google OAuth key not set. Configure GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in your environment to enable sign-in.',
      );
      return;
    }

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
        {(googleKeyMissing || sarvamKeyMissing) && (
          <div className="flex items-start gap-2.5 rounded-xl border border-munshi-border bg-munshi-surface-subtle p-3 text-xs text-munshi-foreground">
            <KeyRound className="h-4 w-4 shrink-0 mt-0.5 text-munshi-accent" />
            <div className="space-y-1">
              <p className="font-semibold">API key not set</p>
              {googleKeyMissing && (
                <p className="text-munshi-muted leading-relaxed">
                  Google OAuth key not set (<code className="font-mono">GOOGLE_CLIENT_ID</code> /{' '}
                  <code className="font-mono">GOOGLE_CLIENT_SECRET</code>). Sign-in requires OAuth credentials.
                </p>
              )}
              {sarvamKeyMissing && (
                <p className="text-munshi-muted leading-relaxed">
                  Sarvam AI key not set (<code className="font-mono">SARVAM_API_KEY</code>) — required for voice, OCR, and AI drafting.
                </p>
              )}
            </div>
          </div>
        )}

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
          <span>{googleKeyMissing ? 'Continue with Google (Key not set)' : 'Continue with Google'}</span>
        </Button>

        <p className="text-[11px] text-center text-munshi-muted leading-relaxed">
          Your drafts and profile stay private to your account. On shared computers, remember to sign out when finished.
        </p>
      </div>
    </Dialog>
  );
};
