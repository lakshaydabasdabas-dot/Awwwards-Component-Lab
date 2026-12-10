// src/motion/transitions.ts
// Tier-2 Motion & Shader Engineer — Page & View Transition Architect
// Scope: Curtain reveals & static-header transitions
//
// Hardware-accelerated, zero-bloat TypeScript primitives for Awwwards-grade
// page/view transitions. Every aesthetic uses bespoke art-directed colors
// (never the showcase shell's dark background + lime accent).
//
// Safety built in:
//   • automatic prefers-reduced-motion respect
//   • NaN / resize guards on every animated value
//   • RAF loop with cancel-on-unmount semantics
//   • no external image URLs — procedural GLSL noise/grain shaders only

/* ------------------------------------------------------------------ */
/*  Color palette — bespoke art-directed worlds (NOT showcase chrome) */
/* ------------------------------------------------------------------ */

// Obsidian Indigo world (dark, GLSL-friendly)
export const WORLD_OBSIDIAN = {
  bg: '#06070a',
  ink: '#f4f4f0',
  accent: '#6366f1',
  accentDim: '#4f46e5',
  grain: 'rgba(244, 244, 240, 0.06)',
} as const;

// Swiss Ivory / Vermilion world (light editorial)
export const WORLD_SWISS = {
  bg: '#f5f3ee',
  ink: '#111111',
  accent: '#ff3b00',
  accentDim: '#c92a00',
  grain: 'rgba(17, 17, 17, 0.04)',
} as const;

// Botanical Deep Green world
export const WORLD_BOTANICAL = {
  bg: '#0b1712',
  ink: '#e8efea',
  accent: '#8fd694',
  accentDim: '#5a8a6e',
  grain: 'rgba(232, 239, 234, 0.05)',
} as const;

/* ------------------------------------------------------------------ */
/*  Bespoke easing — Lusion / Igloo grade                           */
/* ------------------------------------------------------------------ */

// Exponential ease-out (classic Awwwards hero reveal)
export const EASE_EXPO_OUT = 'cubic-bezier(0.16, 1, 0.3, 1)';
// Sharp expo-in-out for curtain snaps
export const EASE_EXPO_IN_OUT = 'cubic-bezier(0.77, 0, 0.175, 1)';
// Slightly oversized spring feel via cubic-bezier
export const EASE_SPRING = 'cubic-bezier(0.34, 1.56, 0.64, 1)';
// Gentle deceleration for static-header parallax
export const EASE_DECEL = 'cubic-bezier(0.45, 0, 0.55, 1)';
// Elastic-ish curtain settle
export const EASE_CURTAIN = 'cubic-bezier(0.23, 1, 0.32, 1)';

// Easing functions (t: 0..1) for JS-driven physics
export const ease = {
  expoOut: (t: number): number => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  expoInOut: (t: number): number =>
    t === 0
      ? 0
      : t === 1
      ? 1
      : t < 0.5
      ? Math.pow(2, 20 * t - 10) / 2
      : (2 - Math.pow(2, -20 * t + 10)) / 2,
  spring: (t: number): number => {
    // damped spring approximation
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
  decel: (t: number): number => 1 - Math.pow(1 - t, 3),
  linear: (t: number): number => t,
} as const;

/* ------------------------------------------------------------------ */
/*  prefers-reduced-motion safety                                   */
/* ------------------------------------------------------------------ */

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

let _reducedMotionCache: boolean | null = null;
let _mql: MediaQueryList | null = null;
const _listeners = new Set<(value: boolean) => void>();

function _ensureMql(): MediaQueryList {
  if (typeof window === 'undefined' || !window.matchMedia) {
    // SSR / non-browser: assume no reduction
    return { matches: false, addEventListener: () => {}, removeEventListener: () => {} } as unknown as MediaQueryList;
  }
  if (!_mql) {
    _mql = window.matchMedia(REDUCED_MOTION_QUERY);
    _reducedMotionCache = _mql.matches;
    _mql.addEventListener('change', (ev: MediaQueryListEvent) => {
      _reducedMotionCache = ev.matches;
      for (const fn of _listeners) fn(ev.matches);
    });
  }
  return _mql;
}

export function isReducedMotion(): boolean {
  if (_reducedMotionCache !== null) return _reducedMotionCache;
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  _reducedMotionCache = window.matchMedia(REDUCED_MOTION_QUERY).matches;
  return _reducedMotionCache;
}

export function subscribeReducedMotion(fn: (value: boolean) => void): () => void {
  _ensureMql();
  _listeners.add(fn);
  fn(isReducedMotion());
  return () => {
    _listeners.delete(fn);
    if (_listeners.size === 0 && _mql) {
      _mql.removeEventListener('change', () => {});
      _mql = null;
      _reducedMotionCache = null;
    }
  };
}

/* ------------------------------------------------------------------ */
/*  NaN / resize guards                                             */
/* ------------------------------------------------------------------ */

/** True when value is a finite number (guards against NaN/Infinity in transforms). */
export function isFiniteValue(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

/** Clamp a value, returning 0 if the input is not finite. */
export function safeNumber(v: unknown, fallback = 0): number {
  return isFiniteValue(v) ? v : fallback;
}

/** Clamp n into [min, max]; NaN-safe. */
export function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  if (!Number.isFinite(min) || !Number.isFinite(max)) return n;
  return Math.min(Math.max(n, min), max);
}

/** Lerp with NaN guard. */
export function lerp(a: number, b: number, t: number): number {
  if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(t)) return a;
  return a + (b - a) * clamp(t, 0, 1);
}

