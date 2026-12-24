import { useState } from 'react';
import { cn } from '@/lib/utils';

const LOGO_URL = 'https://www.legendaryone.in/logo.png';

interface BrandLogoProps {
  compact?: boolean;
  className?: string;
  invertText?: boolean;
}

export function BrandLogo({ compact = false, className, invertText = false }: BrandLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className={cn('flex items-center gap-2.5 min-w-0', className)}>
      {!imgFailed ? (
        <img
          src={LOGO_URL}
          alt="Legendary One"
          onError={() => setImgFailed(true)}
          className="h-8 w-8 rounded-lg object-contain bg-white/95 p-0.5 shadow-sm shrink-0"
        />
      ) : (
        <div className="h-8 w-8 rounded-lg bg-coral-500 text-white font-display font-bold text-sm flex items-center justify-center shrink-0 shadow-sm">
          LO
        </div>
      )}
      {!compact && (
        <div className="min-w-0 leading-tight">
          <div
            className={cn(
              'font-display font-bold text-[15px] tracking-tight truncate',
              invertText ? 'text-cream-50' : 'text-burgundy-900 dark:text-cream-50'
            )}
          >
            LEO GiftStudio
          </div>
          <div
            className={cn(
              'text-[9.5px] font-medium tracking-normal uppercase whitespace-nowrap',
              invertText ? 'text-cream-200/80' : 'text-burgundy-600/75 dark:text-cream-300/70'
            )}
          >
            Powered by Legendary One
          </div>
        </div>
      )}
    </div>
  );
}
