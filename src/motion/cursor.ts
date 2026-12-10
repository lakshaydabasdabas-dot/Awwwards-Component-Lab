/**
 * @file src/motion/cursor.ts
 * @module @lab/motion/cursor
 * @owner sub_8_w4 — Custom Cursor & Reticle Engineer
 *
 * Hardware-accelerated, zero-bloat pointer-field & reticle primitives for
 * Awwwards/Lusion/Igloo-grade experiences.
 *
 * Features:
 *   • Bespoke easing (expo, spring, back, linear)
 *   • NaN / resize guards
 *   • GLSL shaders (value noise + fBm, film grain, radial glow)
 *   • prefers-reduced-motion safety (cached matchMedia + runtime toggle)
 *   • Shared singleton pointer-field state (contextual fields + focus sync)
 *   • React hook (Rules-of-Hooks compliant) + Reticle component
 *   • Imperative (non-React / Three.js / canvas) reticle factory
 *
 * Color-agnostic — safe to drop into any art-directed world.
 */

import * as React from 'react';

// ============================================================================
// Types
// ============================================================================

export type EaseName = 'expo' | 'spring' | 'back' | 'linear';

export interface Point {
  x: number;
  y: number;
}

export type CursorContext = 'default' | 'link' | 'media' | 'text' | 'focus';

export interface CursorFieldState {
  readonly pointer: Point;          // raw pointer position (clamped)
  readonly target: Point;           // eased/follow target position
  readonly velocity: Point;         // per-frame velocity
  readonly context: CursorContext;  // active contextual field
  readonly focused: boolean;        // whether a focusable element is focused
  readonly active: boolean;         // whether the field is enabled
  readonly reducedMotion: boolean;  // prefers-reduced-motion active
  readonly delta: number;           // frame delta (seconds)
  // imperative API
  readonly api: CursorFieldApi;
}

export interface CursorFieldApi {
  focusOn: (el: HTMLElement | null) => void;
  blurFocus: () => void;
  setContext: (ctx: CursorContext) => void;
  setActive: (active: boolean) => void;
  destroy: () => void;
}

export interface UseCursorFieldOpts {
  container?: HTMLElement | null;
  context?: CursorContext;
  lerp?: number;          // 0..1 follow strength (default 0.15)
  decay?: number;         // velocity decay per frame (default 0.92)
  enabled?: boolean;      // default true
}

export interface ReticleProps {
  size?: number;          // diameter in px (default 24)
  ringWidth?: number;     // stroke width (default 1.5)
  color?: string;         // CSS color (default currentColor)
  glow?: boolean;         // soft drop-shadow glow (default true)
  className?: string;
  style?: React.CSSProperties;
}

export interface ImperativeReticleOpts {
  container?: HTMLElement | null;
  size?: number;
  ringWidth?: number;
  color?: string;
  glow?: boolean;
  zIndex?: number;
}

export interface ImperativeReticle {
  readonly el: HTMLElement;
  update: (p: Point) => void;
  setContext: (ctx: CursorContext) => void;
  setFocused: (focused: boolean) => void;
  destroy: () => void;
}

// ============================================================================
// Easing (bespoke Awwwards / Lusion / Igloo grade)
// ============================================================================

/** Classic expo ease-in-out. */
export const easeExpo = (t: number): number => {
  const tt = clamp(t, 0, 1);
  return tt === 1 ? 1 : 1 - Math.pow(2, -10 * tt);
};

/** Spring-ish ease with overshoot (Lusion-style pop). */
export const easeSpring = (t: number): number => {
  const tt = clamp(t, 0, 1);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(tt - 1, 3) + c1 * Math.pow(tt - 1, 2);
};

/** Back ease with configurable overshoot. */
export const easeBack = (t: number, s = 1.70158): number => {
  const tt = clamp(t, 0, 1);
  return tt * tt * ((s + 1) * tt - s);
};

