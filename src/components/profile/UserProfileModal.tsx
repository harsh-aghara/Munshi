'use client';

import React from 'react';
import { Trash2 } from 'lucide-react';
import { useMunshiStore, type UserProfile } from '@/store/useMunshiStore';
import { Dialog } from '@/components/ui/Dialog';
import { ProfileForm } from '@/components/profile/ProfileForm';
import { t } from '@/lib/i18n';

export const UserProfileModal: React.FC = () => {
  const {
    showProfileModal,
    setShowProfileModal,
    userProfile,
    setUserProfile,
    saveUserProfile,
    authStatus,
    prefs,
  } = useMunshiStore();

  if (!showProfileModal) return null;

  const handleSave = async (profile: UserProfile): Promise<boolean> => {
    const ok = await saveUserProfile(profile);
    if (ok) {
      setTimeout(() => setShowProfileModal(false), 600);
    }
    return ok;
  };

  const handleClear = () => {
    setUserProfile({
      fullName: '',
      email: '',
      phone: '',
      address: '',
      designation: '',
      organization: '',
    });
    setShowProfileModal(false);
  };

  return (
    <Dialog
      open={showProfileModal}
      onClose={() => setShowProfileModal(false)}
      maxWidth="lg"
      title={t('settings.profile_title', prefs.uiLang) || 'Sender Profile'}
      description={
        t('settings.profile_desc', prefs.uiLang) ||
        'Save your contact details for 1-click sender auto-fill. You can always choose whether to use your profile or write on behalf of someone else.'
      }
    >
      <ProfileForm
        initialProfile={userProfile}
        submitLabel={t('app.save', prefs.uiLang) || 'Save'}
        savingLabel={t('app.saving', prefs.uiLang) || 'Saving...'}
        savedLabel={t('app.saved', prefs.uiLang) || 'Saved'}
        onSave={handleSave}
        onCancel={() => setShowProfileModal(false)}
        cancelLabel={t('app.cancel', prefs.uiLang)}
        leftAction={
          userProfile.fullName && authStatus !== 'authenticated' ? (
            <button
              type="button"
              onClick={handleClear}
              className="flex items-center gap-1.5 text-xs text-munshi-danger hover:underline cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear profile</span>
            </button>
          ) : undefined
        }
      />
    </Dialog>
  );
};
