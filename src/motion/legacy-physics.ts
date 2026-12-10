/**
 * @fileoverview src/motion/physics.ts
 *
 * Reusable damped-spring and magnetic-cursor-pull utilities for CTAs, cards,
 * and docks. Pure TypeScript, dependency-free, with `prefers-reduced-motion`
 * fallbacks. Safe to import in any JS/TS context (no React at the top level);
 * optional React hook wrappers are re-exported from `src/motion/hooks.ts`.
 *
 * Solver: semi-implicit Euler integration of a mass-spring-damper (Hooke's law
 * toward a target + linear damping). Magnetic pull adds an inverse-distance
 * attraction force toward the cursor with a configurable falloff radius.
 */

export interface Vector2 {
  x: number;
  y: number;
}

export interface SpringOptions {
  /** Hooke's stiffness constant (higher = snappier return to target). */
  stiffness: number;
  /** Damping coefficient (higher = less oscillation, slower settle). */
  damping: number;
  /** Mass of the moving element. */
  mass: number;
  /** Threshold below which position+velocity is considered settled. */
  precision: number;
}

export interface SpringState {
  position: Vector2;
  velocity: Vector2;
  target: Vector2;
  /** True while the spring is still animating. */
  active: boolean;
}

export const DEFAULT_SPRING: SpringOptions = {
  stiffness: 120,
  damping: 22,
  mass: 1,
  precision: 0.01,
};

/** Presets tuned for common UI patterns. */
export const SPRING_PRESETS = {
  cta: { stiffness: 150, damping: 26, mass: 1, precision: 0.01 },
  card: { stiffness: 100, damping: 18, mass: 1, precision: 0.01 },
  dock: { stiffness: 170, damping: 30, mass: 1, precision: 0.01 },
} as const satisfies Record<string, SpringOptions>;

export interface MagneticOptions {
  /** Maximum radius (px) within which the cursor exerts attraction. */
  radius: number;
  /** Strength of the pull force. */
  strength: number;
  /** How fast attraction falls off with distance (0 = linear, 1 = inverse). */
  falloff: number;
  /** Cap the max pull force per frame. */
  maxForce: number;
  /** Damping applied to the magnetic velocity. */
  damping: number;
}

export const DEFAULT_MAGNETIC: MagneticOptions = {
  radius: 120,
  strength: 0.18,
  falloff: 0.6,
  maxForce: 6,
  damping: 0.72,
};

export const MAGNETIC_PRESETS = {
  cta: { radius: 140, strength: 0.22, falloff: 0.5, maxForce: 7, damping: 0.7 },
  card: { radius: 100, strength: 0.14, falloff: 0.7, maxForce: 5, damping: 0.75 },
  dock: { radius: 160, strength: 0.26, falloff: 0.4, maxForce: 9, damping: 0.65 },
} as const satisfies Record<string, MagneticOptions>;

/* -------------------------------------------------------------------------- */
/*  prefers-reduced-motion                                                    */
/* -------------------------------------------------------------------------- */

/**
 * SSR-safe check for the prefers-reduced-motion media query. Returns false
 * when `window`/`matchMedia` is unavailable (e.g. during server render).
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  const mql: any = window.matchMedia("(prefers-reduced-motion: reduce)");
  return !!mql.matches;
}

/**
 * Listen for prefers-reduced-motion changes. Returns an unsubscribe fn.
 * No-op in non-browser environments.
 */
export function onReducedMotionChange(handler: (matches: boolean) => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const mql: any = window.matchMedia("(prefers-reduced-motion: reduce)");
  const listener = (event: any) => handler(!!event.matches);
  const add = mql.addEventListener ?? mql.addListener;
  const remove = mql.removeEventListener ?? mql.removeListener;
  if (add) {
    add.call(mql, "change", listener);
  }
  return () => {
    if (remove) {
      remove.call(mql, "change", listener);
    }
  };
}

/* -------------------------------------------------------------------------- */
/*  Damped spring solver (mass-spring-damper)                                 */
/* -------------------------------------------------------------------------- */

/**
 * A single 2D damped spring. Call `step(dt)` each frame; it integrates the
 * position toward `target` using Hooke's law + linear damping. `active` is
 * true until both position error and velocity fall below `precision`.
 */
export class Spring2D implements SpringState {
  public position: Vector2;
  public velocity: Vector2;
  public target: Vector2;
  public active: boolean;

  private readonly opts: SpringOptions;