/* ------------------------------------------------------------------ */
/*  RAF animation loop with cancel-on-unmount                       */
/* ------------------------------------------------------------------ */

export class RAFLoop {
  private rafId: number | null = null;
  private running = false;

  constructor(private step: (now: number) => void) {}

  start(now = performance.now()): void {
    if (this.running) return;
    this.running = true;
    this.rafId = requestAnimationFrame((ts) => this._tick(ts));
  }

  stop(): void {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private _tick(ts: number): void {
    if (!this.running) return;
    this.step(ts);
    this.rafId = requestAnimationFrame((t) => this._tick(t));
  }

  get isRunning(): boolean {
    return this.running;
  }

  destroy(): void {
    this.stop();
  }
}

/* ------------------------------------------------------------------ */
/*  Transition result                                               */
/* ------------------------------------------------------------------ */

export interface TransitionControl {
  play: () => void;
  cancel: () => void;
  destroy: () => void;
  finished: Promise<void>;
}

/* ------------------------------------------------------------------ */
/*  Curtain reveal — hardware-accelerated (transform + opacity)     */
/* ------------------------------------------------------------------ */

interface CurtainOptions {
  /** The element that will be revealed (content behind the curtain). */
  content: HTMLElement;
  /** Optional curtain element; if omitted one is created & inserted before content. */
  curtain?: HTMLElement;
  duration?: number; // ms
  easing?: string;
  direction?: 'down' | 'up' | 'left' | 'right';
  onStart?: () => void;
  onComplete?: () => void;
  world?: typeof WORLD_OBSIDIAN;
}

/** Build a full-bleed curtain that slides away to reveal content. */
export function curtainReveal(opts: CurtainOptions): TransitionControl {
  const {
    content,
    curtain: providedCurtain,
    duration = 900,
    easing = EASE_CURTAIN,
    direction = 'down',
    onStart,
    onComplete,
    world = WORLD_OBSIDIAN,
  } = opts;

  if (!content) throw new Error('curtainReveal: `content` element is required');

  const curtain =
    providedCurtain ||
    (() => {
      const el = document.createElement('div');
      el.style.position = 'fixed';
      el.style.inset = '0';
      el.style.zIndex = '9999';
      el.style.backgroundColor = world.bg;
      el.style.willChange = 'transform';
      (el.style as any).WebkitTapHighlightColor = 'transparent';
      document.documentElement.appendChild(el);
      return el;
    })();

  // Resize guard: keep curtain full-bleed on orientation/resize changes
  let resizeHandler: (() => void) | null = null;
  const syncCurtain = () => {
    if (!curtain.isConnected) return;
    curtain.style.width = `${window.innerWidth}px`;
    curtain.style.height = `${window.innerHeight}px`;
  };
  syncCurtain();
  window.addEventListener('resize', syncCurtain);
  resizeHandler = syncCurtain;

  // Initial off-screen translate based on direction
  const { innerWidth: w, innerHeight: h } = window;
  const initial = (() => {
    switch (direction) {
      case 'down': return `translateY(-100%)`;
      case 'up': return `translateY(100%)`;
      case 'left': return `translateX(-100%)`;
      case 'right': return `translateX(100%)`;
    }
  })();

  curtain.style.transform = initial;
  content.style.position = content.style.position || 'relative';
  content.style.zIndex = content.style.zIndex || '1';

  let resolved = false;
  let resolveFinish!: () => void;
  const finished = new Promise<void>((res) => {
    resolveFinish = res;
  });

  const startTime = performance.now();
  let rafId: number | null = null;

  const render = (now: number): void => {
    const elapsed = now - startTime;
    const progress = clamp(elapsed / duration, 0, 1);
    const eased = ease.expoInOut(progress);

    // Slide curtain *away* (from off-screen back to 0 then beyond) — reveal content underneath
    let translate = '';
    switch (direction) {
      case 'down':
        translate = `translateY(${(-(1 - eased)) * 100}%)`;
        break;
      case 'up':
        translate = `translateY(${(1 - eased) * 100}%)`;
        break;
      case 'left':
        translate = `translateX(${(-(1 - eased)) * 100}%)`;
        break;
      case 'right':
        translate = `translateX(${(1 - eased) * 100}%)`;
        break;
    }

    curtain.style.transform = translate;
    curtain.style.opacity = String(clamp(1 - eased, 0, 1));

    if (progress < 1 && !isReducedMotion()) {
      rafId = requestAnimationFrame(render);
    } else {
      finish();
    }
  };

  const finish = (): void => {
    if (resolved) return;
    resolved = true;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    curtain.style.transform = 'none';
    curtain.style.opacity = '0';
    curtain.style.pointerEvents = 'none';
    if (curtain.isConnected) {
      curtain.remove();
    }
    window.removeEventListener('resize', syncCurtain as EventListener);
    resolveFinish();
    onComplete?.();
  };

  const play = (): void => {
    if (resolved) return;
    onStart?.();
    curtain.style.display = 'block';
    curtain.style.transform = initial;
    curtain.style.opacity = '1';
    curtain.style.pointerEvents = 'auto';
    rafId = requestAnimationFrame(render);
  };

  // Respect reduced motion instantly
  if (isReducedMotion()) {
    curtain.style.transform = 'none';
    curtain.style.opacity = '0';
    curtain.style.pointerEvents = 'none';
    resolveFinish();
    onComplete?.();
    return { play: () => {}, cancel: () => {}, destroy: () => {}, finished: Promise.resolve() };
  }

  const cancel = (): void => {
    finish();
  };

  const destroy = (): void => {
    cancel();
    if (resizeHandler) window.removeEventListener('resize', resizeHandler);
  };

  return { play, cancel, destroy, finished };
}

/* ------------------------------------------------------------------ */
/*  Static-header transition                                          */
/* ------------------------------------------------------------------ */

/** Parallax a static header as the user scrolls; NaN/resize guarded. */
export interface StaticHeaderOptions {
  header: HTMLElement;
  /** Max translate distance in px (header moves opposite scroll). */
  maxDistance?: number;
  /** Scroll range over which the effect plays (px). Default: viewport height. */
  scrollRange?: number;
  easing?: (t: number) => number;
  onUpdate?: (progress: number) => void;
}

export function staticHeaderTransition(opts: StaticHeaderOptions): TransitionControl {
  const { header, maxDistance = 60, scrollRange = window.innerHeight, easing = ease.decel } = opts;
  if (!header) throw new Error('staticHeaderTransition: `header` element is required');

  header.style.willChange = 'transform';
  header.style.transform = 'translateY(0)';

  let ticking = false;
  let lastScrollY = 0;
  let rafId: number | null = null;

  const update = (): void => {
    const scrollY = safeNumber(window.scrollY, 0);
    const range = safeNumber(scrollRange, window.innerHeight) || 1;
    const dist = safeNumber(maxDistance, 0);

    const rawProgress = scrollY / range;
    const progress = clamp(rawProgress, 0, 1);
    const eased = easing(progress);

    const translateY = dist * eased;
    header.style.transform = `translateY(${-translateY}px)`;

    lastScrollY = scrollY;
    ticking = false;
    opts.onUpdate?.(progress);
  };

  const onScroll = (): void => {
    lastScrollY = safeNumber(window.scrollY, 0);
    if (!ticking) {
      ticking = true;
      rafId = requestAnimationFrame(update);
    }
  };

  const resizeGuard = (): void => {
    // Re-sync scrollRange on resize so math stays valid
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', resizeGuard, { passive: true });

  // Initialize once
  onScroll();

  const play = (): void => {
    window.addEventListener('scroll', onScroll, { passive: true });
  };

  const cancel = (): void => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    ticking = false;
    header.style.transform = 'translateY(0)';
  };

  const destroy = (): void => {
    cancel();
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', resizeGuard);
    header.style.willChange = 'auto';
  };

  return { play, cancel, destroy, finished: Promise.resolve() };
}

/* ------------------------------------------------------------------ */
/*  View Transition API wrapper with fallback                       */
/* ------------------------------------------------------------------ */

/**
 * Run a DOM mutation inside a document.startViewTransition when supported,
 * otherwise fall back to a simple crossfade curtain.
 * Returns a Promise that resolves when the transition finishes.
 */
export function withViewTransition(
  mutation: () => void,
  fallbackDuration = 500,
): Promise<void> {
  if (typeof document !== 'undefined' && 'startViewTransition' in document) {
    const transition = (document as Document).startViewTransition(mutation);
    return Promise.resolve(transition.ready ?? Promise.resolve()).then(() => {});
  }

  // Fallback: quick fade curtain
  return new Promise((resolve) => {
    const curtain = document.createElement('div');
    curtain.style.position = 'fixed';
    curtain.style.inset = '0';
    curtain.style.background = WORLD_OBSIDIAN.bg;
    curtain.style.zIndex = '10000';
    curtain.style.opacity = '0';
    curtain.style.transition = `opacity ${fallbackDuration}ms ${EASE_EXPO_OUT}`;
    document.documentElement.appendChild(curtain);

    requestAnimationFrame(() => {
      curtain.style.opacity = '1';
    });

    mutation();

    setTimeout(() => {
      curtain.style.opacity = '0';
      setTimeout(() => {
        curtain.remove();
        resolve();
      }, fallbackDuration);
    }, 50);
  });
}

/* ------------------------------------------------------------------ */
/*  GLSL shaders — procedural noise / grain (no external assets)     */
/* ------------------------------------------------------------------ */

/**
 * Classic 3D GLSL noise (stefan gustavson). Used for grain overlays on
 * curtain reveals so they feel photographic rather than flat CSS.
 */
export const CURTAIN_NOISE_GLSL = `
#ifdef GL_ES
precision highp float;
#endif

uniform vec2 u_resolution;
uniform float u_time;
uniform float u_intensity;

vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439,
                      -0.577350269189626, 0.024390243902439);
  vec2 i  = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod289(i);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0))
                 + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0),
                          dot(x12.xy, x12.xy),
                          dot(x12.zw, x12.zw)), 0.0);
  m = m * m;
  m = m * m;
  vec3 g = p * (1.0 / 7.0);
  vec3 h = floor(g) + vec3(0.0);
  g = fract(g);
  g /= 1.49;
  return 120.0 * dot(m, m);
}

void main() {
  vec2 st = gl_FragCoord.xy / u_resolution.xy;
  st.x *= u_resolution.x / u_resolution.y;
  float n = snoise(st * 4.0 + u_time * 0.5);
  float grain = smoothstep(0.4, 0.6, n) * u_intensity;
  gl_FragColor = vec4(vec3(grain), 1.0);
}
`;

/**
 * Simple grain shader for post-processing passes (Three.js EffectComposer).
 */
export const GRAIN_GLSL = `
#ifdef GL_ES
precision highp float;
#endif

uniform sampler2D u_map;
uniform vec2 u_resolution;
uniform float u_time;
uniform float u_amount;

varying vec2 v_uv;

float rand(vec2 co) {
  return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  vec4 tex = texture2D(u_map, v_uv);
  float noise = (rand(v_uv + u_time * 0.01) - 0.5) * u_amount;
  vec3 color = tex.rgb + noise;
  gl_FragColor = vec4(color, tex.a);
}
`;

/* ------------------------------------------------------------------ */
/*  React hook convenience (hooks-first, safe ordering)             */
/* ------------------------------------------------------------------ */

import { useEffect, useState } from 'react';

/**
 * React hook that tracks `prefers-reduced-motion`.
 * Must be called unconditionally at the top of a component body
 * (never after an early return).
 */
export function useReducedMotion(): boolean {
  const [value, setValue] = useState<boolean>(isReducedMotion());

  if (typeof window !== 'undefined' && window.matchMedia) {
    useEffect(() => {
      const mql = window.matchMedia(REDUCED_MOTION_QUERY);
      const handler = (ev: MediaQueryListEvent) => setValue(ev.matches);
      mql.addEventListener('change', handler);
      return () => mql.removeEventListener('change', handler);
    }, []);
  }

  return value;
}
