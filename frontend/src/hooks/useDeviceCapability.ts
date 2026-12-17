import { useEffect, useState } from 'react';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';

export type RenderCapabilityTier = 'high' | 'standard' | 'low';

interface NavigatorWithHints extends Navigator {
  deviceMemory?: number;
  connection?: {
    saveData?: boolean;
  };
}

function detectStaticTier(reducedMotion: boolean): RenderCapabilityTier {
  if (reducedMotion || typeof window === 'undefined') {
    return 'low';
  }

  const nav = navigator as NavigatorWithHints;
  const cores = typeof nav.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : 4;
  const memory = typeof nav.deviceMemory === 'number' ? nav.deviceMemory : 4;
  const saveData = Boolean(nav.connection?.saveData);
  const isCoarsePointer =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  const isNarrowViewport = window.innerWidth < 768;

  if (saveData || cores <= 2 || memory <= 2) {
    return 'low';
  }

  if (isCoarsePointer || isNarrowViewport) {
    return cores >= 6 && memory >= 4 ? 'standard' : 'low';
  }

  if (cores >= 4 && memory >= 4 && window.innerWidth >= 1024) {
    return 'high';
  }

  return 'standard';
}

export interface DeviceCapabilityState {
  tier: RenderCapabilityTier;
  prefersReducedMotion: boolean;
  isPageVisible: boolean;
}

/**
 * Non-invasive capability-adaptive rendering tier detector.
 * Suspends animations when reduced motion is enabled or the tab is backgrounded.
 */
export function useDeviceCapability(): DeviceCapabilityState {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [tier, setTier] = useState<RenderCapabilityTier>(() =>
    detectStaticTier(prefersReducedMotion),
  );
  const [isPageVisible, setIsPageVisible] = useState<boolean>(() =>
    typeof document !== 'undefined' ? !document.hidden : true,
  );

  useEffect(() => {
    setTier(detectStaticTier(prefersReducedMotion));

    const handleResize = () => {
      setTier(detectStaticTier(prefersReducedMotion));
    };

    window.addEventListener('resize', handleResize, { passive: true });
    return () => window.removeEventListener('resize', handleResize);
  }, [prefersReducedMotion]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVisibilityChange = () => {
      setIsPageVisible(!document.hidden);
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  return {
    tier,
    prefersReducedMotion,
    isPageVisible,
  };
}

