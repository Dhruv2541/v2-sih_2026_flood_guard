import { useEffect, useRef, useState } from 'react';

/** Progressive enhancement only: content is visible until IntersectionObserver is confirmed. */
export function useProgressiveReveal<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [state, setState] = useState<'visible' | 'hidden' | 'revealed'>('visible');

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let observerReady = false;
    let failsafe = 0;
    const reveal = () => setState('revealed');
    const observer = new IntersectionObserver(([entry]) => {
      observerReady = true;
      if (entry.isIntersecting) reveal();
      else setState('hidden');
    }, { threshold: 0.08 });

    observer.observe(node);
    failsafe = window.setTimeout(() => { if (observerReady) reveal(); }, 2000);
    return () => { observer.disconnect(); window.clearTimeout(failsafe); };
  }, []);

  return { ref, revealClassName: `fg-reveal fg-reveal--${state}` };
}
