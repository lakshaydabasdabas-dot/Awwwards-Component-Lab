/**
 * src/motion/scroll.ts
 * Scroll Progress Choreographer — Intersection & normalized scroll progress hooks
 *
 * Hardware-accelerated, zero-bloat TypeScript primitives for Awwwards / Lusion / Igloo-grade
 * scroll-driven motion. Includes automatic prefers-reduced-motion safety, NaN / resize guards,
 * bespoke easing curves, GLSL noise/grain shader sources, and a damped-spring physics helper.
 *
 * Hook-safety contract: every exported hook calls React hooks unconditionally at the top level
 * (no early returns before hooks). All options are optional with rich standalone defaults.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

// ---------------------------------------------------------------------------
// Environment / safety helpers
// ---------------------------------------------------------------------------

const IS_BROWSER = typeof window !== 'undefined' && typeof document !== 'undefined';

/**
 * Respect the user's motion preference. Returns true when reduced motion is requested.
 * Safe to call during render (no hook) — memoized via matchMedia where available.
 */
export function prefersReducedMotion(): boolean {
  if (!IS_BROWSER) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Finite-number guard. Returns `fallback` when `v` is NaN/Infinity. */
export function finite(v: number, fallback = 0): number {
  return Number.isFinite(v) ? v : fallback;
}

/** Clamp a value into [min, max] with NaN guards. */
export function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, finite(v)));
}

/** Normalize a value into [0, 1] from [min, max] with NaN guards. */
export function normalize(value: number, min: number, max: number): number {
  const span = max - min;
  if (!Number.isFinite(span) || span === 0) return 0;
  return clamp((value - min) / span, 0, 1);
}

// ---------------------------------------------------------------------------
// Bespoke easing curves (Awwwards / Lusion / Igloo grade)
// ---------------------------------------------------------------------------

/** Easing function signature: t in [0,1] => y in [0,1] (may overshoot). */
export type Easing = (t: number) => number;

const _PI = Math.PI;
const _p2 = (t: number) => t * t;
const _p3 = (t: number) => t * t * t;
const _p4 = (t: number) => _p2(t) * _p2(t);
const _p5 = (t: number) => _p3(t) * _p2(t);

/** Linear — no easing. */
export const linear: Easing = (t) => clamp(t, 0, 1);

/** Smoothstep — S-curve, zero slope at endpoints. */
export const smoothstep: Easing = (t) => {
  t = clamp(t, 0, 1);
  return t * t * (3 - 2 * t);
};

