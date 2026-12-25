import { Compass } from 'lucide-react';
import type { RouteView } from '../types/campus';

interface FooterProps {
  onNavigate: (view: RouteView) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="bg-light-primary text-light-on-primary">
      <div className="max-w-7xl mx-auto px-gutter-md sm:px-page-margin py-section grid grid-cols-1 md:grid-cols-4 gap-gutter-xl">
        <div className="md:col-span-2 flex flex-col gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <span className="w-8 h-8 rounded-[8px] bg-light-secondary text-light-on-secondary inline-flex items-center justify-center shrink-0">
              <Compass className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="font-headline text-[18px] font-semibold">CampusConnect</span>
          </div>
          <p className="font-body text-[14px] leading-relaxed text-light-on-primary-container max-w-md">
            Smart Lost &amp; Found Portal connecting students, campus desks, and security to return missing belongings faster.
          </p>
        </div>

        <div className="flex flex-col gap-gutter-sm">
          <h3 className="font-label text-[14px] font-semibold">Quick Links</h3>
          <button
            type="button"
            onClick={() => onNavigate('search')}
            className="text-left font-body text-[14px] text-light-on-primary-container hover:text-light-on-primary transition-colors cursor-pointer w-fit"
          >
            Search Items
          </button>
          <button
            type="button"
            onClick={() => onNavigate('report-lost')}
            className="text-left font-body text-[14px] text-light-on-primary-container hover:text-light-on-primary transition-colors cursor-pointer w-fit"
          >
            Report Lost
          </button>
          <button
            type="button"
            onClick={() => onNavigate('report-found')}
            className="text-left font-body text-[14px] text-light-on-primary-container hover:text-light-on-primary transition-colors cursor-pointer w-fit"
          >
            Report Found
          </button>
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="text-left font-body text-[14px] text-light-on-primary-container hover:text-light-on-primary transition-colors cursor-pointer w-fit"
          >
            Student Dashboard
          </button>
        </div>

        <div className="flex flex-col gap-gutter-sm">
          <h3 className="font-label text-[14px] font-semibold">Drop-off Desks</h3>
          <p className="font-body text-[14px] text-light-on-primary-container">
            Student Union · Main Lobby
          </p>
          <p className="font-body text-[14px] text-light-on-primary-container">
            Science Library · 1st Floor
          </p>
          <p className="font-body text-[14px] text-light-on-primary-container">
            Campus Safety · North Gate
          </p>
        </div>
      </div>

      <div className="border-t border-light-primary-container">
        <div className="max-w-7xl mx-auto px-gutter-md sm:px-page-margin py-gutter-md flex flex-col sm:flex-row items-center justify-between gap-gutter-sm">
          <p className="font-body text-[12px] text-light-on-primary-container">
            © 2026 CampusConnect University Portal. All rights reserved.
          </p>
          <p className="font-body text-[12px] text-light-on-primary-container">
            Need urgent help? Call Campus Safety (ext. 4400)
          </p>
        </div>
      </div>
    </footer>
  );
}
