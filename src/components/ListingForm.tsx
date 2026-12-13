import React, { useRef, useState } from 'react';
import { ArrowLeft, ImagePlus, Loader2, Trash2, UploadCloud } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { createListing, updateListing, uploadListingPhotos } from '../lib/marketplace';
import {
  AVAILABILITY_STATES,
  type AvailabilityState,
  COMMON_CAMPUS_SPOTS,
  ITEM_CONDITIONS,
  type ItemCondition,
  LISTING_CATEGORIES,
  type Listing,
  type ListingCategory,
  normalizePickupSpot,
  VALIDATION_LIMITS,
} from '../types';

interface ListingFormProps {
  existingListing?: Listing | null;
  onCancel: () => void;
  onSuccess: (listingId: string, isEdit: boolean) => void;
}

export const ListingForm: React.FC<ListingFormProps> = ({
  existingListing,
  onCancel,
  onSuccess,
}) => {
  const { profile, getVerifiedIdToken } = useAuth();
  const isEdit = Boolean(existingListing);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [title, setTitle] = useState(existingListing?.title || '');
  const [description, setDescription] = useState(existingListing?.description || '');
  const [priceStr, setPriceStr] = useState(
    existingListing ? String(existingListing.price) : '',
  );
  const [category, setCategory] = useState<ListingCategory>(
    existingListing?.category || 'Electronics',
  );
  const [condition, setCondition] = useState<ItemCondition>(
    existingListing?.condition || 'Like New',
  );
  const [availability, setAvailability] = useState<AvailabilityState>(
    existingListing?.availability || 'available',
  );
  const [photos, setPhotos] = useState<string[]>(existingListing?.photos || []);
  const [pickupSpot, setPickupSpot] = useState<string>(
    existingListing ? normalizePickupSpot(existingListing.pickupSpot) : profile?.hostelBlock || '',
  );

  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileSelection = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    e.target.value = '';
    if (selected.length === 0) return;

    const remaining = VALIDATION_LIMITS.PHOTOS_MAX - photos.length;
    if (remaining <= 0) {
      setError(`Maximum ${VALIDATION_LIMITS.PHOTOS_MAX} photos allowed per listing.`);
      return;
    }

    const toUpload = selected.slice(0, remaining);
    setError(null);
    setUploading(true);
    try {
      const token = await getVerifiedIdToken();
      const uploadedUrls = await uploadListingPhotos(toUpload, token);
      setPhotos((prev) => [...prev, ...uploadedUrls].slice(0, VALIDATION_LIMITS.PHOTOS_MAX));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleRemovePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleMakeCover = (index: number) => {
    if (index === 0) return;
    setPhotos((prev) => {
      const copy = [...prev];
      const [chosen] = copy.splice(index, 1);
      return [chosen, ...copy];
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setError(null);

    const parsedPrice = Number(priceStr);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0 || parsedPrice > VALIDATION_LIMITS.PRICE_MAX) {
      setError('Enter a valid price between ₹0 and ₹5,00,000.');
      return;
    }
    if (photos.length === 0) {
      setError('Please upload at least one clear photo of your item.');
      return;
    }
    if (pickupSpot.trim().length < VALIDATION_LIMITS.PICKUP_LABEL_MIN) {
      setError('Please enter a campus pickup location (e.g., MH-5, AB-1, or Rock Plaza).');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title,
        description,
        price: parsedPrice,
        category,
        condition,
        availability,
        photos,
        pickupSpot,
      };

      if (isEdit && existingListing) {
        await updateListing(existingListing.id, payload, profile);
        onSuccess(existingListing.id, true);
      } else {
        const newId = await createListing(payload, profile);
        onSuccess(newId, false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save listing.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onCancel}
          aria-label="Back"
          className="w-10 h-10 rounded-full bg-white text-[#0C0E0C] flex items-center justify-center shadow-xs hover:bg-[#F3F5F0] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0C0E0C]">
            {isEdit ? 'Edit your listing' : 'List an item for campus peers'}
          </h1>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-[32px] p-6 sm:p-9 space-y-7 shadow-[0_14px_40px_rgba(12,14,12,0.06)]"
      >
        {error && (
          <div
            role="alert"
            className="p-4 rounded-2xl bg-[#B42318]/8 border border-[#B42318]/20 text-sm text-[#912018]"
          >
            {error}
          </div>
        )}

        {/* Photos Upload Section */}
        <div className="space-y-3">
          <div className="flex items-baseline justify-between">
            <label className="block text-sm font-bold text-[#0C0E0C]">
              Item photos ({photos.length}/{VALIDATION_LIMITS.PHOTOS_MAX})
            </label>
            <span className="text-xs text-[#676F66]">JPEG, PNG, or WebP · Max 5 MB each</span>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={handleFileSelection}
            className="hidden"
          />

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
            {photos.map((url, idx) => (
              <div
                key={`${url}-${idx}`}
                className="relative aspect-[4/3] rounded-[20px] overflow-hidden bg-[#F3F5F0] group"
              >
                <img
                  src={url}
                  alt={`Uploaded item photo ${idx + 1}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent p-2.5 flex items-center justify-between">
                  {idx === 0 ? (
                    <span className="text-[11px] font-semibold text-white">Cover photo</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleMakeCover(idx)}
                      className="text-[11px] font-semibold text-white/90 hover:text-white underline cursor-pointer"
                    >
                      Set as cover
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemovePhoto(idx)}
                    aria-label={`Remove photo ${idx + 1}`}
                    className="w-7 h-7 rounded-full bg-black/55 text-white flex items-center justify-center hover:bg-[#B42318] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}

            {photos.length < VALIDATION_LIMITS.PHOTOS_MAX && (
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="aspect-[4/3] rounded-[20px] border-2 border-dashed border-[#D1D6CC] bg-[#F3F5F0] hover:bg-[#EAECE6] flex flex-col items-center justify-center gap-2 text-[#676F66] hover:text-[#0C0E0C] transition-colors cursor-pointer disabled:opacity-60"
              >
                {uploading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin text-[#0C0E0C]" />
                    <span className="text-xs font-semibold">Uploading...</span>
                  </>
                ) : (
                  <>
                    {photos.length === 0 ? (
                      <UploadCloud className="w-5 h-5 text-[#2D4728]" />
                    ) : (
                      <ImagePlus className="w-5 h-5 text-[#2D4728]" />
                    )}
                    <span className="text-xs font-semibold">Add photo</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Core Product Fields */}
        <div className="space-y-4 pt-3 border-t border-[#ECEFE9]">
          <div>
            <label htmlFor="listing-title" className="block text-xs font-semibold text-[#0C0E0C] mb-1.5">
              Product title
            </label>
            <input
              id="listing-title"
              type="text"
              required
              minLength={VALIDATION_LIMITS.TITLE_MIN}
              maxLength={VALIDATION_LIMITS.TITLE_MAX}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Casio FX-991CW Scientific Calculator (Barely Used)"
              className="w-full px-4 py-3 rounded-2xl bg-[#F3F5F0] text-sm text-[#0C0E0C] placeholder:text-[#8E968D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0C0E0C]/20"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="listing-price" className="block text-xs font-semibold text-[#0C0E0C] mb-1.5">
                Price (₹ INR)
              </label>
              <input
                id="listing-price"
                type="number"
                required
                min={0}
                max={VALIDATION_LIMITS.PRICE_MAX}
                step={1}
                value={priceStr}
                onChange={(e) => setPriceStr(e.target.value)}
                placeholder="e.g., 850"
                className="w-full px-4 py-3 rounded-2xl bg-[#F3F5F0] font-mono text-sm text-[#0C0E0C] tabular-nums placeholder:text-[#8E968D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0C0E0C]/20"
              />
            </div>

            <div>
              <label htmlFor="listing-category" className="block text-xs font-semibold text-[#0C0E0C] mb-1.5">
                Category
              </label>
              <select
                id="listing-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ListingCategory)}
                className="w-full px-4 py-3 rounded-2xl bg-[#F3F5F0] text-sm text-[#0C0E0C] focus:outline-none focus:ring-2 focus:ring-[#0C0E0C]/20"
              >
                {LISTING_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="listing-condition" className="block text-xs font-semibold text-[#0C0E0C] mb-1.5">
                Item condition
              </label>
              <select
                id="listing-condition"
                value={condition}
                onChange={(e) => setCondition(e.target.value as ItemCondition)}
                className="w-full px-4 py-3 rounded-2xl bg-[#F3F5F0] text-sm text-[#0C0E0C] focus:outline-none focus:ring-2 focus:ring-[#0C0E0C]/20"
              >
                {ITEM_CONDITIONS.map((cond) => (
                  <option key={cond} value={cond}>
                    {cond}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {isEdit && (
            <div>
              <label
                htmlFor="listing-availability"
                className="block text-xs font-semibold text-[#0C0E0C] mb-1.5"
              >
                Availability status
              </label>
              <select
                id="listing-availability"
                value={availability}
                onChange={(e) => setAvailability(e.target.value as AvailabilityState)}
                className="w-full sm:w-56 px-4 py-3 rounded-2xl bg-[#F3F5F0] text-sm text-[#0C0E0C] focus:outline-none focus:ring-2 focus:ring-[#0C0E0C]/20"
              >
                {AVAILABILITY_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st === 'available' ? 'Available' : st === 'reserved' ? 'Reserved' : 'Sold'}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="listing-desc" className="block text-xs font-semibold text-[#0C0E0C]">
                Description
              </label>
              <span className="text-[11px] text-[#676F66] tabular-nums">
                {description.length}/{VALIDATION_LIMITS.DESCRIPTION_MAX}
              </span>
            </div>
            <textarea
              id="listing-desc"
              required
              minLength={VALIDATION_LIMITS.DESCRIPTION_MIN}
              maxLength={VALIDATION_LIMITS.DESCRIPTION_MAX}
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Include age, accessories included, any wear or scratches, and preferred meetup timings on campus..."
              className="w-full px-4 py-3 rounded-2xl bg-[#F3F5F0] text-sm text-[#0C0E0C] placeholder:text-[#8E968D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0C0E0C]/20 leading-relaxed"
            />
          </div>
        </div>

        {/* Campus Pickup Spot (Free Text + Quick Campus Presets) */}
        <div className="space-y-3 pt-3 border-t border-[#ECEFE9]">
          <div>
            <label
              htmlFor="listing-pickup-spot"
              className="block text-sm font-bold text-[#0C0E0C] mb-1"
            >
              Campus pickup location
            </label>
            <p className="text-xs text-[#676F66] mb-2.5">
              Tap a familiar VIT-AP spot below or type any exact meetup location.
            </p>
            <input
              id="listing-pickup-spot"
              type="text"
              required
              minLength={VALIDATION_LIMITS.PICKUP_LABEL_MIN}
              maxLength={VALIDATION_LIMITS.PICKUP_LABEL_MAX}
              value={pickupSpot}
              onChange={(e) => setPickupSpot(e.target.value)}
              placeholder="e.g., MH-5 Entrance, AB-1 Ground Floor, Rock Plaza"
              className="w-full px-4 py-3 rounded-2xl bg-[#F3F5F0] text-sm text-[#0C0E0C] placeholder:text-[#8E968D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0C0E0C]/20"
            />
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Quick campus locations">
            {COMMON_CAMPUS_SPOTS.map((spot) => {
              const selected = pickupSpot.trim().toLowerCase() === spot.toLowerCase();
              return (
                <button
                  key={spot}
                  type="button"
                  onClick={() => setPickupSpot(spot)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    selected
                      ? 'bg-[#0C0E0C] text-white'
                      : 'bg-[#F3F5F0] text-[#0C0E0C] hover:bg-[#E4E7E0]'
                  }`}
                >
                  {spot}
                </button>
              );
            })}
          </div>
        </div>

        {/* Submit Actions */}
        <div className="pt-4 border-t border-[#ECEFE9] flex flex-col-reverse sm:flex-row items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="w-full sm:w-auto px-6 py-3 rounded-full bg-[#F3F5F0] text-sm font-semibold text-[#0C0E0C] hover:bg-[#E4E7E0] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || uploading}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-[#0C0E0C] text-white text-sm font-semibold hover:bg-[#23381F] disabled:opacity-60 transition-colors shadow-sm cursor-pointer"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {isEdit ? 'Save changes' : 'Publish listing'}
          </button>
        </div>
      </form>
    </div>
  );
};
