import React, { useState } from 'react';
import { ArrowUpRight, MapPin } from 'lucide-react';
import {
  formatInr,
  getCategoryFallbackImage,
  type Listing,
  normalizePickupSpot,
} from '../types';

interface ListingCardProps {
  listing: Listing;
  onClick: (listing: Listing) => void;
}

export const ListingCard: React.FC<ListingCardProps> = ({ listing, onClick }) => {
  const [imgSrc, setImgSrc] = useState(
    listing.photos[0] || getCategoryFallbackImage(listing.category),
  );

  const badgeLabel =
    listing.availability === 'sold'
      ? 'Sold'
      : listing.availability === 'reserved'
        ? 'Reserved'
        : listing.condition;

  const badgeClass =
    listing.availability === 'sold'
      ? 'bg-[#B42318] text-white'
      : listing.availability === 'reserved'
        ? 'bg-[#9A5B13] text-white'
        : 'bg-[#0C0E0C] text-white';

  return (
    <article
      onClick={() => onClick(listing)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick(listing);
        }
      }}
      role="button"
      tabIndex={0}
      className="group bg-white rounded-[28px] p-3 flex flex-col shadow-[0_8px_28px_rgba(16,24,16,0.05)] hover:shadow-[0_18px_40px_rgba(16,24,16,0.1)] transition-all duration-200 ease-out hover:-translate-y-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0C0E0C]"
    >
      {/* Sculptural Rounded Studio Photo Stage */}
      <div className="relative aspect-[4/3] w-full rounded-[22px] bg-[#F1F3EE] overflow-hidden">
        <img
          src={imgSrc}
          alt={listing.title}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgSrc(getCategoryFallbackImage(listing.category))}
          className={`w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04] ${
            listing.availability === 'sold' ? 'opacity-65 grayscale-[30%]' : ''
          }`}
        />

        {/* Signature Jet-Black Corner Pill Tag (matching reference card badges) */}
        <span
          className={`absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full text-[11px] font-semibold tracking-tight shadow-sm ${badgeClass}`}
        >
          {badgeLabel}
        </span>
      </div>

      {/* Clean Minimal Product Details */}
      <div className="px-2 pt-3.5 pb-1.5 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-1">
          <p className="text-[11px] font-medium text-[#676F66] truncate">
            {listing.category} · {listing.sellerName} ({listing.sellerHostel})
          </p>
          <h3 className="font-display text-[17px] font-bold text-[#0C0E0C] leading-snug line-clamp-2 group-hover:text-[#2D4728] transition-colors">
            {listing.title}
          </h3>
        </div>

        <div className="flex items-end justify-between gap-3 pt-1">
          <div className="min-w-0 space-y-1">
            <p className="font-mono text-lg font-bold text-[#0C0E0C] tabular-nums leading-none">
              {formatInr(listing.price)}
            </p>
            <div className="flex items-center gap-1 text-xs text-[#676F66]">
              <MapPin className="w-3.5 h-3.5 text-[#354E2E] shrink-0" />
              <span className="truncate">{normalizePickupSpot(listing.pickupSpot)}</span>
            </div>
          </div>

          {/* Signature Circular Jet-Black Action Button */}
          <span
            aria-hidden="true"
            className="w-10 h-10 rounded-full bg-[#0C0E0C] text-white flex items-center justify-center shrink-0 shadow-sm transition-transform duration-200 group-hover:scale-105 group-hover:bg-[#243B21]"
          >
            <ArrowUpRight className="w-4 h-4" />
          </span>
        </div>
      </div>
    </article>
  );
};
