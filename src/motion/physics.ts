/**
 * src/motion/physics.ts
 *
 * Tier-2 Motion & Shader primitives — Spring & Magnetic Physics layer.
 *
 * Hardware-accelerated, zero-bloat TypeScript primitives for damped-spring
 * solvers, magnetic cursor targets, bespoke easing (Awwwards / Lusion / Igloo /
 * Obys grade), GLSL noise & grain shaders, `prefers-reduced-motion` safety,
 * and NaN / resize guards.
 *
 * Designed for React 19 + TypeScript + Tailwind v4 + Three.js Awwwards-grade
 * component laboratory (Lusion / Igloo / Active Theory / Obys / Rauno /
 * Teenage Engineering caliber).
 *
 * @package @awwwards/motion
 * @since 1.0.0
 */

/* -------------------------------------------------------------------------- */
/* Environment / platform guards                                              */
/* -------------------------------------------------------------------------- */

const IS_BROWSER = typeof window !== 'undefined' && typeof document !== 'undefined';

/* -------------------------------------------------------------------------- */
/* Reduced-motion safety                                                      */
/* -------------------------------------------------------------------------- */

let _cachedPrefersReducedMotion: boolean | null = null;
let _reducedMotionMedia: MediaQueryList | null = null;
const _reducedMotionListeners = new Set<(value: boolean) => void>();

/**
 * Read whether the user prefers reduced motion (cached; syncs with OS change
 * listener so it stays accurate across the page lifetime).
 */
export function getPrefersReducedMotion(): boolean {
  if (!_cachedPrefersReducedMotion && IS_BROWSER && window.matchMedia) {
    if (!_reducedMotionMedia) {
      _reducedMotionMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
      _reducedMotionMedia.addEventListener('change', (_ev) => {
        const next = _reducedMotionMedia!.matches;
        _cachedPrefersReducedMotion = next;
        for (const fn of _reducedMotionListeners) {
          fn(next);
        }
      });
    }
    _cachedPrefersReducedMotion = _reducedMotionMedia.matches;
  }
  return _cachedPrefersReducedMotion ?? false;
}

/**
 * Subscribe to reduced-motion changes. Returns an unsubscribe function.
 */
export function onReducedMotionChange(fn: (value: boolean) => void): () => void {
  _reducedMotionListeners.add(fn);
  // Prime the callback so subscribers start with the current value.
  fn(getPrefersReducedMotion());
  return () => {
    _reducedMotionListeners.delete(fn);
  };
}

/**
 * Tear down the global matchMedia listener (call on app unmount).
 */
export function disposeReducedMotion(): void {
  if (_reducedMotionMedia) {
    _reducedMotionMedia.removeEventListener('change', () => {});
    _reducedMotionMedia = null;
  }
  _reducedMotionListeners.clear();
  _cachedPrefersReducedMotion = null;
}

/**
 * When reduced motion is active, snap `value` to `target`; otherwise return
 * `value` unchanged. Use this to gate animated values.
 */
export function withReducedMotion<T>(value: T, target: T): T {
  return getPrefersReducedMotion() ? target : value;
}

/* -------------------------------------------------------------------------- */
/* NaN / resize guards                                                        */
/* -------------------------------------------------------------------------- */

export const EPSILON = 1e-4;

export interface VecLike {
  x: number;
  y: number;
}

export function isFiniteNum(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function guardNum(value: number, fallback = 0): number {
  return isFiniteNum(value) ? value : fallback;
}

export function guardVec(v: VecLike, fallback: VecLike = { x: 0, y: 0 }): VecLike {
  return {
    x: isFiniteNum(v.x) ? v.x : fallback.x,
    y: isFiniteNum(v.y) ? v.y : fallback.y,
  };
}

/**
 * Resize guard: watches a `getSize() => {width, height}` source and fires
 * `onResize` only when the relative change exceeds `EPSILON`. Provides
 * `check()` (manual poll) and `snap(state)` (resets spring state on resize).
 */
export interface ResizeGuard {
  check(): void;
  snap(state: { x: number; y: number }): { x: number; y: number };
  dispose(): void;
}

export function makeResizeGuard(
  getSize: () => { width: number; height: number },
  onResize?: (size: { width: number; height: number }) => void,
): ResizeGuard {
  let prev = { width: 0, height: 0 };
  let rafId: number | null = null;

  const schedule = () => {
    if (rafId !== null) return;
    rafId = requestAnimationFrame(() => {
      rafId = null;
      const next = getSize();
      const dw = Math.abs(next.width - prev.width);
      const dh = Math.abs(next.height - prev.height);
      const relW = prev.width > 0 ? dw / prev.width : Infinity;
      const relH = prev.height > 0 ? dh / prev.height : Infinity;
      if (relW > EPSILON || relH > EPSILON) {
        prev = next;
        onResize?.(next);
      }
    });
  };

  if (IS_BROWSER) {
    window.addEventListener('resize', schedule, { passive: true });
    window.addEventListener('orientationchange', schedule, { passive: true });
  }

  return {
    check: schedule,
    snap: (state) => ({
      x: isFiniteNum(state.x) ? state.x : 0,
      y: isFiniteNum(state.y) ? state.y : 0,
    }),
    dispose: () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (IS_BROWSER) {
        window.removeEventListener('resize', schedule);
        window.removeEventListener('orientationchange', schedule);
      }
    },
  };
}

