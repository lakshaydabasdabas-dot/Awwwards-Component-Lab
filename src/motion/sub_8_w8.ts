// ============================================================================
// src/motion/sub_8_w8.ts — Tier-2 Motion & Shader Primitives (sub_8_w8)
// 60fps & Reduced-Motion Profiler — composite-only GPU audit & motion budgets
// Awwwards / Lusion / Igloo grade motion engineering for React 19 + Tailwind v4 + Three.js
// SSR-safe. Zero external asset URLs. Procedural GLSL shaders only.

import type { DataTexture } from 'three';

// ----------------------------------------------------------------------------
// Types & interfaces
// ----------------------------------------------------------------------------

export type Easing = (t: number) => number;

export interface MotionDefaults {
  durationMs: number;
  ease: Easing;
  composite: boolean;
}

export interface ReducedMotionDefaults {
  durationMs: number;
  ease: Easing;
}

export interface CompositeBudgetFlags {
  transforms: number;
  opacityChanges: number;
  willChangePromotions: number;
  paintRects: number;
  compositeLayers: number;
}

export interface MotionBudgetSnapshot {
  frameMs: number;
  budgetMs: number;
  overBudget: boolean;
  gpuCostEstimate: number;
  timestamp: number;
}

export interface SpringState {
  value: number;
  velocity: number;
  settled: boolean;
}

export interface SpringConfig {
  stiffness: number;
  damping: number;
  mass: number;
  precision: number;
}

export interface AnimateCompositeOpts {
  durationMs?: number;
  ease?: Easing;
  onUpdate?: (progress: number, value: number) => void;
  onComplete?: () => void;
  reducedMotionDurationMs?: number;
}

export interface ReducedMotionConfig {
  durationMs: number;
  ease: Easing;
  composite: boolean;
}

// ----------------------------------------------------------------------------
// Constants
// ----------------------------------------------------------------------------

export const MOTION_BUDGET_MS = 16.66; // ~60fps frame budget
export const OVER_BUDGET_WARN_MS = 8.0; // warn when a frame consumes >8ms of motion work

export const MOTION_DEFAULTS: MotionDefaults = {
  durationMs: 600,
  ease: (t: number) => easeExpoInOut(t),
  composite: true,
};

export const REDUCED_MOTION_DEFAULTS: ReducedMotionDefaults = {
  durationMs: 40,
  ease: (t: number) => t,
};

// ----------------------------------------------------------------------------
// prefers-reduced-motion safety
// ----------------------------------------------------------------------------

let _reducedMotionMedia: MediaQueryList | null = null;
const _reducedMotionListeners = new Set<(m: MediaQueryList) => void>();

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  try {
    _reducedMotionMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
    return Boolean(_reducedMotionMedia.matches);
  } catch {
    return false;
  }
}

export function onReducedMotionChange(cb: (m: MediaQueryList) => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => undefined;
  }
  try {
    _reducedMotionMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
    _reducedMotionListeners.add(cb);
    const handler = (m: MediaQueryList) => {
      cb(m);
      _reducedMotionListeners.forEach((l) => l(m));
    };
    if (typeof _reducedMotionMedia.addEventListener === 'function') {
      _reducedMotionMedia.addEventListener('change', handler as unknown as EventListener);
    } else if (_reducedMotionMedia) {
      (_reducedMotionMedia as unknown as { addListener?: (l: (m: MediaQueryList) => void) => void }).addListener?.(handler);
    }
    return () => {
      try {
        if (typeof _reducedMotionMedia?.removeEventListener === 'function') {
          _reducedMotionMedia.removeEventListener('change', handler as unknown as EventListener);
        } else if (_reducedMotionMedia) {
          (_reducedMotionMedia as unknown as { removeListener?: (l: (m: MediaQueryList) => void) => void }).removeListener?.(handler);
        }
      } catch {
        // ignore teardown errors
      }
      _reducedMotionListeners.delete(cb);
    };
  } catch {
    return () => undefined;
  }
}

export function reducedMotionDuration(ms: number): number {
  return prefersReducedMotion() ? REDUCED_MOTION_DEFAULTS.durationMs : ms;
}

