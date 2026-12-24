import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, Plus } from 'lucide-react';
import { ABOUT_SLOT_LABELS, HERO_SLOT_LABELS } from '../../lib/defaults';
import {
  addAdminRecord,
  removeAdminRecord,
  saveStoreSettings,
} from '../../lib/firestore';
import { AdminRecord, StoreSettings } from '../../types';
import { ImageUploadField } from './ImageUploadField';
import { InlineDeleteButton } from './InlineDeleteButton';

interface AdminSettingsTabProps {
  settings: StoreSettings;
  isSuperAdmin: boolean;
  admins: AdminRecord[];
  onChanged: () => Promise<void>;
}

export function AdminSettingsTab({
  settings,
  isSuperAdmin,
  admins,
  onChanged,
}: AdminSettingsTabProps) {
  const [form, setForm] = useState<Omit<StoreSettings, 'updatedAt'>>({
    whatsappNumber: settings.whatsappNumber,
    instagramUsername: settings.instagramUsername,
    businessEmail: settings.businessEmail,
    businessLocation: settings.businessLocation,
    currencySymbol: settings.currencySymbol,
    heroImages: [...settings.heroImages],
    aboutImages: [...settings.aboutImages],
    instagramImages: [...settings.instagramImages],
  });
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminNote, setNewAdminNote] = useState('');

  useEffect(() => {
    setForm({
      whatsappNumber: settings.whatsappNumber,
      instagramUsername: settings.instagramUsername,
      businessEmail: settings.businessEmail,
      businessLocation: settings.businessLocation,
      currencySymbol: settings.currencySymbol,
      heroImages: [0, 1, 2].map((i) => settings.heroImages[i] || ''),
      aboutImages: [0, 1].map((i) => settings.aboutImages[i] || ''),
      instagramImages: [0, 1, 2, 3, 4, 5].map((i) => settings.instagramImages[i] || ''),
    });
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedNotice(false);
    setSaving(true);
    try {
      await saveStoreSettings(form);
      await onChanged();
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 3500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!newAdminUid.trim() || !newAdminEmail.trim()) {
      setError('Both Firebase User UID and Email are required.');
      return;
    }
    try {
      await addAdminRecord(newAdminUid.trim(), newAdminEmail.trim(), newAdminNote.trim());
      setNewAdminUid('');
      setNewAdminEmail('');
      setNewAdminNote('');
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add admin.');
    }
  };

  const handleRemoveAdmin = async (uid: string) => {
    try {
      await removeAdminRecord(uid);
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove admin.');
    }
  };

  const inputClass =
    'w-full rounded-xl bg-white dark:bg-[#1E1519] border border-[#45343A]/15 dark:border-[#F7ECEE]/15 px-3.5 py-2.5 text-sm focus:border-[#C98294] focus:outline-none';

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-3xl font-semibold">Store Settings &amp; Editorial Photos</h2>
        <p className="text-sm text-[#45343A]/70 dark:text-[#F7ECEE]/70">
          Configure WhatsApp, Instagram, contact details, and upload hero, about, and Instagram photographs.
        </p>
      </div>

      {error && (
        <p className="text-xs text-[#A95F73] bg-[#F8DDE3]/50 dark:bg-[#3A232B] px-4 py-3 rounded-xl">
          {error}
        </p>
      )}

      <form onSubmit={handleSave} className="space-y-8">
        {/* Business Details */}
        <div className="rounded-3xl bg-white dark:bg-[#261C21] p-6 sm:p-8 space-y-5 shadow-[0_12px_36px_-22px_rgba(69,52,58,0.18)]">
          <h3 className="font-display text-2xl font-semibold">Contact &amp; Channels</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1.5">
                WhatsApp Business Number (with country code, e.g., 919876543210)
              </label>
              <input
                type="text"
                maxLength={25}
                placeholder="919876543210"
                value={form.whatsappNumber}
                onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">Instagram Username</label>
              <input
                type="text"
                maxLength={60}
                placeholder="blushandbloom.studio"
                value={form.instagramUsername}
                onChange={(e) => setForm({ ...form, instagramUsername: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">Business Email</label>
              <input
                type="email"
                maxLength={160}
                placeholder="hello@blushandbloom.com"
                value={form.businessEmail}
                onChange={(e) => setForm({ ...form, businessEmail: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">Business Location</label>
              <input
                type="text"
                maxLength={160}
                placeholder="e.g., Hyderabad, India"
                value={form.businessLocation}
                onChange={(e) => setForm({ ...form, businessLocation: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">Currency Symbol</label>
              <input
                type="text"
                maxLength={8}
                placeholder="₹"
                value={form.currencySymbol}
                onChange={(e) => setForm({ ...form, currencySymbol: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
        </div>

        {/* Hero Images */}
        <div className="rounded-3xl bg-white dark:bg-[#261C21] p-6 sm:p-8 space-y-6 shadow-[0_12px_36px_-22px_rgba(69,52,58,0.18)]">
          <h3 className="font-display text-2xl font-semibold">Hero Section Photographs</h3>
          {[0, 1, 2].map((i) => (
            <ImageUploadField
              key={`hero-${i}`}
              label={HERO_SLOT_LABELS[i]}
              value={form.heroImages[i] || ''}
              folder="storefront"
              onChange={(url) => {
                const next = [...form.heroImages];
                next[i] = url;
                setForm({ ...form, heroImages: next });
              }}
            />
          ))}
        </div>

        {/* About Images */}
        <div className="rounded-3xl bg-white dark:bg-[#261C21] p-6 sm:p-8 space-y-6 shadow-[0_12px_36px_-22px_rgba(69,52,58,0.18)]">
          <h3 className="font-display text-2xl font-semibold">About Us Photographs</h3>
          {[0, 1].map((i) => (
            <ImageUploadField
              key={`about-${i}`}
              label={ABOUT_SLOT_LABELS[i]}
              value={form.aboutImages[i] || ''}
              folder="storefront"
              onChange={(url) => {
                const next = [...form.aboutImages];
                next[i] = url;
                setForm({ ...form, aboutImages: next });
              }}
            />
          ))}
        </div>

        {/* Instagram Grid */}
        <div className="rounded-3xl bg-white dark:bg-[#261C21] p-6 sm:p-8 space-y-6 shadow-[0_12px_36px_-22px_rgba(69,52,58,0.18)]">
          <h3 className="font-display text-2xl font-semibold">Instagram Feed Showcase (6 slots)</h3>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <ImageUploadField
                key={`ig-${i}`}
                label={`Instagram Post ${i + 1}`}
                value={form.instagramImages[i] || ''}
                folder="storefront"
                previewAspect="aspect-square"
                onChange={(url) => {
                  const next = [...form.instagramImages];
                  next[i] = url;
                  setForm({ ...form, instagramImages: next });
                }}
              />
            ))}
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-8 py-3 rounded-full bg-[#C98294] hover:bg-[#A95F73] text-white text-sm font-medium disabled:opacity-60 cursor-pointer"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Save All Settings</span>
          </button>
          {savedNotice && (
            <span className="inline-flex items-center gap-1.5 text-sm text-[#5B6F52] dark:text-[#B5C2AD]">
              <CheckCircle2 className="w-4 h-4" />
              <span>Saved to Firestore</span>
            </span>
          )}
        </div>
      </form>

      {/* Super-Admin Team Access */}
      {isSuperAdmin && (
        <div className="rounded-3xl bg-white dark:bg-[#261C21] p-6 sm:p-8 space-y-5 shadow-[0_12px_36px_-22px_rgba(69,52,58,0.18)]">
          <div>
            <h3 className="font-display text-2xl font-semibold">Authorized Admins</h3>
            <p className="text-xs text-[#45343A]/65 dark:text-[#F7ECEE]/65">
              Grant dashboard access to additional verified Google accounts using their Firebase UID.
            </p>
          </div>

          <form onSubmit={handleAddAdmin} className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <input
              type="text"
              placeholder="Firebase UID"
              value={newAdminUid}
              onChange={(e) => setNewAdminUid(e.target.value)}
              className={inputClass}
            />
            <input
              type="email"
              placeholder="Admin Email"
              value={newAdminEmail}
              onChange={(e) => setNewAdminEmail(e.target.value)}
              className={inputClass}
            />
            <input
              type="text"
              placeholder="Role note (optional)"
              value={newAdminNote}
              onChange={(e) => setNewAdminNote(e.target.value)}
              className={inputClass}
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-[#45343A] dark:bg-[#C98294] text-white text-xs font-medium cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Admin</span>
            </button>
          </form>

          <div className="divide-y divide-[#45343A]/8 dark:divide-[#F7ECEE]/8 text-sm">
            {admins.map((a) => (
              <div key={a.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="font-medium">{a.email}</p>
                  <p className="text-[11px] text-[#45343A]/60 dark:text-[#F7ECEE]/60">
                    UID: {a.id}
                    {a.note ? ` · ${a.note}` : ''}
                  </p>
                </div>
                <InlineDeleteButton
                  label={`Remove admin ${a.email}`}
                  onConfirm={() => handleRemoveAdmin(a.id)}
                />
              </div>
            ))}
            {admins.length === 0 && (
              <p className="py-3 text-xs text-[#45343A]/60 dark:text-[#F7ECEE]/60">
                Only the primary store owner account has admin access right now.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
