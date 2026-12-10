/**
 * @fileoverview Tier-2 Motion & Shader primitives for WAAPI / RAF choreography.
 *
 * Zero-bloat, hardware-accelerated, Awwwards / Lusion / Igloo grade.
 *
 * Covers:
 *   - prefers-reduced-motion safety gating
 *   - NaN / Infinity guards + debounced resize handling
 *   - Bespoke easing curves (expo, back, elastic, spring, sine, cubic-bezier)
 *   - WAAPI element animation + staggered choreography (linear / center / end / grid)
 *   - RAF controller + scroll-progress observer
 *   - GLSL noise / film-grain snippets for Three.js shaders
 *   - Damped harmonic spring solver for physics-driven motion
 *
 * Self-contained: defines its own types, imports nothing from ./index so it
 * typechecks independently and is ready for sub_8_w3 to re-export via the barrel.
 */

/* ------------------------------------------------------------------ */
/* Types                                                              */
/* ------------------------------------------------------------------ */

/** Easing function: t in [0, 1] -> output (may overshoot/undershoot). */
export type EasingFn = (t: number) => number;

/** Standard WAAPI keyframe object. */
export type KeyframeObject = Keyframe & { easing?: string };

/** Options shared by animateElement / staggerElements. */
export interface AnimateOptions {
  duration?: number;
  delay?: number;
  easing?: string | EasingFn;
  fill?: FillMode;
  iterations?: number;
  direction?: PlaybackDirection;
  onFinish?: () => void;
  onCancel?: () => void;
}

/** Stagger origin strategies. */
export type StaggerOrigin = 'linear' | 'center' | 'end' | 'grid';

export interface StaggerOptions extends AnimateOptions {
  origin?: StaggerOrigin;
  gap?: number; // ms between items
  grid?: { cols: number; rows: number };
}

/** Defaults (typed to avoid `undefined` not assignable errors). */
const DEFAULT_ANIMATE: Required<Omit<AnimateOptions, 'onFinish' | 'onCancel'>> & {
  onFinish?: () => void;
  onCancel?: () => void;
} = {
  duration: 600,
  delay: 0,
  easing: 'ease-out',
  fill: 'both',
  iterations: 1,
  direction: 'normal',
  onFinish: undefined,
  onCancel: undefined,
};

const DEFAULT_STAGGER: StaggerOptions & {
  onFinish?: () => void;
  onCancel?: () => void;
} = {
  ...DEFAULT_ANIMATE,
  origin: 'linear',
  gap: 60,
  grid: undefined,
};

/* ------------------------------------------------------------------ */
/* prefers-reduced-motion                                             */
/* ------------------------------------------------------------------ */

/** Returns true when the user prefers reduced motion. Safe in SSR / no window. */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Memoised reduced-motion state; listens for changes. */
let _reducedMotion = false;
let _reducedMotionListener: ((e: MediaQueryListEvent) => void) | null = null;

export function isReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  if (_reducedMotionListener === null) {
    _reducedMotion = prefersReducedMotion();
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    _reducedMotionListener = (e) => {
      _reducedMotion = e.matches;
    };
    mql.addEventListener('change', _reducedMotionListener);
  }
  return _reducedMotion;
}

/** Collapse duration to 1ms under reduced motion (keeps HW accel, suppresses visual motion). */
export function reducedDuration(ms: number): number {
  return isReducedMotion() ? 1 : Math.max(0, ms);
}

/* ------------------------------------------------------------------ */
/* Guards                                                             */
/* ------------------------------------------------------------------ */

/** True when value is a finite number (not NaN / +/-Infinity). */
export function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

/** Clamp value into [min, max]; returns min/max fallback if NaN. */
export function clamp(v: number, min: number, max: number): number {
  if (!isFiniteNumber(v)) return min;
  if (!isFiniteNumber(min)) min = 0;
  if (!isFiniteNumber(max)) max = 0;
  return Math.min(Math.max(v, min), max);
}

