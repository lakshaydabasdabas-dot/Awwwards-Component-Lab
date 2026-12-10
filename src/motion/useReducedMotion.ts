import { useEffect, useState } from 'react';

/**
 * Respects the user's `prefers-reduced-motion` media query.
 * Returns `true` when motion should be reduced (accessibility-first).
 * Mounts immediately at frame 0 — no loading wrapper, no setTimeout.
 */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(false);

  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    setReduced(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  return reduced;
}
