import React, { useState } from 'react';
import { Edit3, Loader2, PackagePlus, Trash2 } from 'lucide-react';
import { deleteListing, updateListingAvailability } from '../lib/marketplace';
import {
  type AvailabilityState,
  formatInr,
  formatTimestamp,
  getCategoryFallbackImage,
  type Listing,
} from '../types';

interface MyListingsViewProps {
  listings: Listing[];
  onCreateNew: () => void;
  onViewListing: (listing: Listing) => void;
  onEditListing: (listing: Listing) => void;
  onDeleted: (listingId: string) => void;
  onUpdatedAvailability: (listingId: string, next: AvailabilityState) => void;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}

export const MyListingsView: React.FC<MyListingsViewProps> = ({
  listings,
  onCreateNew,
  onViewListing,
  onEditListing,
  onDeleted,
  onUpdatedAvailability,
  onNotify,
}) => {
  const [filter, setFilter] = useState<AvailabilityState | 'all'>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Listing | null>(null);

  const visible = listings.filter((item) =>
    filter === 'all' ? true : item.availability === filter,
  );

  const handleToggleSold = async (item: Listing) => {
    const next: AvailabilityState = item.availability === 'sold' ? 'available' : 'sold';
    setBusyId(item.id);
    try {
      await updateListingAvailability(item.id, next);
      onUpdatedAvailability(item.id, next);
      onNotify(
        next === 'sold' ? `Marked "${item.title}" as sold.` : `Marked "${item.title}" as available.`,
        'success',
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to update status.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await deleteListing(deleteTarget.id);
      onDeleted(deleteTarget.id);
      setDeleteTarget(null);
      onNotify('Listing deleted.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to delete listing.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0C0E0C]">
            My Listings
          </h1>
          <p className="text-sm text-[#676F66] mt-1">
            Edit details, mark items as sold, or remove listings anytime.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1.5 rounded-full bg-white shadow-[0_4px_16px_rgba(12,14,12,0.04)] self-start sm:self-auto">
          {(['all', 'available', 'reserved', 'sold'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-4 py-1.5 text-xs font-semibold rounded-full capitalize transition-colors cursor-pointer ${
                filter === tab
                  ? 'bg-[#0C0E0C] text-white shadow-xs'
                  : 'text-[#676F66] hover:text-[#0C0E0C]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {listings.length === 0 ? (
        <div className="bg-white rounded-[32px] p-12 text-center max-w-xl mx-auto space-y-4 shadow-[0_10px_32px_rgba(12,14,12,0.05)]">
          <div className="w-14 h-14 rounded-full bg-[#F3F5F0] text-[#0C0E0C] flex items-center justify-center mx-auto">
            <PackagePlus className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-display text-2xl font-bold text-[#0C0E0C]">
              You haven&apos;t listed anything yet
            </h2>
            <p className="text-sm text-[#676F66]">
              Pass along semester books, electronics, or hostel gear to fellow VIT-AP students.
            </p>
          </div>
          <button
            type="button"
            onClick={onCreateNew}
            className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-[#0C0E0C] text-white text-sm font-semibold hover:bg-[#23381F] transition-colors cursor-pointer"
          >
            Sell an Item
          </button>
        </div>
      ) : visible.length === 0 ? (
        <div className="bg-white rounded-[28px] p-10 text-center text-sm text-[#676F66] shadow-[0_8px_24px_rgba(12,14,12,0.04)]">
          No listings match the selected status filter.
        </div>
      ) : (
        <div className="bg-white rounded-[32px] divide-y divide-[#ECEFE9] shadow-[0_12px_36px_rgba(12,14,12,0.05)] overflow-hidden">
          {visible.map((item) => {
            const isBusy = busyId === item.id;
            const statusBadge =
              item.availability === 'available'
                ? 'bg-[#2D5A27]/12 text-[#244A1F]'
                : item.availability === 'reserved'
                  ? 'bg-[#9A5B13]/12 text-[#9A5B13]'
                  : 'bg-[#B42318]/12 text-[#B42318]';

            return (
              <div
                key={item.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAFBF9] transition-colors"
              >
                <div
                  onClick={() => onViewListing(item)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onViewListing(item);
                    }
                  }}
                  className="flex items-center gap-4 min-w-0 flex-1 cursor-pointer group"
                >
                  <img
                    src={item.photos[0] || getCategoryFallbackImage(item.category)}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      e.currentTarget.src = getCategoryFallbackImage(item.category);
                    }}
                    className="w-22 h-18 rounded-[18px] object-cover bg-[#F3F5F0] shrink-0"
                  />
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#676F66]">
                      <span>{item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.condition}</span>
                      <span className={`px-2.5 py-0.5 rounded-full font-semibold capitalize ${statusBadge}`}>
                        {item.availability}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatTimestamp(item.createdAt)}</span>
                    </div>
                    <h3 className="text-base font-bold text-[#0C0E0C] group-hover:text-[#2D4728] truncate">
                      {item.title}
                    </h3>
                    <p className="font-mono text-sm font-bold text-[#0C0E0C] tabular-nums">
                      {formatInr(item.price)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleToggleSold(item)}
                    className="px-4 py-2 rounded-full bg-[#F3F5F0] text-xs font-semibold text-[#0C0E0C] hover:bg-[#E4E7E0] disabled:opacity-50 whitespace-nowrap cursor-pointer"
                  >
                    {isBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : item.availability === 'sold' ? (
                      'Mark available'
                    ) : (
                      'Mark as sold'
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditListing(item)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0C0E0C] text-xs font-semibold text-white hover:bg-[#23381F] whitespace-nowrap cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    aria-label={`Delete ${item.title}`}
                    className="w-9 h-9 rounded-full bg-[#B42318]/10 text-[#B42318] hover:bg-[#B42318]/18 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-[#0C0E0C]/55 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-[28px] max-w-md w-full p-7 space-y-5 shadow-2xl">
            <div className="space-y-1.5">
              <h2 className="font-display text-xl font-bold text-[#0C0E0C]">
                Delete listing permanently?
              </h2>
              <p className="text-sm text-[#676F66]">
                Remove <strong className="text-[#0C0E0C]">{deleteTarget.title}</strong> from
                V-Bazaar.
              </p>
            </div>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-5 py-2.5 rounded-full bg-[#F3F5F0] text-sm font-semibold text-[#0C0E0C] hover:bg-[#E4E7E0] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === deleteTarget.id}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#B42318] text-white text-sm font-semibold hover:bg-[#912018] cursor-pointer"
              >
                {busyId === deleteTarget.id && <Loader2 className="w-4 h-4 animate-spin" />}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
