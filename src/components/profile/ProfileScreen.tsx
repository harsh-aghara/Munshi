'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogIn, LogOut, Trash2 } from 'lucide-react';
import { useMunshiStore, type UserProfile } from '@/store/useMunshiStore';
import { deleteUser } from '@/lib/auth-client';
import { t } from '@/lib/i18n';
import { ROUTES } from '@/lib/routes';
import { ProfileForm } from '@/components/profile/ProfileForm';
import { Button } from '@/components/ui/Button';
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
    setUserProfile,
    saveUserProfile,
    notifySuccess,
    setShowSignInModal,
    signOutUser,
  } = useMunshiStore();

  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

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

        {/* 2. Account */}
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