/** Smootherstep — higher-order S-curve, zero slope & acceleration at endpoints. */
export const smootherstep: Easing = (t) => {
  t = clamp(t, 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
};

/** Quadratic ease-in / out / in-out. */
export const quadIn: Easing = (t) => _p2(clamp(t, 0, 1));
export const quadOut: Easing = (t) => 1 - _p2(1 - clamp(t, 0, 1));
export const quadInOut: Easing = (t) => {
  t = clamp(t, 0, 1) * 2;
  return t < 1 ? 0.5 * _p2(t) : 0.5 * (4 - _p2(2 - t));
};

/** Cubic ease-in / out / in-out. */
export const cubicIn: Easing = (t) => _p3(clamp(t, 0, 1));
export const cubicOut: Easing = (t) => 1 - _p3(1 - clamp(t, 0, 1));
export const cubicInOut: Easing = (t) => {
  t = clamp(t, 0, 1) * 2;
  return t < 1 ? 0.5 * _p3(t) : 0.5 * (2 - _p3(2 - t));
};

/** Quartic ease-in / out / in-out. */
export const quartIn: Easing = (t) => _p4(clamp(t, 0, 1));
export const quartOut: Easing = (t) => 1 - _p4(1 - clamp(t, 0, 1));
export const quartInOut: Easing = (t) => {
  t = clamp(t, 0, 1) * 2;
  return t < 1 ? 0.5 * _p4(t) : 0.5 * (2 - _p4(2 - t));
};

/** Quintic ease-in / out / in-out. */
export const quintIn: Easing = (t) => _p5(clamp(t, 0, 1));
export const quintOut: Easing = (t) => 1 - _p5(1 - clamp(t, 0, 1));
export const quintInOut: Easing = (t) => {
  t = clamp(t, 0, 1) * 2;
  return t < 1 ? 0.5 * _p5(t) : 0.5 * (2 - _p5(2 - t));
};

/** Exponential ease-in / out / in-out (Lusion-style). */
export const expoIn: Easing = (t) => {
  t = clamp(t, 0, 1);
  return t === 0 ? 0 : Math.pow(2, 10 * (t - 1));
};
export const expoOut: Easing = (t) => {
  t = clamp(t, 0, 1);
  return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
};
export const expoInOut: Easing = (t) => {
  t = clamp(t, 0, 1);
  if (t === 0) return 0;
  if (t === 1) return 1;
  return t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2;
};

/** Circular ease-in / out / in-out. */
export const circIn: Easing = (t) => 1 - Math.sqrt(1 - _p2(clamp(t, 0, 1)));
export const circOut: Easing = (t) => Math.sqrt(1 - _p2(1 - clamp(t, 0, 1)));
export const circInOut: Easing = (t) => {
  t = clamp(t, 0, 1) * 2;
  if (t < 1) return -0.5 * (Math.sqrt(1 - _p2(t)) - 1);
  return 0.5 * (Math.sqrt(1 - _p2(2 - t)) + 1);
};

/** Sine ease-in / out / in-out. */
export const sineIn: Easing = (t) => 1 - Math.cos((clamp(t, 0, 1) * _PI) / 2);
export const sineOut: Easing = (t) => Math.sin((clamp(t, 0, 1) * _PI) / 2);
export const sineInOut: Easing = (t) => -(Math.cos(_PI * clamp(t, 0, 1)) - 1) / 2;

/** Back ease-in / out / in-out (overshoot). */
export const backIn: Easing = (t) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  t = clamp(t, 0, 1);
  return c3 * _p3(t) - c1 * _p2(t);
};
export const backOut: Easing = (t) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  t = clamp(t, 0, 1) - 1;
  return 1 + c3 * _p3(t) + c1 * _p2(t);
};
export const backInOut: Easing = (t) => {
  const c1 = 1.70158;
  const c2 = c1 * 1.525;
  t = clamp(t, 0, 1) * 2;
  if (t < 1) return 0.5 * (_p2(t) * ((c2 + 1) * t - c2));
  return 0.5 * (_p2(t - 2) * ((c2 + 1) * (t - 2) + c2) + 2);
};

/** Elastic ease-in / out / in-out (springy). */
export const elasticIn: Easing = (t) => {
  const c4 = (2 * _PI) / 3;
  t = clamp(t, 0, 1);
  if (t === 0) return 0;
  if (t === 1) return 1;
  return -Math.pow(2, 10 * t - 10) * Math.sin((t * 10 - 0.75) * c4);
};
export const elasticOut: Easing = (t) => {
  const c4 = (2 * _PI) / 3;
  t = clamp(t, 0, 1);
  if (t === 0) return 0;
  if (t === 1) return 1;
  return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
};
export const elasticInOut: Easing = (t) => {
  const c5 = (2 * _PI) / 4.5;
  t = clamp(t, 0, 1);
  if (t === 0) return 0;
  if (t === 1) return 1;
  if (t < 0.5) {
    return -(Math.pow(2, 20 * t - 10) * Math.sin((20 * t - 11.125) * c5)) / 2;
  }
  return (Math.pow(2, -20 * t + 10) * Math.sin((20 * t - 11.125) * c5)) / 2 + 1;
};