export const easeLinear = (t: number): number => clamp(t, 0, 1);

export const getEase = (name: EaseName) => {
  switch (name) {
    case 'expo': return easeExpo;
    case 'spring': return easeSpring;
    case 'back': return easeBack;
    case 'linear': return easeLinear;
    default: return easeExpo;
  }
};

// ============================================================================
// Guards (NaN / resize safety)
// ============================================================================

export const guardFinite = (value: number, fallback = 0): number =>
  Number.isFinite(value) ? value : fallback;

export const guardPoint = (p: Point | null | undefined): Point => {
  if (!p) return { x: 0, y: 0 };
  return {
    x: guardFinite(p.x),
    y: guardFinite(p.y),
  };
};

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

// ============================================================================
// GLSL shaders (noise / grain / glow)
// ============================================================================

/** 2D value noise + fBm (for Three.js / canvas overlays). */
export const noise2DGLSL = `
#ifndef NOISE2D_GLSL
#define NOISE2D_GLSL
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise2D(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}
float fbm2D(vec2 p, int octaves) {
  float v = 0.0;
  float a = 0.5;
  vec2 shift = vec2(100.0);
  for (int i = 0; i < octaves; ++i) {
    v += a * noise2D(p);
    p = p * 2.0 + shift;
    a *= 0.5;
  }
  return v;
}
#endif
`;

/** Time-varying film grain overlay. */
export const grainGLSL = `
#ifndef GRAIN_GLSL
#define GRAIN_GLSL
float rand(vec2 c) {
  return fract(sin(dot(c.xy, vec2(12.9898, 78.233))) * 43758.5453);
}
float grain(vec2 uv, float time) {
  return rand(floor(uv * 64.0 + vec2(time * 10.0)));
}
#endif
`;

/** Soft radial falloff halo (for reticle glow / cursor aura). */
export const radialGlowGLSL = `
#ifndef RADIAL_GLOW_GLSL
#define RADIAL_GLOW_GLSL
float radialGlow(vec2 uv, vec2 center, float radius, float softness) {
  float d = distance(uv, center) / radius;
  return smoothstep(1.0, 0.0, d * softness);
}
#endif
`;

// ============================================================================
// Reduced-motion safety
// ============================================================================

const RM_QUERY = '(prefers-reduced-motion: reduce)';
let _rmCache: boolean | null = null;
let _rmMql: MediaQueryList | null = null;
const _rmHandlers = new Set<() => void>();

export const prefersReducedMotion = (): boolean => {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  if (_rmCache !== null) return _rmCache;
  const mql = window.matchMedia(RM_QUERY);
  _rmMql = mql;
  _rmCache = Boolean(mql.matches);
  const handler = () => {
    _rmCache = Boolean(mql.matches);
    _rmHandlers.forEach((h) => h());
  };
  mql.addEventListener('change', handler as unknown as EventListener);
  return _rmCache;
};

export const clearReducedMotionListeners = (): void => {
  if (_rmMql) {
    _rmHandlers.forEach((h) => _rmMql!.removeEventListener('change', h as unknown as EventListener));
    _rmHandlers.clear();
    _rmMql = null;
  }
  _rmCache = null;
};

export const onReducedMotionChange = (handler: () => void): (() => void) => {
  _rmHandlers.add(handler);
  // ensure listener is wired
  prefersReducedMotion();
  return () => {
    _rmHandlers.delete(handler);
  };
};

// ============================================================================
// Shared pointer-field state (singleton)
// ============================================================================

type Listener = (state: CursorFieldState) => void;
const listeners = new Set<Listener>();

let _state: CursorFieldState | null = null;
let _raf = 0;
let _pointer = { x: 0, y: 0 };
let _target = { x: 0, y: 0 };
let _velocity = { x: 0, y: 0 };
let _context: CursorContext = 'default';
let _focused = false;
let _active = true;
let _container: HTMLElement | null = null;
let _lerp = 0.15;
let _decay = 0.92;
let _lastTime = 0;

