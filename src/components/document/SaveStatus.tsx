'use client';

import React, { useState, useEffect } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { useMunshiStore } from '@/store/useMunshiStore';

interface SaveStatusProps {
  isSaving?: boolean;
  lastSaved?: Date | null;
}

export const SaveStatus: React.FC<SaveStatusProps> = ({
  isSaving = false,
  lastSaved,
}) => {
  const { authStatus, isSavingCloud } = useMunshiStore();
  const [displayText, setDisplayText] = useState('Saved to cloud');

  const saving = isSaving || isSavingCloud;

  useEffect(() => {
    if (saving) {
      setDisplayText('Saving changes...');
    } else if (authStatus === 'authenticated') {
      setDisplayText(lastSaved ? 'Saved to cloud' : 'Cloud sync ready');
    } else if (lastSaved) {
      setDisplayText('Saved');
    } else {
      setDisplayText('Saved to browser');
    }
  }, [saving, lastSaved, authStatus]);

  return (
    <div
      className="flex items-center gap-1.5 text-xs text-[#77736D] select-none"
      title={
        authStatus === 'authenticated'
          ? 'All changes are synced automatically to your Munshi account'
          : 'All changes are preserved automatically in local storage'
      }
    >
      {saving ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#B66B45]" />
      ) : (
        <CheckCircle2 className="h-3.5 w-3.5 text-[#397A59]" />
      )}
      <span className="hidden sm:inline font-medium text-[11px]">{displayText}</span>
    </div>
  );
};
