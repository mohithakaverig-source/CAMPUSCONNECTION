import { MapPin } from 'lucide-react';
import { formatRelativeTime } from '../data/seedData';
import type { ItemStatus, ItemType, LostFoundItem } from '../types/campus';
import { ItemMedia } from './ItemMedia';

interface ItemCardProps {
  item: LostFoundItem;
  onSelect: (itemId: string) => void;
  layout?: 'grid' | 'list';
}

export const ITEM_TYPE_STYLE_MAP: Record<
  ItemType,
  { label: string; badgeClass: string }
> = {
  found: {
    label: 'Found',
    badgeClass: 'bg-success-container text-on-success-container',
  },
  lost: {
    label: 'Lost',
    badgeClass: 'bg-light-error-container text-light-on-error-container',
  },
};

export const STATUS_STYLE_MAP: Record<
  ItemStatus,
  { label: string; badgeClass: string }
> = {
  active: {
    label: 'Active',
    badgeClass: 'bg-light-tertiary-container text-light-on-tertiary-container',
  },
  claimed: {
    label: 'Claimed',
    badgeClass: 'bg-warning-container text-on-warning-container',
  },
  returned: {
    label: 'Returned',
    badgeClass: 'bg-light-secondary-container text-light-on-secondary-container',
  },
};

export function ItemCard({ item, onSelect, layout = 'grid' }: ItemCardProps) {
  const typeInfo = ITEM_TYPE_STYLE_MAP[item.itemType];
  const statusInfo = STATUS_STYLE_MAP[item.status];
  const badgeInfo = item.status === 'active' ? typeInfo : statusInfo;

  if (layout === 'list') {
    return (
      <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-[16px] p-gutter-md shadow-sm hover:shadow-md transition-shadow duration-150 flex flex-col sm:flex-row gap-gutter-md items-stretch">
        <div className="relative sm:w-56 shrink-0">
          <ItemMedia
            src={item.imageUrl || undefined}
            alt={item.itemName}
            category={item.category}
            className="w-full h-40 sm:h-full sm:min-h-[148px] object-cover rounded-[12px]"
          />
          <span
            className={`absolute top-2.5 left-2.5 px-3 py-1 rounded-full font-label text-[12px] font-semibold shadow-sm ${badgeInfo.badgeClass}`}
          >
            {badgeInfo.label}
          </span>
        </div>

        <div className="flex-1 flex flex-col justify-between gap-gutter-sm min-w-0">
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-[12px] font-semibold text-light-secondary">
                {item.category}
              </span>
              <span className="font-mono text-[12px] text-light-outline tabular-nums shrink-0">
                {item.caseCode}
              </span>
            </div>
            <h3 className="font-title text-[17px] font-semibold text-light-on-surface truncate">
              {item.itemName}
            </h3>
            <p className="font-body text-[12px] text-light-on-surface-variant flex items-center gap-1">
              <MapPin
                className="w-3.5 h-3.5 text-light-outline shrink-0"
                aria-hidden="true"
              />
              <span>{item.location}</span>
            </p>
            <p className="font-body text-[14px] text-light-on-surface-variant mt-1 line-clamp-2">
              {item.summary}
            </p>
          </div>

          <div className="pt-gutter-sm border-t border-light-surface-container flex items-center justify-between gap-gutter-sm">
            <span className="font-label text-[12px] font-medium text-light-outline tabular-nums">
              {typeInfo.label} · {formatRelativeTime(item.createdAt)}
            </span>
            <button
              type="button"
              onClick={() => onSelect(item.itemId)}
              className="px-4 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-[12px] font-semibold hover:bg-light-primary-container transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              View Details
            </button>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-[16px] p-gutter-md shadow-sm hover:shadow-md transition-shadow duration-150 flex flex-col justify-between gap-gutter-md h-full">
      <div className="flex flex-col gap-gutter-sm">
        <div className="relative">
          <ItemMedia
            src={item.imageUrl || undefined}
            alt={item.itemName}
            category={item.category}
            className="w-full h-44 object-cover rounded-[12px]"
          />
          <span
            className={`absolute top-2.5 left-2.5 px-3 py-1 rounded-full font-label text-[12px] font-semibold shadow-sm ${badgeInfo.badgeClass}`}
          >
            {badgeInfo.label}
          </span>
        </div>

        <header className="flex flex-col gap-1">
          <span className="font-label text-[12px] font-semibold text-light-secondary">
            {item.category}
          </span>
          <h3 className="font-title text-[16px] font-semibold text-light-on-surface leading-snug">
            {item.itemName}
          </h3>
          <p className="font-body text-[12px] text-light-on-surface-variant flex items-center gap-1">
            <MapPin
              className="w-3.5 h-3.5 text-light-outline shrink-0"
              aria-hidden="true"
            />
            <span>{item.location}</span>
          </p>
        </header>

        <p className="font-body text-[14px] text-light-on-surface-variant leading-relaxed">
          {item.summary}
        </p>
      </div>

      <footer className="pt-gutter-sm border-t border-light-surface-container flex items-center justify-between gap-gutter-sm">
        <span className="font-label text-[12px] font-medium text-light-outline tabular-nums">
          {item.caseCode} · {formatRelativeTime(item.createdAt)}
        </span>
        <button
          type="button"
          onClick={() => onSelect(item.itemId)}
          className="px-4 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-[12px] font-semibold hover:bg-light-primary-container transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
        >
          View Details
        </button>
      </footer>
    </article>
  );
}
