import type { SavedSenderProfile, UserProfileContract } from '@/contracts';

export const SELF_PROFILE_ID = 'self';
export const CUSTOM_PROFILE_ID = 'custom';

export interface ResolvedSenderProfile {
  mode: 'self' | 'other' | 'custom';
  id: string;
  profile: UserProfileContract | null;
  displayName: string;
}

export function generateProfileId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `prof_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Resolves the active sender profile from the user's primary profile,
 * saved "someone else" profiles, and the active selection ID.
 */
export function resolveActiveSenderProfile(
  userProfile: UserProfileContract,
  otherProfiles: SavedSenderProfile[],
  activeProfileId?: string | null,
): ResolvedSenderProfile {
  const id = activeProfileId?.trim() || SELF_PROFILE_ID;

  if (id === CUSTOM_PROFILE_ID) {
    return {
      mode: 'custom',
      id: CUSTOM_PROFILE_ID,
      profile: null,
      displayName: 'Custom / Manual',
    };
  }

  if (id !== SELF_PROFILE_ID) {
    const found = otherProfiles.find((p) => p.id === id);
    if (found) {
      return {
        mode: 'other',
        id: found.id,
        profile: {
          fullName: found.fullName,
          email: found.email,
          phone: found.phone,
          address: found.address,
          designation: found.designation,
          organization: found.organization,
        },
        displayName: found.fullName,
      };
    }
  }

  const hasSelf = Boolean(userProfile.fullName?.trim());
  return {
    mode: 'self',
    id: SELF_PROFILE_ID,
    profile: hasSelf ? userProfile : null,
    displayName: hasSelf ? userProfile.fullName : 'My Profile',
  };
}

/**
 * Produces the `senderProfile` and `draftingForSelf` payload fields for
 * /api/understand and /api/draft requests.
 */
export function getActiveSenderContext(
  userProfile: UserProfileContract,
  otherProfiles: SavedSenderProfile[],
  activeProfileId?: string | null,
): { senderProfile: UserProfileContract | undefined; draftingForSelf: boolean } {
  const resolved = resolveActiveSenderProfile(userProfile, otherProfiles, activeProfileId);
  if (resolved.mode === 'custom' || !resolved.profile || !resolved.profile.fullName.trim()) {
    return { senderProfile: undefined, draftingForSelf: false };
  }
  return {
    senderProfile: resolved.profile,
    draftingForSelf: true,
  };
}

/**
 * Formats a sender profile into the multi-line text used in the document's `sender` block.
 */
export function formatSenderProfileBlock(profile: UserProfileContract): string {
  return [
    profile.fullName,
    profile.designation,
    profile.organization,
    profile.address,
    profile.phone ? `Phone: ${profile.phone}` : null,
    profile.email ? `Email: ${profile.email}` : null,
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * Checks whether a sender block's current text matches any saved profile's formatted text.
 */
export function matchesAnyFormattedProfile(
  text: string,
  userProfile: UserProfileContract,
  otherProfiles: SavedSenderProfile[],
): boolean {
  const normalized = text.trim();
  if (!normalized) return false;
  if (userProfile.fullName?.trim() && formatSenderProfileBlock(userProfile).trim() === normalized) {
    return true;
  }
  return otherProfiles.some((p) => formatSenderProfileBlock(p).trim() === normalized);
}
