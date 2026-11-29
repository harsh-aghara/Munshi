import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { userProfiles } from '@/db/schema';
import type { Prefs, ProfileSync, UpdateProfileRequest, UserProfileContract } from '@/contracts';

const DEFAULT_PREFS: Prefs = {
  uiLang: 'en-IN',
  dictationLang: 'auto',
  letterLang: 'en-IN',
  tone: { id: 'formal' },
  lastDocType: 'grievance',
};

const DEFAULT_USER_PROFILE: UserProfileContract = {
  fullName: '',
  email: '',
  phone: '',
  address: '',
  designation: '',
  organization: '',
};

export interface ProfileRepository {
  getProfile(userId: string): Promise<ProfileSync>;
  updateProfile(userId: string, input: UpdateProfileRequest): Promise<ProfileSync>;
}

const pgProfileRepo: ProfileRepository = {
  async getProfile(userId) {
    const [row] = await db
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.userId, userId))
      .limit(1);

    if (!row) {
      return {
        userProfile: { ...DEFAULT_USER_PROFILE },
        prefs: { ...DEFAULT_PREFS },
        theme: 'light',
        editorViewMode: 'single',
      };
    }

    return {
      userProfile: {
        fullName: row.fullName,
        email: row.senderEmail,
        phone: row.phone,
        address: row.address,
        designation: row.designation,
        organization: row.organization,
      },
      prefs: { ...DEFAULT_PREFS, ...row.prefsJson },
      theme: (row.theme as ProfileSync['theme']) || 'light',
      editorViewMode: (row.editorViewMode as ProfileSync['editorViewMode']) || 'single',
    };
  },

  async updateProfile(userId, input) {
    const current = await this.getProfile(userId);
    const nextUserProfile: UserProfileContract = {
      ...current.userProfile,
      ...input.userProfile,
    };
    const nextPrefs: Prefs = {
      ...current.prefs,
      ...input.prefs,
    };
    const nextTheme = input.theme ?? current.theme;
    const nextViewMode = input.editorViewMode ?? current.editorViewMode;

    await db
      .insert(userProfiles)
      .values({
        userId,
        fullName: nextUserProfile.fullName,
        senderEmail: nextUserProfile.email,
        phone: nextUserProfile.phone,
        address: nextUserProfile.address,
        designation: nextUserProfile.designation || '',
        organization: nextUserProfile.organization || '',
        prefsJson: nextPrefs,
        theme: nextTheme,
        editorViewMode: nextViewMode,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: userProfiles.userId,
        set: {
          fullName: nextUserProfile.fullName,
          senderEmail: nextUserProfile.email,
          phone: nextUserProfile.phone,
          address: nextUserProfile.address,
          designation: nextUserProfile.designation || '',
          organization: nextUserProfile.organization || '',
          prefsJson: nextPrefs,
          theme: nextTheme,
          editorViewMode: nextViewMode,
          updatedAt: new Date(),
        },
      });

    return {
      userProfile: nextUserProfile,
      prefs: nextPrefs,
      theme: nextTheme,
      editorViewMode: nextViewMode,
    };
  },
};

let overrideRepo: ProfileRepository | null = null;

export function setProfileRepoForTesting(repo: ProfileRepository | null): void {
  overrideRepo = repo;
}

export function getProfileRepo(): ProfileRepository {
  return overrideRepo ?? pgProfileRepo;
}
