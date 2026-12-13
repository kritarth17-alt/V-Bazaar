import React, { useState } from 'react';
import { Loader2, Lock, LogOut, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  BATCH_YEARS,
  type BatchYear,
  HOSTEL_BLOCKS,
  type HostelBlock,
  VALIDATION_LIMITS,
} from '../types';

interface ProfileViewProps {
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({ onNotify }) => {
  const { user, profile, updateStudentProfile, logout } = useAuth();

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [hostelBlock, setHostelBlock] = useState<HostelBlock>(profile?.hostelBlock || 'MH-1');
  const [batchYear, setBatchYear] = useState<BatchYear>(profile?.batchYear || '2027');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateStudentProfile(displayName, hostelBlock, batchYear);
      onNotify('Campus profile updated.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to save profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0C0E0C]">
          Account &amp; Campus Profile
        </h1>
        <p className="text-sm text-[#676F66] mt-1">
          Control how fellow VIT-AP students see you on listings and chats.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white rounded-[32px] p-6 sm:p-8 space-y-5 shadow-[0_12px_36px_rgba(12,14,12,0.05)]"
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="profile-name" className="block text-xs font-semibold text-[#0C0E0C] mb-1.5">
              Public display name
            </label>
            <input
              id="profile-name"
              type="text"
              required
              minLength={VALIDATION_LIMITS.DISPLAY_NAME_MIN}
              maxLength={VALIDATION_LIMITS.DISPLAY_NAME_MAX}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl bg-[#F3F5F0] text-sm text-[#0C0E0C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0C0E0C]/20"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="profile-hostel"
                className="block text-xs font-semibold text-[#0C0E0C] mb-1.5"
              >
                Hostel / Block
              </label>
              <select
                id="profile-hostel"
                value={hostelBlock}
                onChange={(e) => setHostelBlock(e.target.value as HostelBlock)}
                className="w-full px-4 py-3 rounded-2xl bg-[#F3F5F0] text-sm text-[#0C0E0C] focus:outline-none focus:ring-2 focus:ring-[#0C0E0C]/20"
              >
                {HOSTEL_BLOCKS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="profile-batch"
                className="block text-xs font-semibold text-[#0C0E0C] mb-1.5"
              >
                Batch year
              </label>
              <select
                id="profile-batch"
                value={batchYear}
                onChange={(e) => setBatchYear(e.target.value as BatchYear)}
                className="w-full px-4 py-3 rounded-2xl bg-[#F3F5F0] text-sm text-[#0C0E0C] focus:outline-none focus:ring-2 focus:ring-[#0C0E0C]/20"
              >
                {BATCH_YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-[#ECEFE9] flex items-center justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#0C0E0C] text-white text-sm font-semibold hover:bg-[#23381F] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save profile
          </button>
        </div>
      </form>

      {/* Private Account Info (Visible Only to Owner) */}
      <div className="bg-white rounded-[32px] p-6 sm:p-8 space-y-4 shadow-[0_12px_36px_rgba(12,14,12,0.05)]">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-full bg-[#F3F5F0] text-[#2D4728] flex items-center justify-center shrink-0">
            <Lock className="w-4 h-4" />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold text-[#0C0E0C]">
              Private student verification
            </h2>
            <p className="text-xs text-[#676F66] leading-relaxed">
              Your VIT-AP email is isolated in an owner-only record and is never visible to other
              buyers or sellers.
            </p>
            <p className="font-mono text-sm text-[#0C0E0C] pt-1">{user?.email}</p>
          </div>
        </div>

        <div className="pt-4 border-t border-[#ECEFE9] flex items-center justify-between">
          <span className="text-xs text-[#676F66]">Signed in on this device</span>
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F3F5F0] text-sm font-semibold text-[#0C0E0C] hover:bg-[#E4E7E0] cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
};
