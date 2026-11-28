'use client';

import React, { useState, useEffect, useRef, useId } from 'react';
import {
  User,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  Building2,
  Check,
  Loader2,
  AlertCircle,
  AlertTriangle,
} from 'lucide-react';
import type { UserProfile } from '@/store/useMunshiStore';
import { Button } from '@/components/ui/Button';
import {
  getUserProfileWarnings,
  validateUserProfile,
  validateUserProfileField,
  type ProfileField,
  type ProfileFieldErrors,
} from '@/lib/validation';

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

const INPUT_BASE_CLASS =
  'w-full px-3 py-2 text-sm rounded-xl border bg-munshi-surface text-munshi-foreground placeholder:text-munshi-muted/60 focus:outline-none focus:ring-2 transition-all';
const INPUT_NORMAL_CLASS =
  `${INPUT_BASE_CLASS} border-munshi-border focus:ring-munshi-accent/25 focus:border-munshi-accent`;
const INPUT_ERROR_CLASS =
  `${INPUT_BASE_CLASS} border-munshi-danger focus:ring-munshi-danger/20 focus:border-munshi-danger`;

const FIELD_ORDER: ProfileField[] = [
  'fullName',
  'email',
  'phone',
  'address',
  'designation',
  'organization',
];

/**
 * Shared sender profile form used by mandatory onboarding, the Profile page,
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
  const formId = useId();
  const [form, setForm] = useState<UserProfile>(initialProfile);
  const [touched, setTouched] = useState<Partial<Record<ProfileField, boolean>>>({});
  const [fieldErrors, setFieldErrors] = useState<ProfileFieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fullNameRef = useRef<HTMLInputElement | null>(null);
  const emailRef = useRef<HTMLInputElement | null>(null);
  const phoneRef = useRef<HTMLInputElement | null>(null);
  const addressRef = useRef<HTMLTextAreaElement | null>(null);
  const designationRef = useRef<HTMLInputElement | null>(null);
  const organizationRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setForm(initialProfile);
    setTouched({});
    setFieldErrors({});
    setSubmitError(null);
  }, [initialProfile]);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    };
  }, []);

  const warnings = getUserProfileWarnings(form);

  const focusField = (field: ProfileField) => {
    const refMap: Record<ProfileField, HTMLInputElement | HTMLTextAreaElement | null> = {
      fullName: fullNameRef.current,
      email: emailRef.current,
      phone: phoneRef.current,
      address: addressRef.current,
      designation: designationRef.current,
      organization: organizationRef.current,
    };
    refMap[field]?.focus();
  };

  const updateField = (field: ProfileField, value: string) => {
    const nextForm = { ...form, [field]: value };
    setForm(nextForm);
    if (submitError) setSubmitError(null);

    if (touched[field] || fieldErrors[field]) {
      const nextErr = validateUserProfileField(field, value);
      setFieldErrors((prev) => ({ ...prev, [field]: nextErr }));
    }

    if (savedSuccess) {
      setSavedSuccess(false);
      if (savedTimerRef.current) {
        clearTimeout(savedTimerRef.current);
        savedTimerRef.current = null;
      }
    }
  };

  const handleBlur = (field: ProfileField) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const value = form[field] ?? '';
    const err = validateUserProfileField(field, value);
    setFieldErrors((prev) => ({ ...prev, [field]: err }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateUserProfile(form);

    if (!validation.success || !validation.data) {
      const allTouched: Partial<Record<ProfileField, boolean>> = {};
      for (const f of FIELD_ORDER) allTouched[f] = true;
      setTouched(allTouched);
      setFieldErrors(validation.fieldErrors);

      const firstInvalid = FIELD_ORDER.find((f) => Boolean(validation.fieldErrors[f]));
      if (firstInvalid) focusField(firstInvalid);
      return;
    }

    setFieldErrors({});
    setSubmitError(null);
    setSavedSuccess(false);
    if (savedTimerRef.current) {
      clearTimeout(savedTimerRef.current);
      savedTimerRef.current = null;
    }

    setIsSaving(true);
    try {
      const ok = await onSave({
        fullName: validation.data.fullName,
        email: validation.data.email,
        phone: validation.data.phone,
        address: validation.data.address,
        designation: validation.data.designation,
        organization: validation.data.organization,
      });
      if (ok) {
        setSavedSuccess(true);
        savedTimerRef.current = setTimeout(() => setSavedSuccess(false), 2000);
      } else {
        setSubmitError('Could not save your profile. Please check your entries and try again.');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const getFieldClass = (field: ProfileField, extra?: string) =>
    `${fieldErrors[field] ? INPUT_ERROR_CLASS : INPUT_NORMAL_CLASS}${extra ? ` ${extra}` : ''}`;

  const renderFeedback = (field: ProfileField) => {
    const error = fieldErrors[field];
    if (error) {
      return (
        <p
          id={`${formId}-${field}-feedback`}
          role="alert"
          className="flex items-center gap-1.5 text-xs text-munshi-danger mt-1"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      );
    }

    const warning = warnings[field];
    if (warning) {
      return (
        <p
          id={`${formId}-${field}-feedback`}
          aria-live="polite"
          className="flex items-center gap-1.5 text-[11px] text-munshi-accent-strong mt-1"
        >
          <AlertTriangle className="h-3 w-3 shrink-0" />
          <span>{warning}</span>
        </p>
      );
    }

    return null;
  };

  const getDescribedBy = (field: ProfileField) =>
    fieldErrors[field] || warnings[field] ? `${formId}-${field}-feedback` : undefined;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4 pt-2">
      {submitError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-munshi-danger/30 bg-munshi-danger/10 px-3 py-2 text-xs text-munshi-danger"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      <div className="space-y-1.5">
        <label
          htmlFor={`${formId}-fullName`}
          className="text-xs font-semibold text-munshi-foreground flex items-center gap-1.5"
        >
          <User className="h-3.5 w-3.5 text-munshi-accent" />
          <span>
            Full Name <span className="text-munshi-danger" aria-hidden="true">*</span>
          </span>
        </label>
        <input
          ref={fullNameRef}
          id={`${formId}-fullName`}
          type="text"
          required
          aria-required="true"
          aria-invalid={Boolean(fieldErrors.fullName)}
          aria-describedby={getDescribedBy('fullName')}
          value={form.fullName}
          onChange={(e) => updateField('fullName', e.target.value)}
          onBlur={() => handleBlur('fullName')}
          placeholder="e.g. Ramesh Kumar Verma"
          className={getFieldClass('fullName')}
        />
        {renderFeedback('fullName')}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label
            htmlFor={`${formId}-email`}
            className="text-xs font-semibold text-munshi-foreground flex items-center gap-1.5"
          >
            <Mail className="h-3.5 w-3.5 text-munshi-accent" />
            <span>Email</span>
          </label>
          <input
            ref={emailRef}
            id={`${formId}-email`}
            type="email"
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={getDescribedBy('email')}
            value={form.email}
            onChange={(e) => updateField('email', e.target.value)}
            onBlur={() => handleBlur('email')}
            placeholder="e.g. ramesh.verma@example.com"
            className={getFieldClass('email')}
          />
          {renderFeedback('email')}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor={`${formId}-phone`}
            className="text-xs font-semibold text-munshi-foreground flex items-center gap-1.5"
          >
            <Phone className="h-3.5 w-3.5 text-munshi-accent" />
            <span>Phone</span>
          </label>
          <input
            ref={phoneRef}
            id={`${formId}-phone`}
            type="tel"
            aria-invalid={Boolean(fieldErrors.phone)}
            aria-describedby={getDescribedBy('phone')}
            value={form.phone}
            onChange={(e) => updateField('phone', e.target.value)}
            onBlur={() => handleBlur('phone')}
            placeholder="e.g. +91 98765 43210"
            className={getFieldClass('phone')}
          />
          {renderFeedback('phone')}
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={`${formId}-address`}
            className="text-xs font-semibold text-munshi-foreground flex items-center gap-1.5"
          >
            <MapPin className="h-3.5 w-3.5 text-munshi-accent" />
            <span>Postal Address</span>
          </label>
          {form.address.length > 0 && (
            <span
              className={`text-[11px] tabular-nums ${
                form.address.trim().length > 500
                  ? 'text-munshi-danger font-medium'
                  : 'text-munshi-muted'
              }`}
            >
              {form.address.trim().length}/500
            </span>
          )}
        </div>
        <textarea
          ref={addressRef}
          id={`${formId}-address`}
          rows={2}
          aria-invalid={Boolean(fieldErrors.address)}
          aria-describedby={getDescribedBy('address')}
          value={form.address}
          onChange={(e) => updateField('address', e.target.value)}
          onBlur={() => handleBlur('address')}
          placeholder="e.g. Flat 302, Green Valley Apartments, Sector 14, Gurugram, Haryana - 122001"
          className={getFieldClass('address', 'resize-none')}
        />
        {renderFeedback('address')}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label
            htmlFor={`${formId}-designation`}
            className="text-xs font-semibold text-munshi-foreground flex items-center gap-1.5"
          >
            <Briefcase className="h-3.5 w-3.5 text-munshi-accent" />
            <span>Designation (Optional)</span>
          </label>
          <input
            ref={designationRef}
            id={`${formId}-designation`}
            type="text"
            aria-invalid={Boolean(fieldErrors.designation)}
            aria-describedby={getDescribedBy('designation')}
            value={form.designation || ''}
            onChange={(e) => updateField('designation', e.target.value)}
            onBlur={() => handleBlur('designation')}
            placeholder="e.g. Senior Resident / Complainant"
            className={getFieldClass('designation')}
          />
          {renderFeedback('designation')}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor={`${formId}-organization`}
            className="text-xs font-semibold text-munshi-foreground flex items-center gap-1.5"
          >
            <Building2 className="h-3.5 w-3.5 text-munshi-accent" />
            <span>Organization (Optional)</span>
          </label>
          <input
            ref={organizationRef}
            id={`${formId}-organization`}
            type="text"
            aria-invalid={Boolean(fieldErrors.organization)}
            aria-describedby={getDescribedBy('organization')}
            value={form.organization || ''}
            onChange={(e) => updateField('organization', e.target.value)}
            onBlur={() => handleBlur('organization')}
            placeholder="e.g. Resident Welfare Association"
            className={getFieldClass('organization')}
          />
          {renderFeedback('organization')}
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
            disabled={isSaving}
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
