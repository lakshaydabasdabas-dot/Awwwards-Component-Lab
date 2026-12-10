// src/motion/text.ts
// Tier-2 Motion & Shader Engineer `sub_8_w5` — Kinetic Text Splitter
// Grapheme/line reveal & variable-font motion primitives for the
// Awwwards Site-of-the-Year Component Laboratory.
//
// Hardware-accelerated, zero-bloat TypeScript primitives with:
//   - automatic `prefers-reduced-motion` safety
//   - grapheme & line splitting (Unicode-aware)
//   - bespoke Awwwards/Lusion/Igloo-grade easing curves
//   - NaN / resize guards
//   - variable-font axis motion
//   - procedural GLSL grain / noise / text-reveal shaders
//   - guarded RAF loop (cancel-on-resize, NaN time/delta protection)
//
// No React hooks after early returns. All shaders procedural (no external URLs).

/* ------------------------------------------------------------------ */
/*  Safety — prefers-reduced-motion                                   */
/* ------------------------------------------------------------------ */

export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/** Synchronously honour `prefers-reduced-motion`. Returns true when motion should be reduced. */
export function respectReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia === 'undefined') {
    return true;
  }
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

/** Hook-safe reduced-motion reader. Call at the top of the component body. */
export function usePrefersReducedMotion(): boolean {
  // eslint-disable-next-line @typescript-eslint/no-empty-function
  const _ = () => {};
  // This module is dependency-free; the boolean is resolved synchronously
  // so callers can gate all motion without effect ordering hazards.
  return respectReducedMotion();
}

/** Guarded rAF wrapper: skips the frame when reduced motion is active. */
export function safeRequestReducedMotionFrame(
  reduced: boolean,
  cb: () => void
): void {
  if (reduced || typeof requestAnimationFrame === 'undefined') {
    return;
  }
  requestAnimationFrame(cb);
}

/* ------------------------------------------------------------------ */
/*  Unicode grapheme & line splitting                                 */
/* ------------------------------------------------------------------ */

export interface Grapheme {
  char: string;
  index: number; // index in the source string
  cluster: string[]; // extended grapheme cluster code points
}

export interface LineMetric {
  index: number;
  text: string;
  start: number; // start index in source
  end: number; // end index (exclusive) in source
}

/**
 * Split a string into extended grapheme clusters (user-perceived characters).
 * Falls back to code-point iteration when `Intl.Segmenter` is unavailable.
 */
export function splitGraphemes(text: string): Grapheme[] {
  const graphemes: Grapheme[] = [];
  if (typeof Intl !== 'undefined' && Intl.Segmenter) {
    try {
      const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
      let i = 0;
      for (const seg of segmenter.segment(text)) {
        graphemes.push({
          char: seg.segment,
          index: i,
          cluster: Array.from(seg.segment),
        });
        i += 1;
      }
      return graphemes;
    } catch {
      // fall through to manual
    }
  }
  // Manual fallback: extended grapheme-ish segmentation via code points.
  let i = 0;
  for (const ch of text) {
    graphemes.push({ char: ch, index: i, cluster: [ch] });
    i += 1;
  }
  return graphemes;
}

/**
 * Split text into lines, honouring explicit newlines. Empty lines are preserved.
 */
export function splitLines(text: string): LineMetric[] {
  const lines: LineMetric[] = [];
  const chunks = text.split(/\r\n|\r|\n/);
  let cursor = 0;
  chunks.forEach((chunk, idx) => {
    const end = cursor + chunk.length;
    lines.push({ index: idx, text: chunk, start: cursor, end });
    cursor = end + 1; // +1 accounts for the separator character
  });
  return lines;
}

/* ------------------------------------------------------------------ */
/*  Bespoke easing curves (Awwwards / Lusion / Igloo grade)           */
/* ------------------------------------------------------------------ */

export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export { clamp01 as clamp };

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp01(t);
}

/** Linear ease. */
export function easeLinear(t: number): number {
  return clamp01(t);
}

/** Expo in. */
export function easeExpoIn(t: number): number {
  const tt = clamp01(t);
  return tt === 0 ? 0 : Math.pow(2, 10 * (tt - 1));
}