/** Wrap a callback so it never runs with NaN timestep values. */
export function guarded<T extends (...args: any[]) => any>(
  cb: T,
  fallback?: () => void,
): T {
  return ((...args: any[]) => {
    const hasNaN = args.some((a) => typeof a === 'number' && !Number.isFinite(a));
    if (hasNaN) {
      fallback?.();
      return undefined as any;
    }
    return cb(...args);
  }) as T;
}

/* ------------------------------------------------------------------ */
/* Resize / timestep guard                                            */
/* ------------------------------------------------------------------ */

/** Debounced resize / timestep handler. Returns a cancel function. */
export function resizeGuard(cb: () => void, wait = 150): () => void {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const fire = () => {
    timer = null;
    cb();
  };
  const handler = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(fire, wait);
  };
  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('resize', handler, { passive: true });
  }
  return () => {
    if (timer) clearTimeout(timer);
    if (typeof window !== 'undefined' && window.removeEventListener) {
      window.removeEventListener('resize', handler);
    }
  };
}

/* ------------------------------------------------------------------ */
/* Easing curves                                                      */
/* ------------------------------------------------------------------ */

/** Sharp expo out — fast start, confident settle. */
export function easeExpoOut(t: number): number {
  return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

/** Sharp expo in — slow start, sudden finish. */
export function easeExpoIn(t: number): number {
  return t === 0 ? 0 : Math.pow(2, 10 * t - 10);
}

/** Expo in-out. */
export function easeExpoInOut(t: number): number {
  if (t === 0) return 0;
  if (t === 1) return 1;
  t *= 2;
  if (t < 1) return 0.5 * Math.pow(2, 10 * (t - 1));
  return 0.5 * (2 - Math.pow(2, -10 * (t - 1)));
}

/** Gentle confident settle with slight overshoot (museum / editorial feel). */
export function easeMuseum(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return t < 0.5
    ? (Math.pow(2 * t, 2) * ((c3 + 1) * 2 * t - c3)) / 2
    : (Math.pow(2 * t - 2, 2) * ((c3 + 1) * (t * 2 - 2) + c3) + 2) / 2;
}

/** Back out — overshoots then settles. */
export function easeBackOut(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

/** Back in. */
export function easeBackIn(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return c3 * t * t * t - c1 * t * t;
}

/** Back in-out. */
export function easeBackInOut(t: number): number {
  const c1 = 1.70158;
  const c2 = c1 * 1.525;
  if ((t *= 2) < 1) return 0.5 * (c2 * t * t + c1 * t * t);
  return 0.5 * (c2 * (t -= 2) * t + c1 * t * t + 2);
}

/** Elastic out — springy bounce. */
export function easeElasticOut(t: number): number {
  const c4 = (2 * Math.PI) / 3;
  if (t === 0) return 0;
  if (t === 1) return 1;
  return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
}

/** Elastic in. */
export function easeElasticIn(t: number): number {
  const c4 = (2 * Math.PI) / 3;
  if (t === 0) return 0;
  if (t === 1) return 1;
  return -(Math.pow(2, 10 * (t - 1)) * Math.sin((t * 10 - 0.75) * c4));
}

/** Spring physics-inspired curve (approximates a damped spring overshoot). */
export function easeSpring(t: number): number {
  const c1 = 1.70158;
  const c2 = c1 * 1.525;
  return 1 - Math.pow(2, -10 * t) * Math.sin(((t * 10 - 0.75) * (2 * Math.PI)) / 3);
}

/** Sine in-out — smooth, gentle. */
export function easeSineInOut(t: number): number {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

/** Linear. */
export function easeLinear(t: number): number {
  return t;
}

/** Quad out. */
export function easeQuadOut(t: number): number {
  return 1 - (1 - t) * (1 - t);
}

/** Cubic in. */
export function easeCubicIn(t: number): number {
  return t * t * t;
}

/** Circular out. */
export function easeCircOut(t: number): number {
  return Math.sqrt(1 - Math.pow(t - 1, 2));
}

/** Solve cubic-bezier(x1, y1, x2, y2) for a given t via Newton-Raphson. */
export function cubicBezierEasing(cssString: string): EasingFn {
  const match = cssString.match(
    /cubic-bezier\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*\)/i,
  );
  if (!match) return easeLinear;
  const x1 = parseFloat(match[1]);
  const y1 = parseFloat(match[2]);
  const x2 = parseFloat(match[3]);
  const y2 = parseFloat(match[4]);

  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;

  const sampleCurveX = (t: number): number => ((ax * t + bx) * t + cx) * t;
  const sampleCurveY = (t: number): number => ((ay * t + by) * t + cy) * t;
  const sampleCurveDerivativeX = (t: number): number => (3 * ax * t + 2 * bx) * t + cx;

  const solveEpsilon = 1e-3;
  const solve = (x: number): number => {
    let t0 = 0;
    let t1 = 1;
    let t2 = x;
    while (t0 < t1) {
      const x2 = sampleCurveX(t2);
      if (Math.abs(x2 - x) < solveEpsilon) return t2;
      const dx = sampleCurveDerivativeX(t2);
      if (Math.abs(dx) < 1e-6) break;
      const dt = (x - x2) / dx;
      t2 += dt;
      if (t2 < t0) t2 = t0;
      if (t2 > t1) t2 = t1;
    }
    return t2;
  };

  return (t: number): number => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return sampleCurveY(solve(clamp(t, 0, 1)));
  };
}

/** Registry of named easing curves. */
export const EASINGS: Record<string, EasingFn | string> = {
  linear: easeLinear,
  expoIn: easeExpoIn,
  expoOut: easeExpoOut,
  expoInOut: easeExpoInOut,
  museum: easeMuseum,
  backIn: easeBackIn,
  backOut: easeBackOut,
  backInOut: easeBackInOut,
  elasticIn: easeElasticIn,
  elasticOut: easeElasticOut,
  spring: easeSpring,
  sineInOut: easeSineInOut,
  quadOut: easeQuadOut,
  cubicIn: easeCubicIn,
  circOut: easeCircOut,
};

/** Resolve a named easing or CSS string to an EasingFn. CSS strings are solved per-call. */
export function resolveEasing(
  easing?: string | EasingFn,
  fallback: EasingFn = easeLinear,
): EasingFn {
  if (!easing) return fallback;
  if (typeof easing === 'function') return easing;
  const name = easing.trim().toLowerCase();
  const registered = EASINGS[name];
  if (typeof registered === 'function') return registered;
  // CSS cubic-bezier string
  if (name.startsWith('cubic-bezier')) return cubicBezierEasing(name);
  // CSS keyword easing strings map to nearest
  const keywordMap: Record<string, EasingFn> = {
    ease: easeSineInOut,
    'ease-in': easeExpoIn,
    'ease-out': easeExpoOut,
    'ease-in-out': easeSineInOut,
  };
  return keywordMap[name] ?? fallback;
}

/* ------------------------------------------------------------------ */
/* WAAPI animation                                                    */
/* ------------------------------------------------------------------ */

/** Convert an EasingFn or CSS string to a WAAPI-compatible easing string. */
function easingToString(easing?: string | EasingFn): string {
  if (typeof easing === 'string') return easing;
  if (typeof easing === 'function') return 'linear'; // WAAPI can't represent arbitrary JS easing
  return 'linear';
}

/** Animate a single element with WAAPI. Returns the Animation (or null if unsupported). */
export function animateElement(
  el: Element,
  keyframes: KeyframeObject[],
  opts: AnimateOptions = {},
): Animation | null {
  if (!el || typeof (el as any).animate !== 'function') return null;

  const o = { ...DEFAULT_ANIMATE, ...opts };
  const duration = reducedDuration(o.duration);
  const easingStr = easingToString(o.easing);

  // NaN guard on keyframe values
  const safeKeyframes = keyframes.map((kf) => {
    const safe: Keyframe = {};
    for (const [key, val] of Object.entries(kf)) {
      if (key === 'easing') {
        (safe as any).easing = easingStr;
        continue;
      }
      if (val === null || val === undefined) continue;
      if (typeof val === 'number' && !Number.isFinite(val)) continue;
      (safe as any)[key] = val;
    }
    return safe;
  });

  const anim = (el as any).animate(safeKeyframes, {
    duration,
    delay: reducedDuration(o.delay),
    easing: easingStr,
    fill: o.fill,
    iterations: o.iterations,
    direction: o.direction,
  });

  if (o.onFinish) {
    anim.onfinish = () => o.onFinish?.();
  }
  if (o.onCancel) {
    anim.oncancel = () => o.onCancel?.();
  }

  return anim;
}

/* ------------------------------------------------------------------ */
/* Staggered choreography                                             */
/* ------------------------------------------------------------------ */

/** Compute per-index delay in ms for a stagger. */
export function staggerDelay(
  index: number,
  count: number,
  opts: Partial<StaggerOptions> = {},
): number {
  const o = { ...DEFAULT_STAGGER, ...opts };
  const gap = reducedDuration(o.gap ?? 0);
  const n = Math.max(1, count);
  const i = Math.max(0, Math.min(index, n - 1));

  switch (o.origin) {
    case 'center': {
      const mid = (n - 1) / 2;
      const dist = Math.abs(i - mid);
      return dist * gap;
    }
    case 'end':
      return (n - 1 - i) * gap;
    case 'grid': {
      const cols = o.grid?.cols ?? Math.ceil(Math.sqrt(n));
      const row = Math.floor(i / cols);
      const col = i % cols;
      return (row + col) * gap;
    }
    case 'linear':
    default:
      return i * gap;
  }
}

/** Stagger-animate a list of elements. Returns animations array. */
export function staggerElements(
  els: Element[],
  keyframes: KeyframeObject[],
  opts: StaggerOptions = {},
): (Animation | null)[] {
  if (!els.length) return [];
  const o = { ...DEFAULT_STAGGER, ...opts };
  const n = els.length;
  const anis: (Animation | null)[] = [];
  let finished = 0;

  const onFinish = () => {
    finished += 1;
    if (finished === n && o.onFinish) o.onFinish();
  };

  els.forEach((el, i) => {
    const delay = staggerDelay(i, n, o);
    const anim = animateElement(el, keyframes, {
      ...o,
      delay,
      onFinish,
      onCancel: o.onCancel,
    });
    anis.push(anim);
  });

  return anis;
}

/* ------------------------------------------------------------------ */
/* RAF controller                                                     */
/* ------------------------------------------------------------------ */

/** RAF choreography loop. step receives (timestamp, deltaTime). */
export interface RAFController {
  start: () => void;
  stop: () => void;
  isRunning: () => boolean;
}

export function createRAFController(step: (now: number, dt: number) => void): RAFController {
  let rafId: ReturnType<typeof requestAnimationFrame> | null = null;
  let lastTime = 0;
  let running = false;

  const loop = (now: number) => {
    if (!running) return;
    const dt = lastTime ? now - lastTime : 0;
    lastTime = now;
    step(now, dt);
    rafId = requestAnimationFrame(loop);
  };

  return {
    start: () => {
      if (running) return;
      running = true;
      lastTime = 0;
      rafId = requestAnimationFrame(loop);
    },
    stop: () => {
      running = false;
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = null;
    },
    isRunning: () => running,
  };
}

/* ------------------------------------------------------------------ */
/* Scroll progress                                                    */
/* ------------------------------------------------------------------ */

/** Observe an element and report normalized scroll progress (0..1) via RAF. */
export function observeScrollProgress(
  target: Element,
  onProgress: (progress: number) => void,
  threshold = 0,
): () => void {
  let rafId: ReturnType<typeof requestAnimationFrame> | null = null;
  let running = false;

  const update = () => {
    if (!running) return;
    const rect = target.getBoundingClientRect();
    const viewportH = window.innerHeight;
    const { top, bottom, height } = rect;
    const viewTop = Math.max(0, top);
    const viewBottom = Math.min(viewportH, bottom);
    const visible = Math.max(0, viewBottom - viewTop);
    const progress = clamp((viewportH - top - visible / 2) / (viewportH + height), 0, 1);
    onProgress(progress);
    rafId = requestAnimationFrame(update);
  };

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        running = e.isIntersecting;
        if (running) {
          rafId = requestAnimationFrame(update);
        } else if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      });
    },
    { threshold },
  );

  io.observe(target);

  return () => {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    io.disconnect();
  };
}

