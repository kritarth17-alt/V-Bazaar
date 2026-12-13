import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  Menu,
  PackagePlus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { AuthGate } from './components/AuthGate';
import { InboxView } from './components/InboxView';
import { ListingCard } from './components/ListingCard';
import { ListingDetail } from './components/ListingDetail';
import { ListingForm } from './components/ListingForm';
import { MyListingsView } from './components/MyListingsView';
import { ProfileView } from './components/ProfileView';
import { ReportModal } from './components/ReportModal';
import { useAuth } from './context/AuthContext';
import { fetchAllListings, fetchListingById } from './lib/marketplace';
import {
  type AppView,
  type AvailabilityState,
  BRAND_LOGO_IMAGE,
  BRAND_NAME,
  type Conversation,
  ITEM_CONDITIONS,
  type ItemCondition,
  LISTING_CATEGORIES,
  type Listing,
  type ListingCategory,
  type MarketplaceFilters,
} from './types';

const DEFAULT_FILTERS: MarketplaceFilters = {
  search: '',
  category: 'All',
  condition: 'All',
  availability: 'available',
  minPrice: '',
  maxPrice: '',
  sortBy: 'newest',
};

interface ToastMessage {
  id: number;
  text: string;
  tone: 'success' | 'error';
}

export default function App() {
  const { status, profile } = useAuth();

  const [view, setView] = useState<AppView>('browse');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [listings, setListings] = useState<Listing[]>([]);
  const [loadingListings, setLoadingListings] = useState(false);
  const [listingsError, setListingsError] = useState<string | null>(null);

  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [editingListing, setEditingListing] = useState<Listing | null>(null);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);

  const [filters, setFilters] = useState<MarketplaceFilters>(DEFAULT_FILTERS);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  const [reportTarget, setReportTarget] = useState<{
    type: 'listing' | 'user';
    id: string;
    label: string;
  } | null>(null);

  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback((text: string, tone: 'success' | 'error' = 'success') => {
    const id = Date.now();
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 4200);
  }, []);

  const loadListings = useCallback(async () => {
    setLoadingListings(true);
    setListingsError(null);
    try {
      const data = await fetchAllListings();
      setListings(data);
    } catch (err) {
      setListingsError(
        err instanceof Error ? 'Unable to load campus listings right now.' : 'Load failed.',
      );
    } finally {
      setLoadingListings(false);
    }
  }, []);

  useEffect(() => {
    if (status === 'ready') {
      void loadListings();
    } else {
      setListings([]);
      setSelectedListing(null);
      setEditingListing(null);
      setActiveConversationId(null);
    }
  }, [status, loadListings]);

  const filteredListings = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    const min = filters.minPrice !== '' ? Number(filters.minPrice) : null;
    const max = filters.maxPrice !== '' ? Number(filters.maxPrice) : null;

    const matched = listings.filter((item) => {
      if (filters.category !== 'All' && item.category !== filters.category) return false;
      if (filters.condition !== 'All' && item.condition !== filters.condition) return false;
      if (filters.availability !== 'All' && item.availability !== filters.availability) return false;
      if (min !== null && Number.isFinite(min) && item.price < min) return false;
      if (max !== null && Number.isFinite(max) && item.price > max) return false;

      if (q) {
        const haystack = [
          item.title,
          item.description,
          item.category,
          item.condition,
          item.sellerName,
          item.sellerHostel,
          item.pickupSpot || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    if (filters.sortBy === 'price-asc') {
      return [...matched].sort((a, b) => a.price - b.price);
    }
    if (filters.sortBy === 'price-desc') {
      return [...matched].sort((a, b) => b.price - a.price);
    }
    return matched;
  }, [listings, filters]);

  const myListings = useMemo(
    () => (profile ? listings.filter((item) => item.sellerId === profile.uid) : []),
    [listings, profile],
  );

  const hasActiveFilters =
    filters.search !== '' ||
    filters.category !== 'All' ||
    filters.condition !== 'All' ||
    filters.availability !== 'available' ||
    filters.minPrice !== '' ||
    filters.maxPrice !== '';

  const advancedFilterCount =
    (filters.condition !== 'All' ? 1 : 0) +
    (filters.availability !== 'available' ? 1 : 0) +
    (filters.minPrice !== '' ? 1 : 0) +
    (filters.maxPrice !== '' ? 1 : 0) +
    (filters.sortBy !== 'newest' ? 1 : 0);

  const navigate = (next: AppView) => {
    setView(next);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenListing = (listing: Listing) => {
    setSelectedListing(listing);
    navigate('detail');
  };

  const handleOpenListingById = async (listingId: string) => {
    const local = listings.find((l) => l.id === listingId);
    if (local) {
      handleOpenListing(local);
      return;
    }
    try {
      const fetched = await fetchListingById(listingId);
      if (fetched) {
        handleOpenListing(fetched);
      } else {
        notify('This listing is no longer available.', 'error');
      }
    } catch {
      notify('Could not open listing details.', 'error');
    }
  };

  const handleListingSaved = async (listingId: string, isEdit: boolean) => {
    await loadListings();
    const fresh = await fetchListingById(listingId);
    if (fresh) {
      setSelectedListing(fresh);
      setEditingListing(null);
      navigate('detail');
    } else {
      setEditingListing(null);
      navigate('browse');
    }
    notify(isEdit ? 'Listing updated.' : `Listing published to ${BRAND_NAME}.`, 'success');
  };

  const handleListingDeleted = (listingId: string) => {
    setListings((prev) => prev.filter((item) => item.id !== listingId));
    if (selectedListing?.id === listingId) {
      setSelectedListing(null);
      navigate('browse');
    }
  };

  const handleAvailabilityUpdated = (listingId: string, next: AvailabilityState) => {
    setListings((prev) =>
      prev.map((item) => (item.id === listingId ? { ...item, availability: next } : item)),
    );
    setSelectedListing((curr) =>
      curr && curr.id === listingId ? { ...curr, availability: next } : curr,
    );
  };

  const handleOpenConversation = (conversation: Conversation) => {
    setActiveConversationId(conversation.id);
    navigate('inbox');
  };

  // Global loading state while checking auth
  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-[#E8EBE5] flex flex-col items-center justify-center gap-3 text-[#676F66]">
        <Loader2 className="w-6 h-6 animate-spin text-[#0C0E0C]" />
        <p className="text-sm font-medium">Checking VIT-AP student session...</p>
      </div>
    );
  }

  // Strict Access Gate: Require verified @vitapstudent.ac.in account before browsing
  if (status !== 'ready' || !profile) {
    return <AuthGate />;
  }

  const navItems: { id: AppView; label: string }[] = [
    { id: 'browse', label: 'Catalog' },
    { id: 'inbox', label: 'Inbox' },
    { id: 'my-listings', label: 'My Listings' },
    { id: 'profile', label: 'Profile' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#E8EBE5] text-[#0C0E0C]">
      {/* Airy Modern Top Bar with Pill Navigation */}
      <header className="sticky top-0 z-40 bg-[#E8EBE5]/90 backdrop-blur-md border-b border-[#DCE0D8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Emblem + Wordmark */}
          <button
            type="button"
            onClick={() => navigate('browse')}
            className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer group"
          >
            <img
              src={BRAND_LOGO_IMAGE}
              alt=""
              aria-hidden="true"
              className="w-9 h-9 rounded-xl object-cover shadow-sm"
            />
            <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#0C0E0C]">
              {BRAND_NAME}
            </span>
          </button>

          {/* Zone 2: Floating White Pill Nav */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-1 p-1.5 rounded-full bg-white shadow-[0_4px_18px_rgba(12,14,12,0.05)]"
          >
            {navItems.map((item) => {
              const active =
                view === item.id || (view === 'detail' && item.id === 'browse');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    active
                      ? 'bg-[#0C0E0C] text-white shadow-xs'
                      : 'text-[#676F66] hover:text-[#0C0E0C]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Jet-Black Pill Action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setEditingListing(null);
                navigate('sell');
              }}
              className="px-5 py-2.5 rounded-full bg-[#0C0E0C] text-white text-xs sm:text-sm font-semibold hover:bg-[#23381F] transition-colors whitespace-nowrap shrink-0 shadow-sm cursor-pointer"
            >
              Sell an Item
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              aria-label="Toggle navigation menu"
              className="md:hidden w-10 h-10 rounded-full bg-white text-[#0C0E0C] flex items-center justify-center shadow-xs hover:bg-[#F3F5F0] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-[#DCE0D8] bg-white px-4 py-3 flex flex-col gap-1.5 shadow-lg"
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`w-full text-left px-4 py-2.5 rounded-full text-sm font-semibold cursor-pointer ${
                  view === item.id
                    ? 'bg-[#0C0E0C] text-white'
                    : 'text-[#676F66] hover:bg-[#F3F5F0] hover:text-[#0C0E0C]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        )}
      </header>

      {/* Main Content Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-9">
        {view === 'browse' && (
          <div className="space-y-7">
            {/* Botanical Forest-to-Moss Featured Banner (inspired by center reference screen) */}
            <section className="relative overflow-hidden rounded-[32px] bg-botanical-hero px-6 py-8 sm:px-10 sm:py-10 text-white shadow-[0_18px_48px_rgba(16,28,19,0.2)]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 -right-20 w-80 h-80 rounded-full bg-white/10 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-28 left-1/3 w-96 h-96 rounded-full bg-[#9AB86E]/20 blur-3xl"
              />
              <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div className="space-y-3 max-w-xl">
                  <div className="inline-flex items-center text-xs font-medium text-white/80">
                    <span>
                      Exclusive · {profile.displayName} ({profile.hostelBlock} · Batch{' '}
                      {profile.batchYear})
                    </span>
                  </div>
                  <h1 className="font-display text-3xl sm:text-5xl font-bold leading-[1.08] tracking-tight text-white">
                    Make Space For Something Better
                  </h1>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingListing(null);
                      navigate('sell');
                    }}
                    className="px-6 py-3 rounded-full bg-white text-[#0C0E0C] text-sm font-semibold hover:bg-[#F3F5F0] transition-colors shadow-md cursor-pointer"
                  >
                    Post a Listing
                  </button>
                </div>
              </div>
            </section>

            {/* Catalog Header + Pill Search & Category Filter Row (matching left reference screen) */}
            <section aria-label="Catalog search and filters" className="space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0C0E0C]">
                  Catalog
                </h2>

                {/* Full-Pill Pure White Search Bar with Integrated Filter Sliders */}
                <div className="flex items-center gap-2.5 w-full md:max-w-lg">
                  <div className="relative flex-1 flex items-center bg-white rounded-full shadow-[0_4px_20px_rgba(12,14,12,0.05)] pl-4 pr-2 py-1.5">
                    <Search className="w-4 h-4 text-[#676F66] shrink-0" />
                    <input
                      type="search"
                      value={filters.search}
                      onChange={(e) =>
                        setFilters((prev) => ({ ...prev, search: e.target.value }))
                      }
                      placeholder="Search textbooks, cycles, MH-5, AB-1..."
                      aria-label="Search listings"
                      className="w-full px-3 py-1.5 bg-transparent text-sm text-[#0C0E0C] placeholder:text-[#8E968D] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAdvancedFilters((s) => !s)}
                      aria-label="Toggle advanced filters"
                      className={`relative w-9 h-9 rounded-full flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                        showAdvancedFilters || advancedFilterCount > 0
                          ? 'bg-[#0C0E0C] text-white'
                          : 'bg-[#F3F5F0] text-[#0C0E0C] hover:bg-[#E4E7E0]'
                      }`}
                    >
                      <SlidersHorizontal className="w-4 h-4" />
                      {advancedFilterCount > 0 && (
                        <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#354E2E] text-white text-[10px] font-bold flex items-center justify-center">
                          {advancedFilterCount}
                        </span>
                      )}
                    </button>
                  </div>

                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={() => setFilters(DEFAULT_FILTERS)}
                      aria-label="Reset all filters"
                      className="h-11 px-4 rounded-full bg-white text-xs font-semibold text-[#676F66] hover:text-[#0C0E0C] shadow-[0_4px_16px_rgba(12,14,12,0.04)] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reset
                    </button>
                  )}
                </div>
              </div>

              {/* Horizontal Pill Category Strip (Active Jet-Black Pill, Inactive Crisp White Pill) */}
              <div
                className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
                role="tablist"
                aria-label="Product categories"
              >
                {(['All', ...LISTING_CATEGORIES] as const).map((cat) => {
                  const active = filters.category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setFilters((prev) => ({ ...prev, category: cat }))}
                      className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                        active
                          ? 'bg-[#0C0E0C] text-white shadow-sm'
                          : 'bg-white text-[#1D221D] hover:bg-[#F5F7F2] shadow-[0_2px_10px_rgba(12,14,12,0.04)]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>

              {/* Expandable Sculptural White Filter Panel */}
              {showAdvancedFilters && (
                <div className="bg-white rounded-[26px] p-5 shadow-[0_10px_30px_rgba(12,14,12,0.06)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
                  <div>
                    <label
                      htmlFor="filter-availability"
                      className="block text-[11px] font-semibold text-[#676F66] mb-1.5"
                    >
                      Availability
                    </label>
                    <select
                      id="filter-availability"
                      value={filters.availability}
                      onChange={(e) =>
                        setFilters((prev) => ({
                          ...prev,
                          availability: e.target.value as AvailabilityState | 'All',
                        }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F3F5F0] text-sm text-[#0C0E0C] focus:outline-none focus:ring-2 focus:ring-[#0C0E0C]/20"
                    >
                      <option value="available">Available only</option>
                      <option value="reserved">Reserved</option>
                      <option value="sold">Sold</option>
                      <option value="All">All statuses</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="filter-condition"
                      className="block text-[11px] font-semibold text-[#676F66] mb-1.5"
                    >
                      Condition
                    </label>
                    <select
                      id="filter-condition"
                      value={filters.condition}
                      onChange={(e) =>
                        setFilters((prev) => ({
                          ...prev,
                          condition: e.target.value as ItemCondition | 'All',
                        }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F3F5F0] text-sm text-[#0C0E0C] focus:outline-none focus:ring-2 focus:ring-[#0C0E0C]/20"
                    >
                      <option value="All">Any condition</option>
                      {ITEM_CONDITIONS.map((cond) => (
                        <option key={cond} value={cond}>
                          {cond}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="filter-min-price"
                      className="block text-[11px] font-semibold text-[#676F66] mb-1.5"
                    >
                      Min price (₹)
                    </label>
                    <input
                      id="filter-min-price"
                      type="number"
                      min={0}
                      value={filters.minPrice}
                      onChange={(e) =>
                        setFilters((prev) => ({ ...prev, minPrice: e.target.value }))
                      }
                      placeholder="0"
                      className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F3F5F0] font-mono text-sm tabular-nums text-[#0C0E0C] focus:outline-none focus:ring-2 focus:ring-[#0C0E0C]/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="filter-max-price"
                      className="block text-[11px] font-semibold text-[#676F66] mb-1.5"
                    >
                      Max price (₹)
                    </label>
                    <input
                      id="filter-max-price"
                      type="number"
                      min={0}
                      value={filters.maxPrice}
                      onChange={(e) =>
                        setFilters((prev) => ({ ...prev, maxPrice: e.target.value }))
                      }
                      placeholder="Any"
                      className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F3F5F0] font-mono text-sm tabular-nums text-[#0C0E0C] focus:outline-none focus:ring-2 focus:ring-[#0C0E0C]/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="filter-sort"
                      className="block text-[11px] font-semibold text-[#676F66] mb-1.5"
                    >
                      Sort by
                    </label>
                    <select
                      id="filter-sort"
                      value={filters.sortBy}
                      onChange={(e) =>
                        setFilters((prev) => ({
                          ...prev,
                          sortBy: e.target.value as MarketplaceFilters['sortBy'],
                        }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F3F5F0] text-sm text-[#0C0E0C] focus:outline-none focus:ring-2 focus:ring-[#0C0E0C]/20"
                    >
                      <option value="newest">Newest listed</option>
                      <option value="price-asc">Price: Low to high</option>
                      <option value="price-desc">Price: High to low</option>
                    </select>
                  </div>
                </div>
              )}
            </section>

            {/* Results Summary */}
            <div className="flex items-center justify-between text-xs text-[#676F66] px-1">
              <span className="tabular-nums">
                Showing <strong className="text-[#0C0E0C]">{filteredListings.length}</strong>{' '}
                {filteredListings.length === 1 ? 'listing' : 'listings'}
              </span>
              <button
                type="button"
                onClick={() => void loadListings()}
                className="font-semibold text-[#2B4225] hover:underline cursor-pointer"
              >
                Refresh
              </button>
            </div>

            {/* Loading / Error / Content States */}
            {loadingListings ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="bg-white rounded-[28px] p-3 overflow-hidden animate-pulse shadow-[0_8px_24px_rgba(12,14,12,0.04)]"
                  >
                    <div className="aspect-[4/3] rounded-[22px] bg-[#E8EBE5]" />
                    <div className="p-3 space-y-3">
                      <div className="h-3 w-2/3 bg-[#E8EBE5] rounded-full" />
                      <div className="h-4 w-5/6 bg-[#E8EBE5] rounded-full" />
                      <div className="h-4 w-1/3 bg-[#E8EBE5] rounded-full" />
                    </div>
                  </div>
                ))}
              </div>
            ) : listingsError ? (
              <div className="bg-white rounded-[28px] p-10 text-center space-y-4 shadow-[0_8px_28px_rgba(12,14,12,0.05)]">
                <p className="text-sm font-medium text-[#B42318]">{listingsError}</p>
                <button
                  type="button"
                  onClick={() => void loadListings()}
                  className="px-5 py-2.5 rounded-full bg-[#0C0E0C] text-white text-xs font-semibold hover:bg-[#23381F] cursor-pointer"
                >
                  Try again
                </button>
              </div>
            ) : filteredListings.length === 0 ? (
              <div className="bg-white rounded-[32px] p-12 text-center max-w-xl mx-auto space-y-4 shadow-[0_10px_32px_rgba(12,14,12,0.05)]">
                <div className="w-14 h-14 rounded-full bg-[#F3F5F0] text-[#0C0E0C] flex items-center justify-center mx-auto">
                  <PackagePlus className="w-6 h-6" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="font-display text-2xl font-bold text-[#0C0E0C]">
                    {listings.length === 0
                      ? 'Be the first to list an item'
                      : 'No listings match your filters'}
                  </h2>
                  <p className="text-sm text-[#676F66] leading-relaxed">
                    {listings.length === 0
                      ? 'Post textbooks, calculators, cycles, or hostel essentials for fellow VIT-AP students to discover.'
                      : 'Try clearing a filter, broadening your price range, or switching availability to All statuses.'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                  {listings.length > 0 && hasActiveFilters && (
                    <button
                      type="button"
                      onClick={() => setFilters(DEFAULT_FILTERS)}
                      className="px-5 py-2.5 rounded-full bg-[#F3F5F0] text-sm font-semibold text-[#0C0E0C] hover:bg-[#E4E7E0] cursor-pointer"
                    >
                      Clear filters
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setEditingListing(null);
                      navigate('sell');
                    }}
                    className="px-6 py-2.5 rounded-full bg-[#0C0E0C] text-white text-sm font-semibold hover:bg-[#23381F] cursor-pointer"
                  >
                    Sell an Item
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredListings.map((item) => (
                  <ListingCard key={item.id} listing={item} onClick={handleOpenListing} />
                ))}
              </div>
            )}
          </div>
        )}

        {view === 'detail' && selectedListing && (
          <ListingDetail
            listing={selectedListing}
            onBack={() => navigate('browse')}
            onEdit={(item) => {
              setEditingListing(item);
              navigate('edit');
            }}
            onDeleted={handleListingDeleted}
            onUpdatedAvailability={handleAvailabilityUpdated}
            onOpenConversation={handleOpenConversation}
            onReport={(target) => setReportTarget(target)}
            onNotify={notify}
          />
        )}

        {(view === 'sell' || view === 'edit') && (
          <ListingForm
            existingListing={view === 'edit' ? editingListing : null}
            onCancel={() => {
              setEditingListing(null);
              navigate(selectedListing && view === 'edit' ? 'detail' : 'browse');
            }}
            onSuccess={(id, isEdit) => void handleListingSaved(id, isEdit)}
          />
        )}

        {view === 'inbox' && (
          <InboxView
            initialConversationId={activeConversationId}
            onOpenListingById={(id) => void handleOpenListingById(id)}
            onBrowseMarketplace={() => navigate('browse')}
            onReportUser={(target) => setReportTarget(target)}
            onNotify={notify}
          />
        )}

        {view === 'my-listings' && (
          <MyListingsView
            listings={myListings}
            onCreateNew={() => {
              setEditingListing(null);
              navigate('sell');
            }}
            onViewListing={handleOpenListing}
            onEditListing={(item) => {
              setEditingListing(item);
              navigate('edit');
            }}
            onDeleted={handleListingDeleted}
            onUpdatedAvailability={handleAvailabilityUpdated}
            onNotify={notify}
          />
        )}

        {view === 'profile' && <ProfileView onNotify={notify} />}
      </main>

      {/* Report Listing / User Modal */}
      {reportTarget && (
        <ReportModal
          target={reportTarget}
          onClose={() => setReportTarget(null)}
          onSubmitted={() => {
            setReportTarget(null);
            notify('Report submitted confidentially for review.', 'success');
          }}
        />
      )}

      {/* Non-Intrusive Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 max-w-sm px-5 py-3.5 rounded-full shadow-xl text-sm font-medium flex items-center gap-2.5 ${
            toast.tone === 'error'
              ? 'bg-[#B42318] text-white'
              : 'bg-[#0C0E0C] text-white'
          }`}
        >
          {toast.tone === 'success' && (
            <CheckCircle2 className="w-4 h-4 text-[#93B86C] shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}
    </div>
  );
}
