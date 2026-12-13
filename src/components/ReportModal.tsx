import React, { useState } from 'react';
import { Flag, Loader2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { submitSafetyReport } from '../lib/marketplace';
import { REPORT_REASONS, type ReportReason, VALIDATION_LIMITS } from '../types';

interface ReportModalProps {
  target: {
    type: 'listing' | 'user';
    id: string;
    label: string;
  };
  onClose: () => void;
  onSubmitted: () => void;
}

export const ReportModal: React.FC<ReportModalProps> = ({
  target,
  onClose,
  onSubmitted,
}) => {
  const { profile } = useAuth();
  const [reason, setReason] = useState<ReportReason>('Misleading Listing');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setError(null);
    setSubmitting(true);
    try {
      await submitSafetyReport({
        reporterId: profile.uid,
        targetType: target.type,
        targetId: target.id,
        targetLabel: target.label,
        reason,
        details,
      });
      onSubmitted();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0C0E0C]/55 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
    >
      <div className="bg-white rounded-[28px] max-w-md w-full p-7 space-y-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#B42318]/10 text-[#B42318] flex items-center justify-center shrink-0">
              <Flag className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="report-modal-title"
                className="font-display text-lg font-bold text-[#0C0E0C]"
              >
                Report {target.type === 'listing' ? 'listing' : 'student'}
              </h2>
              <p className="text-xs text-[#676F66] truncate max-w-[240px]">{target.label}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report dialog"
            className="w-9 h-9 rounded-full bg-[#F3F5F0] text-[#676F66] hover:text-[#0C0E0C] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div
              role="alert"
              className="p-3 rounded-2xl bg-[#B42318]/8 border border-[#B42318]/20 text-xs text-[#912018]"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="report-reason" className="block text-xs font-semibold text-[#0C0E0C] mb-1.5">
              Reason for report
            </label>
            <select
              id="report-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value as ReportReason)}
              className="w-full px-4 py-3 rounded-2xl bg-[#F3F5F0] text-sm text-[#0C0E0C] focus:outline-none focus:ring-2 focus:ring-[#0C0E0C]/20"
            >
              {REPORT_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="report-details" className="block text-xs font-semibold text-[#0C0E0C] mb-1.5">
              Additional details (optional)
            </label>
            <textarea
              id="report-details"
              rows={4}
              maxLength={VALIDATION_LIMITS.REPORT_DETAILS_MAX}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Share context to help campus moderators review this report..."
              className="w-full px-4 py-3 rounded-2xl bg-[#F3F5F0] text-sm text-[#0C0E0C] placeholder:text-[#8E968D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0C0E0C]/20"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="px-5 py-2.5 rounded-full bg-[#F3F5F0] text-sm font-semibold text-[#0C0E0C] hover:bg-[#E4E7E0] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#B42318] text-white text-sm font-semibold hover:bg-[#912018] disabled:opacity-60 cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Submit report
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
