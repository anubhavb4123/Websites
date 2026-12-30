import { useState } from 'react';
import { Cross } from 'lucide-react';
import { sanitizeImageSrc } from '../../lib/storeHelpers';

interface BrandMarkProps {
  logoUrl: string;
  storeName: string;
  size?: 'sm' | 'md' | 'lg';
}

export function BrandMark({ logoUrl, storeName, size = 'md' }: BrandMarkProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const safeSrc = sanitizeImageSrc(logoUrl);
  const dimensions =
    size === 'sm' ? 'h-9 w-9 rounded-lg' : size === 'lg' ? 'h-14 w-14 rounded-2xl' : 'h-10 w-10 rounded-xl';
  const iconSize = size === 'sm' ? 'h-5 w-5' : size === 'lg' ? 'h-8 w-8' : 'h-6 w-6';

  if (safeSrc && !imgFailed) {
    return (
      <img
        src={safeSrc}
        alt={`${storeName} logo`}
        onError={() => setImgFailed(true)}
        className={`${dimensions} shrink-0 border border-slate-200 bg-white object-contain p-0.5`}
      />
    );
  }

  return (
    <div
      className={`${dimensions} bg-brand flex shrink-0 items-center justify-center shadow-xs`}
      aria-hidden="true"
    >
      <Cross className={`${iconSize} fill-current stroke-[1.5]`} />
    </div>
  );
}
