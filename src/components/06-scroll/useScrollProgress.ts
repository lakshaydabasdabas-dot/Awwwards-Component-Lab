import { useEffect, useState, useRef, useCallback } from 'react';

/** Scroll-driven progress (0..1) for a target element moving through the viewport.
 * Respects `prefers-reduced-motion` by snapping to the end state. */
export interface ScrollProgress {
  progress: number;
  inView: boolean;
}

function clamp(v: number, min: number, max: number) {
  return Math.min(Math.max(v, min), max);
}

export function useScrollProgress(
  targetRef: React.RefObject<HTMLElement | null>,
  opts: {
    /** fraction of viewport height where the element begins triggering (0..1) */
    enterAt?: number;
    /** fraction where it finishes triggering (0..1) */
    leaveAt?: number;
    /** value to use when reduced motion is active */
    reducedMotionValue?: number;
  } = {}
): ScrollProgress {
  const { enterAt = 0.78, leaveAt = 0.22, reducedMotionValue = 1 } = opts;
  const [progress, setProgress] = useState(0);
  const [inView, setInView] = useState(false);
  const rafRef = useRef(0);

  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const measure = useCallback(() => {
    if (reducedMotion) {
      setProgress(reducedMotionValue);
      setInView(true);
      return;
    }
    const el = targetRef.current;
    if (!el) {
      setProgress(0);
      setInView(false);
      return;
    }
    const rect = el.getBoundingClientRect();
    const vh = window.innerHeight;
    const elH = rect.height;
    // Element top reaches bottom of viewport -> 0 ; leaves top of viewport -> 1
    const start = vh * enterAt;
    const end = -vh * leaveAt;
    const p = clamp((start - rect.top) / (start - end), 0, 1);
    setProgress(p);
    setInView(p > 0.02 && p < 0.98);
  }, [targetRef, enterAt, leaveAt, reducedMotion, reducedMotionValue]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => measure();
    mq.addEventListener('change', onChange);
    measure();

    const scrollTargets: EventTarget[] = [window];
    let p = targetRef.current?.parentElement ?? null;
    while (p) {
      const oy = window.getComputedStyle(p).overflowY;
      if (oy === 'auto' || oy === 'scroll') scrollTargets.push(p);
      p = p.parentElement;
    }

    scrollTargets.forEach((t) => t.addEventListener('scroll', measure, { passive: true }));
    window.addEventListener('resize', measure, { passive: true });
    return () => {
      mq.removeEventListener('change', onChange);
      scrollTargets.forEach((t) => t.removeEventListener('scroll', measure));
      window.removeEventListener('resize', measure);
      cancelAnimationFrame(rafRef.current);
    };
  }, [measure, targetRef]);

  return { progress, inView };
}