/* ------------------------------------------------------------------ */
/* GLSL snippets                                                      */
/* ------------------------------------------------------------------ */

/** 3D value-noise GLSL snippet (drop into Three.js fragment shaders). */
export const glslNoise3D = `
// 3D value noise (hash-based). p = position, returns 0..1
float hash3(vec3 p) {
  p = vec3(dot(p, vec3(127.1, 311.7, 74.7)),
           dot(p, vec3(269.5, 183.3, 246.1)),
           dot(p, vec3(113.5, 271.9, 124.6)));
  return fract(sin(p.x) * 43758.5453 + sin(p.y) * 12345.6 + sin(p.z) * 78901.2);
}
float noise3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash3(i);
  float b = hash3(i + vec3(1, 0, 0));
  float c = hash3(i + vec3(0, 1, 0));
  float d = hash3(i + vec3(1, 1, 0));
  float e = hash3(i + vec3(0, 0, 1));
  float f2 = hash3(i + vec3(1, 0, 1));
  float g = hash3(i + vec3(0, 1, 1));
  float h = hash3(i + vec3(1, 1, 1));
  return mix(mix(mix(a, b, f.x), mix(c, d, f.x), f.y),
             mix(mix(e, f2, f.x), mix(g, h, f.x), f.y), f.z);
}
`;