export function reducedMotionConfig(opts: Partial<ReducedMotionConfig> = {}): ReducedMotionConfig {
  const rm = prefersReducedMotion();
  return {
    durationMs: rm ? REDUCED_MOTION_DEFAULTS.durationMs : opts.durationMs ?? MOTION_DEFAULTS.durationMs,
    ease: opts.ease ?? (rm ? REDUCED_MOTION_DEFAULTS.ease : MOTION_DEFAULTS.ease),
    composite: opts.composite ?? MOTION_DEFAULTS.composite,
  };
}

// ----------------------------------------------------------------------------
// NaN / resize guards
// ----------------------------------------------------------------------------

const _FALLBACK = 0;

export function safeNum(value: unknown, fallback: number = _FALLBACK): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) {
    return fallback;
  }
  return n;
}

export function clampNum(value: number, min: number, max: number): number {
  const v = safeNum(value, (min + max) / 2);
  return Math.min(Math.max(v, min), max);
}

export function lerp(a: number, b: number, t: number): number {
  const aa = safeNum(a);
  const bb = safeNum(b);
  const tt = clampNum(safeNum(t), 0, 1);
  return aa + (bb - aa) * tt;
}

// Clamp delta-time to prevent spiral-of-death on tab background / resize spikes.
export function safeDt(dt: number, maxMs: number = 100): number {
  const d = safeNum(dt, 16.66);
  return clampNum(d, 0, maxMs);
}

// ----------------------------------------------------------------------------
// Composite-only GPU audit / CLS=0
// ----------------------------------------------------------------------------

export function compositeTransform(x: number, y: number, scale: number = 1, rotateZ: number = 0): string {
  const tx = safeNum(x);
  const ty = safeNum(y);
  const sc = clampNum(safeNum(scale), 0.001, 1000);
  const rz = safeNum(rotateZ);
  return `translate3d(${tx}px, ${ty}px, 0) scale3d(${sc}, ${sc}, 1) rotateZ(${rz}deg)`;
}

export function compositeOpacity(opacity: number): string {
  return String(clampNum(safeNum(opacity), 0, 1));
}

/**
 * Promote a DOM element to its own compositor layer (will-change + backface-visibility).
 * Returns a cleanup function that reverts the inline styles it set.
 */
export function promoteToCompositeLayer(el: HTMLElement): () => void {
  if (!el || typeof el.style === 'undefined') {
    return () => undefined;
  }
  const originalWillChange = el.style.willChange;
  const originalBackface = el.style.backfaceVisibility;
  const originalTransform = el.style.transform;

  el.style.willChange = 'transform, opacity';
  el.style.backfaceVisibility = 'hidden';
  // Force a 3D transform context so the element stays on its own layer even at identity.
  if (!el.style.transform || el.style.transform === 'none') {
    el.style.transform = 'translate3d(0, 0, 0)';
  }

  return () => {
    el.style.willChange = originalWillChange ?? '';
    el.style.backfaceVisibility = originalBackface ?? '';
    el.style.transform = originalTransform ?? '';
  };
}

export function estimateGpuCost(flags: CompositeBudgetFlags): number {
  let cost = 0;
  cost += safeNum(flags.transforms) * 0.5;
  cost += safeNum(flags.opacityChanges) * 0.25;
  cost += safeNum(flags.willChangePromotions) * 1.0;
  cost += safeNum(flags.paintRects) * 2.0;
  cost += safeNum(flags.compositeLayers) * 1.5;
  return Math.max(0, cost);
}

const _budgetHistory: number[] = [];
const _budgetMaxHistory = 120; // ~2 seconds at 60fps

export function takeMotionBudgetSnapshot(frameMs: number): MotionBudgetSnapshot {
  const f = safeNum(frameMs, 0);
  _budgetHistory.push(f);
  if (_budgetHistory.length > _budgetMaxHistory) {
    _budgetHistory.shift();
  }
  const avg = _budgetHistory.length ? _budgetHistory.reduce((a, b) => a + b, 0) / _budgetHistory.length : 0;
  return {
    frameMs: f,
    budgetMs: MOTION_BUDGET_MS,
    overBudget: f > MOTION_BUDGET_MS,
    gpuCostEstimate: avg,
    timestamp: typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now(),
  };
}

