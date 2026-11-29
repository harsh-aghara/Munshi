'use client';

import React from 'react';
import { Trash2 } from 'lucide-react';
import { useMunshiStore, type UserProfile } from '@/store/useMunshiStore';
import { Dialog } from '@/components/ui/Dialog';
import { ProfileForm } from '@/components/profile/ProfileForm';
import { SELF_PROFILE_ID, formatSenderProfileBlock } from '@/lib/profiles';
import { t } from '@/lib/i18n';

const EMPTY_PROFILE: UserProfile = {
  fullName: '',
  email: '',
  phone: '',
  address: '',
  designation: '',
  organization: '',
};

export const UserProfileModal: React.FC = () => {
  const {
    showProfileModal,
    profileModalTarget,
    setShowProfileModal,
    userProfile,
    otherProfiles,
    activeProfileId,
    setUserProfile,
    saveUserProfile,
    saveOtherProfile,
    deleteOtherProfile,
    setActiveProfileId,
    draft,
    updateDraftBlock,
    commitDraftBlockEdit,
    notifySuccess,
    authStatus,
    prefs,
  } = useMunshiStore();

  if (!showProfileModal) return null;

  const target = profileModalTarget ?? { mode: 'self' as const };
  const isSelf = target.mode === 'self';
  const isCreateOther = target.mode === 'create-other';
  const editingOther =
    target.mode === 'edit-other'
      ? otherProfiles.find((p) => p.id === target.profileId) ?? null
      : null;

  const initialProfile: UserProfile = isSelf
    ? userProfile
    : editingOther
      ? {
          fullName: editingOther.fullName,
          email: editingOther.email,
          phone: editingOther.phone,
          address: editingOther.address,
          designation: editingOther.designation,
          organization: editingOther.organization,
        }
      : EMPTY_PROFILE;

  const applyProfileToDraftIfNeeded = (savedProfile: UserProfile, profileId: string) => {
    if (!target.applyToDraft && activeProfileId !== profileId) return;
    if (!draft) return;
    const senderBlock = draft.blocks.find((b) => b.role === 'sender');
    if (senderBlock) {
      const formatted = formatSenderProfileBlock(savedProfile);
      updateDraftBlock(senderBlock.id, formatted);
      commitDraftBlockEdit(senderBlock.id, formatted);
    }
  };

  const handleSave = async (profile: UserProfile): Promise<boolean> => {
    if (isSelf) {
      const ok = await saveUserProfile(profile);
      if (ok) {
        if (target.applyToDraft) {
          setActiveProfileId(SELF_PROFILE_ID);
        }
        applyProfileToDraftIfNeeded(profile, SELF_PROFILE_ID);
        notifySuccess('Sender profile saved');
        setTimeout(() => setShowProfileModal(false), 350);
      }
      return ok;
    }

    const saved = await saveOtherProfile(profile, editingOther?.id);
    if (!saved) return false;

    if (target.applyToDraft || isCreateOther) {
      setActiveProfileId(saved.id);
    }
    applyProfileToDraftIfNeeded(saved, saved.id);
    notifySuccess(isCreateOther ? `Created profile for ${saved.fullName}` : `Updated ${saved.fullName}`);
    setTimeout(() => setShowProfileModal(false), 350);
    return true;
  };

  const handleClear = () => {
    setUserProfile({ ...EMPTY_PROFILE });
    setShowProfileModal(false);
  };

  const handleDeleteOther = async () => {
    if (!editingOther) return;
    if (!window.confirm(`Delete profile for "${editingOther.fullName}"?`)) return;
    const ok = await deleteOtherProfile(editingOther.id);
    if (ok) {
      notifySuccess(`Deleted profile for ${editingOther.fullName}`);
      setShowProfileModal(false);
    }
  };

  const title = isSelf
    ? t('settings.profile_title', prefs.uiLang) || 'Sender Profile'
    : isCreateOther
      ? 'Create Profile for Someone Else'
      : `Edit Profile${editingOther ? ` — ${editingOther.fullName}` : ''}`;

  const description = isSelf
    ? t('settings.profile_desc', prefs.uiLang) ||
      'Save your contact details for 1-click sender auto-fill.'
    : 'Save sender details for a client, family member, or colleague to reuse anytime.';

  return (
    <Dialog
      open={showProfileModal}
      onClose={() => setShowProfileModal(false)}
      maxWidth="lg"
      title={title}
      description={description}
    >
      <ProfileForm
        initialProfile={initialProfile}
        submitLabel={t('app.save', prefs.uiLang) || 'Save'}
        savingLabel={t('app.saving', prefs.uiLang) || 'Saving...'}
        savedLabel={t('app.saved', prefs.uiLang) || 'Saved'}
        onSave={handleSave}
        onCancel={() => setShowProfileModal(false)}
        cancelLabel={t('app.cancel', prefs.uiLang)}
        leftAction={
          isSelf && userProfile.fullName && authStatus !== 'authenticated' ? (
            <button
              type="button"
              onClick={handleClear}
              className="flex items-center gap-1.5 text-xs text-munshi-danger hover:underline cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear profile</span>
            </button>
          ) : !isSelf && editingOther ? (
            <button
              type="button"
              onClick={() => void handleDeleteOther()}
              className="flex items-center gap-1.5 text-xs text-munshi-danger hover:underline cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete profile</span>
            </button>
          ) : undefined
        }
      />
    </Dialog>
  );
};