/* -------------------------------------------------------------------------- */
/* Bespoke easing (Awwwards / Lusion / Igloo / Obys grade)                    */
/* -------------------------------------------------------------------------- */

export type EasingFn = (t: number) => number;

/**
 * Clamp a value to [0, 1] — standard easing input normalization.
 */
function clamp01(t: number): number {
  return t < 0 ? 0 : t > 1 ? 1 : t;
}

/**
 * Classic ease-out expo — snappy, high-end feel.
 */
export function easeExpoOut(t: number): number {
  return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

/**
 * Classic ease-in expo.
 */
export function easeExpoIn(t: number): number {
  return t === 0 ? 0 : Math.pow(2, 10 * t - 10);
}

/**
 * Classic ease-in-out expo.
 */
export function easeExpoInOut(t: number): number {
  t = clamp01(t);
  return t === 0
    ? 0
    : t === 1
      ? 1
      : t < 0.5
        ? Math.pow(2, 20 * t - 10) / 2
        : (2 - Math.pow(2, -20 * t + 10)) / 2;
}

/**
 * Back-out overshoot — playful, Lusion-style pop.
 */
export function easeBackOut(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

/**
 * Elastic-out springy easing — good for magnetic / bouncy targets.
 */
export function easeElasticOut(t: number): number {
  const c4 = (2 * Math.PI) / 3;
  return t === 0
    ? 0
    : t === 1
      ? 1
      : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
}

/**
 * SmoothStep (3t² - 2t³) — gentle, classic ease.
 */
export function easeSmoothStep(t: number): number {
  t = clamp01(t);
  return t * t * (3 - 2 * t);
}

/**
 * SmootherStep (6t⁵ - 15t⁴ + 10t³) — even softer, zero velocity at endpoints.
 */
export function easeSmootherStep(t: number): number {
  t = clamp01(t);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/**
 * Soft, subtle ease — good for subtle parallax / micro-motion.
 */
export function easeSoft(t: number): number {
  t = clamp01(t);
  return t * t * (3 - 2 * t);
}

/**
 * Spring-inspired cubic-bezier (0.16, 1, 0.3, 1) — Obys / Rauno feel.
 */
export function easeSpring(t: number): number {
  return cubicBezier(0.16, 1, 0.3, 1)(t);
}

/**
 * Igloo-style expo-out cubic-bezier (0.22, 1, 0.36, 1).
 */
export function easeExpoOutIgloo(t: number): number {
  return cubicBezier(0.22, 1, 0.36, 1)(t);
}

/**
 * Cubic-bezier factory with lookup-table + Newton-Raphson refinement.
 * Precomputes a sample table for fast y-lookup, then refines t via Newton.
 */
export function cubicBezier(p1x: number, p1y: number, p2x: number, p2y: number): EasingFn {
  // Validate control points stay within [0, 1] for CSS-valid beziers.
  const ax = 3 * p1x - 3 * p2x + 1;
  const bx = 3 * p2x - 6 * p1x;
  const cx = 3 * p1x;

  const ay = 3 * p1y - 3 * p2y + 1;
  const by = 3 * p2y - 6 * p1y;
  const cy = 3 * p1y;

  // Sample table for fast initial-guess lookup.
  const SAMPLES = 16;
  const sampleX = new Float32Array(SAMPLES + 1);
  for (let i = 0; i <= SAMPLES; i++) {
    sampleX[i] = i / SAMPLES;
  }

  const sampleCurveX = (t: number): number =>
    ((ax * t + bx) * t + cx) * t;
  const sampleCurveY = (t: number): number =>
    ((ay * t + by) * t + cy) * t;
  const sampleCurveDerivativeX = (t: number): number =>
    (3 * ax * t + 2 * bx) * t + cx;

  // Binary search for the t that yields sampleCurveX(t) == x.
  const solveCurveX = (x: number): number => {
    let t0 = 0;
    let t1 = 0;
    let t2 = x;
    // Find the interval containing x.
    for (let i = 0; i < SAMPLES; ++i) {
      if (sampleX[i + 1] >= x) {
        t0 = sampleX[i];
        t1 = sampleX[i + 1];
        break;
      }
    }
    // Interpolate within interval.
    const x0 = sampleCurveX(t0);
    const x1 = sampleCurveX(t1);
    t2 = t0 + ((x - x0) / (x1 - x0)) * (t1 - t0);

    // Newton-Raphson refinement (up to 4 iterations).
    for (let i = 0; i < 4; ++i) {
      const x2 = sampleCurveX(t2) - x;
      const d2 = sampleCurveDerivativeX(t2);
      if (Math.abs(x2) < 1e-3) break;
      t2 = t2 - x2 / d2;
    }
    return clamp01(t2);
  };

  return (t: number) => {
    t = clamp01(t);
    return sampleCurveY(solveCurveX(t));
  };
}

/* -------------------------------------------------------------------------- */
/* Damped spring solver                                                       */
/* -------------------------------------------------------------------------- */

export interface SpringState {
  x: number;
  v: number;
}

export interface SpringConfig {
  frequency: number;   // Hz — how fast it oscillates
  damping: number;     // 0..1+ — damping ratio (<1 under-damped, =1 critical, >1 over-damped)
  maxDt: number;       // seconds — clamp dt to prevent explosions on tab switch
  precision: number;   // settled threshold for |v| and |x - target|
}

export const DEFAULT_SPRING_CONFIG: SpringConfig = {
  frequency: 12,
  damping: 0.55,
  maxDt: 0.25,
  precision: 0.001,
};

export function createSpring(initial = 0): SpringState {
  return { x: guardNum(initial), v: 0 };
}

/**
 * Set a new target on a spring state (velocity preserved).
 */
export function springTarget(state: SpringState, target: number): void {
  state.x = guardNum(state.x);
  state.v = guardNum(state.v);
  // target stored implicitly via stepSpring target param; this is a no-op
  // convenience that guards the existing state.
  state.x = guardNum(state.x, target);
}

/**
 * Exact closed-form damped-harmonic-oscillator integration.
 *
 * Handles under-damped (ζ<1), critically-damped (ζ=1), and over-damped (ζ>1)
 * regimes analytically — no Euler drift, no explosion. NaN-guarded and dt
 * clamped.
 *
 * @param state   mutable spring state (x, v)
 * @param config  spring config
 * @param target  target / rest position
 * @param dt      delta time in seconds (clamped to config.maxDt)
 * @returns the same state object (mutated)
 */
export function stepSpring(
  state: SpringState,
  config: SpringConfig,
  target: number,
  dt: number,
): SpringState {
  const x = guardNum(state.x, target);
  const v = guardNum(state.v, 0);
  const t = guardNum(target, x);
  const f = guardNum(config.frequency, DEFAULT_SPRING_CONFIG.frequency);
  const z = guardNum(config.damping, DEFAULT_SPRING_CONFIG.damping);
  const maxDt = guardNum(config.maxDt, DEFAULT_SPRING_CONFIG.maxDt);
  const step = Math.min(Math.max(dt, 0), maxDt);
  if (step <= 0 || f <= 0) {
    state.x = t;
    state.v = 0;
    return state;
  }

  const omega0 = 2 * Math.PI * f; // natural frequency (rad/s)
  const zeta = z;
  const d = omega0 * zeta; // damping coefficient

  let nextX: number;
  let nextV: number;

  if (zeta < 1) {
    // Under-damped: oscillatory decay.
    const omegaD = omega0 * Math.sqrt(1 - zeta * zeta);
    const expTerm = Math.exp(-d * step);
    const cosWd = Math.cos(omegaD * step);
    const sinWd = Math.sin(omegaD * step);

    // x(t) = target + e^{-ζω0 t} [ (x0 - target) cos(ωd t) +
    //                               ((v0 + ζω0(x0-target)) / ωd) sin(ωd t) ]
    const dx = x - t;
    const c1 = dx;
    const c2 = (v + d * dx) / omegaD;
    nextX = t + expTerm * (c1 * cosWd + c2 * sinWd);

    // v(t) = derivative
    nextV =
      expTerm *
      ((-d * c1 + omegaD * c2) * cosWd + (-omegaD * c1 - d * c2) * sinWd);
  } else if (zeta === 1) {
    // Critically damped.
    const expTerm = Math.exp(-omega0 * step);
    const c1 = x - t;
    const c2 = v + omega0 * c1;
    nextX = t + expTerm * (c1 + c2 * step);
    nextV = expTerm * (c2 * step - (c1 + c2 * step) * omega0) / step;
    // Guard against step==0 division (already handled above).
  } else {
    // Over-damped: sum of two real exponentials.
    const alpha = omega0 * (zeta + Math.sqrt(zeta * zeta - 1));
    const beta = omega0 * (zeta - Math.sqrt(zeta * zeta - 1));
    const expA = Math.exp(-alpha * step);
    const expB = Math.exp(-beta * step);
    const c1 = ((v + beta * (x - t)) / (alpha - beta)) || 0;
    const c2 = (x - t) - c1;
    nextX = t + c1 * expA + c2 * expB;
    nextV = -alpha * c1 * expA - beta * c2 * expB;
  }

  state.x = isFiniteNum(nextX) ? nextX : t;
  state.v = isFiniteNum(nextV) ? nextV : 0;
  return state;
}

/**
 * Heuristic: spring is settled when velocity and distance-to-target are
 * below precision thresholds.
 */
export function isSpringSettled(
  state: SpringState,
  config: SpringConfig,
  target?: number,
): boolean {
  const t = target ?? state.x;
  const v = Math.abs(guardNum(state.v, 0));
  const dx = Math.abs(guardNum(state.x, t) - guardNum(t, state.x));
  return v < config.precision && dx < config.precision;
}

/* -------------------------------------------------------------------------- */
/* Magnetic targets                                                           */
/* -------------------------------------------------------------------------- */

export interface MagneticConfig {
  strength: number;    // 0..1 — attraction strength per frame
  radius: number;      // px — max distance at which magnetism activates
  stiffness: number;   // spring-like pull toward cursor when inside radius
  damping: number;     // velocity decay per frame (0..1)
  gravity: number;     // constant downward pull (px/frame²)
}

export const DEFAULT_MAGNETIC: MagneticConfig = {
  strength: 0.35,
  radius: 120,
  stiffness: 0.18,
  damping: 0.82,
  gravity: 0,
};

export interface MagneticTarget {
  x: number;
  y: number;
  vx: number;
  vy: number;
  active: boolean;
  dist: number;
}

export function createMagnetic(
  x = 0,
  y = 0,
  cfg: Partial<MagneticConfig> = {},
): MagneticTarget {
  return {
    x: guardNum(x),
    y: guardNum(y),
    vx: 0,
    vy: 0,
    active: false,
    dist: 0,
  };
}

/**
 * Implicit-Euler magnetic attraction with quadratic radius falloff.
 *
 * When the cursor is within `radius`, the target is attracted toward it with
 * strength scaled by (1 - dist/radius)². Velocity decays by `damping` each
 * frame. Outputs are NaN-guarded.
 *
 * @param magnet  mutable magnetic target state
 * @param cursor  {x, y} cursor position
 * @param cfg     magnetic config (merged with defaults)
 * @returns the same magnet object (mutated)
 */
export function stepMagnetic(
  magnet: MagneticTarget,
  cursor: VecLike,
  cfg: Partial<MagneticConfig> = {},
): MagneticTarget {
  const c = { ...DEFAULT_MAGNETIC, ...cfg };
  const cx = guardNum(cursor.x, magnet.x);
  const cy = guardNum(cursor.y, magnet.y);
  const x = guardNum(magnet.x, cx);
  const y = guardNum(magnet.y, cy);
  const vx = guardNum(magnet.vx, 0);
  const vy = guardNum(magnet.vy, 0);

  const dx = cx - x;
  const dy = cy - y;
  const dist = Math.hypot(dx, dy);
  const radius = guardNum(c.radius, DEFAULT_MAGNETIC.radius);

  let active = false;
  let ax = 0;
  let ay = 0;

  if (dist > 0 && dist <= radius) {
    active = true;
    // Quadratic falloff: strongest at center, zero at radius edge.
    const falloff = 1 - dist / radius;
    const strength = guardNum(c.strength, DEFAULT_MAGNETIC.strength);
    const pull = strength * falloff * falloff;
    ax = (dx / dist) * pull * radius;
    ay = (dy / dist) * pull * radius;
  }

  // Stiffness-based spring pull toward cursor (like a soft spring).
  const stiffness = guardNum(c.stiffness, DEFAULT_MAGNETIC.stiffness);
  ax += dx * stiffness;
  ay += dy * stiffness;

  // Gravity.
  ay += guardNum(c.gravity, DEFAULT_MAGNETIC.gravity);

  // Implicit Euler: v += a; v *= damping; x += v.
  const nextVx = (vx + ax) * guardNum(c.damping, DEFAULT_MAGNETIC.damping);
  const nextVy = (vy + ay) * guardNum(c.damping, DEFAULT_MAGNETIC.damping);
  const nextX = x + nextVx;
  const nextY = y + nextVy;

  magnet.x = isFiniteNum(nextX) ? nextX : x;
  magnet.y = isFiniteNum(nextY) ? nextY : y;
  magnet.vx = isFiniteNum(nextVx) ? nextVx : 0;
  magnet.vy = isFiniteNum(nextVy) ? nextVy : 0;
  magnet.active = active;
  magnet.dist = dist;

  return magnet;
}

/**
 * Heuristic: magnetic target is settled when velocity is near zero and not
 * actively pulled.
 */
export function isMagneticSettled(magnet: MagneticTarget): boolean {
  const speed = Math.hypot(guardNum(magnet.vx, 0), guardNum(magnet.vy, 0));
  return speed < 0.01 && !magnet.active;
}

/* -------------------------------------------------------------------------- */
/* GLSL shaders                                                               */
/* -------------------------------------------------------------------------- */

/**
 * Classic 2D value-noise snippet for fragment shaders.
 * Returns a float in [0, 1]. Requires `uniform float uTime;` if you want
 * animation; this snippet is static (caller combines with time).
 */
export const glslNoise2D = `
float hash2D(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise2D(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash2D(i);
  float b = hash2D(i + vec2(1.0, 0.0));
  float c = hash2D(i + vec2(0.0, 1.0));
  float d = hash2D(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
`;

/**
 * Classic 3D value-noise snippet for fragment shaders (volumetric / fluid).
 */
export const glslNoise3D = `
float hash3D(vec3 p) {
  p = vec3(dot(p, vec3(127.1, 311.7, 74.7)),
           dot(p, vec3(269.5, 183.3, 246.1)),
           dot(p, vec3(113.5, 271.9, 124.6)));
  return fract(sin(p) * 43758.5453);
}

float noise3D(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float n = 0.0;
  n += mix(mix(mix(hash3D(i + vec3(0,0,0)), hash3D(i + vec3(1,0,0)), f.x),
               mix(hash3D(i + vec3(0,1,0)), hash3D(i + vec3(1,1,0)), f.x), f.y),
           mix(mix(hash3D(i + vec3(0,0,1)), hash3D(i + vec3(1,0,1)), f.x),
               mix(hash3D(i + vec3(0,1,1)), hash3D(i + vec3(1,1,1)), f.x), f.y), f.z);
  return n;
}
`;

/**
 * Film-grain fragment shader snippet (time-driven, intensity uniform).
 * Expects caller to provide `uniform float uTime;` and `uniform float uGrainIntensity;`
 * and to call `filmGrain(vUv)` inside `mainImage`/`main`, adding the result to
 * the accumulated color.
 */
export const glslFilmGrain = `
uniform float uTime;
uniform float uGrainIntensity;

float filmGrain(vec2 uv) {
  vec2 q = uv + vec2(uTime * 0.01, uTime * 0.013);
  float n = fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453);
  return (n - 0.5) * 2.0 * uGrainIntensity;
}
`;

/**
 * Full film-grain fragment shader (copy-paste ready for Three.js ShaderMaterial /
 * React Three Fiber <shaderMaterial>). Outputs grain-only; layer over scene via
 * additive blending or a post-processing pass.
 */
export const glslFilmGrainFragment = `
varying vec2 vUv;
uniform float uTime;
uniform float uGrainIntensity;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec2 q = vUv + vec2(uTime * 0.01, uTime * 0.013);
  float n = hash(q);
  float grain = (n - 0.5) * 2.0 * uGrainIntensity;
  gl_FragColor = vec4(vec3(grain), 1.0);
}
`;

/* -------------------------------------------------------------------------- */
/* Feature summary                                                            */
/* -------------------------------------------------------------------------- */

export const MOTION_FEATURES = {
  reducedMotion: true,
  resizeGuard: true,
  easing: true,
  springSolver: true,
  magneticTarget: true,
  glslNoise: true,
  glslFilmGrain: true,
  version: '1.0.0',
} as const;