export function resetMotionBudget(): void {
  _budgetHistory.length = 0;
}

export function recordMotionFrame(frameMs: number): MotionBudgetSnapshot {
  return takeMotionBudgetSnapshot(frameMs);
}

// ----------------------------------------------------------------------------
// Bespoke easing (Awwwards / Lusion / Igloo grade)
// ----------------------------------------------------------------------------

/**
 * Quintic ease-out (polished, Awwwards-standard exit).
 */
export function easeQuartOut(t: number): number {
  const tt = clampNum(safeNum(t), 0, 1);
  return 1 - Math.pow(1 - tt, 4);
}

/**
 * Expo in-out (dramatic, slow start/end, fast middle — Lusion style).
 */
export function easeExpoInOut(t: number): number {
  const tt = clampNum(safeNum(t), 0, 1);
  if (tt === 0) return 0;
  if (tt === 1) return 1;
  return tt < 0.5 ? Math.pow(2, 20 * tt - 10) / 2 : (2 - Math.pow(2, -20 * tt + 10)) / 2;
}

/**
 * CSS cubic-bezier token: cubic-bezier(0.22, 1, 0.36, 1) — Igloo / Obys springy feel.
 * Approximated analytically via Newton-Raphson for JS use.
 */
export function easeExpoToken(t: number): number {
  const tt = clampNum(safeNum(t), 0, 1);
  // cubic-bezier(0.22, 1, 0.36, 1)
  const x1 = 0.22;
  const y1 = 1.0;
  const x2 = 0.36;
  const y2 = 1.0;
  // Solve for x given t using Newton-Raphson on the bezier x(t).
  const bezierX = (t1: number): number => {
    const cx = 3 * x1;
    const bx = 3 * (x2 - x1) - cx;
    const ax = 1 - cx - bx;
    return ((ax * t1 + bx) * t1 + cx) * t1;
  };
  const derivativeX = (t1: number): number => {
    const cx = 3 * x1;
    const bx = 3 * (x2 - x1) - cx;
    const ax = 1 - cx - bx;
    return (3 * ax * t1 + 2 * bx) * t1 + cx;
  };
  // Newton-Raphson find t such that bezierX(t) === tt
  let t0 = tt;
  for (let i = 0; i < 8; i++) {
    const x = bezierX(t0);
    const dx = derivativeX(t0);
    if (Math.abs(dx) < 1e-6) break;
    t0 -= (x - tt) / dx;
    t0 = clampNum(t0, 0, 1);
  }
  // Evaluate y at solved t
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  return ((ay * t0 + by) * t0 + cy) * t0;
}

/**
 * Damped spring easing — overshoots slightly then settles (Teenage Engineering-ish).
 */
export function easeSpringOut(t: number): number {
  const tt = clampNum(safeNum(t), 0, 1);
  const c4 = (2 * Math.PI) / 3;
  if (tt === 0) return 0;
  if (tt === 1) return 1;
  return Math.pow(2, -10 * tt) * Math.sin((tt * 10 - 0.75) * c4) + 1;
}

export function easeSmoothstep(t: number): number {
  const tt = clampNum(safeNum(t), 0, 1);
  return tt * tt * (3 - 2 * tt);
}

export function easeSmootherstep(t: number): number {
  const tt = clampNum(safeNum(t), 0, 1);
  return tt * tt * tt * (tt * (tt * 6 - 15) + 10);
}

export function eased(t: number, fn: Easing): number {
  return fn(clampNum(safeNum(t), 0, 1));
}

// ----------------------------------------------------------------------------
// Spring physics (damped harmonic, semi-implicit Euler, NaN-guarded)
// ----------------------------------------------------------------------------

export const DEFAULT_SPRING_CONFIG: SpringConfig = {
  stiffness: 120,
  damping: 14,
  mass: 1,
  precision: 0.01,
};

export function createSpring(config: Partial<SpringConfig> = {}): SpringState & { config: SpringConfig; target: number } {
  const c: SpringConfig = {
    stiffness: safeNum(config.stiffness, DEFAULT_SPRING_CONFIG.stiffness),
    damping: safeNum(config.damping, DEFAULT_SPRING_CONFIG.damping),
    mass: safeNum(config.mass, DEFAULT_SPRING_CONFIG.mass),
    precision: safeNum(config.precision, DEFAULT_SPRING_CONFIG.precision),
  };
  const state: SpringState = { value: 0, velocity: 0, settled: true };
  return {
    ...state,
    config: c,
    target: 0,
  };
}

