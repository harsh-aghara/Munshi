'use client';

import React, { useState, useEffect, useRef } from 'react';
import { User, Mail, Phone, MapPin, Briefcase, Building2, Check, Loader2 } from 'lucide-react';
import type { UserProfile } from '@/store/useMunshiStore';
import { Button } from '@/components/ui/Button';

interface ProfileFormProps {
  initialProfile: UserProfile;
  submitLabel: string;
  savingLabel?: string;
  savedLabel?: string;
  onSave: (profile: UserProfile) => Promise<boolean> | boolean;
  onCancel?: () => void;
  cancelLabel?: string;
  leftAction?: React.ReactNode;
}

const INPUT_CLASS =
  'w-full px-3 py-2 text-sm rounded-xl border border-munshi-border bg-munshi-surface text-munshi-foreground focus:outline-none focus:ring-2 focus:ring-munshi-accent/30 focus:border-munshi-accent transition-all';

/**
 * Shared sender profile form used by both mandatory first-time onboarding
 * and the Settings sender profile modal.
 */
export const ProfileForm: React.FC<ProfileFormProps> = ({
  initialProfile,
  submitLabel,
  savingLabel = 'Saving...',
  savedLabel = 'Saved',
  onSave,
  onCancel,
  cancelLabel = 'Cancel',
  leftAction,
}) => {
  const [form, setForm] = useState<UserProfile>(initialProfile);
  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setForm(initialProfile);
    setValidationError(null);
  }, [initialProfile]);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    };
  }, []);

  const updateField = (patch: Partial<UserProfile>) => {
    setForm((prev) => ({ ...prev, ...patch }));
    if (validationError) setValidationError(null);
    if (savedSuccess) {
      setSavedSuccess(false);
      if (savedTimerRef.current) {
        clearTimeout(savedTimerRef.current);
        savedTimerRef.current = null;
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim()) {
      setValidationError('Full Name is required before continuing.');
      return;
    }

    setValidationError(null);
    setSavedSuccess(false);
    if (savedTimerRef.current) {
      clearTimeout(savedTimerRef.current);
      savedTimerRef.current = null;
    }
    setIsSaving(true);
    try {
      const ok = await onSave(form);
      if (ok) {
        setSavedSuccess(true);
        savedTimerRef.current = setTimeout(() => setSavedSuccess(false), 2000);
      } else {
        setValidationError('Could not save your profile. Please try again.');
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 pt-2">
      {validationError && (
        <div
          role="alert"
          className="rounded-xl border border-munshi-danger/30 bg-munshi-danger/10 px-3 py-2 text-xs text-munshi-danger"
        >
          {validationError}
        </div>
      )}

      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-munshi-foreground flex items-center gap-1.5">
          <User className="h-3.5 w-3.5 text-munshi-accent" />
          <span>Full Name *</span>
        </label>
        <input
          type="text"
          required
          value={form.fullName}
          onChange={(e) => updateField({ fullName: e.target.value })}
          placeholder="e.g. Ramesh Kumar Verma"
          className={INPUT_CLASS}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-munshi-foreground flex items-center gap-1.5">
            <Mail className="h-3.5 w-3.5 text-munshi-accent" />
            <span>Email</span>
          </label>
          <input
            type="email"
            value={form.email}
            onChange={(e) => updateField({ email: e.target.value })}
            placeholder="e.g. ramesh.verma@example.com"
            className={INPUT_CLASS}
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-munshi-foreground flex items-center gap-1.5">
            <Phone className="h-3.5 w-3.5 text-munshi-accent" />
            <span>Phone</span>
          </label>
          <input
            type="tel"
            value={form.phone}
            onChange={(e) => updateField({ phone: e.target.value })}
            placeholder="e.g. +91 98765 43210"
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-munshi-foreground flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-munshi-accent" />
          <span>Postal Address</span>
        </label>
        <textarea
          rows={2}
          value={form.address}
          onChange={(e) => updateField({ address: e.target.value })}
          placeholder="e.g. Flat 302, Green Valley Apartments, Sector 14, Gurugram, Haryana - 122001"
          className={`${INPUT_CLASS} resize-none`}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-munshi-foreground flex items-center gap-1.5">
            <Briefcase className="h-3.5 w-3.5 text-munshi-accent" />
            <span>Designation (Optional)</span>
          </label>
          <input
            type="text"
            value={form.designation || ''}
            onChange={(e) => updateField({ designation: e.target.value })}
            placeholder="e.g. Senior Resident / Complainant"
            className={INPUT_CLASS}
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-munshi-foreground flex items-center gap-1.5">
            <Building2 className="h-3.5 w-3.5 text-munshi-accent" />
            <span>Organization (Optional)</span>
          </label>
          <input
            type="text"
            value={form.organization || ''}
            onChange={(e) => updateField({ organization: e.target.value })}
            placeholder="e.g. Resident Welfare Association"
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-munshi-border">
        <div>{leftAction ?? null}</div>

        <div className="flex items-center gap-2">
          {onCancel && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onCancel}
              disabled={isSaving}
            >
              {cancelLabel}
            </Button>
          )}
          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={isSaving || !form.fullName.trim()}
            aria-live="polite"
            className="flex items-center gap-1.5"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>{savingLabel}</span>
              </>
            ) : savedSuccess ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>{savedLabel}</span>
              </>
            ) : (
              <span>{submitLabel}</span>
            )}
          </Button>
        </div>
      </div>
    </form>
  );
};
