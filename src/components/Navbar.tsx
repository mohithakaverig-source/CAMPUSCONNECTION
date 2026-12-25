import { useState } from 'react';
import { Compass, Menu, X } from 'lucide-react';
import type { RouteView, StudentUser } from '../types/campus';

interface NavbarProps {
  currentView: RouteView;
  currentUser: StudentUser | null;
  onNavigate: (view: RouteView, options?: { scrollTo?: string }) => void;
}

const NAV_ITEMS: { label: string; view: RouteView; scrollTo?: string }[] = [
  { label: 'Home', view: 'home' },
  { label: 'Search Items', view: 'search' },
  { label: 'Report Lost', view: 'report-lost' },
  { label: 'Report Found', view: 'report-found' },
  { label: 'How It Works', view: 'home', scrollTo: 'how-it-works' },
];

export function Navbar({ currentView, currentUser, onNavigate }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = (view: RouteView, scrollTo?: string) => {
    setMobileOpen(false);
    onNavigate(view, scrollTo ? { scrollTo } : undefined);
  };

  return (
    <header className="bg-light-surface-container-lowest border-b border-light-outline-variant sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-gutter-md sm:px-page-margin h-16 flex items-center justify-between gap-gutter-md">
        <button
          type="button"
          onClick={() => handleLinkClick('home')}
          className="flex items-center gap-gutter-sm shrink-0 text-left cursor-pointer group"
        >
          <span className="w-9 h-9 rounded-[10px] bg-light-primary text-light-on-primary inline-flex items-center justify-center shadow-sm transition-colors duration-150 group-hover:bg-light-primary-container">
            <Compass className="w-5 h-5" aria-hidden="true" />
          </span>
          <div className="flex flex-col leading-none">
            <span className="font-headline text-[16px] font-semibold text-light-primary tracking-tight whitespace-nowrap">
              CampusConnect
            </span>
            <span className="font-body text-[12px] text-light-on-surface-variant whitespace-nowrap mt-0.5">
              Smart Lost &amp; Found
            </span>
          </div>
        </button>

        <nav
          aria-label="Primary"
          className="hidden lg:flex items-center gap-1 p-1 rounded-full bg-light-surface-container-low border border-light-outline-variant"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = !item.scrollTo && currentView === item.view;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleLinkClick(item.view, item.scrollTo)}
                className={`px-4 py-1.5 rounded-full font-label text-[12px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
                  isActive
                    ? 'bg-light-surface-container-lowest text-light-primary shadow-sm'
                    : 'text-light-on-surface-variant hover:text-light-primary'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-gutter-sm shrink-0">
          <button
            type="button"
            onClick={() => handleLinkClick('auth')}
            className="px-4 py-2 rounded-full border border-light-outline-variant bg-light-surface-container-lowest text-light-primary font-label text-[12px] font-semibold hover:bg-light-surface-container-low transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {currentUser ? currentUser.name.split(' ')[0] : 'Sign In'}
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('dashboard')}
            className="px-4 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-[12px] font-semibold shadow-sm hover:bg-light-primary-container transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Student Portal
          </button>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
          className="lg:hidden w-10 h-10 rounded-full border border-light-outline-variant inline-flex items-center justify-center text-light-primary cursor-pointer"
        >
          {mobileOpen ? (
            <X className="w-5 h-5" aria-hidden="true" />
          ) : (
            <Menu className="w-5 h-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-md flex flex-col gap-gutter-sm">
          {NAV_ITEMS.map((item) => {
            const isActive = !item.scrollTo && currentView === item.view;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleLinkClick(item.view, item.scrollTo)}
                className={`px-3 py-2.5 rounded-lg text-left font-label text-[13px] font-semibold cursor-pointer ${
                  isActive
                    ? 'bg-light-secondary-container text-light-on-secondary-container'
                    : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => handleLinkClick('dashboard')}
            className={`px-3 py-2.5 rounded-lg text-left font-label text-[13px] font-semibold cursor-pointer ${
              currentView === 'dashboard'
                ? 'bg-light-secondary-container text-light-on-secondary-container'
                : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
            }`}
          >
            Student Dashboard
          </button>
          <div className="grid grid-cols-2 gap-gutter-sm pt-2 border-t border-light-surface-container">
            <button
              type="button"
              onClick={() => handleLinkClick('auth')}
              className="px-4 py-2.5 rounded-full border border-light-outline-variant text-light-primary text-center font-label text-[12px] font-semibold cursor-pointer"
            >
              {currentUser ? currentUser.name.split(' ')[0] : 'Sign In'}
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('dashboard')}
              className="px-4 py-2.5 rounded-full bg-light-primary text-light-on-primary text-center font-label text-[12px] font-semibold cursor-pointer"
            >
              Portal
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
