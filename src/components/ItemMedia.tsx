import { useState } from 'react';
import {
  Backpack,
  BookOpen,
  Droplets,
  Glasses,
  Headphones,
  KeyRound,
  Laptop,
  Shirt,
} from 'lucide-react';
import type { ItemCategory } from '../types/campus';

interface ItemMediaProps {
  src?: string;
  alt: string;
  category: ItemCategory;
  className?: string;
}

const CATEGORY_ICON_MAP: Record<ItemCategory, typeof Laptop> = {
  'Electronics & Laptops': Laptop,
  'Water Bottles': Droplets,
  'Keys & Campus IDs': KeyRound,
  'Audio & Headphones': Headphones,
  'Bags & Backpacks': Backpack,
  'Apparel & Accessories': Shirt,
  'Books & Notebooks': BookOpen,
  'Eyewear & Watches': Glasses,
};

function isSafeImageSrc(src: string | undefined): src is string {
  if (!src) return false;
  return src.startsWith('https://') || src.startsWith('/src/assets/');
}

export function ItemMedia({
  src,
  alt,
  category,
  className = 'w-full h-44 object-cover rounded-[8px]',
}: ItemMediaProps) {
  const [failed, setFailed] = useState(false);
  const Icon = CATEGORY_ICON_MAP[category] ?? Laptop;

  if (!isSafeImageSrc(src) || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`${className} bg-gradient-to-br from-light-tertiary-container via-light-surface-container-low to-light-secondary-container border border-light-outline-variant/60 flex flex-col items-center justify-center gap-2 text-light-secondary select-none`}
      >
        <div className="w-12 h-12 rounded-xl bg-light-surface-container-lowest/90 border border-light-outline-variant/70 flex items-center justify-center shadow-xs">
          <Icon className="w-6 h-6" aria-hidden="true" />
        </div>
        <span className="font-label text-[12px] font-medium text-light-on-secondary-container px-3 text-center">
          {category}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
