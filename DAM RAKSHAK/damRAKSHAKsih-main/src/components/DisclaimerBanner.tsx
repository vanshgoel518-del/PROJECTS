import React from 'react';
import { AlertTriangle } from 'lucide-react';

interface DisclaimerBannerProps {
  variant?: 'pill' | 'strip' | 'map-watermark';
  className?: string;
}

export const DISCLAIMER_TEXT = 'Illustrative simulation, not for emergency use';

export const DisclaimerBanner: React.FC<DisclaimerBannerProps> = ({
  variant = 'pill',
  className = '',
}) => {
  if (variant === 'map-watermark') {
    return (
      <div
        className={`inline-flex items-center gap-1.5 rounded-full border border-amber-400/80 bg-amber-50/95 px-3 py-1 text-[11px] font-semibold tracking-wide text-amber-900 shadow-md backdrop-blur-sm ${className}`}
      >
        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
        <span>{DISCLAIMER_TEXT}</span>
      </div>
    );
  }

  if (variant === 'strip') {
    return (
      <div
        className={`flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950 ${className}`}
      >
        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
        <span className="leading-snug">
          <strong className="font-semibold text-amber-900">{DISCLAIMER_TEXT}.</strong>{' '}
          All maps, hydrographs, and satellite overlays use deterministic mock data only.
        </span>
      </div>
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-amber-900 whitespace-nowrap ${className}`}
    >
      <AlertTriangle className="h-3 w-3 shrink-0 text-amber-600" />
      <span>{DISCLAIMER_TEXT}</span>
    </span>
  );
};