export function stepSpring(spring: SpringState & { config: SpringConfig; target: number }, dt: number): SpringState & { config: SpringConfig; target: number } {
  const d = safeDt(dt);
  const c = spring.config;
  const target = safeNum(spring.target);
  const value = safeNum(spring.value);
  const velocity = safeNum(spring.velocity);

  const force = -c.stiffness * (value - target) - c.damping * velocity;
  const acceleration = force / c.mass;

  const newVelocity = velocity + acceleration * d;
  const newValue = value + newVelocity * d;

  const speedThreshold = c.precision;
  const settled = Math.abs(newVelocity) < speedThreshold && Math.abs(newValue - target) < speedThreshold;

  return {
    ...spring,
    value: settled ? target : newValue,
    velocity: settled ? 0 : newVelocity,
    settled,
    target,
  };
}

// ----------------------------------------------------------------------------
// Shared raf loop (composite-only)
// ----------------------------------------------------------------------------

type FrameCb = (timestamp: number, dt: number) => void;
let _rafId: number | null = null;
let _lastTimestamp: number | null = null;
let _paused = false;
const _frameCbs = new Set<FrameCb>();
let _teardownRegistered = false;

function _loop(timestamp: number): void {
  if (_paused) {
    _rafId = null;
    _lastTimestamp = null;
    return;
  }
  const now = typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : timestamp;
  const dt = _lastTimestamp === null ? 0 : safeDt(now - _lastTimestamp);
  _lastTimestamp = now;
  _frameCbs.forEach((cb) => {
    try {
      cb(now, dt);
    } catch {
      // swallow frame-cb errors so one bad callback never kills the loop
    }
  });
  _rafId = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(_loop) : null;
}

export function onCompositeFrame(cb: FrameCb): () => void {
  _frameCbs.add(cb);
  if (_rafId === null && !_paused) {
    _lastTimestamp = null;
    _rafId = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(_loop) : null;
  }
  return () => {
    _frameCbs.delete(cb);
    if (_frameCbs.size === 0 && _rafId !== null) {
      if (typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(_rafId);
      }
      _rafId = null;
      _lastTimestamp = null;
    }
  };
}

export function setMotionPaused(paused: boolean): void {
  _paused = Boolean(paused);
  if (!_paused && _rafId === null && _frameCbs.size > 0) {
    _lastTimestamp = null;
    _rafId = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(_loop) : null;
  }
}

export function isMotionPaused(): boolean {
  return _paused;
}

export function teardownMotionLoop(): void {
  if (_rafId !== null) {
    if (typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(_rafId);
    }
    _rafId = null;
  }
  _lastTimestamp = null;
  _frameCbs.clear();
}

function _registerBeforeunloadTeardown(): void {
  if (_teardownRegistered || typeof window === 'undefined' || typeof window.addEventListener !== 'function') {
    return;
  }
  _teardownRegistered = true;
  window.addEventListener('beforeunload', () => {
    teardownMotionLoop();
  });
}

// ----------------------------------------------------------------------------
// Imperative animator (composite-only transform/opacity, raf-driven)
// ----------------------------------------------------------------------------

interface CompositeAnimHandle {
  cancel: () => void;
}

const _activeAnims = new WeakMap<HTMLElement, CompositeAnimHandle>();

