import { useState } from "react";
import { useLogout, useUpdateProfile, useDeleteAccount } from "../hooks/useAuth";
import { useUIStore } from "../lib/store";
import { Switch } from "../components/ui/Switch";
import { Modal } from "../components/ui/Modal";
import { PageHeader } from "../components/layout/PageHeader";

const TIMEZONES = [
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Berlin",
  "Europe/Paris",
  "Asia/Tokyo",
  "Asia/Shanghai",
  "Asia/Kolkata",
  "Australia/Sydney",
  "Pacific/Auckland",
];

export default function SettingsPage() {
  const logout = useLogout();
  const updateProfile = useUpdateProfile();
  const deleteAccount = useDeleteAccount();
  const soundEnabled = useUIStore((s) => s.soundEnabled);
  const setSoundEnabled = useUIStore((s) => s.setSoundEnabled);

  const [displayName, setDisplayName] = useState("");
  const [characterClass, setCharacterClass] = useState("");
  const [timezone, setTimezone] = useState("");
  const [tzTouched, setTzTouched] = useState(false);

  const [showDanger, setShowDanger] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const saveProfile = () => {
    const body: Record<string, string> = {};
    if (displayName.trim()) body.displayName = displayName.trim();
    if (characterClass.trim()) body.characterClass = characterClass.trim();
    if (timezone && tzTouched) body.timezone = timezone;
    if (Object.keys(body).length > 0) {
      updateProfile.mutate(body);
    }
  };

  const handleDelete = () => {
    deleteAccount.mutate("DELETE MY ACCOUNT");
  };

  return (
    <div className="max-w-lg space-y-6">
      <PageHeader title="Settings" description="Manage your profile, preferences, timezone, and account access." />

      {/* Profile */}
      <section className="bg-surface-800 border border-surface-700 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-display font-semibold text-slate-300 uppercase tracking-wider">Profile</h3>

        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1">Display Name</label>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Your display name"
            className="w-full bg-surface-900 border border-surface-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-gold-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1">Character Class</label>
          <input
            type="text"
            value={characterClass}
            onChange={(e) => setCharacterClass(e.target.value)}
            placeholder="e.g. Full-Stack Ranger"
            className="w-full bg-surface-900 border border-surface-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-gold-500"
          />
        </div>

        <button
          onClick={saveProfile}
          disabled={updateProfile.isPending}
          className="px-4 py-2 bg-gold-500/15 text-gold-400 border border-gold-500/30 rounded-lg hover:bg-gold-500/25 transition-colors text-sm font-medium disabled:opacity-50"
        >
          {updateProfile.isPending ? "Saving..." : "Save Profile"}
        </button>
      </section>

      {/* Preferences */}
      <section className="bg-surface-800 border border-surface-700 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-display font-semibold text-slate-300 uppercase tracking-wider">Preferences</h3>

        <Switch checked={soundEnabled} onChange={setSoundEnabled} label="Sound effects" />

        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1">Timezone</label>
          <select
            value={timezone}
            onChange={(e) => { setTimezone(e.target.value); setTzTouched(true); }}
            className="w-full bg-surface-900 border border-surface-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-gold-500"
          >
            <option value="">Select timezone...</option>
            {TIMEZONES.map((tz) => (
              <option key={tz} value={tz}>{tz}</option>
            ))}
          </select>
        </div>

        {tzTouched && (
          <button
            onClick={saveProfile}
            disabled={updateProfile.isPending}
            className="px-4 py-2 bg-gold-500/15 text-gold-400 border border-gold-500/30 rounded-lg hover:bg-gold-500/25 transition-colors text-sm font-medium disabled:opacity-50"
          >
            Save Timezone
          </button>
        )}
      </section>

      {/* Danger Zone */}
      <section className="bg-surface-800 border border-coral-400/30 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-display font-semibold text-coral-400 uppercase tracking-wider">Danger Zone</h3>
        <p className="text-slate-400 text-sm">
          This will permanently delete all your data: quests, XP, badges, skill trees, boss battles, and settings. This action cannot be undone.
        </p>

        {!showDanger ? (
          <button
            onClick={() => setShowDanger(true)}
            className="px-4 py-2 bg-coral-400/10 text-coral-400 border border-coral-400/30 rounded-lg hover:bg-coral-400/20 transition-colors text-sm font-medium"
          >
            Reset All Progress
          </button>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-slate-500">
              To confirm, click the button below and type <code className="text-coral-400 bg-surface-900 px-1 rounded">DELETE MY ACCOUNT</code> in the prompt.
            </p>
            <button
              onClick={() => setShowDeleteModal(true)}
              className="px-4 py-2 bg-coral-500 text-white rounded-lg hover:bg-coral-600 transition-colors text-sm font-bold"
            >
              I understand, delete everything
            </button>
          </div>
        )}
      </section>

      {/* Sign Out */}
      <section className="bg-surface-800 border border-surface-700 rounded-xl p-5">
        <button
          onClick={() => logout.mutate()}
          className="px-4 py-2 bg-surface-700 text-slate-300 border border-surface-600 rounded-lg hover:bg-surface-600 transition-colors text-sm font-medium w-full sm:w-auto"
        >
          Sign Out
        </button>
      </section>

      {/* Delete confirmation modal */}
      <Modal open={showDeleteModal} onClose={() => { setShowDeleteModal(false); setConfirmText(""); }} title="Delete All Data">
        <p className="text-sm text-slate-400">
          Type <strong className="text-coral-400">DELETE MY ACCOUNT</strong> to confirm.
        </p>
        <input
          type="text"
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          placeholder="DELETE MY ACCOUNT"
          autoFocus
          className="w-full bg-surface-900 border border-surface-600 rounded-lg px-3 py-2 text-white text-sm font-mono focus:outline-none focus:border-coral-400"
        />
        <div className="flex gap-2 pt-2">
          <button
            onClick={() => { setShowDeleteModal(false); setConfirmText(""); }}
            className="flex-1 px-4 py-2 bg-surface-700 text-slate-300 rounded-lg text-sm font-medium hover:bg-surface-600 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleDelete}
            disabled={confirmText !== "DELETE MY ACCOUNT" || deleteAccount.isPending}
            className="flex-1 px-4 py-2 bg-coral-500 text-white rounded-lg text-sm font-bold hover:bg-coral-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {deleteAccount.isPending ? "Deleting..." : "Reset Everything"}
          </button>
        </div>
      </Modal>
    </div>
  );
}