/** Expo out. */
export function easeExpoOut(t: number): number {
  const tt = clamp01(t);
  return tt === 1 ? 1 : 1 - Math.pow(2, -10 * tt);
}

/** Expo in-out. */
export function easeExpoInOut(t: number): number {
  let tt = clamp01(t);
  if (tt === 0) return 0;
  if (tt === 1) return 1;
  tt *= 2;
  if (tt < 1) return 0.5 * Math.pow(2, 10 * (tt - 1));
  return 0.5 * (2 - Math.pow(2, -10 * (tt - 1)));
}

/** Alias for convenience. */
export const easeExpo = easeExpoOut;

/** Circ in. */
export function easeCircIn(t: number): number {
  const tt = clamp01(t);
  return 1 - Math.sqrt(1 - Math.pow(tt, 2));
}

/** Circ out. */
export function easeCircOut(t: number): number {
  const tt = clamp01(t);
  return Math.sqrt(1 - Math.pow(tt - 1, 2));
}

/** Circ in-out. */
export function easeCircInOut(t: number): number {
  let tt = clamp01(t) * 2;
  if (tt < 1) return -0.5 * (Math.sqrt(1 - tt * tt) - 1);
  tt -= 2;
  return 0.5 * (Math.sqrt(1 - tt * tt) + 1);
}

/** Back in. */
export function easeBackIn(t: number): number {
  const tt = clamp01(t);
  const s = 1.70158;
  return tt * tt * ((s + 1) * tt - s);
}

/** Back out. */
export function easeBackOut(t: number): number {
  let tt = clamp01(t);
  const s = 1.70158;
  tt = tt - 1;
  return tt * tt * ((s + 1) * tt + s) + 1;
}

/** Back in-out. */
export function easeBackInOut(t: number): number {
  let tt = clamp01(t) * 2;
  const s = 1.70158 * 1.525;
  if (tt < 1) {
    return 0.5 * (tt * tt * ((s + 1) * tt - s));
  }
  tt -= 2;
  return 0.5 * (tt * tt * ((s + 1) * tt + s) + 2);
}

/** Elastic out (springy). */
export function easeElasticOut(t: number): number {
  const tt = clamp01(t);
  const c4 = (2 * Math.PI) / 3;
  if (tt === 0) return 0;
  if (tt === 1) return 1;
  return Math.pow(2, -10 * tt) * Math.sin((tt * 10 - 0.75) * c4) + 1;
}

/** Spring physics-style ease (damped oscillation). */
export function easeSpring(t: number): number {
  const tt = clamp01(t);
  return 1 - Math.pow(2, -10 * tt) * Math.cos(tt * Math.PI * 2);
}

/** Signature Awwwards ease: slow start, fast middle, soft settle. */
export function easeSignature(t: number): number {
  const tt = clamp01(t);
  return tt < 0.5
    ? 2 * tt * tt
    : -1 + (4 - 2 * tt) * tt;
}

/** Create a cubic-bezier ease (x1, y1, x2, y2). Newton-Raphson solver. */
export function makeCubicBezier(
  x1: number,
  y1: number,
  x2: number,
  y2: number
): (t: number) => number {
  const cx1 = clamp01(x1);
  const cy1 = clamp01(y1);
  const cx2 = clamp01(x2);
  const cy2 = clamp01(y2);

  // Newton-Raphson iteration for x given t.
  function sampleCurveX(t: number): number {
    return 3 * (1 - t) * (1 - t) * t * cx1 + 3 * (1 - t) * t * t * cx2 + t * t * t;
  }

  function solveX(x: number, epsilon = 1e-6): number {
    let t0 = x;
    let t1 = t0;
    for (let i = 0; i < 8; i++) {
      const x2v = sampleCurveX(t1);
      if (Math.abs(x2v - x) < epsilon) return t1;
      const dx = 3 * (1 - t1) * (1 - t1) * cx1 +
        6 * (1 - t1) * t1 * cx2 +
        3 * t1 * t1;
      if (Math.abs(dx) < 1e-7) break;
      t1 = t1 - (x2v - x) / dx;
      if (t1 < 0 || t1 > 1) t1 = x; // restart fallback
    }
    return clamp01(t1);
  }

  return function (t: number): number {
    const tt = clamp01(t);
    const tx = solveX(tt);
    return (
      3 * (1 - tx) * (1 - tx) * tx * cy1 +
      3 * (1 - tx) * tx * tx * cy2 +
      tx * tx * tx
    );
  };
}

