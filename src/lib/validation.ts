import {
  DocumentTitleSchema,
  SendEmailSchema,
  UserProfileSchema,
  type SendEmailInput,
  type UserProfileContract,
} from '@/contracts';

export type ProfileField = keyof UserProfileContract;
export type ProfileFieldErrors = Partial<Record<ProfileField, string>>;
export type ProfileFieldWarnings = Partial<Record<ProfileField, string>>;

export interface ProfileValidationResult {
  success: boolean;
  data?: UserProfileContract;
  fieldErrors: ProfileFieldErrors;
  warnings: ProfileFieldWarnings;
}

export type SendEmailField = keyof SendEmailInput;
export type SendEmailFieldErrors = Partial<Record<SendEmailField, string>>;

export interface SendEmailValidationResult {
  success: boolean;
  data?: SendEmailInput;
  fieldErrors: SendEmailFieldErrors;
}

/**
 * Validates a single sender profile field against the canonical Zod schema.
 * Returns the first validation error message, or undefined when valid.
 */
export function validateUserProfileField(
  field: ProfileField,
  value: string | undefined,
): string | undefined {
  const fieldSchema = UserProfileSchema.shape[field];
  const result = fieldSchema.safeParse(value ?? '');
  if (result.success) return undefined;
  return result.error.issues[0]?.message ?? 'Invalid value.';
}

/**
 * Computes non-blocking HCI completeness and length warnings for a sender profile.
 */
export function getUserProfileWarnings(profile: UserProfileContract): ProfileFieldWarnings {
  const warnings: ProfileFieldWarnings = {};
  const email = profile.email.trim();
  const phone = profile.phone.trim();
  const address = profile.address.trim();

  if (!email && !phone) {
    warnings.email = 'Adding an email or phone helps recipients reply to you.';
  }

  if (!address) {
    warnings.address = 'Recommended for formal letters and legal notices.';
  } else if (address.length >= 450 && address.length <= 500) {
    warnings.address = `${500 - address.length} characters remaining.`;
  }

  return warnings;
}

/**
 * Validates the complete sender profile using UserProfileSchema and returns
 * per-field errors plus non-blocking HCI warnings.
 */
export function validateUserProfile(profile: UserProfileContract): ProfileValidationResult {
  const result = UserProfileSchema.safeParse(profile);
  const warnings = getUserProfileWarnings(profile);

  if (result.success) {
    return {
      success: true,
      data: result.data,
      fieldErrors: {},
      warnings,
    };
  }

  const fieldErrors: ProfileFieldErrors = {};
  for (const issue of result.error.issues) {
    const key = issue.path[0];
    if (typeof key === 'string' && !(key in fieldErrors)) {
      fieldErrors[key as ProfileField] = issue.message;
    }
  }

  return {
    success: false,
    fieldErrors,
    warnings,
  };
}

export interface DocumentTitleValidationResult {
  success: boolean;
  data?: string;
  error?: string;
  warning?: string;
}

/**
 * Validates an inline document rename against DocumentTitleSchema and ensures
 * the new title differs from the current title when provided.
 */
export function validateDocumentTitle(
  nextTitle: string,
  currentTitle?: string,
): DocumentTitleValidationResult {
  const result = DocumentTitleSchema.safeParse(nextTitle);
  if (!result.success) {
    return {
      success: false,
      error: result.error.issues[0]?.message ?? 'Invalid document title.',
    };
  }

  if (currentTitle !== undefined && result.data === currentTitle.trim()) {
    return {
      success: false,
      error: 'New name must be different from the current title.',
    };
  }

  const warning =
    result.data.length >= 140
      ? `${160 - result.data.length} characters remaining.`
      : undefined;

  return {
    success: true,
    data: result.data,
    warning,
  };
}

/**
 * Validates a single send-email modal field against SendEmailSchema.
 */
export function validateSendEmailField(
  field: SendEmailField,
  value: string,
): string | undefined {
  const result = SendEmailSchema.shape[field].safeParse(value);
  if (result.success) return undefined;
  return result.error.issues[0]?.message ?? 'Invalid value.';
}

/**
 * Validates email send modal inputs against SendEmailSchema.
 */
export function validateSendEmail(input: SendEmailInput): SendEmailValidationResult {
  const result = SendEmailSchema.safeParse(input);
  if (result.success) {
    return {
      success: true,
      data: result.data,
      fieldErrors: {},
    };
  }

  const fieldErrors: SendEmailFieldErrors = {};
  for (const issue of result.error.issues) {
    const key = issue.path[0];
    if (typeof key === 'string' && !(key in fieldErrors)) {
      fieldErrors[key as SendEmailField] = issue.message;
    }
  }

  return {
    success: false,
    fieldErrors,
  };
}