  constructor(x = 0, y = 0, opts: Partial<SpringOptions> = {}) {
    const merged = { ...DEFAULT_SPRING, ...opts };
    this.opts = merged;
    this.position = { x, y };
    this.velocity = { x: 0, y: 0 };
    this.target = { x, y };
    this.active = false;
  }

  /** Instantly move position, velocity, and target to (x, y) and settle. */
  snap(x: number, y: number): void {
    this.position = { x, y };
    this.target = { x, y };
    this.velocity = { x: 0, y: 0 };
    this.active = false;
  }

  /** Set the spring goal. The spring will begin moving on the next step. */
  setTarget(x: number, y: number): void {
    this.target = { x, y };
    if (!this.active) this.active = true;
  }

  /** Set the spring goal from a Vector2. */
  setTargetV(v: Vector2): void {
    this.setTarget(v.x, v.y);
  }

  /**
   * Advance the simulation by `dt` seconds. Returns `true` while still active.
   * When `prefersReducedMotion()` is true, snaps immediately and settles.
   */
  step(dt: number): boolean {
    if (prefersReducedMotion()) {
      this.snap(this.target.x, this.target.y);
      return false;
    }

    const { stiffness, damping, mass, precision } = this.opts;
    const invMass = 1 / Math.max(mass, 0.001);

    // Hooke's law: F = -k * (pos - target)  (force pulls toward target)
    const fx = -stiffness * (this.position.x - this.target.x);
    const fy = -stiffness * (this.position.y - this.target.y);

    // Semi-implicit Euler integration.
    const ax = fx * invMass;
    const ay = fy * invMass;
    this.velocity.x += ax * dt;
    this.velocity.y += ay * dt;

    // Linear damping.
    const drag = 1 - damping * dt;
    this.velocity.x *= drag;
    this.velocity.y *= drag;

    this.position.x += this.velocity.x * dt;
    this.position.y += this.velocity.y * dt;

    const errorX = this.position.x - this.target.x;
    const errorY = this.position.y - this.target.y;
    const settled =
      Math.abs(errorX) < precision &&
      Math.abs(errorY) < precision &&
      Math.abs(this.velocity.x) < precision &&
      Math.abs(this.velocity.y) < precision;

    this.active = !settled;
    return this.active;
  }

  /** Clone current state as a plain object. */
  getState(): SpringState {
    return {
      position: { ...this.position },
      velocity: { ...this.velocity },
      target: { ...this.target },
      active: this.active,
    };
  }

  /** Whether the spring has settled at its target. */
  isSettled(): boolean {
    return !this.active;
  }
}

/**
 * Factory: creates a `Spring2D` driven by a RAF loop. Returns `{ spring,
 * start, stop, step }`. Useful when you don't want to manage the loop yourself.
 */
export function createSpringLoop(
  x: number,
  y: number,
  opts: Partial<SpringOptions> = {},
  onFrame?: (state: SpringState) => void,
) {
  const spring = new Spring2D(x, y, opts);
  let raf: number | null = null;
  let running = false;

  const loop = () => {
    const active = spring.step(1 / 60);
    onFrame?.(spring.getState());
    if (active) {
      raf = requestAnimationFrame(loop);
    } else {
      running = false;
      raf = null;
    }
  };

  const start = () => {
    if (!running) {
      running = true;
      raf = requestAnimationFrame(loop);
    }
    return spring;
  };

  const stop = () => {
    if (raf !== null) {
      cancelAnimationFrame(raf);
      raf = null;
      running = false;
    }
  };

  return { spring, start, stop, step: spring.step.bind(spring) };
}

/* -------------------------------------------------------------------------- */
/*  Magnetic cursor pull                                                      */
/* -------------------------------------------------------------------------- */

/**
 * Computes a magnetic attraction force vector from `position` toward `cursor`
 * that falls off with distance inside `radius`. Returns { x, y } force.
 * Zero force outside the radius.
 */
export function magneticForce(
  position: Vector2,
  cursor: Vector2,
  opts: Partial<MagneticOptions> = {},
): Vector2 {
  const o = { ...DEFAULT_MAGNETIC, ...opts };
  const dx = cursor.x - position.x;
  const dy = cursor.y - position.y;
  const dist = Math.hypot(dx, dy);
  if (dist === 0 || dist > o.radius) return { x: 0, y: 0 };

  const t = dist / o.radius; // 0 at cursor, 1 at radius edge
  // Falloff: blend linear (1-t) with inverse (1/t^falloff) via `falloff` param.
  const linearFalloff = 1 - t;
  const inverseFalloff = dist > 0 ? Math.pow(Math.max(dist, 1) / o.radius, -o.falloff) : 1;
  const fade = linearFalloff * (1 - o.falloff) + inverseFalloff * o.falloff;

  const force = (o.strength * fade) / Math.max(dist, 1);
  const capped = Math.min(force, o.maxForce);

  const nx = dx / dist;
  const ny = dy / dist;
  return { x: nx * capped, y: ny * capped };
}

