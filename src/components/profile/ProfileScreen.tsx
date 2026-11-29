'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  LogIn,
  LogOut,
  Trash2,
  Plus,
  Pencil,
  Check,
  User,
  Users,
  FileEdit,
  PenLine,
} from 'lucide-react';
import { useMunshiStore, type UserProfile } from '@/store/useMunshiStore';
import { deleteUser } from '@/lib/auth-client';
import { t } from '@/lib/i18n';
import { ROUTES, getEditorHref } from '@/lib/routes';
import { getDraftTitle } from '@/lib/document-blocks';
import {
  SELF_PROFILE_ID,
  CUSTOM_PROFILE_ID,
  resolveActiveSenderProfile,
  formatSenderProfileBlock,
  matchesAnyFormattedProfile,
} from '@/lib/profiles';
import { ProfileForm } from '@/components/profile/ProfileForm';
import { Button } from '@/components/ui/Button';
import { SelectDropdown } from '@/components/ui/SelectDropdown';
import { HeaderControls } from '@/components/common/HeaderControls';

/**
 * Dedicated Sender Profile & Account page, separated from Studio Settings.
 */
export const ProfileScreen: React.FC = () => {
  const router = useRouter();
  const {
    prefs,
    authUser,
    authStatus,
    userProfile,
    otherProfiles,
    activeProfileId,
    setUserProfile,
    saveUserProfile,
    setActiveProfileId,
    deleteOtherProfile,
    openProfileModal,
    draft,
    activeCaseId,
    updateDraftBlock,
    commitDraftBlockEdit,
    notifySuccess,
    setShowSignInModal,
    signOutUser,
  } = useMunshiStore();

  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  const resolvedActive = resolveActiveSenderProfile(
    userProfile,
    otherProfiles,
    activeProfileId,
  );

  const handleSignOut = async () => {
    await signOutUser();
    router.push(ROUTES.home);
  };

  const handleDeleteAccount = async () => {
    const confirmed = window.confirm(
      'Permanently delete your Munshi account and all saved drafts? This cannot be undone.',
    );
    if (!confirmed) return;
    setIsDeletingAccount(true);
    try {
      await deleteUser();
      await signOutUser();
      router.push(ROUTES.home);
    } catch (err) {
      console.error('Failed to delete account', err);
    } finally {
      setIsDeletingAccount(false);
    }
  };

  const handleSaveProfile = async (profile: UserProfile): Promise<boolean> => {
    const ok = await saveUserProfile(profile);
    if (ok) {
      if (activeProfileId === SELF_PROFILE_ID && draft) {
        const senderBlock = draft.blocks.find((b) => b.role === 'sender');
        if (senderBlock) {
          const formatted = formatSenderProfileBlock(profile);
          updateDraftBlock(senderBlock.id, formatted);
          commitDraftBlockEdit(senderBlock.id, formatted);
        }
      }
      notifySuccess('Sender profile saved');
    }
    return ok;
  };

  const handleClearProfile = () => {
    setUserProfile({
      fullName: '',
      email: '',
      phone: '',
      address: '',
      designation: '',
      organization: '',
    });
  };

  const handleSelectActiveProfile = (nextId: string) => {
    setActiveProfileId(nextId);

    const resolved = resolveActiveSenderProfile(userProfile, otherProfiles, nextId);
    if (draft) {
      const senderBlock = draft.blocks.find((b) => b.role === 'sender');
      if (senderBlock) {
        if (resolved.mode === 'custom') {
          if (matchesAnyFormattedProfile(senderBlock.text, userProfile, otherProfiles)) {
            const placeholderSender = '[Full Name of Applicant]\n[Postal Address]\n[Phone / Email]';
            updateDraftBlock(senderBlock.id, placeholderSender);
            commitDraftBlockEdit(senderBlock.id, placeholderSender);
          }
        } else if (resolved.profile) {
          const formatted = formatSenderProfileBlock(resolved.profile);
          updateDraftBlock(senderBlock.id, formatted);
          commitDraftBlockEdit(senderBlock.id, formatted);
        }
      }
    }

    notifySuccess(
      resolved.mode === 'custom'
        ? 'Active editor set to manual sender details'
        : `Active editor profile: ${resolved.displayName}`,
    );
  };

  const handleDeleteOther = async (profileId: string, name: string) => {
    if (!window.confirm(`Delete profile for "${name}"?`)) return;
    const ok = await deleteOtherProfile(profileId);
    if (ok) {
      notifySuccess(`Deleted profile for ${name}`);
    }
  };

  const activeProfileOptions = [
    {
      value: SELF_PROFILE_ID,
      label: userProfile.fullName.trim() ? userProfile.fullName : 'My Profile',
      secondaryLabel: userProfile.fullName.trim() ? 'My Profile' : 'Not set',
      icon: <User className="h-3.5 w-3.5 text-munshi-accent" />,
    },
    ...otherProfiles.map((p) => ({
      value: p.id,
      label: p.fullName,
      secondaryLabel: p.designation || p.organization || 'Someone else',
      icon: <Users className="h-3.5 w-3.5 text-munshi-muted" />,
    })),
    {
      value: CUSTOM_PROFILE_ID,
      label: 'Custom / Manual',
      secondaryLabel: 'Type in draft',
      icon: <PenLine className="h-3.5 w-3.5 text-munshi-muted" />,
    },
  ];

  return (
    <div className="relative w-full min-h-full flex flex-col px-4 sm:px-6 py-4 sm:py-6 select-none">
      {/* Top Row: Mobile Brand + Discreet Corner Controls */}
      <div className="w-full flex items-center justify-between md:justify-end gap-3 shrink-0 mb-4 sm:mb-2">
        <div className="flex md:hidden items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-munshi-foreground text-munshi-surface font-serif text-sm font-bold">
            मु
          </div>
          <span className="font-serif text-base font-bold text-munshi-foreground tracking-tight">
            Munshi
          </span>
        </div>
        <HeaderControls className="shrink-0" />
      </div>

      {/* Profile Header */}
      <div className="w-full max-w-3xl mx-auto mb-5">
        <h1 className="font-editorial text-2xl sm:text-[26px] font-semibold text-munshi-foreground truncate">
          {t('settings.profile_title', prefs.uiLang) || 'Sender Profile'}
        </h1>
        <p className="text-[13px] text-munshi-muted mt-0.5">
          {t('settings.profile_desc', prefs.uiLang) ||
            'Default sender identity automatically populated into official letters and emails.'}
        </p>
      </div>

      <div className="w-full max-w-3xl mx-auto space-y-6 pb-10">
        {/* 1. Sender Identity Form */}
        <section className="space-y-1.5">
          <h2 className="px-1 text-xs font-semibold text-munshi-muted">Sender Identity</h2>
          <div className="rounded-xl border border-munshi-border bg-munshi-surface p-4 sm:p-5">
            <ProfileForm
              initialProfile={userProfile}
              submitLabel={t('app.save', prefs.uiLang) || 'Save'}
              savingLabel={t('app.saving', prefs.uiLang) || 'Saving...'}
              savedLabel={t('app.saved', prefs.uiLang) || 'Saved'}
              onSave={handleSaveProfile}
              leftAction={
                userProfile.fullName && authStatus !== 'authenticated' ? (
                  <button
                    type="button"
                    onClick={handleClearProfile}
                    className="flex items-center gap-1.5 text-xs text-munshi-danger hover:underline cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Clear profile</span>
                  </button>
                ) : undefined
              }
            />
          </div>
        </section>

        {/* 2. Profiles for Someone Else */}
        <section className="space-y-1.5">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-semibold text-munshi-muted">
              Profiles for Someone Else ({otherProfiles.length})
            </h2>
            <Button
              size="sm"
              variant="secondary"
              icon={<Plus className="h-3.5 w-3.5" />}
              onClick={() => openProfileModal({ mode: 'create-other' })}
              className="rounded-lg py-1 text-xs"
            >
              <span>Add Profile</span>
            </Button>
          </div>

          <div className="rounded-xl border border-munshi-border bg-munshi-surface divide-y divide-munshi-border">
            {otherProfiles.length === 0 ? (
              <div className="px-4 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-sm font-medium text-munshi-foreground">
                    No profiles for someone else yet
                  </div>
                  <p className="text-xs text-munshi-muted leading-snug">
                    Create reusable sender profiles for clients, family members, or colleagues to switch in one click.
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="primary"
                  icon={<Plus className="h-3.5 w-3.5" />}
                  onClick={() => openProfileModal({ mode: 'create-other' })}
                  className="shrink-0 rounded-lg py-1.5 text-xs"
                >
                  <span>Create Profile</span>
                </Button>
              </div>
            ) : (
              otherProfiles.map((profile) => {
                const isActive = resolvedActive.id === profile.id;
                const metaParts = [
                  profile.designation,
                  profile.organization,
                  profile.email,
                  profile.phone,
                ].filter(Boolean);

                return (
                  <div
                    key={profile.id}
                    className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                      <div
                        className={`h-8 w-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                          isActive
                            ? 'bg-munshi-accent text-white'
                            : 'bg-munshi-accent-soft text-munshi-accent-strong'
                        }`}
                      >
                        {profile.fullName.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-sm font-medium text-munshi-foreground truncate">
                            {profile.fullName}
                          </span>
                          {isActive && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-munshi-accent-soft text-munshi-accent-strong shrink-0">
                              <Check className="h-2.5 w-2.5" />
                              Active
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-munshi-muted truncate mt-0.5">
                          {metaParts.length > 0
                            ? metaParts.join(' · ')
                            : profile.address || 'No additional contact details'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {!isActive && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleSelectActiveProfile(profile.id)}
                          className="rounded-lg py-1 text-xs"
                        >
                          <span>Use</span>
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={<Pencil className="h-3.5 w-3.5" />}
                        onClick={() =>
                          openProfileModal({ mode: 'edit-other', profileId: profile.id })
                        }
                        className="rounded-lg py-1 text-xs"
                      >
                        <span>Edit</span>
                      </Button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteOther(profile.id, profile.fullName)}
                        title={`Delete ${profile.fullName}`}
                        aria-label={`Delete ${profile.fullName}`}
                        className="p-1.5 rounded-lg text-munshi-muted hover:text-munshi-danger hover:bg-munshi-surface-subtle transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* 3. Active Editor Section */}
        <section className="space-y-1.5">
          <h2 className="px-1 text-xs font-semibold text-munshi-muted">
            {t('nav.active_editor', prefs.uiLang) || 'Active Editor'}
          </h2>
          <div className="rounded-xl border border-munshi-border bg-munshi-surface px-4 py-3.5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0 flex-1">
                <div className="text-sm font-medium text-munshi-foreground">
                  Active Sender Profile
                </div>
                <p className="text-xs text-munshi-muted leading-snug">
                  {resolvedActive.mode === 'custom'
                    ? 'Manual mode — sender details are entered directly in the draft.'
                    : resolvedActive.profile
                      ? `Currently using ${resolvedActive.displayName} for drafting and edits.`
                      : 'Set up your sender identity or select a profile for someone else.'}
                </p>
              </div>

              <div className="w-full sm:w-64 shrink-0">
                <SelectDropdown
                  className="w-full"
                  value={resolvedActive.id}
                  options={activeProfileOptions}
                  onChange={handleSelectActiveProfile}
                  title="Active Editor Sender Profile"
                  headerTitle="Select Active Profile"
                  menuAlign="right"
                  menuClassName="w-64"
                />
              </div>
            </div>

            <div className="pt-2.5 border-t border-munshi-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="text-xs text-munshi-muted truncate">
                {draft
                  ? `Active draft: ${getDraftTitle(draft, 'Untitled')} (v${draft.version})`
                  : 'No active draft open in the editor right now.'}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {resolvedActive.mode === 'other' && (
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<Pencil className="h-3.5 w-3.5" />}
                    onClick={() =>
                      openProfileModal({ mode: 'edit-other', profileId: resolvedActive.id })
                    }
                    className="rounded-lg py-1 text-xs"
                  >
                    <span>Edit Active</span>
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="primary"
                  icon={<FileEdit className="h-3.5 w-3.5" />}
                  onClick={() => router.push(getEditorHref(activeCaseId))}
                  className="rounded-lg py-1 text-xs"
                >
                  <span>Open Active Editor</span>
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Account */}
        <section className="space-y-1.5">
          <h2 className="px-1 text-xs font-semibold text-munshi-muted">Account</h2>
          <div className="rounded-xl border border-munshi-border bg-munshi-surface px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0 flex-1">
              <div className="text-sm font-medium text-munshi-foreground">
                {authStatus === 'authenticated' && authUser ? authUser.name : 'Google Account'}
              </div>
              <p className="text-xs text-munshi-muted leading-snug">
                {authStatus === 'authenticated' && authUser
                  ? `Signed in as ${authUser.email}`
                  : 'Sign in with Google to save and sync your drafts across devices.'}
              </p>
            </div>

            <div className="w-full sm:w-52 shrink-0">
              {authStatus === 'authenticated' && authUser ? (
                <div className="flex flex-col sm:flex-row gap-1.5 w-full">
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<LogOut className="w-3.5 h-3.5" />}
                    onClick={() => void handleSignOut()}
                    className="flex-1 justify-center rounded-lg py-1.5 text-xs"
                  >
                    <span>Sign Out</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    isLoading={isDeletingAccount}
                    onClick={() => void handleDeleteAccount()}
                    className="flex-1 justify-center rounded-lg py-1.5 text-xs"
                  >
                    <span>Delete</span>
                  </Button>
                </div>
              ) : (
                <Button
                  size="sm"
                  variant="primary"
                  icon={<LogIn className="w-3.5 h-3.5" />}
                  onClick={() => setShowSignInModal(true)}
                  className="w-full justify-center rounded-lg py-1.5 text-xs"
                >
                  <span>Sign In</span>
                </Button>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