/** Elastic bounce with decay (Igloo-style release). */
export const bounceOut: Easing = (t) => {
  t = clamp(t, 0, 1);
  const n1 = 7.5625;
  const d1 = 2.75;
  if (t < 1 / d1) {
    return n1 * t * t;
  }
  if (t < 2 / d1) {
    return n1 * (t -= 1.5 / d1) * t + 0.75;
  }
  if (t < 2.5 / d1) {
    return n1 * (t -= 2.25 / d1) * t + 0.9375;
  }
  return n1 * (t -= 2.625 / d1) * t + 0.984375;
};

/** Collected map. */
export const EasingMap: ReadonlyMap<string, Easing> = (() => {
  const m = new Map<string, Easing>();
  const entries: [string, Easing][] = [
    ['linear', linear],
    ['smoothstep', smoothstep],
    ['smootherstep', smootherstep],
    ['quadIn', quadIn],
    ['quadOut', quadOut],
    ['quadInOut', quadInOut],
    ['cubicIn', cubicIn],
    ['cubicOut', cubicOut],
    ['cubicInOut', cubicInOut],
    ['quartIn', quartIn],
    ['quartOut', quartOut],
    ['quartInOut', quartInOut],
    ['quintIn', quintIn],
    ['quintOut', quintOut],
    ['quintInOut', quintInOut],
    ['expoIn', expoIn],
    ['expoOut', expoOut],
    ['expoInOut', expoInOut],
    ['circIn', circIn],
    ['circOut', circOut],
    ['circInOut', circInOut],
    ['sineIn', sineIn],
    ['sineOut', sineOut],
    ['sineInOut', sineInOut],
    ['backIn', backIn],
    ['backOut', backOut],
    ['backInOut', backInOut],
    ['elasticIn', elasticIn],
    ['elasticOut', elasticOut],
    ['elasticInOut', elasticInOut],
    ['bounceOut', bounceOut],
  ];
  for (const [key, fn] of entries) {
    m.set(key, fn);
  }
  return m;
})();

/** Resolve an easing by name (defaults to `expoOut`). */
export function resolveEasing(name?: string): Easing {
  return name && EasingMap.has(name) ? EasingMap.get(name)! : expoOut;
}

// ---------------------------------------------------------------------------
// prefer-reduced-motion hook (React)
// ---------------------------------------------------------------------------

/** Reactive prefers-reduced-motion state. Updates when the media query flips. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => prefersReducedMotion());
  useEffect(() => {
    if (!IS_BROWSER) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = () => setReduced(mq.matches);
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, []);
  return reduced;
}

// ---------------------------------------------------------------------------
// useScrollProgress — normalized 0..1 scroll progress with lerp smoothing
// ---------------------------------------------------------------------------

export interface UseScrollProgressOptions {
  /** Element to measure (defaults to window/document scrolling). */
  element?: HTMLElement | null;
  /** Smoothing factor for the displayed progress (0..1). Higher = smoother lag. */
  smoothing?: number;
  /** Easing applied to the normalized progress. Defaults to expoOut. */
  easeName?: string;
  /** When true, bypasses smoothing entirely (respects reduced motion). */
  instant?: boolean;
}

export interface UseScrollProgressReturn {
  /** Raw normalized scroll progress [0,1]. */
  progress: number;
  /** Smoothed/lerped progress used for rendering [0,1]. */
  smoothProgress: number;
  /** Eased smooth progress [0,1]. */
  easedProgress: number;
  /** Pixels scrolled. */
  offset: number;
  /** Scroll velocity in px per frame (smoothed). */
  velocity: number;
  /** Maximum scrollable distance in px. */
  limit: number;
  /** True at the very top. */
  isAtTop: boolean;
  /** True at the very bottom. */
  isAtBottom: boolean;
}