/** Film grain / noise fragment snippet (adds texture to overlays). */
export const glslFilmGrain = `
// Film grain: hash-based monochrome noise in 0..1
float grainHash(vec2 uv) {
  return fract(sin(dot(uv.xy, vec2(12.9898, 78.233))) * 43758.5453);
}
vec3 filmGrain(vec2 uv, float amount) {
  float n = grainHash(uv);
  vec3 c = vec3(n);
  return c * amount;
}
`;

/* ------------------------------------------------------------------ */
/* Spring solver                                                      */
/* ------------------------------------------------------------------ */

/** Configuration for a damped harmonic spring. */
export interface SpringConfig {
  stiffness: number; // k
  damping: number; // c
  mass: number; // m
}

export const DEFAULT_SPRING: SpringConfig = {
  stiffness: 120,
  damping: 18,
  mass: 1,
};

/** State of a spring (position + velocity). */
export interface SpringState {
  position: number;
  velocity: number;
}

/** Single integration step (semi-implicit Euler). Returns updated state. */
export function springStep(
  state: SpringState,
  target: number,
  cfg: SpringConfig,
  dt: number,
): SpringState {
  const k = cfg.stiffness <= 0 ? 1 : cfg.stiffness;
  const c = cfg.damping < 0 ? 0 : cfg.damping;
  const m = cfg.mass <= 0 ? 1 : cfg.mass;
  const safeDt = Number.isFinite(dt) && dt > 0 ? dt : 1 / 60;

  const force = -k * (state.position - target) - c * state.velocity;
  const acc = force / m;
  const velocity = guarded((v: number, a: number, dt: number) => v + a * dt)(
    state.velocity,
    acc,
    safeDt,
  );
  const position = state.position + velocity * safeDt;

  return { position, velocity };
}

/* ------------------------------------------------------------------ */
/* Default export                                                     */
/* ------------------------------------------------------------------ */

export default {
  prefersReducedMotion,
  isReducedMotion,
  reducedDuration,
  isFiniteNumber,
  clamp,
  guarded,
  resizeGuard,
  EASINGS,
  resolveEasing,
  easeExpoIn,
  easeExpoOut,
  easeExpoInOut,
  easeMuseum,
  easeBackIn,
  easeBackOut,
  easeBackInOut,
  easeElasticIn,
  easeElasticOut,
  easeSpring,
  easeSineInOut,
  easeLinear,
  easeQuadOut,
  easeCubicIn,
  easeCircOut,
  cubicBezierEasing,
  animateElement,
  staggerDelay,
  staggerElements,
  createRAFController,
  observeScrollProgress,
  glslNoise3D,
  glslFilmGrain,
  springStep,
  DEFAULT_SPRING,
  DEFAULT_ANIMATE,
  DEFAULT_STAGGER,
};
