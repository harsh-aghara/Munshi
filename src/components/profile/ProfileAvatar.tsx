'use client';

import React, { useEffect, useState } from 'react';
import { User } from 'lucide-react';

interface ProfileAvatarProps {
  avatarUrl?: string | null;
  googleImageUrl?: string | null;
  name?: string | null;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-7 w-7 rounded-lg text-xs',
  md: 'h-10 w-10 rounded-xl text-sm',
  lg: 'h-16 w-16 rounded-2xl text-xl',
};

const ICON_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-3.5 w-3.5',
  md: 'h-4 w-4',
  lg: 'h-6 w-6',
};

/**
 * Displays the user's Munshi profile picture (custom avatar first, then Google
 * profile picture, falling back to an initial monogram or user icon).
 */
export const ProfileAvatar: React.FC<ProfileAvatarProps> = ({
  avatarUrl,
  googleImageUrl,
  name,
  size = 'sm',
  className = '',
}) => {
  const effectiveSrc = avatarUrl?.trim() || googleImageUrl?.trim() || null;
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  useEffect(() => {
    setFailedSrc(null);
  }, [effectiveSrc]);

  const trimmedName = name?.trim() || '';
  const initial = trimmedName ? trimmedName.charAt(0).toUpperCase() : null;
  const showImage = Boolean(effectiveSrc && failedSrc !== effectiveSrc);

  return (
    <div
      className={`${SIZE_CLASSES[size]} bg-munshi-accent-soft text-munshi-accent-strong flex items-center justify-center font-bold shrink-0 overflow-hidden select-none ${className}`}
    >
      {showImage && effectiveSrc ? (
        <img
          src={effectiveSrc}
          alt={trimmedName ? `${trimmedName}'s profile picture` : 'Profile picture'}
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(effectiveSrc)}
          className="h-full w-full object-cover"
        />
      ) : initial ? (
        <span>{initial}</span>
      ) : (
        <User className={ICON_CLASSES[size]} />
      )}
    </div>
  );
};
