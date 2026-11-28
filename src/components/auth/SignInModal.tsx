'use client';

import React, { useState } from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { signIn } from '@/lib/auth-client';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { LogIn, AlertCircle } from 'lucide-react';

export const SignInModal: React.FC = () => {
  const { showSignInModal, setShowSignInModal } = useMunshiStore();
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!showSignInModal) return null;

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setIsLoading(true);
    try {
      const res = await signIn.social({
        provider: 'google',
        callbackURL: typeof window !== 'undefined' ? window.location.pathname : '/',
      });
      if (res?.error) {
        setErrorMsg(res.error.message || 'Could not start Google sign-in.');
        setIsLoading(false);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Sign-in failed. Please try again.');
      setIsLoading(false);
    }
  };

  return (
    <Dialog
      open={showSignInModal}
      onClose={() => {
        if (!isLoading) setShowSignInModal(false);
      }}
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