export function animateComposite(
  el: HTMLElement,
  from: { x?: number; y?: number; scale?: number; rotateZ?: number; opacity?: number },
  to: { x?: number; y?: number; scale?: number; rotateZ?: number; opacity?: number },
  opts: AnimateCompositeOpts = {},
): CompositeAnimHandle {
  const duration = opts.reducedMotionDurationMs != null ? opts.reducedMotionDurationMs : reducedMotionDuration(opts.durationMs ?? MOTION_DEFAULTS.durationMs);
  const ease = opts.ease ?? MOTION_DEFAULTS.ease;
  const start = typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now();
  const end = start + duration;

  const f = (k: number) => {
    return {
      x: lerp(safeNum(from.x, 0), safeNum(to.x, 0), k),
      y: lerp(safeNum(from.y, 0), safeNum(to.y, 0), k),
      scale: lerp(safeNum(from.scale, 1), safeNum(to.scale, 1), k),
      rotateZ: lerp(safeNum(from.rotateZ, 0), safeNum(to.rotateZ, 0), k),
      opacity: lerp(safeNum(from.opacity, 1), safeNum(to.opacity, 1), k),
    };
  };

  const apply = (v: ReturnType<typeof f>) => {
    el.style.transform = compositeTransform(v.x, v.y, v.scale, v.rotateZ);
    el.style.opacity = compositeOpacity(v.opacity);
  };

  let cancelled = false;
  let rafId: number | null = null;

  const tick = (now: number) => {
    if (cancelled) return;
    const progress = Math.min(1, Math.max(0, (now - start) / duration));
    const k = ease(progress);
    apply(f(k));
    opts.onUpdate?.(progress, k);
    if (progress >= 1) {
      cancelled = true;
      opts.onComplete?.();
      _activeAnims.delete(el);
      return;
    }
    rafId = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(tick) : null;
  };

  // Kick off the first frame
  rafId = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(tick) : null;

  const handle: CompositeAnimHandle = {
    cancel: () => {
      cancelled = true;
      if (rafId !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafId);
      }
      rafId = null;
      _activeAnims.delete(el);
    },
  };
  _activeAnims.set(el, handle);
  return handle;
}

// ----------------------------------------------------------------------------
// GLSL shaders (procedural, no external URLs)
// ----------------------------------------------------------------------------

export const GLSL_NOISE_3D = `
// Simplex-ish value noise for motion / grain displacement
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

float snoise(vec3 v) {
  const vec2  step = vec2(1.0, -1.0);
  vec3  s = floor(v) + vec2(0.0, 0.0, 0.0);
  vec3  o = mod(s, 5.0);
  vec3  x = v - s;
  vec3  h = step.x * step.y * step.z * step;
  vec3  perm = permute(o);
  perm = permute(perm + perm * step.xyx);
  perm = permute(perm + perm * step.yzx);
  float n = 0.0;
  n += dot(perm, x.xyz) * 0.5;
  n = fract(n);
  return n * 2.0 - 1.0;
}
`;

export const GLSL_GRAIN = `
// Film grain / temporal noise overlay
uniform float uTime;
uniform float uAmount;
varying vec2 vUv;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void main() {
  float g = hash(vUv + uTime * 0.01) * 2.0 - 1.0;
  gl_FragColor = vec4(vec3(g * uAmount), 1.0);
}
`;

export const GLSL_CHROMATIC_ABERRATION = `
// Subtle chromatic aberration for editorial motion passes
uniform sampler2D uMap;
uniform float uAmount;
varying vec2 vUv;

void main() {
  vec2 offset = uAmount * 0.004;
  float r = texture2D(uMap, vUv + offset).r;
  float g = texture2D(uMap, vUv).g;
  float b = texture2D(uMap, vUv - offset).b;
  gl_FragColor = vec4(r, g, b, 1.0);
}
`;

// ----------------------------------------------------------------------------
// Three.js procedural noise texture (null-safe / SSR-safe)
// ----------------------------------------------------------------------------

export function createNoiseTexture(size: number = 256): DataTexture | null {
  // Null-safe / SSR-safe: if Three.js isn't available in this environment, return null.
  const THREE = (globalThis as any).THREE as
    | { DataTexture?: new (data: ArrayBufferView, width: number, height: number) => any }
    | undefined;
  if (!THREE || typeof THREE.DataTexture !== 'function') {
    return null;
  }
  const n = safeNum(size, 256);
  const data = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const v = Math.floor(Math.random() * 256);
    data[i * 4] = v;
    data[i * 4 + 1] = v;
    data[i * 4 + 2] = v;
    data[i * 4 + 3] = 255;
  }
  const texture = new THREE.DataTexture(data, n, n);
  texture.needsUpdate = true;
  return texture as DataTexture;
}

// Ensure the raf loop tears down before unload (browser environments).
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  _registerBeforeunloadTeardown();
}
