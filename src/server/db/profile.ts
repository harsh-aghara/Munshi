import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { userProfiles } from '@/db/schema';
import type {
  Prefs,
  ProfileSync,
  SavedSenderProfile,
  UpdateProfileRequest,
  UserProfileContract,
} from '@/contracts';

interface StoredPrefsEnvelope extends Prefs {
  _otherProfiles?: SavedSenderProfile[];
  _activeProfileId?: string | null;
}

function splitPrefsJson(raw: unknown): {
  prefs: Prefs;
  otherProfiles: SavedSenderProfile[];
  activeProfileId: string | null;
} {
  const source = (raw && typeof raw === 'object' ? raw : {}) as Partial<StoredPrefsEnvelope>;
  const { _otherProfiles, _activeProfileId, ...restPrefs } = source;
  return {
    prefs: { ...DEFAULT_PREFS, ...restPrefs },
    otherProfiles: Array.isArray(_otherProfiles) ? _otherProfiles : [],
    activeProfileId: typeof _activeProfileId === 'string' && _activeProfileId.trim() ? _activeProfileId : null,
  };
}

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
        otherProfiles: [],
        activeProfileId: null,
        avatarUrl: null,
        prefs: { ...DEFAULT_PREFS },
        theme: 'light',
        editorViewMode: 'single',
      };
    }

    const { prefs, otherProfiles, activeProfileId } = splitPrefsJson(row.prefsJson);

    return {
      userProfile: {
        fullName: row.fullName,
        email: row.senderEmail,
        phone: row.phone,
        address: row.address,
        designation: row.designation,
        organization: row.organization,
      },
      otherProfiles,
      activeProfileId,
      avatarUrl: row.avatarUrl || null,
      prefs,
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
    const nextOtherProfiles: SavedSenderProfile[] =
      input.otherProfiles !== undefined ? input.otherProfiles : (current.otherProfiles ?? []);
    const nextActiveProfileId: string | null =
      input.activeProfileId !== undefined ? (input.activeProfileId || null) : (current.activeProfileId ?? null);
    const nextAvatarUrl =
      input.avatarUrl !== undefined ? input.avatarUrl || null : (current.avatarUrl ?? null);
    const nextPrefs: Prefs = {
      ...current.prefs,
      ...input.prefs,
    };
    const storedPrefsJson: StoredPrefsEnvelope = {
      ...nextPrefs,
      _otherProfiles: nextOtherProfiles,
      _activeProfileId: nextActiveProfileId,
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
        avatarUrl: nextAvatarUrl,
        prefsJson: storedPrefsJson,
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
          avatarUrl: nextAvatarUrl,
          prefsJson: storedPrefsJson,
          theme: nextTheme,
          editorViewMode: nextViewMode,
          updatedAt: new Date(),
        },
      });

    return {
      userProfile: nextUserProfile,
      otherProfiles: nextOtherProfiles,
      activeProfileId: nextActiveProfileId,
      avatarUrl: nextAvatarUrl,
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