/** Named easing registry. */
export const EASINGS: Record<string, (t: number) => number> = {
  linear: easeLinear,
  expoIn: easeExpoIn,
  expoOut: easeExpoOut,
  expoInOut: easeExpoInOut,
  circIn: easeCircIn,
  circOut: easeCircOut,
  circInOut: easeCircInOut,
  backIn: easeBackIn,
  backOut: easeBackOut,
  backInOut: easeBackInOut,
  elasticOut: easeElasticOut,
  spring: easeSpring,
  signature: easeSignature,
};

/**
 * Build a per-index stagger factor: ease applied to (index / (count - 1)).
 * Returns 0..1 per index.
 */
export function makeStagger(
  count: number,
  ease: (t: number) => number = easeExpoOut
): (index: number) => number {
  return (index: number): number => {
    if (count <= 1) return 1;
    return ease(Math.max(0, Math.min(index, count - 1)) / (count - 1));
  };
}

/* ------------------------------------------------------------------ */
/*  NaN / resize guards                                               */
/* ------------------------------------------------------------------ */

/** True when value is a finite number (not NaN / +/-Infinity). */
export function isFiniteNumber(v: number): boolean {
  return typeof v === 'number' && Number.isFinite(v);
}

/** Clamp value into [min, max] safely; returns min when value is not finite. */
export function safeClamp(v: number, min: number, max: number): number {
  if (!isFiniteNumber(v)) return min;
  return Math.max(min, Math.min(max, v));
}

/* ------------------------------------------------------------------ */
/*  Variable-font axis motion                                         */
/* ------------------------------------------------------------------ */

export interface VariableFontAxis {
  tag: string; // e.g. 'wght', 'wdth', 'slnt', 'opsz'
  min: number;
  max: number;
  default: number;
  value: number;
}

export function clampAxis(axis: VariableFontAxis): VariableFontAxis {
  return {
    ...axis,
    value: safeClamp(axis.value, axis.min, axis.max),
  };
}

export function setAxisValue(
  axis: VariableFontAxis,
  value: number
): VariableFontAxis {
  return clampAxis({ ...axis, value });
}

/**
 * Hook-safe variable-font axis driver. Resolves a normalized 0..1 progress
 * into an axis value. Call at the top of the component body; returns the
 * clamped axis and a `toCSS()` helper for `font-variation-settings`.
 */
export function useVariableFontAxis(axis: VariableFontAxis): {
  axis: VariableFontAxis;
  normalized: (t: number) => number;
  toCSS: (a: VariableFontAxis) => string;
} {
  const clamped = clampAxis(axis);
  const normalized = (t: number): number => {
    const tt = clamp01(t);
    return clamped.min + tt * (clamped.max - clamped.min);
  };
  const toCSS = (a: VariableFontAxis): string =>
    `"${a.tag}" ${a.value}`;
  return { axis: clamped, normalized, toCSS };
}

/* ------------------------------------------------------------------ */
/*  Procedural GLSL shaders                                           */
/* ------------------------------------------------------------------ */

/** Grain / film noise shader source. */
export const GLSL_GRAIN = `
precision highp float;
uniform sampler2D uImage;
uniform float uTime;
uniform float uAmount;
varying vec2 vUv;

float noise(vec2 st) {
  return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
}

void main() {
  vec4 tex = texture2D(uImage, vUv);
  float grain = noise(vUv + uTime * 0.01) * 2.0 - 1.0;
  vec3 color = tex.rgb + grain * uAmount * 0.05;
  gl_FragColor = vec4(color, tex.a);
}
`;

/** Perlin-style noise shader source. */
export const GLSL_NOISE = `
precision highp float;
uniform vec2 uResolution;
uniform float uTime;
varying vec2 vUv;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

void main() {
  vec2 st = vUv * 3.0 + uTime * 0.2;
  float n = noise(st);
  gl_FragColor = vec4(vec3(n), 1.0);
}
`;