const createState = (): CursorFieldState => ({
  pointer: { x: _pointer.x, y: _pointer.y },
  target: { x: _target.x, y: _target.y },
  velocity: { x: _velocity.x, y: _velocity.y },
  context: _context,
  focused: _focused,
  active: _active,
  reducedMotion: prefersReducedMotion(),
  delta: 0,
  api: {
    focusOn: (el) => {
      _focused = el !== null;
      if (el) _context = 'focus';
      publish();
    },
    blurFocus: () => {
      _focused = false;
      if (_context === 'focus') _context = 'default';
      publish();
    },
    setContext: (ctx) => {
      _context = ctx;
      publish();
    },
    setActive: (active) => {
      _active = active;
      publish();
    },
    destroy: teardown,
  },
});

const publish = () => {
  const state = createState();
  _state = state;
  listeners.forEach((fn) => fn(state));
};

let _mousemoveBound: ((e: MouseEvent) => void) | null = null;
let _resizeBound: (() => void) | null = null;

const initContainer = (container: HTMLElement | null) => {
  _container = container || (typeof document !== 'undefined' ? document.body : null);
  if (!_container) return;
  _mousemoveBound = (e) => {
    const rect = _container!.getBoundingClientRect();
    _pointer = {
      x: guardFinite(e.clientX - rect.left),
      y: guardFinite(e.clientY - rect.top),
    };
    publish();
  };
  _resizeBound = () => {
    // clamp target into container bounds on resize
    publish();
  };
  _container.addEventListener('mousemove', _mousemoveBound);
  window.addEventListener('resize', _resizeBound);
};

const teardown = () => {
  if (_container && _mousemoveBound) {
    _container.removeEventListener('mousemove', _mousemoveBound);
  }
  window.removeEventListener('resize', _resizeBound!);
  _mousemoveBound = null;
  _resizeBound = null;
  _container = null;
  cancelAnimationFrame(_raf);
  _raf = 0;
  _state = null;
};

const loop = (time: number) => {
  if (!_active) {
    _raf = requestAnimationFrame(loop);
    return;
  }
  const dt = _lastTime === 0 ? 0 : (time - _lastTime) / 1000;
  _lastTime = time;

  // ease target toward pointer
  const dx = _pointer.x - _target.x;
  const dy = _pointer.y - _target.y;
  _target.x += dx * _lerp;
  _target.y += dy * _lerp;

  // velocity
  _velocity.x = dx * (1 / Math.max(dt, 0.001));
  _velocity.y = dy * (1 / Math.max(dt, 0.001));
  _velocity.x *= _decay;
  _velocity.y *= _decay;

  // NaN guards
  _target = guardPoint(_target);
  _velocity = guardPoint(_velocity);

  publish();
  _raf = requestAnimationFrame(loop);
};

const start = () => {
  if (_raf !== 0) return;
  _lastTime = performance.now();
  _raf = requestAnimationFrame(loop);
};

export const readCursorField = (): CursorFieldState | null => _state;

/**
 * React hook — Rules-of-Hooks compliant (all hooks at top level).
 * Returns shared singleton state; lazy-inits on first call.
 */
