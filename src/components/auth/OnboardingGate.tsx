'use client';

import React, { useMemo } from 'react';
import { Feather, LogOut } from 'lucide-react';
import { useMunshiStore, type UserProfile } from '@/store/useMunshiStore';
import { ProfileForm } from '@/components/profile/ProfileForm';
import { HeaderControls } from '@/components/common/HeaderControls';

/**
 * Full-page stationery onboarding screen shown to newly signed-up users
 * before they can enter the Munshi studio.
 */
export const OnboardingGate: React.FC = () => {
  const { authUser, userProfile, saveUserProfile, signOutUser } = useMunshiStore();

  const initialProfile = useMemo<UserProfile>(
    () => ({
      fullName: userProfile.fullName || authUser?.name || '',
      email: userProfile.email || authUser?.email || '',
      phone: userProfile.phone || '',
      address: userProfile.address || '',
      designation: userProfile.designation || '',
      organization: userProfile.organization || '',
    }),
    [authUser, userProfile],
  );

  return (
    <div className="min-h-dvh w-full bg-munshi-bg text-munshi-foreground flex flex-col px-4 sm:px-6 py-4 sm:py-6 selection:bg-munshi-accent selection:text-white transition-colors">
      {/* Top Bar matching HomeScreen */}
      <header className="w-full flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-munshi-foreground text-munshi-surface font-serif text-sm font-bold">
            मु
          </div>
          <span className="font-serif text-lg font-semibold tracking-tight text-munshi-foreground">
            Munshi
          </span>
        </div>

        <HeaderControls />
      </header>

      {/* Centered Stationery Setup Card */}
      <main className="flex-1 flex flex-col items-center justify-center py-8">
        <div className="w-full max-w-lg space-y-5">
          <div className="text-center space-y-2">
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-munshi-foreground">
              Before we begin, introduce yourself
            </h1>
            <p className="text-xs sm:text-sm text-munshi-muted leading-relaxed max-w-md mx-auto">
              Your sender details auto-fill official letters, notices, and applications. You can update them anytime in Settings.
            </p>
          </div>

          <section
            aria-label="Sender profile setup"
            className="rounded-2xl border border-munshi-border bg-munshi-surface shadow-sm overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-munshi-border bg-munshi-surface-subtle/60 px-5 py-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-munshi-foreground">
                <Feather className="h-3.5 w-3.5 text-munshi-accent" />
                <span>Sender Identity</span>
              </div>
              <span className="rounded-full bg-munshi-accent-soft px-2.5 py-0.5 text-[11px] font-medium text-munshi-accent-strong">
                Required once
              </span>
            </div>

            <div className="p-5 sm:p-6">
              <ProfileForm
                initialProfile={initialProfile}
                submitLabel="Save & Continue"
                savedLabel="Ready!"
                onSave={saveUserProfile}
                leftAction={
                  <button
                    type="button"
                    onClick={() => void signOutUser()}
                    className="flex items-center gap-1.5 text-xs text-munshi-muted hover:text-munshi-foreground cursor-pointer transition-colors"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign out</span>
                  </button>
                }
              />
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