/**
 * A 2D magnetic mover: each frame, adds magneticForce toward the cursor to an
 * internal velocity (damped), then integrates position. Works with or without
 * an accompanying Spring2D.
 */
export class MagneticMover {
  public position: Vector2;
  public velocity: Vector2;
  public active: boolean;

  private readonly opts: MagneticOptions;

  constructor(x = 0, y = 0, opts: Partial<MagneticOptions> = {}) {
    this.opts = { ...DEFAULT_MAGNETIC, ...opts };
    this.position = { x, y };
    this.velocity = { x: 0, y: 0 };
    this.active = false;
  }

  snap(x: number, y: number): void {
    this.position = { x, y };
    this.velocity = { x: 0, y: 0 };
    this.active = false;
  }

  /**
   * Apply magnetic pull from `cursor` for one frame. Returns true while active.
   * Snaps immediately when prefers-reduced-motion is on.
   */
  step(cursor: Vector2, dt: number): boolean {
    if (prefersReducedMotion()) {
      this.snap(cursor.x, cursor.y);
      return false;
    }

    const { damping } = this.opts;
    const pull = magneticForce(this.position, cursor, this.opts);
    this.velocity.x += pull.x * dt;
    this.velocity.y += pull.y * dt;
    this.velocity.x *= damping;
    this.velocity.y *= damping;
    this.position.x += this.velocity.x * dt;
    this.position.y += this.velocity.y * dt;

    const moving =
      Math.abs(this.velocity.x) > 0.001 ||
      Math.abs(this.velocity.y) > 0.001;
    this.active = moving;
    return this.active;
  }

  getPosition(): Vector2 {
    return { ...this.position };
  }
}

/**
 * Factory: RAF-driven magnetic mover following the mouse/cursor.
 * `onFrame(position)` receives the current position each frame.
 */
export function createMagneticLoop(
  x: number,
  y: number,
  opts: Partial<MagneticOptions> = {},
  onFrame?: (position: Vector2) => void,
  getCursor?: () => Vector2,
) {
  const mover = new MagneticMover(x, y, opts);
  let raf: number | null = null;
  let running = false;
  const cursor = getCursor ?? (() => ({ x: 0, y: 0 }));

  const loop = () => {
    const active = mover.step(cursor(), 1 / 60);
    onFrame?.(mover.getPosition());
    if (active) {
      raf = requestAnimationFrame(loop);
    } else {
      running = false;
      raf = null;
    }
  };

  const start = () => {
    if (!running) {
      running = true;
      raf = requestAnimationFrame(loop);
    }
    return mover;
  };

  const stop = () => {
    if (raf !== null) {
      cancelAnimationFrame(raf);
      raf = null;
      running = false;
    }
  };

  return { mover, start, stop, step: mover.step.bind(mover) };
}

/* -------------------------------------------------------------------------- */
/*  Convenience: spring value (1D) for simple property animation              */
/* -------------------------------------------------------------------------- */

/**
 * 1D damped spring value. Useful for animating a single numeric CSS variable
 * or transform property (scale, translateX, opacity, etc.).
 */
export class SpringValue {
  public value: number;
  public velocity: number;
  public target: number;
  public active: boolean;
  private readonly opts: SpringOptions;

  constructor(value = 0, opts: Partial<SpringOptions> = {}) {
    this.opts = { ...DEFAULT_SPRING, ...opts };
    this.value = value;
    this.target = value;
    this.velocity = 0;
    this.active = false;
  }

  snap(value: number): void {
    this.value = value;
    this.target = value;
    this.velocity = 0;
    this.active = false;
  }

  setTarget(target: number): void {
    this.target = target;
    if (!this.active) this.active = true;
  }

  step(dt: number): boolean {
    if (prefersReducedMotion()) {
      this.snap(this.target);
      return false;
    }
    const { stiffness, damping, mass, precision } = this.opts;
    const invMass = 1 / Math.max(mass, 0.001);
    const force = -stiffness * (this.value - this.target);
    const acc = force * invMass;
    this.velocity += acc * dt;
    this.velocity *= 1 - damping * dt;
    this.value += this.velocity * dt;

    const settled =
      Math.abs(this.value - this.target) < precision &&
      Math.abs(this.velocity) < precision;
    this.active = !settled;
    return this.active;
  }
}
