import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Edit3,
  Flag,
  Handshake,
  Loader2,
  MapPin,
  MessageSquare,
  Trash2,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  deleteListing,
  startOrOpenConversation,
  updateListingAvailability,
} from '../lib/marketplace';
import {
  type AvailabilityState,
  type Conversation,
  formatInr,
  formatTimestamp,
  getCategoryFallbackImage,
  type Listing,
  normalizePickupSpot,
} from '../types';

interface ListingDetailProps {
  listing: Listing;
  onBack: () => void;
  onEdit: (listing: Listing) => void;
  onDeleted: (listingId: string) => void;
  onUpdatedAvailability: (listingId: string, next: AvailabilityState) => void;
  onOpenConversation: (conversation: Conversation) => void;
  onReport: (target: { type: 'listing' | 'user'; id: string; label: string }) => void;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}

export const ListingDetail: React.FC<ListingDetailProps> = ({
  listing,
  onBack,
  onEdit,
  onDeleted,
  onUpdatedAvailability,
  onOpenConversation,
  onReport,
  onNotify,
}) => {
  const { profile } = useAuth();
  const isOwner = profile?.uid === listing.sellerId;

  const photos =
    listing.photos.length > 0
      ? listing.photos
      : [getCategoryFallbackImage(listing.category)];

  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [startingChat, setStartingChat] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const activePhoto = photos[activePhotoIndex] || photos[0];

  const handleMessageSeller = async () => {
    if (!profile || isOwner) return;
    setStartingChat(true);
    try {
      const conv = await startOrOpenConversation(listing, profile);
      onOpenConversation(conv);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Unable to start conversation right now.',
        'error',
      );
    } finally {
      setStartingChat(false);
    }
  };

  const handleAvailabilityChange = async (next: AvailabilityState) => {
    if (!isOwner || next === listing.availability) return;
    setUpdatingStatus(true);
    try {
      await updateListingAvailability(listing.id, next);
      onUpdatedAvailability(listing.id, next);
      onNotify(
        next === 'sold'
          ? 'Listing marked as sold.'
          : next === 'reserved'
            ? 'Listing marked as reserved.'
            : 'Listing marked as available.',
        'success',
      );
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Could not update availability.',
        'error',
      );
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!isOwner) return;
    setDeleting(true);
    try {
      await deleteListing(listing.id);
      setShowDeleteConfirm(false);
      onDeleted(listing.id);
      onNotify('Listing permanently deleted.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not delete listing.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const availabilityLabel =
    listing.availability === 'available'
      ? 'Available'
      : listing.availability === 'reserved'
        ? 'Reserved'
        : 'Sold';

  const availabilityBadge =
    listing.availability === 'available'
      ? 'bg-[#2D5A27]/12 text-[#244A1F]'
      : listing.availability === 'reserved'
        ? 'bg-[#9A5B13]/12 text-[#9A5B13]'
        : 'bg-[#B42318]/12 text-[#B42318]';

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Left: Sculptural Studio Photo Showcase (inspired by right reference screen) */}
        <div className="lg:col-span-7 lg:sticky lg:top-24 space-y-5">
          <div className="relative bg-[#DDE1D8] rounded-[32px] p-4 sm:p-6 shadow-[0_12px_36px_rgba(16,24,16,0.06)]">
            {/* Floating Circular Back Button */}
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to catalog"
              className="absolute top-6 left-6 z-10 w-11 h-11 rounded-full bg-white text-[#0C0E0C] flex items-center justify-center shadow-md hover:scale-105 transition-transform cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            {/* Floating Jet-Black Report Trigger for Buyers */}
            {!isOwner && (
              <button
                type="button"
                onClick={() =>
                  onReport({
                    type: 'listing',
                    id: listing.id,
                    label: listing.title,
                  })
                }
                aria-label="Report this listing"
                title="Report listing"
                className="absolute top-6 right-6 z-10 w-11 h-11 rounded-full bg-[#0C0E0C] text-white flex items-center justify-center shadow-md hover:bg-[#B42318] transition-colors cursor-pointer"
              >
                <Flag className="w-4 h-4" />
              </button>
            )}

            <div className="aspect-[4/3] w-full rounded-[24px] overflow-hidden bg-white">
              <img
                src={activePhoto}
                alt={listing.title}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.src = getCategoryFallbackImage(listing.category);
                }}
                className="w-full h-full object-cover"
              />
            </div>

            {/* Thumbnail Strip / Indicator Dots */}
            {photos.length > 1 && (
              <div className="mt-4 flex items-center justify-center gap-2.5">
                {photos.map((url, idx) => (
                  <button
                    key={`${url}-${idx}`}
                    type="button"
                    onClick={() => setActivePhotoIndex(idx)}
                    aria-label={`View photo ${idx + 1}`}
                    className={`w-16 h-12 rounded-2xl overflow-hidden transition-all cursor-pointer ${
                      idx === activePhotoIndex
                        ? 'ring-2 ring-[#0C0E0C] scale-105 shadow-sm'
                        : 'opacity-65 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={url}
                      alt={`${listing.title} thumbnail ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.currentTarget.src = getCategoryFallbackImage(listing.category);
                      }}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Description Sheet */}
          <div className="bg-white rounded-[28px] p-6 sm:p-7 space-y-3 shadow-[0_8px_28px_rgba(12,14,12,0.04)]">
            <h2 className="font-display text-lg font-bold text-[#0C0E0C]">
              Item description
            </h2>
            <p className="text-sm sm:text-[15px] text-[#454D44] leading-relaxed whitespace-pre-line">
              {listing.description}
            </p>
          </div>
        </div>

        {/* Right: Pure White Sculptural Product Sheet */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white rounded-[32px] p-6 sm:p-8 space-y-6 shadow-[0_12px_36px_rgba(12,14,12,0.06)]">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-3 py-1 rounded-full bg-[#F3F5F0] text-[#4B544A] font-semibold">
                  {listing.category}
                </span>
                <span className={`px-3 py-1 rounded-full font-semibold ${availabilityBadge}`}>
                  {availabilityLabel}
                </span>
                <span className="text-[#676F66] ml-auto">
                  {formatTimestamp(listing.createdAt)}
                </span>
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0C0E0C] leading-tight">
                {listing.title}
              </h1>

              {/* Signature Price + Jet-Black Condition Pill (like "$550  -5%" in reference) */}
              <div className="flex items-center gap-3 pt-1">
                <p className="font-mono text-3xl font-bold text-[#0C0E0C] tabular-nums">
                  {formatInr(listing.price)}
                </p>
                <span className="px-3 py-1 rounded-full bg-[#0C0E0C] text-white text-xs font-semibold">
                  {listing.condition}
                </span>
              </div>
            </div>

            {/* Primary Action Area */}
            {isOwner ? (
              <div className="space-y-3.5 pt-4 border-t border-[#ECEFE9]">
                <p className="text-xs font-semibold text-[#676F66]">Manage your listing</p>

                <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-full bg-[#F3F5F0]">
                  {(['available', 'reserved', 'sold'] as const).map((state) => (
                    <button
                      key={state}
                      type="button"
                      disabled={updatingStatus}
                      onClick={() => void handleAvailabilityChange(state)}
                      className={`py-2 px-2 text-xs font-semibold rounded-full transition-colors capitalize cursor-pointer ${
                        listing.availability === state
                          ? 'bg-[#0C0E0C] text-white shadow-xs'
                          : 'text-[#676F66] hover:text-[#0C0E0C]'
                      }`}
                    >
                      {state}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => onEdit(listing)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-full bg-[#F3F5F0] text-sm font-semibold text-[#0C0E0C] hover:bg-[#E4E8DF] transition-colors cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowDeleteConfirm(true)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-full bg-[#B42318]/10 text-sm font-semibold text-[#B42318] hover:bg-[#B42318]/18 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4 pt-3 border-t border-[#ECEFE9]">
                <button
                  type="button"
                  disabled={startingChat || listing.availability === 'sold'}
                  onClick={() => void handleMessageSeller()}
                  className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-full bg-[#0C0E0C] text-white text-sm font-semibold hover:bg-[#23381F] disabled:opacity-50 transition-colors shadow-md cursor-pointer"
                >
                  {startingChat ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <MessageSquare className="w-4 h-4" />
                  )}
                  {listing.availability === 'sold'
                    ? 'Item Sold'
                    : startingChat
                      ? 'Opening private chat...'
                      : `Message Seller · ${formatInr(listing.price)}`}
                </button>

                <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-[#F3F5F0] text-xs text-[#596258] leading-relaxed">
                  <Handshake className="w-4 h-4 text-[#2D4728] shrink-0 mt-0.5" />
                  <span>
                    No online payment processing. Inspect the item and arrange UPI or cash handoff
                    directly in person on campus.
                  </span>
                </div>
              </div>
            )}

            {/* Seller Public Card (Zero Email Exposure) */}
            <div className="pt-5 border-t border-[#ECEFE9] space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-full bg-[#1C301B] text-white flex items-center justify-center shrink-0">
                    <User className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0C0E0C] truncate">
                      {listing.sellerName}
                    </p>
                    <p className="text-xs text-[#676F66] flex items-center gap-1.5">
                      <span>{listing.sellerHostel}</span>
                      <span aria-hidden="true">·</span>
                      <span>Batch {listing.sellerBatch}</span>
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#2D5A27]/10 text-xs font-semibold text-[#244A1F] shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Verified
                </span>
              </div>

              {!isOwner && (
                <div className="flex items-center gap-4 pt-1 text-xs text-[#676F66]">
                  <button
                    type="button"
                    onClick={() =>
                      onReport({
                        type: 'listing',
                        id: listing.id,
                        label: listing.title,
                      })
                    }
                    className="inline-flex items-center gap-1 hover:text-[#B42318] transition-colors cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    Report listing
                  </button>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() =>
                      onReport({
                        type: 'user',
                        id: listing.sellerId,
                        label: listing.sellerName,
                      })
                    }
                    className="inline-flex items-center gap-1 hover:text-[#B42318] transition-colors cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    Report seller
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Campus Pickup Location Card */}
          {listing.pickupSpot && (
            <div className="bg-white rounded-[26px] p-5 flex items-center gap-3.5 shadow-[0_8px_24px_rgba(12,14,12,0.05)]">
              <div className="w-11 h-11 rounded-full bg-[#F3F5F0] text-[#2D4728] flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div className="min-w-0 space-y-0.5">
                <p className="text-xs font-medium text-[#676F66]">Preferred campus pickup spot</p>
                <p className="text-sm font-bold text-[#0C0E0C]">
                  {normalizePickupSpot(listing.pickupSpot)}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Delete Listing Confirmation Dialog */}
      {showDeleteConfirm && (
        <div
          className="fixed inset-0 z-50 bg-[#0C0E0C]/55 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-listing-title"
        >
          <div className="bg-white rounded-[28px] max-w-md w-full p-7 space-y-5 shadow-2xl">
            <div className="space-y-2">
              <h2
                id="delete-listing-title"
                className="font-display text-xl font-bold text-[#0C0E0C]"
              >
                Delete this listing?
              </h2>
              <p className="text-sm text-[#676F66] leading-relaxed">
                This permanently removes{' '}
                <span className="font-semibold text-[#0C0E0C]">{listing.title}</span> from V-Bazaar.
                This action cannot be undone.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setShowDeleteConfirm(false)}
                className="px-5 py-2.5 rounded-full bg-[#F3F5F0] text-sm font-semibold text-[#0C0E0C] hover:bg-[#E4E7E0] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#B42318] text-white text-sm font-semibold hover:bg-[#912018] disabled:opacity-60 cursor-pointer"
              >
                {deleting && <Loader2 className="w-4 h-4 animate-spin" />}
                Delete listing
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
