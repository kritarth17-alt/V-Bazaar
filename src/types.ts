import type { Timestamp } from 'firebase/firestore';

export const ALLOWED_EMAIL_DOMAIN = 'vitapstudent.ac.in';

export const HOSTEL_BLOCKS = [
  'MH-1',
  'MH-2',
  'MH-3',
  'MH-4',
  'MH-5',
  'MH-6',
  'MH-7',
  'MH-8',
  'LH-1',
  'LH-2',
  'LH-3',
  'LH-4',
  'Day Scholar',
] as const;

export type HostelBlock = (typeof HOSTEL_BLOCKS)[number];

export const BATCH_YEARS = [
  '2025',
  '2026',
  '2027',
  '2028',
  '2029',
  '2030',
  'PG / Research',
] as const;

export type BatchYear = (typeof BATCH_YEARS)[number];

export const LISTING_CATEGORIES = [
  'Electronics',
  'Books & Notes',
  'Hostel Essentials',
  'Cycles & Mobility',
  'Lab & Project Kits',
  'Apparel & Accessories',
  'Other',
] as const;

export type ListingCategory = (typeof LISTING_CATEGORIES)[number];

export const ITEM_CONDITIONS = ['New', 'Like New', 'Good', 'Fair'] as const;
export type ItemCondition = (typeof ITEM_CONDITIONS)[number];

export const AVAILABILITY_STATES = ['available', 'reserved', 'sold'] as const;
export type AvailabilityState = (typeof AVAILABILITY_STATES)[number];

export const REPORT_REASONS = [
  'Scam or Fraud',
  'Prohibited Item',
  'Misleading Listing',
  'Harassment or Abuse',
  'Spam or Duplicate',
  'Impersonation',
  'Other',
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number];

// Synchronized validation bounds from firebase-blueprint.json
export const VALIDATION_LIMITS = {
  DISPLAY_NAME_MIN: 2,
  DISPLAY_NAME_MAX: 60,
  TITLE_MIN: 3,
  TITLE_MAX: 100,
  DESCRIPTION_MIN: 10,
  DESCRIPTION_MAX: 1500,
  PRICE_MIN: 0,
  PRICE_MAX: 500000,
  PHOTOS_MIN: 1,
  PHOTOS_MAX: 5,
  PICKUP_LABEL_MIN: 2,
  PICKUP_LABEL_MAX: 120,
  MESSAGE_MIN: 1,
  MESSAGE_MAX: 1500,
  REPORT_DETAILS_MAX: 1000,
} as const;

export interface StudentProfile {
  uid: string;
  displayName: string;
  hostelBlock: HostelBlock;
  batchYear: BatchYear;
  updatedAt?: Timestamp;
}

export const COMMON_CAMPUS_SPOTS = [
  'MH-1',
  'MH-2',
  'MH-3',
  'MH-4',
  'MH-5',
  'MH-6',
  'MH-7',
  'MH-8',
  'LH-1',
  'LH-2',
  'LH-3',
  'LH-4',
  'AB-1',
  'AB-2',
  'Central Block',
  'Rock Plaza',
  'Food Street',
  'Main Gate',
] as const;

export interface Listing {
  id: string;
  title: string;
  description: string;
  price: number;
  category: ListingCategory;
  condition: ItemCondition;
  availability: AvailabilityState;
  photos: string[];
  pickupSpot: string;
  sellerId: string;
  sellerName: string;
  sellerHostel: HostelBlock;
  sellerBatch: BatchYear;
  campusScope: 'vitap';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Conversation {
  id: string;
  listingId: string;
  listingTitle: string;
  listingPrice: number;
  listingPhoto: string;
  listingAvailability: AvailabilityState;
  sellerId: string;
  sellerName: string;
  sellerHostel: HostelBlock;
  buyerId: string;
  buyerName: string;
  buyerHostel: HostelBlock;
  participantIds: [string, string];
  lastMessageText: string;
  lastMessageSenderId: string;
  lastMessageAt?: Timestamp;
  createdAt?: Timestamp;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  createdAt?: Timestamp;
}

export type AppView =
  | 'browse'
  | 'detail'
  | 'sell'
  | 'edit'
  | 'inbox'
  | 'my-listings'
  | 'profile';

export interface MarketplaceFilters {
  search: string;
  category: ListingCategory | 'All';
  condition: ItemCondition | 'All';
  availability: AvailabilityState | 'All';
  minPrice: string;
  maxPrice: string;
  sortBy: 'newest' | 'price-asc' | 'price-desc';
}

export function normalizePickupSpot(spot: unknown): string {
  if (typeof spot === 'string') return spot;
  if (
    spot !== null &&
    typeof spot === 'object' &&
    'label' in spot &&
    typeof (spot as { label?: unknown }).label === 'string'
  ) {
    return (spot as { label: string }).label;
  }
  return 'VIT-AP Campus';
}

export function isVitapEmailClient(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  if (normalized.length < 20 || normalized.length > 120) return false;
  const parts = normalized.split('@');
  if (parts.length !== 2) return false;
  const [localPart, domainPart] = parts;
  if (!localPart || !/^[a-z0-9._%+-]+$/.test(localPart)) return false;
  return domainPart === ALLOWED_EMAIL_DOMAIN;
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatTimestamp(ts?: Timestamp | null): string {
  if (!ts || typeof ts.toDate !== 'function') return 'Just now';
  const date = ts.toDate();
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;

  const isSameDay =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  if (isSameDay) {
    return date.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getCategoryFallbackImage(category: ListingCategory): string {
  switch (category) {
    case 'Electronics':
    case 'Lab & Project Kits':
      return '/src/assets/images/category_electronics_1797159298831.jpg';
    case 'Books & Notes':
      return '/src/assets/images/category_books_1797159301750.jpg';
    case 'Hostel Essentials':
    case 'Apparel & Accessories':
      return '/src/assets/images/category_hostel_gear_1797159301098.jpg';
    case 'Cycles & Mobility':
      return '/src/assets/images/category_cycles_1797159302485.jpg';
    default:
      return '/src/assets/images/hero_campus_editorial_1797159299344.jpg';
  }
}

export const HERO_CAMPUS_IMAGE =
  '/src/assets/images/hero_campus_editorial_1797159299344.jpg';

export const BRAND_NAME = 'V-Bazaar';
export const BRAND_LOGO_IMAGE =
  '/src/assets/images/vbazaar_logo_mark_1797162443150.jpg';
