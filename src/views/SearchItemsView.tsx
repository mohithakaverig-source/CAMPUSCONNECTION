import { useMemo, useState } from 'react';
import {
  LayoutGrid,
  List,
  Loader2,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { CAMPUS_BUILDINGS, ITEM_CATEGORIES } from '../data/seedData';
import type {
  CampusBuilding,
  ItemCategory,
  ItemStatus,
  ItemType,
  LostFoundItem,
  RouteView,
} from '../types/campus';
import { ItemCard } from '../components/ItemCard';

interface SearchItemsViewProps {
  items: LostFoundItem[];
  loadingItems: boolean;
  dataError: string | null;
  initialQuery: string;
  onRetryLoad: () => void;
  onSelectItem: (itemId: string) => void;
  onNavigate: (view: RouteView) => void;
}

type TypeFilter = 'all' | ItemType;
type StatusFilter = 'all' | ItemStatus;
type SortOption = 'newest' | 'oldest' | 'name';

export function SearchItemsView({
  items,
  loadingItems,
  dataError,
  initialQuery,
  onRetryLoad,
  onSelectItem,
  onNavigate,
}: SearchItemsViewProps) {
  const [query, setQuery] = useState(initialQuery);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ItemCategory>('all');
  const [buildingFilter, setBuildingFilter] = useState<'all' | CampusBuilding>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [layout, setLayout] = useState<'grid' | 'list'>('grid');

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = items.filter((item) => {
      if (typeFilter !== 'all' && item.itemType !== typeFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (buildingFilter !== 'all' && item.building !== buildingFilter) return false;
      if (!q) return true;
      const haystack = `${item.itemName} ${item.summary} ${item.description} ${item.location} ${item.category} ${item.caseCode} ${item.brandOrColor ?? ''}`.toLowerCase();
      return haystack.includes(q);
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'name') return a.itemName.localeCompare(b.itemName);
      const diff =
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      return sortBy === 'newest' ? diff : -diff;
    });
  }, [items, query, typeFilter, statusFilter, categoryFilter, buildingFilter, sortBy]);

  const hasActiveFilters =
    query.trim() !== '' ||
    typeFilter !== 'all' ||
    statusFilter !== 'all' ||
    categoryFilter !== 'all' ||
    buildingFilter !== 'all';

  const resetFilters = () => {
    setQuery('');
    setTypeFilter('all');
    setStatusFilter('all');
    setCategoryFilter('all');
    setBuildingFilter('all');
    setSortBy('newest');
  };

  return (
    <section className="max-w-7xl mx-auto px-gutter-md sm:px-page-margin py-section">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md mb-gutter-xl">
        <div className="flex flex-col gap-1">
          <span className="font-label text-[12px] font-semibold text-light-secondary">
            Campus Directory
          </span>
          <h1 className="font-headline text-[28px] md:text-[34px] font-bold tracking-[-0.5px] text-light-primary">
            Search Lost &amp; Found Items
          </h1>
          <p className="font-body text-[14px] text-light-on-surface-variant">
            Browse verified Firestore listings filtered by item type, category, status, and campus building.
          </p>
        </div>

        <div className="flex items-center gap-gutter-sm shrink-0">
          <button
            type="button"
            onClick={onRetryLoad}
            disabled={loadingItems}
            aria-label="Refresh listings"
            className="p-2.5 rounded-full border border-light-outline-variant bg-light-surface-container-lowest text-light-primary hover:bg-light-surface-container-low disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw
              className={`w-4 h-4 ${loadingItems ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('report-lost')}
            className="px-4 py-2 rounded-full border border-light-outline-variant bg-light-surface-container-lowest text-light-primary font-label text-[13px] font-semibold hover:bg-light-surface-container-low transition-colors whitespace-nowrap cursor-pointer"
          >
            Report Lost
          </button>
          <button
            type="button"
            onClick={() => onNavigate('report-found')}
            className="px-4 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-[13px] font-semibold hover:bg-light-primary-container transition-colors whitespace-nowrap cursor-pointer"
          >
            Report Found
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-[16px] p-gutter-md shadow-sm flex flex-col gap-gutter-md mb-gutter-lg">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-sm items-center">
          <div className="lg:col-span-3 relative flex items-center">
            <Search
              className="w-4 h-4 text-light-secondary absolute left-3.5 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search item name, location, keyword..."
              aria-label="Filter items by keyword"
              className="w-full pl-10 pr-4 py-2.5 rounded-[10px] border border-light-outline-variant bg-light-surface text-[14px] text-light-on-surface placeholder:text-light-outline focus:border-light-secondary focus:outline-none"
            />
          </div>

          <div className="lg:col-span-3">
            <select
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as 'all' | ItemCategory)
              }
              aria-label="Filter by category"
              className="w-full px-3 py-2.5 rounded-[10px] border border-light-outline-variant bg-light-surface text-[14px] text-light-on-surface focus:border-light-secondary focus:outline-none"
            >
              <option value="all">All Categories</option>
              {ITEM_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={buildingFilter}
              onChange={(e) =>
                setBuildingFilter(e.target.value as 'all' | CampusBuilding)
              }
              aria-label="Filter by building"
              className="w-full px-3 py-2.5 rounded-[10px] border border-light-outline-variant bg-light-surface text-[14px] text-light-on-surface focus:border-light-secondary focus:outline-none"
            >
              <option value="all">All Buildings</option>
              {CAMPUS_BUILDINGS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              aria-label="Filter by status"
              className="w-full px-3 py-2.5 rounded-[10px] border border-light-outline-variant bg-light-surface text-[14px] text-light-on-surface focus:border-light-secondary focus:outline-none"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="claimed">Claimed</option>
              <option value="returned">Returned</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort results"
              className="w-full px-3 py-2.5 rounded-[10px] border border-light-outline-variant bg-light-surface text-[14px] text-light-on-surface focus:border-light-secondary focus:outline-none"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="name">Name A–Z</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-2 border-t border-light-surface-container">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-full bg-light-surface-container-low border border-light-outline-variant">
            {(
              [
                { value: 'all', label: 'All Types' },
                { value: 'lost', label: 'Lost' },
                { value: 'found', label: 'Found' },
              ] as { value: TypeFilter; label: string }[]
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setTypeFilter(opt.value)}
                className={`px-3.5 py-1.5 rounded-full font-label text-[12px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  typeFilter === opt.value
                    ? 'bg-light-primary text-light-on-primary shadow-xs'
                    : 'text-light-on-surface-variant hover:text-light-primary'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <span className="font-body text-[13px] text-light-on-surface-variant tabular-nums">
              {filteredItems.length} {filteredItems.length === 1 ? 'item' : 'items'}
            </span>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 font-label text-[12px] font-semibold text-light-secondary hover:text-light-primary transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reset
              </button>
            )}

            <div className="hidden sm:flex items-center gap-1 p-1 rounded-lg bg-light-surface-container-low border border-light-outline-variant">
              <button
                type="button"
                onClick={() => setLayout('grid')}
                aria-label="Grid view"
                aria-pressed={layout === 'grid'}
                className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                  layout === 'grid'
                    ? 'bg-light-surface-container-lowest text-light-primary shadow-xs'
                    : 'text-light-outline hover:text-light-primary'
                }`}
              >
                <LayoutGrid className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setLayout('list')}
                aria-label="List view"
                aria-pressed={layout === 'list'}
                className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                  layout === 'list'
                    ? 'bg-light-surface-container-lowest text-light-primary shadow-xs'
                    : 'text-light-outline hover:text-light-primary'
                }`}
              >
                <List className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Results */}
      {dataError ? (
        <div className="bg-light-surface-container-lowest border border-light-error/30 rounded-[16px] p-10 text-center flex flex-col items-center gap-3">
          <p className="font-body text-[14px] text-light-on-error-container">
            {dataError}
          </p>
          <button
            type="button"
            onClick={onRetryLoad}
            className="px-5 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-[13px] font-semibold cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : loadingItems ? (
        <div className="flex items-center justify-center gap-2 py-16 text-light-on-surface-variant font-body text-[14px]">
          <Loader2 className="w-5 h-5 animate-spin text-light-secondary" aria-hidden="true" />
          <span>Loading items from Cloud Firestore...</span>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-[16px] p-12 text-center flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-light-secondary-container text-light-secondary inline-flex items-center justify-center">
            <SlidersHorizontal className="w-5 h-5" aria-hidden="true" />
          </div>
          <h2 className="font-title text-[18px] font-semibold text-light-primary">
            {items.length === 0 ? 'No reports posted yet' : 'No matching items found'}
          </h2>
          <p className="font-body text-[14px] text-light-on-surface-variant max-w-md">
            {items.length === 0
              ? 'Publish the first lost or found report to start populating the live campus directory.'
              : 'Try clearing a filter or broadening your search terms. You can also submit a lost report to get alerted if a match is turned in.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 mt-2">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-5 py-2.5 rounded-full border border-light-outline-variant text-light-primary font-label text-[13px] font-semibold hover:bg-light-surface-container-low cursor-pointer"
              >
                Clear Filters
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('report-lost')}
              className="px-5 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-[13px] font-semibold hover:bg-light-primary-container cursor-pointer"
            >
              Report Lost Item
            </button>
          </div>
        </div>
      ) : layout === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
          {filteredItems.map((item) => (
            <ItemCard key={item.itemId} item={item} onSelect={onSelectItem} layout="grid" />
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-gutter-md">
          {filteredItems.map((item) => (
            <ItemCard key={item.itemId} item={item} onSelect={onSelectItem} layout="list" />
          ))}
        </div>
      )}
    </section>
  );
}
