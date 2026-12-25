import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  BellRing,
  CheckCircle2,
  ClipboardCheck,
  FilePlus2,
  Flag,
  Loader2,
  MapPin,
  PlusCircle,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { HERO_STUDENT_IMAGE } from '../data/seedData';
import type { LostFoundItem, RouteView } from '../types/campus';
import { ItemCard } from '../components/ItemCard';

interface HomeViewProps {
  items: LostFoundItem[];
  loadingItems: boolean;
  dataError: string | null;
  stats: {
    recoveryRate: string;
    itemsReturned: string;
    activeFound: string;
    activeLost: string;
    totalReports: string;
  };
  onRetryLoad: () => void;
  onNavigate: (view: RouteView) => void;
  onSearchSubmit: (query: string) => void;
  onSelectItem: (itemId: string) => void;
}

const POPULAR_QUERIES = ['MacBook Air', 'Hydro Flask', 'Dorm Keys', 'AirPods Pro'];

export function HomeView({
  items,
  loadingItems,
  dataError,
  stats,
  onRetryLoad,
  onNavigate,
  onSearchSubmit,
  onSelectItem,
}: HomeViewProps) {
  const [heroQuery, setHeroQuery] = useState('');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const featuredRecent = items.slice(0, 3);
  const topHighlightItem =
    items.find((i) => i.itemType === 'found' && i.status === 'active') ?? items[0];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSearchSubmit(heroQuery.trim());
  };

  return (
    <div className="flex-1">
      {/* Hero Section */}
      <section className="bg-light-surface-container-lowest border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-md sm:px-page-margin py-section grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
            <div className="inline-flex items-center gap-gutter-sm px-3.5 py-1.5 rounded-full bg-light-secondary-container text-light-on-secondary-container w-fit border border-light-outline-variant">
              <ShieldCheck className="w-4 h-4 text-light-secondary shrink-0" aria-hidden="true" />
              <span className="font-label text-[12px] font-semibold">
                Official University Lost &amp; Found Network
              </span>
            </div>

            <h1 className="font-display text-[32px] leading-[38px] md:text-[48px] md:leading-[56px] font-bold tracking-[-0.75px] text-light-primary text-balance">
              Lost Something? Let&apos;s Find It Together.
            </h1>

            <p className="font-body text-[16px] leading-[24px] text-light-on-surface-variant max-w-prose">
              Report missing belongings, log found items on campus, and verify ownership safely with your university account. Built to reunite students with laptops, keys, IDs, and everyday essentials.
            </p>

            {/* Smart Hero Search Bar */}
            <div className="flex flex-col gap-gutter-sm max-w-2xl">
              <form
                onSubmit={handleSubmit}
                className="flex flex-col sm:flex-row gap-gutter-sm p-1.5 rounded-[16px] sm:rounded-full bg-light-surface border border-light-outline-variant shadow-sm focus-within:border-light-secondary focus-within:ring-2 focus-within:ring-light-secondary-container"
              >
                <div className="relative flex-1 flex items-center">
                  <Search
                    className="w-5 h-5 text-light-secondary absolute left-4 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={heroQuery}
                    onChange={(e) => setHeroQuery(e.target.value)}
                    placeholder="Search MacBook, Hydro Flask, Science Library..."
                    aria-label="Search lost and found items"
                    className="w-full pl-11 pr-4 py-2.5 bg-transparent border-0 text-[14px] text-light-on-surface placeholder:text-light-outline focus:ring-0 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-[14px] font-semibold hover:bg-light-primary-container transition-colors duration-150 cursor-pointer shrink-0 whitespace-nowrap"
                >
                  Search Items
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-gutter-sm px-1">
                <span className="font-label text-[12px] font-medium text-light-outline">
                  Popular:
                </span>
                {POPULAR_QUERIES.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => onSearchSubmit(tag)}
                    className="px-3 py-1 rounded-full bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-secondary-container hover:text-light-on-secondary-container font-label text-[12px] font-medium transition-colors duration-150 cursor-pointer"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            {/* Primary Action Buttons */}
            <div className="flex flex-wrap items-center gap-gutter-md pt-1">
              <button
                type="button"
                onClick={() => onNavigate('report-lost')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded-full bg-light-primary text-light-on-primary shadow-sm hover:bg-light-primary-container transition-colors duration-150 font-label text-[14px] font-semibold whitespace-nowrap cursor-pointer"
              >
                <Flag className="w-[18px] h-[18px]" aria-hidden="true" />
                <span>Report Lost</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('report-found')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded-full bg-light-secondary text-light-on-secondary shadow-sm hover:bg-light-primary transition-colors duration-150 font-label text-[14px] font-semibold whitespace-nowrap cursor-pointer"
              >
                <PlusCircle className="w-[18px] h-[18px]" aria-hidden="true" />
                <span>Report Found</span>
              </button>
            </div>
          </div>

          {/* Hero Visual Card with live Firestore KPIs */}
          <div className="lg:col-span-5">
            <div className="bg-light-surface-container-low border border-light-outline-variant rounded-[24px] p-gutter-md shadow-md flex flex-col gap-gutter-md">
              <div className="relative">
                {heroImgFailed ? (
                  <div className="w-full h-72 sm:h-80 rounded-[16px] bg-gradient-to-br from-light-primary via-light-primary-container to-light-secondary flex items-center justify-center text-light-on-primary p-6 text-center">
                    <p className="font-headline text-[20px] font-semibold">
                      Connected across every campus desk
                    </p>
                  </div>
                ) : (
                  <img
                    src={HERO_STUDENT_IMAGE}
                    alt="Student checking CampusConnect on campus quad"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-72 sm:h-80 object-cover object-top rounded-[16px]"
                  />
                )}

                {topHighlightItem && (
                  <button
                    type="button"
                    onClick={() => onSelectItem(topHighlightItem.itemId)}
                    className="absolute bottom-3 left-3 right-3 bg-light-surface-container-lowest/95 hover:bg-light-surface-container-lowest border border-light-outline-variant rounded-[12px] p-3 shadow-sm flex items-center justify-between gap-gutter-sm text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-gutter-sm min-w-0">
                      <span className="w-8 h-8 rounded-full bg-success-container text-on-success-container inline-flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-[18px] h-[18px]" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-label text-[12px] font-semibold text-light-primary truncate">
                          {topHighlightItem.itemName}
                        </p>
                        <p className="font-body text-[12px] text-light-on-surface-variant truncate">
                          {topHighlightItem.location} ·{' '}
                          {topHighlightItem.itemType === 'found' ? 'Found' : 'Lost'}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-[12px] font-medium text-light-secondary shrink-0 tabular-nums">
                      {topHighlightItem.caseCode}
                    </span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 gap-gutter-sm">
                <div className="bg-light-surface-container-lowest rounded-[10px] p-3 border border-light-outline-variant">
                  <p className="font-headline text-[20px] font-semibold text-light-primary tabular-nums">
                    {loadingItems ? '—' : stats.activeFound}
                  </p>
                  <p className="font-body text-[12px] text-light-on-surface-variant">
                    Found active
                  </p>
                </div>
                <div className="bg-light-surface-container-lowest rounded-[10px] p-3 border border-light-outline-variant">
                  <p className="font-headline text-[20px] font-semibold text-light-secondary tabular-nums">
                    {loadingItems ? '—' : stats.itemsReturned}
                  </p>
                  <p className="font-body text-[12px] text-light-on-surface-variant">
                    Items returned
                  </p>
                </div>
                <div className="bg-light-surface-container-lowest rounded-[10px] p-3 border border-light-outline-variant">
                  <p className="font-headline text-[20px] font-semibold text-light-primary tabular-nums">
                    {loadingItems ? '—' : stats.activeLost}
                  </p>
                  <p className="font-body text-[12px] text-light-on-surface-variant">
                    Lost reports
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="max-w-7xl mx-auto px-gutter-md sm:px-page-margin py-section scroll-mt-20"
      >
        <div className="flex flex-col gap-gutter-sm max-w-2xl mb-gutter-xl">
          <span className="font-label text-[12px] font-semibold text-light-secondary">
            How It Works
          </span>
          <h2 className="font-headline text-[26px] leading-[32px] md:text-[34px] md:leading-[42px] font-bold tracking-[-0.5px] text-light-primary text-balance">
            From lost to found in three clear steps
          </h2>
          <p className="font-body text-[14px] leading-[22px] text-light-on-surface-variant">
            Every report is stored securely in Cloud Firestore and matched against campus desk submissions in real time.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-[16px] p-gutter-lg shadow-sm flex flex-col gap-gutter-md h-full">
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-full bg-light-secondary-container text-light-on-secondary-container inline-flex items-center justify-center">
                <FilePlus2 className="w-5 h-5" aria-hidden="true" />
              </div>
              <span className="font-label text-[12px] font-medium text-light-outline tabular-nums">
                Step 01
              </span>
            </div>
            <h3 className="font-title text-[18px] font-semibold text-light-primary">
              Submit a Report
            </h3>
            <p className="font-body text-[14px] leading-[22px] text-light-on-surface-variant">
              Log a missing belonging or a found item with the campus building, date, and an optional photo uploaded to Firebase Storage.
            </p>
          </article>

          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-[16px] p-gutter-lg shadow-sm flex flex-col gap-gutter-md h-full">
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-full bg-light-secondary-container text-light-on-secondary-container inline-flex items-center justify-center">
                <Sparkles className="w-5 h-5" aria-hidden="true" />
              </div>
              <span className="font-label text-[12px] font-medium text-light-outline tabular-nums">
                Step 02
              </span>
            </div>
            <h3 className="font-title text-[18px] font-semibold text-light-primary">
              Smart Campus Matching
            </h3>
            <p className="font-body text-[14px] leading-[22px] text-light-on-surface-variant">
              CampusConnect automatically surfaces matching items by category, building, and timestamp and alerts both students.
            </p>
          </article>

          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-[16px] p-gutter-lg shadow-sm flex flex-col gap-gutter-md h-full">
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-full bg-light-secondary-container text-light-on-secondary-container inline-flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              </div>
              <span className="font-label text-[12px] font-medium text-light-outline tabular-nums">
                Step 03
              </span>
            </div>
            <h3 className="font-title text-[18px] font-semibold text-light-primary">
              Verify &amp; Reclaim
            </h3>
            <p className="font-body text-[14px] leading-[22px] text-light-on-surface-variant">
              Submit a private ownership claim request with a distinguishing detail and pick up your item at the Student Union or Library desk.
            </p>
          </article>
        </div>
      </section>

      {/* Recently Reported Items Preview */}
      <section className="bg-light-surface-container-low border-y border-light-outline-variant py-section">
        <div className="max-w-7xl mx-auto px-gutter-md sm:px-page-margin">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md mb-gutter-xl">
            <div className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-semibold text-light-secondary">
                Live Campus Feed
              </span>
              <h2 className="font-headline text-[24px] leading-[32px] font-semibold tracking-[-0.25px] text-light-primary">
                Recent items
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('search')}
              className="inline-flex items-center gap-1.5 font-label text-[14px] font-semibold text-light-secondary hover:text-light-primary transition-colors duration-150 cursor-pointer w-fit"
            >
              <span>Browse all items</span>
              <ArrowRight className="w-[18px] h-[18px]" aria-hidden="true" />
            </button>
          </div>

          {dataError ? (
            <div className="bg-light-surface-container-lowest border border-light-error/30 rounded-[16px] p-8 text-center flex flex-col items-center gap-3">
              <p className="font-body text-[14px] text-light-on-error-container">
                {dataError}
              </p>
              <button
                type="button"
                onClick={onRetryLoad}
                className="px-5 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-[13px] font-semibold cursor-pointer"
              >
                Retry Loading
              </button>
            </div>
          ) : loadingItems ? (
            <div className="flex items-center justify-center gap-2 py-12 text-light-on-surface-variant font-body text-[14px]">
              <Loader2 className="w-5 h-5 animate-spin text-light-secondary" aria-hidden="true" />
              <span>Loading live campus reports from Firestore...</span>
            </div>
          ) : featuredRecent.length === 0 ? (
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-[16px] p-10 text-center flex flex-col items-center gap-3">
              <h3 className="font-title text-[18px] font-semibold text-light-primary">
                No reports posted yet
              </h3>
              <p className="font-body text-[14px] text-light-on-surface-variant max-w-md">
                Sign in with your university account and be the first to log a lost or found item on CampusConnect.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 mt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('report-lost')}
                  className="px-5 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-[13px] font-semibold cursor-pointer"
                >
                  Report Lost Item
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('report-found')}
                  className="px-5 py-2.5 rounded-full bg-light-secondary text-light-on-secondary font-label text-[13px] font-semibold cursor-pointer"
                >
                  Report Found Item
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
              {featuredRecent.map((item) => (
                <ItemCard key={item.itemId} item={item} onSelect={onSelectItem} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Platform Features */}
      <section className="max-w-7xl mx-auto px-gutter-md sm:px-page-margin py-section">
        <div className="flex flex-col gap-gutter-sm max-w-2xl mb-gutter-xl">
          <span className="font-label text-[12px] font-semibold text-light-secondary">
            Platform Features
          </span>
          <h2 className="font-headline text-[26px] leading-[32px] md:text-[34px] md:leading-[42px] font-bold tracking-[-0.5px] text-light-primary text-balance">
            Designed for campus trust and speed
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-[16px] p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
            <span className="w-10 h-10 rounded-[10px] bg-light-tertiary-container text-light-secondary inline-flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </span>
            <h3 className="font-title text-[16px] font-semibold text-light-primary">
              Verified Access
            </h3>
            <p className="font-body text-[14px] leading-[22px] text-light-on-surface-variant">
              Only verified signed-in accounts can publish reports, upload images, or submit ownership claims.
            </p>
          </div>

          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-[16px] p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
            <span className="w-10 h-10 rounded-[10px] bg-light-tertiary-container text-light-secondary inline-flex items-center justify-center">
              <MapPin className="w-5 h-5" aria-hidden="true" />
            </span>
            <h3 className="font-title text-[16px] font-semibold text-light-primary">
              Building-Level Filters
            </h3>
            <p className="font-body text-[14px] leading-[22px] text-light-on-surface-variant">
              Pinpoint reports across libraries, dorms, dining halls, and lecture buildings.
            </p>
          </div>

          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-[16px] p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
            <span className="w-10 h-10 rounded-[10px] bg-light-tertiary-container text-light-secondary inline-flex items-center justify-center">
              <BellRing className="w-5 h-5" aria-hidden="true" />
            </span>
            <h3 className="font-title text-[16px] font-semibold text-light-primary">
              Instant Match Alerts
            </h3>
            <p className="font-body text-[14px] leading-[22px] text-light-on-surface-variant">
              Surface matching found items near your last seen spot directly in your Student Portal.
            </p>
          </div>

          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-[16px] p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
            <span className="w-10 h-10 rounded-[10px] bg-light-tertiary-container text-light-secondary inline-flex items-center justify-center">
              <ClipboardCheck className="w-5 h-5" aria-hidden="true" />
            </span>
            <h3 className="font-title text-[16px] font-semibold text-light-primary">
              Claim Verification
            </h3>
            <p className="font-body text-[14px] leading-[22px] text-light-on-surface-variant">
              Private proof messages and emails are restricted strictly to the owner and requester.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