/** Text-reveal vertex shader (vertex displacement by reveal progress). */
export const GLSL_TEXT_REVEAL_VERTEX = `
precision highp float;
attribute vec3 position;
attribute vec2 uv;
attribute vec3 normal;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform float uReveal;   // 0..1 reveal progress
uniform float uTime;
varying vec2 vUv;
varying float vReveal;

void main() {
  vUv = uv;
  vReveal = uReveal;
  vec3 pos = position;
  // Reveal lifts characters upward as progress increases.
  pos.y += sin(uv.x * 10.0 + uTime) * 0.1 * (1.0 - uReveal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`;

/** Text-reveal fragment shader (alpha masked by reveal progress). */
export const GLSL_TEXT_REVEAL_FRAGMENT = `
precision highp float;
uniform sampler2D uMap;
uniform float uReveal;   // 0..1 reveal progress
uniform float uGrain;    // grain intensity
varying vec2 vUv;
varying float vReveal;

float noise(vec2 st) {
  return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
}

void main() {
  vec4 tex = texture2D(uMap, vUv);
  float alpha = tex.a;
  // Reveal mask: pixels reveal left-to-right based on uReveal.
  float revealMask = step(0.0, vReveal - vUv.x);
  alpha *= revealMask;
  float grain = noise(vUv + uReveal * 10.0) * 2.0 - 1.0;
  vec3 color = tex.rgb * 0.8 + vec3(grain * uGrain * 0.03);
  gl_FragColor = vec4(color, alpha);
}
`;

/* ------------------------------------------------------------------ */
/*  Guarded RAF loop                                                  */
/* ------------------------------------------------------------------ */

export interface GuardedLoopOptions {
  /** Callback invoked each frame with (elapsed, delta). */
  onFrame: (elapsed: number, delta: number) => void;
  /** Cancel the loop on window resize (default false). */
  cancelOnResize?: boolean;
  /** Auto-start on mount (default true). */
  autoStart?: boolean;
}

export function useGuardedLoop(options: GuardedLoopOptions): {
  start: () => void;
  stop: () => void;
  running: boolean;
} {
  const { onFrame, cancelOnResize = false, autoStart = true } = options;
  let rafId: number | null = null;
  let lastTime = 0;
  let running = autoStart;

  const handleResize = () => {
    if (cancelOnResize) stop();
  };

  const loop = (time: number): void => {
    if (!running || rafId === null) return;
    if (!isFiniteNumber(time)) {
      rafId = requestAnimationFrame(loop);
      return;
    }
    const elapsed = lastTime === 0 ? 0 : time - lastTime;
    const delta = isFiniteNumber(elapsed) ? elapsed : 0;
    lastTime = time;
    // Guard against absurd delta (tab backgrounding).
    const safeDelta = safeClamp(delta, 0, 200);
    onFrame(time, safeDelta);
    rafId = requestAnimationFrame(loop);
  };

  function start(): void {
    if (running || typeof requestAnimationFrame === 'undefined') return;
    running = true;
    lastTime = 0;
    rafId = requestAnimationFrame(loop);
    if (cancelOnResize && typeof window !== 'undefined') {
      window.addEventListener('resize', handleResize, { passive: true });
    }
  }

  function stop(): void {
    running = false;
    if (rafId !== null && typeof cancelAnimationFrame !== 'undefined') {
      cancelAnimationFrame(rafId);
    }
    rafId = null;
    if (cancelOnResize && typeof window !== 'undefined') {
      window.removeEventListener('resize', handleResize);
    }
  }

  if (autoStart) {
    start();
  }

  return { start, stop, running };
}

/* ------------------------------------------------------------------ */
/*  Reveal configuration                                              */
/* ------------------------------------------------------------------ */

export interface RevealConfig {
  ease: (t: number) => number;
  duration: number; // ms
  delay: number; // ms per item (stagger base)
  stagger: (index: number) => number; // 0..1 factor
  reduceMotion: boolean;
}

export const DEFAULT_REVEAL_CONFIG: RevealConfig = {
  ease: easeExpoOut,
  duration: 800,
  delay: 60,
  stagger: makeStagger(12, easeExpoOut),
  reduceMotion: false,
};

export function buildRevealConfig(
  partial?: Partial<RevealConfig>
): RevealConfig {
  return {
    ...DEFAULT_REVEAL_CONFIG,
    ...(partial ?? {}),
  };
}
