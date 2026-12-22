import React, { useState, useEffect } from 'react';
import { Logo } from './Logo';

interface FloodGuardBrandRevealProps {
  className?: string;
  forceAnimate?: boolean;
}

let sessionHasAnimated = false;

export const FloodGuardBrandReveal: React.FC<FloodGuardBrandRevealProps> = ({
  className = '',
  forceAnimate = false,
}) => {
  const prefersReduced =
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false;

  const shouldAnimate = forceAnimate || (!sessionHasAnimated && !prefersReduced);
  const [isSettled, setIsSettled] = useState<boolean>(!shouldAnimate);

  useEffect(() => {
    if (!shouldAnimate) {
      setIsSettled(true);
      return;
    }

    sessionHasAnimated = true;
    const settleTimer = window.setTimeout(() => {
      setIsSettled(true);
    }, 480);

    return () => {
      window.clearTimeout(settleTimer);
    };
  }, [shouldAnimate]);

  return (
    <div className={`flex items-center gap-2 sm:gap-2.5 select-none min-w-0 ${className}`}>
      <div
        className={`relative flex items-center justify-center flex-shrink-0 ${
          shouldAnimate && !isSettled ? 'fg-brand-logo' : ''
        }`}
      >
        <Logo
          size={30}
          className="flex-shrink-0 sm:w-8 sm:h-8 transition-transform duration-200 group-hover:scale-105"
        />
      </div>

      <div className="flex flex-col min-w-0 text-left">
        <div className="relative inline-flex items-center">
          <span
            className={`fg-nav-logo-target font-heading font-extrabold text-base sm:text-lg tracking-[-0.04em] text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors leading-none ${
              shouldAnimate && !isSettled ? 'fg-brand-wordmark' : ''
            }`}
          >
            FloodGuard
            <span className="fg-beacon-dot inline-block text-[var(--accent)]">.</span>
          </span>

          {shouldAnimate && !isSettled && (
            <span
              aria-hidden="true"
              className="sr-only"
            >
              FloodGuard
            </span>
          )}
        </div>

        <span
          className={`mt-0.5 text-[11px] font-medium text-[var(--text-muted)] truncate max-w-[165px] min-[380px]:max-w-[215px] sm:max-w-none leading-none ${
            shouldAnimate && !isSettled ? 'fg-brand-subtitle' : ''
          }`}
        >
          Assam Flood Intelligence
        </span>
      </div>
    </div>
  );
};
