'use client';

import React, { useState, useEffect } from 'react';
import { useMunshiStore } from '@/store/useMunshiStore';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { User, Mail, Phone, MapPin, Briefcase, Building2, Check, Trash2 } from 'lucide-react';

export const UserProfileModal: React.FC = () => {
  const { showProfileModal, setShowProfileModal, userProfile, setUserProfile } = useMunshiStore();

  const [form, setForm] = useState(userProfile);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    setForm(userProfile);
  }, [userProfile, showProfileModal]);

  if (!showProfileModal) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setUserProfile(form);
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      setShowProfileModal(false);
    }, 600);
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
    setForm({
      fullName: '',
      email: '',
      phone: '',
      address: '',
      designation: '',
      organization: '',
    });
  };

  return (
    <Dialog
      open={showProfileModal}
      onClose={() => setShowProfileModal(false)}
      title="Sender Profile / पहचान विवरण"
      description="Save your contact details for 1-click sender auto-fill. You can always choose whether to use your profile or write on behalf of someone else."
    >
      <form onSubmit={handleSave} className="space-y-4 pt-2">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-munshi-foreground flex items-center gap-1.5">
            <User className="h-3.5 w-3.5 text-munshi-accent" />
            <span>Full Name / पूरा नाम *</span>
          </label>
          <input
            type="text"
            required
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            placeholder="e.g. Ramesh Kumar Verma"
            className="w-full px-3 py-2 text-sm rounded-xl border border-munshi-border bg-munshi-surface text-munshi-foreground focus:outline-none focus:ring-2 focus:ring-munshi-accent/30 focus:border-munshi-accent transition-all"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-munshi-foreground flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5 text-munshi-accent" />
              <span>Email / ईमेल</span>
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="e.g. ramesh.verma@example.com"
              className="w-full px-3 py-2 text-sm rounded-xl border border-munshi-border bg-munshi-surface text-munshi-foreground focus:outline-none focus:ring-2 focus:ring-munshi-accent/30 focus:border-munshi-accent transition-all"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-munshi-foreground flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-munshi-accent" />
              <span>Phone / फोन</span>
            </label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="e.g. +91 98765 43210"
              className="w-full px-3 py-2 text-sm rounded-xl border border-munshi-border bg-munshi-surface text-munshi-foreground focus:outline-none focus:ring-2 focus:ring-munshi-accent/30 focus:border-munshi-accent transition-all"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-munshi-foreground flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-munshi-accent" />
            <span>Postal Address / पता</span>
          </label>
          <textarea
            rows={2}
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            placeholder="e.g. Flat 302, Green Valley Apartments, Sector 14, Gurugram, Haryana - 122001"
            className="w-full px-3 py-2 text-sm rounded-xl border border-munshi-border bg-munshi-surface text-munshi-foreground focus:outline-none focus:ring-2 focus:ring-munshi-accent/30 focus:border-munshi-accent transition-all resize-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-munshi-foreground flex items-center gap-1.5">
              <Briefcase className="h-3.5 w-3.5 text-munshi-accent" />
              <span>Designation / पद (Optional)</span>
            </label>
            <input
              type="text"
              value={form.designation || ''}
              onChange={(e) => setForm({ ...form, designation: e.target.value })}
              placeholder="e.g. Senior Resident / Complainant"
              className="w-full px-3 py-2 text-sm rounded-xl border border-munshi-border bg-munshi-surface text-munshi-foreground focus:outline-none focus:ring-2 focus:ring-munshi-accent/30 focus:border-munshi-accent transition-all"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-munshi-foreground flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5 text-munshi-accent" />
              <span>Organization / संस्था (Optional)</span>
            </label>
            <input
              type="text"
              value={form.organization || ''}
              onChange={(e) => setForm({ ...form, organization: e.target.value })}
              placeholder="e.g. Resident Welfare Association"
              className="w-full px-3 py-2 text-sm rounded-xl border border-munshi-border bg-munshi-surface text-munshi-foreground focus:outline-none focus:ring-2 focus:ring-munshi-accent/30 focus:border-munshi-accent transition-all"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-munshi-border">
          {userProfile.fullName ? (
            <button
              type="button"
              onClick={handleClear}
              className="flex items-center gap-1.5 text-xs text-munshi-danger hover:underline cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear profile</span>
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowProfileModal(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              className="flex items-center gap-1.5"
            >
              {savedSuccess ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Saved!</span>
                </>
              ) : (
                <span>Save Profile</span>
              )}
            </Button>
          </div>
        </div>
      </form>
    </Dialog>
  );
};