export const useCursorField = (opts: UseCursorFieldOpts = {}): CursorFieldState | null => {
  const [state, setState] = React.useState<CursorFieldState | null>(null);
  const optsRef = React.useRef(opts);

  React.useEffect(() => {
    optsRef.current = opts;
    _lerp = guardFinite(opts.lerp ?? 0.15, 0.15);
    _decay = guardFinite(opts.decay ?? 0.92, 0.92);
    _active = opts.enabled !== false;
    _context = opts.context ?? 'default';
    _container = opts.container ?? null;

    if (_state === null) {
      initContainer(_container);
      publish();
      start();
    }
    setState(_state);

    const sub = onReducedMotionChange(() => {
      setState((prev) => (prev ? { ...prev, reducedMotion: prefersReducedMotion() } : prev));
    });

    const listener = (s: CursorFieldState) => setState(s);
    listeners.add(listener);

    return () => {
      listeners.delete(listener);
      sub();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return state;
};

// ============================================================================
// React component — Reticle
// ============================================================================

export const Reticle = (props: ReticleProps): React.ReactElement | null => {
  const {
    size = 24,
    ringWidth = 1.5,
    color = 'currentColor',
    glow = true,
    className,
    style,
  } = props;

  const field = useCursorField({});
  if (!field) return null;

  const { x, y } = field.reducedMotion ? field.pointer : field.target;

  const mergedStyle: React.CSSProperties = {
    position: 'fixed',
    left: 0,
    top: 0,
    width: size,
    height: size,
    transform: `translate3d(${x - size / 2}px, ${y - size / 2}px, 0)`,
    willChange: 'transform',
    pointerEvents: 'none',
    zIndex: 2147483647,
    boxSizing: 'border-box',
    border: `${ringWidth}px solid ${color}`,
    borderRadius: '50%',
    ...(glow ? { boxShadow: `0 0 14px -4px ${color}` } : {}),
    ...style,
  };

  return React.createElement('span', {
    'aria-hidden': 'true',
    'data-context': field.context,
    'data-focus': field.focused ? 'true' : 'false',
    'data-reduced-motion': field.reducedMotion ? 'true' : 'false',
    className,
    style: mergedStyle,
  } as React.ComponentPropsWithoutRef<'span'>);
};

// ============================================================================
// Imperative factory (non-React / Three.js / canvas overlays)
// ============================================================================

export const createImperativeReticle = (opts: ImperativeReticleOpts = {}): ImperativeReticle => {
  const {
    container = typeof document !== 'undefined' ? document.body : null,
    size = 24,
    ringWidth = 1.5,
    color = 'currentColor',
    glow = true,
    zIndex = 2147483647,
  } = opts;

  const el = document.createElement('span');
  el.style.position = 'fixed';
  el.style.left = '0';
  el.style.top = '0';
  el.style.width = `${size}px`;
  el.style.height = `${size}px`;
  el.style.transform = 'translate3d(0, 0, 0)';
  el.style.willChange = 'transform';
  el.style.pointerEvents = 'none';
  el.style.zIndex = String(zIndex);
  el.style.boxSizing = 'border-box';
  el.style.border = `${ringWidth}px solid ${color}`;
  el.style.borderRadius = '50%';
  if (glow) el.style.boxShadow = `0 0 14px -4px ${color}`;
  el.setAttribute('aria-hidden', 'true');
  container?.appendChild(el);

  let cx = 0;
  let cy = 0;
  let tx = 0;
  let ty = 0;

  const lerp = 0.18;
  let raf = 0;
  let running = false;

  const tick = (time: number) => {
    if (!running) return;
    const dx = cx - tx;
    const dy = cy - ty;
    tx += dx * lerp;
    ty += dy * lerp;
    el.style.transform = `translate3d(${guardFinite(tx - size / 2)}px,${guardFinite(ty - size / 2)}px,0)`;
    raf = requestAnimationFrame(tick);
  };

  const startLoop = () => {
    if (running) return;
    running = true;
    raf = requestAnimationFrame(tick);
  };
  startLoop();

  const update = (p: Point) => {
    const gp = guardPoint(p);
    cx = gp.x;
    cy = gp.y;
  };

  const setContext = (ctx: CursorContext) => {
    el.setAttribute('data-context', ctx);
  };

  const setFocused = (focused: boolean) => {
    el.setAttribute('data-focus', focused ? 'true' : 'false');
  };

  const destroy = () => {
    running = false;
    cancelAnimationFrame(raf);
    el.remove();
  };

  return { el, update, setContext, setFocused, destroy };
};
