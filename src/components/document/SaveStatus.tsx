'use client';

import React, { useState, useEffect } from 'react';
import { CheckCircle2, Cloud, CloudOff, Loader2 } from 'lucide-react';

interface SaveStatusProps {
  isSaving?: boolean;
  lastSaved?: Date | null;
}

export const SaveStatus: React.FC<SaveStatusProps> = ({
  isSaving = false,
  lastSaved,
}) => {
  const [displayText, setDisplayText] = useState('Saved to browser');

  useEffect(() => {
    if (isSaving) {
      setDisplayText('Saving changes...');
    } else if (lastSaved) {
      setDisplayText('Saved');
    } else {
      setDisplayText('Saved to browser');
    }
  }, [isSaving, lastSaved]);

  return (
    <div
      className="flex items-center gap-1.5 text-xs text-[#77736D] select-none"
      title="All changes are preserved automatically in local storage"
    >
      {isSaving ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#B66B45]" />
      ) : (
        <CheckCircle2 className="h-3.5 w-3.5 text-[#397A59]" />
      )}
      <span className="hidden sm:inline font-medium text-[11px]">{displayText}</span>
    </div>
  );
};
