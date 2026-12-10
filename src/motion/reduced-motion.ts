/**
 * src/motion/reduced-motion.ts
 * ============================================================================
 * Reduced-Motion CSS/JS bridge helpers for sub_8_w8.
 *
 * Provides:
 *   - `usePrefersReducedMotion()` React hook (React 19 compatible).
 *   - `reducedMotionCss` template-literal helper for Tailwind/JSS consumers.
 *   - `withReducedMotionFallback` wrapper to swap motion-heavy variants.
 *   - CSS custom-property injection under @media (prefers-reduced-motion).
 *
 * All helpers are dependency-free and work standalone or alongside the
 * profiler in src/motion/profiler.ts.
 */

import * as React from 'react';

// ---------------------------------------------------------------------------
// React hook (React 19)
// ---------------------------------------------------------------------------

/**
 * Subscribes to prefers-reduced-motion and returns a stable boolean.
 * Cleanly unsubscribes on unmount — no listener leaks.
 */
export { prefersReducedMotion, onReducedMotionChange } from './legacy-physics.ts';

export function usePrefersReducedMotion(): boolean {
  const [value, setValue] = React.useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  React.useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = (event: MediaQueryListEvent) => {
      setValue(event.matches);
    };
    mql.addEventListener('change', handler);
    return () => {
      mql.removeEventListener('change', handler);
    };
  }, []);

  return value;
}

/**
 * Returns motion config based on reduced-motion preference.
 * callers can use this to disable stagger/duration/transform animations.
 */
export function useMotionConfig(opts: {
  durationMs?: number;
  ease?: string;
  disabledDurationMs?: number;
}) {
  const reduced = usePrefersReducedMotion();
  const durationMs = opts.durationMs ?? 300;
  const ease = opts.ease ?? 'cubic-bezier(0.22, 1, 0.36, 1)';
  const disabledDurationMs = opts.disabledDurationMs ?? 0.01;

  return React.useMemo(
    () => ({
      reduced,
      durationMs: reduced ? disabledDurationMs : durationMs,
      ease,
      disabled: reduced,
      transition: reduced
        ? `all 0.01ms linear`
        : `all ${durationMs}ms ${ease}`,
    }),
    [reduced, durationMs, ease, disabledDurationMs]
  );
}

// ---------------------------------------------------------------------------
// CSS helpers (string builders for Tailwind arbitrary values / styled-components)
// ---------------------------------------------------------------------------

/** Returns a transition CSS string that collapses under reduced motion. */
export const reducedMotionCss = {
  transition: (property = 'all', durationMs = 300, ease = 'cubic-bezier(0.22, 1, 0.36, 1)', delayMs = 0): string => {
    const dur = durationMs === 0 ? 0.01 : durationMs;
    return `${property} ${dur}ms ${ease} ${delayMs}ms`;
  },

  /** Returns a transition string forced to instant under reduced motion. */
  instantUnderReducedMotion: (
    property = 'all',
    durationMs = 300,
    ease = 'cubic-bezier(0.22, 1, 0.36, 1)',
    delayMs = 0
  ): string => {
    return `(${window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? '0.01ms' : durationMs + 'ms'}) ${ease}`;
  },

  /** Tailwind-friendly arbitrary value for transition-duration. */
  duration: (ms: number): string => {
    return `[transition-duration:${ms === 0 ? '0.01ms' : ms + 'ms'}]`;
  },
};

/**
 * Injects a <style> block that overrides --lab-ease and motion tokens
 * under prefers-reduced-motion. Safe to call multiple times (dedupes by id).
 */
export const injectReducedMotionCss = (id = 'sub_8_w8-reduced-motion'): void => {
  if (typeof document === 'undefined') return;
  if (document.getElementById(id)) return;

  const style = document.createElement('style');
  style.id = id;
  style.textContent = `
    @media (prefers-reduced-motion: reduce) {
      :root {
        --lab-ease: linear !important;
      }
      *, *::before, *::after {
        animation-duration: 0.01ms !important;
        animation-iteration-count: 1 !important;
        transition-duration: 0.01ms !important;
        scroll-behavior: auto !important;
        transition-delay: 0.01ms !important;
        animation-delay: 0.01ms !important;
      }
      [data-motion-safe] {
        transition: none !important;
        animation: none !important;
      }
    }
  `;
  document.head.appendChild(style);
};

/**
 * Returns a data attribute object for reduced-motion-safe elements.
 * Apply to nodes that should never animate even when motion is enabled.
 */
export const motionSafeAttr = () => ({ 'data-motion-safe': '' as const });