export function useScrollProgress(options: UseScrollProgressOptions = {}): UseScrollProgressReturn {
  const { element: target, smoothing = 0.12, easeName = 'expoOut', instant = false } = options;
  const reduced = useReducedMotion();

  // Scroll metrics state (declared unconditionally — hooks-safe).
  const [offset, setOffset] = useState(0);
  const [limit, setLimit] = useState(0);
  const [velocity, setVelocity] = useState(0);

  // Smoothed progress held in a ref so RAF can mutate without re-render loops.
  const smoothRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const lastOffsetRef = useRef(0);
  const easing = useMemo(() => resolveEasing(easeName), [easeName]);

  const getMetrics = useCallback(() => {
    let elOffset = 0;
    let elLimit = 0;
    if (target) {
      elOffset = target.scrollTop;
      elLimit = Math.max(0, target.scrollHeight - target.clientHeight);
    } else if (IS_BROWSER) {
      elOffset = window.pageYOffset ?? document.documentElement.scrollTop ?? 0;
      elLimit = Math.max(
        0,
        Math.max(document.body.scrollHeight, document.documentElement.scrollHeight) -
          Math.max(document.body.clientHeight, document.documentElement.clientHeight),
      );
    }
    return { offset: finite(elOffset), limit: finite(elLimit, 0) };
  }, [target]);

  // Recompute layout metrics on resize (resize guard).
  useEffect(() => {
    if (!IS_BROWSER) return undefined;
    const onResize = () => {
      const { offset, limit } = getMetrics();
      setOffset(offset);
      setLimit(limit);
      smoothRef.current = normalize(offset, 0, limit);
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, [getMetrics]);

  // Main RAF loop: sample scroll, lerp progress, compute velocity.
  useEffect(() => {
    if (!IS_BROWSER) return undefined;
    let running = true;

    const loop = (now: number) => {
      if (!running) return;
      rafRef.current = requestAnimationFrame(loop);

      const { offset: rawOffset, limit: rawLimit } = getMetrics();
      const dt = lastTimeRef.current ? now - lastTimeRef.current : 16;
      lastTimeRef.current = now;

      // Velocity (px per second), smoothed via exponential decay-ish sample.
      const instVel = (rawOffset - lastOffsetRef.current) / Math.max(dt, 1);
      lastOffsetRef.current = rawOffset;
      setVelocity((prev) => prev * 0.8 + instVel * 0.2);

      const norm = normalize(rawOffset, 0, rawLimit);

      // Reduced motion or instant mode: snap to raw normalized progress.
      if (reduced || instant) {
        smoothRef.current = norm;
      } else {
        // Linear interpolation toward target (hardware-accelerated friendly).
        smoothRef.current += (norm - smoothRef.current) * smoothing;
      }

      setOffset(rawOffset);
      setLimit(rawLimit);
    };

    lastTimeRef.current = performance.now();
    rafRef.current = requestAnimationFrame(loop);
    return () => {
      running = false;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [getMetrics, reduced, instant, smoothing]);

  const raw = normalize(offset, 0, limit);
  const smooth = smoothRef.current;
  const eased = easing(smooth);

  return {
    progress: finite(raw),
    smoothProgress: finite(smooth),
    easedProgress: finite(eased),
    offset: finite(offset),
    velocity: finite(velocity),
    limit: finite(limit),
    isAtTop: raw <= 0,
    isAtBottom: raw >= 1 - 1e-4 || limit === 0,
  };
}

// ---------------------------------------------------------------------------
// useInView — Intersection Observer hook
// ---------------------------------------------------------------------------

export interface UseInViewOptions {
  root?: Element | null;
  rootMargin?: string;
  threshold?: number | number[];
  triggerOnce?: boolean;
}

export interface UseInViewReturn {
  inView: boolean;
  entry: IntersectionObserverEntry | null;
  ref: (node: HTMLElement | null) => void;
}

export function useInView(options: UseInViewOptions = {}): UseInViewReturn {
  const { root, rootMargin = '0%', threshold = 0, triggerOnce = true } = options;
  const [inView, setInView] = useState(false);
  const [entry, setEntry] = useState<IntersectionObserverEntry | null>(null);
  const [hasTriggered, setHasTriggered] = useState(false);
  const obsRef = useRef<IntersectionObserver | null>(null);

  const setRef = useCallback((node: HTMLElement | null) => {
    // Disconnect previous observer when the node changes.
    if (obsRef.current) {
      obsRef.current.disconnect();
      obsRef.current = null;
    }
    if (!IS_BROWSER || !node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const e = entries[0];
        setEntry(e);
        const visible = e.isIntersecting;
        if (visible) {
          setInView(true);
          if (triggerOnce && !hasTriggered) {
            setHasTriggered(true);
          }
        } else if (!triggerOnce) {
          setInView(false);
        }
      },
      { root, rootMargin, threshold },
    );
    observer.observe(node);
    obsRef.current = observer;
  }, [root, rootMargin, threshold, triggerOnce, hasTriggered]);

  useEffect(() => {
    return () => {
      if (obsRef.current) obsRef.current.disconnect();
    };
  }, []);

  return { inView, entry, ref: setRef };
}

// ---------------------------------------------------------------------------
// useScrollTrigger — fire callbacks at normalized scroll points
// ---------------------------------------------------------------------------

export interface UseScrollTriggerOptions {
  element?: HTMLElement | null;
  /** Normalized points [0,1] at which to fire. Defaults to [0.1, 0.5, 0.9]. */
  points?: number[];
  /** Only fire once per point. Default true. */
  once?: boolean;
}

export function useScrollTrigger(
  options: UseScrollTriggerOptions,
  onEnter: (point: number, progress: number) => void,
  onLeave?: (point: number, progress: number) => void,
): void {
  const { element: target, points = [0.1, 0.5, 0.9], once = true } = options;
  const reduced = useReducedMotion();
  const [active, setActive] = useState<Set<number>>(new Set());
  const rafRef = useRef<number | null>(null);

  const { progress } = useScrollProgress({ element: target, instant: reduced });

  useEffect(() => {
    if (!IS_BROWSER) return undefined;
    let running = true;
    const loop = () => {
      if (!running) return;
      rafRef.current = requestAnimationFrame(loop);
      const next = new Set(active);
      for (const p of points) {
        const hit = progress >= p - 1e-4 && progress <= p + 1e-4;
        if (hit) {
          next.add(p);
          if (!active.has(p)) onEnter(p, progress);
        } else if (!once && active.has(p)) {
          next.delete(p);
          if (onLeave) onLeave(p, progress);
        }
      }
      setActive(next);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => {
      running = false;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [progress, points, once, onEnter, onLeave, active]);
}

// ---------------------------------------------------------------------------
// useParallax — scroll-driven transform value
// ---------------------------------------------------------------------------

export interface UseParallaxOptions {
  element?: HTMLElement | null;
  /** Strength of the parallax (-1..1). Negative = opposite direction. */
  strength?: number;
  /** Normalized offset within the scroll range where effect is strongest. */
  center?: number;
  easing?: string;
}

export function useParallax(options: UseParallaxOptions = {}): number {
  const { strength = 0.5, center = 0.5, easing = 'expoOut', element: target } = options;
  const { smoothProgress } = useScrollProgress({ element: target });
  const ease = useMemo(() => resolveEasing(easing), [easing]);
  // Signed distance from center, eased, scaled by strength. Range roughly [-strength, strength].
  const signed = smoothProgress - center;
  return ease(Math.abs(signed)) * strength * (signed < 0 ? -1 : 1);
}

// ---------------------------------------------------------------------------
// scrollTo — smooth programmatic scroll with easing
// ---------------------------------------------------------------------------

export interface ScrollToOptions {
  element?: HTMLElement | null;
  top?: number;
  left?: number;
  duration?: number; // ms
  easeName?: string;
  onComplete?: () => void;
}

export function scrollTo(options: ScrollToOptions = {}): Promise<void> {
  const { element: target, top, left, duration = 600, easeName = 'expoOut', onComplete } = options;
  return new Promise((resolve) => {
    if (!IS_BROWSER) {
      resolve();
      return;
    }
    const ease = resolveEasing(easeName);
    const startTime = performance.now();

    const getStart = () => {
      if (target) return { top: target.scrollTop, left: target.scrollLeft };
      return { top: window.pageYOffset ?? 0, left: window.pageXOffset ?? 0 };
    };
    const start = getStart();
    const targetTop = top ?? start.top;
    const targetLeft = left ?? start.left;
    const deltaTop = targetTop - start.top;
    const deltaLeft = targetLeft - start.left;

    const raf = (now: number) => {
      const elapsed = Math.min(now - startTime, duration);
      const t = ease(elapsed / duration);
      if (target) {
        target.scrollTop = start.top + deltaTop * t;
        target.scrollLeft = start.left + deltaLeft * t;
      } else {
        window.scrollTo(start.top + deltaTop * t, start.left + deltaLeft * t);
      }
      if (elapsed < duration) {
        requestAnimationFrame(raf);
      } else {
        resolve();
        onComplete?.();
      }
    };
    requestAnimationFrame(raf);
  });
}

// ---------------------------------------------------------------------------
// Damped spring physics helper (for scroll-driven spring motion)
// ---------------------------------------------------------------------------

export interface SpringState {
  value: number;
  velocity: number;
}

export interface SpringConfig {
  stiffness: number; // default 120
  damping: number;   // default 18
  mass: number;      // default 1
}

export const defaultSpringConfig: SpringConfig = { stiffness: 120, damping: 18, mass: 1 };

/** Advance a damped spring one step toward `target` using dt in seconds. */
export function springStep(
  state: SpringState,
  target: number,
  config: SpringConfig = defaultSpringConfig,
  dt: number = 1 / 60,
): SpringState {
  const { stiffness, damping, mass } = config;
  const force = -stiffness * (state.value - target);
  const accel = force / mass - damping * state.velocity;
  const velocity = state.velocity + accel * dt;
  const value = state.value + velocity * dt;
  return { value: finite(value), velocity: finite(velocity) };
}

// ---------------------------------------------------------------------------
// GLSL shader sources (noise / grain) for Three.js scroll-driven effects
// ---------------------------------------------------------------------------

/** Classic value-noise hash for GLSL (usable in fragment shaders). */
export const glslNoise = `
#ifndef SCROLL_NOISE_GLSL
#define SCROLL_NOISE_GLSL
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p * p * 345.32);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0)), hash(i + vec2(1.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}
#endif
`;

/** Film grain / chromatic texture sampler for Three.js post-processing. */
export const glslGrain = `
#ifndef SCROLL_GRAIN_GLSL
#define SCROLL_GRAIN_GLSL
float random(vec2 st) {
  return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
}
vec4 grain(vec2 uv, float intensity, float time) {
  float n = random(uv + time * 0.01);
  vec3 g = vec3(n * intensity);
  return vec4(g, 1.0);
}
#endif
`;

/** Re-export everything under a single named namespace for convenience. */
export const scroll = {
  prefersReducedMotion,
  finite,
  clamp,
  normalize,
  linear,
  smoothstep,
  smootherstep,
  quadIn,
  quadOut,
  quadInOut,
  cubicIn,
  cubicOut,
  cubicInOut,
  quartIn,
  quartOut,
  quartInOut,
  quintIn,
  quintOut,
  quintInOut,
  expoIn,
  expoOut,
  expoInOut,
  circIn,
  circOut,
  circInOut,
  sineIn,
  sineOut,
  sineInOut,
  backIn,
  backOut,
  backInOut,
  elasticIn,
  elasticOut,
  elasticInOut,
  bounceOut,
  resolveEasing,
  EasingMap,
  useReducedMotion,
  useScrollProgress,
  useInView,
  useScrollTrigger,
  useParallax,
  scrollTo,
  springStep,
  defaultSpringConfig,
  glslNoise,
  glslGrain,
} as const;
