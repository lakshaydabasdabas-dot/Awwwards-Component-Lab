import { createContext, useContext, useEffect, useState, type RefObject } from 'react';
import type { InteractionMode } from '../../registry/schema';

export const InteractionModeContext = createContext<InteractionMode>('cursor');

/** Returns the active Showcase interaction mode ('cursor' | 'scroll'). */
export function useInteractionMode(): InteractionMode {
  return useContext(InteractionModeContext);
}

function resolveScrollHost(el: HTMLElement | null): HTMLElement | null {
  if (!el || typeof window === 'undefined') return null;
  const stage = el.closest('[data-showcase-scroll-stage="true"]');
  if (stage instanceof HTMLElement) return stage;
  let cur: HTMLElement | null = el.parentElement;
  while (cur && cur !== document.body && cur !== document.documentElement) {
    const oy = getComputedStyle(cur).overflowY;
    if ((oy === 'auto' || oy === 'scroll') && cur.scrollHeight > cur.clientHeight + 4) {
      return cur;
    }
    cur = cur.parentElement;
  }
  return null;
}

/** Tracks normalized 0..1 scroll progress inside the modal or page scroll container. */
export function useScrollProgress(ref: RefObject<HTMLElement | null>, enabled = true): number {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') {
      setProgress(0);
      return;
    }

    let raf = 0;
    let host: HTMLElement | null = null;
    let ro: ResizeObserver | null = null;

    const measure = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      host = resolveScrollHost(el);
      if (host) {
        const max = host.scrollHeight - host.clientHeight;
        const p = max > 4 ? host.scrollTop / max : 0;
        setProgress(Math.max(0, Math.min(1, p)));
      } else {
        const doc = document.documentElement;
        const max = doc.scrollHeight - window.innerHeight;
        const p = max > 4 ? window.scrollY / max : 0;
        setProgress(Math.max(0, Math.min(1, p)));
      }
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };

    measure();
    host = resolveScrollHost(ref.current);
    host?.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('wheel', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(schedule);
      if (ref.current) ro.observe(ref.current);
      if (host) ro.observe(host);
    }

    return () => {
      if (raf) cancelAnimationFrame(raf);
      host?.removeEventListener('scroll', schedule);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('wheel', schedule);
      window.removeEventListener('resize', schedule);
      ro?.disconnect();
    };
  }, [ref, enabled]);

  return progress;
}
