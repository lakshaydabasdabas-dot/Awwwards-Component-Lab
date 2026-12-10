/**
 * @file src/motion/hooks.ts
 * @module sub_8_w2 — Spring & Magnetic Physics Engineer
 * @description
 * React hooks wrapping the dependency-free damped-spring and magnetic-cursor
 * physics utilities in `src/motion/physics.ts`. Zero required props; each hook
 * mounts standalone and honours `prefers-reduced-motion` with instant-snap
 * fallbacks. Safe to import in any component (CTAs, cards, docks, galleries,
 * heroes, editorial) without pulling in the full motion barrel.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createSpringLoop,
  createMagneticLoop,
  Spring2D,
  MagneticMover,
  SpringValue,
  magneticForce,
  DEFAULT_SPRING,
  DEFAULT_MAGNETIC,
  SPRING_PRESETS,
  MAGNETIC_PRESETS,
  prefersReducedMotion,
  onReducedMotionChange,
  type Vector2,
  type SpringOptions,
  type MagneticOptions,
} from './legacy-physics.ts';

/* -------------------------------------------------------------------------- */
/*  useSpring2D — 2D damped spring toward a target                              */
/* -------------------------------------------------------------------------- */

/**
 * Drives a 2D position (e.g. an element's translateX/translateY) toward a
 * target using a semi-implicit Euler mass-spring-damper. Returns the current
 * state and controls to mutate the target / snap / start / stop the loop.
 *
 * @param initial - starting {x, y}
 * @param target - target {x, y}
 * @param opts - SpringOptions or one of SPRING_PRESETS.cta/card/dock
 */
export function useSpring2D(
  initial: Vector2,
  target: Vector2,
  opts: Partial<SpringOptions> = {},
) {
  const [state, setState] = useState<{
    position: Vector2;
    velocity: Vector2;
    target: Vector2;
    active: boolean;
  }>({ position: { ...initial }, velocity: { x: 0, y: 0 }, target: { ...target }, active: true });

  const loopRef = useRef<ReturnType<typeof createSpringLoop> | null>(null);
  const reducedRef = useRef(prefersReducedMotion());

  // Re-apply opts/target when they change.
  const setTarget = useCallback(
    (next: Vector2) => {
      loopRef.current?.spring.setTarget(next.x, next.y);
      setState((s) => ({ ...s, target: { ...next } }));
      if (!loopRef.current?.spring.isSettled()) {
        loopRef.current?.start();
      }
    },
    [],
  );

  const snap = useCallback(
    (next: Vector2) => {
      loopRef.current?.spring.snap(next.x, next.y);
      setState((s) => ({ ...s, position: { ...next }, target: { ...next }, active: false }));
      loopRef.current?.stop();
    },
    [],
  );

  const start = useCallback(() => loopRef.current?.start(), []);
  const stop = useCallback(() => loopRef.current?.stop(), []);

  // Handle reduced-motion toggles at runtime.
  useEffect(() => {
    const unsub = onReducedMotionChange((matches) => {
      reducedRef.current = matches;
      if (matches) {
        snap(target);
      } else {
        start();
      }
    });
    return unsub;
  }, [snap, start, target]);

  useEffect(() => {
    if (reducedRef.current) {
      setState({
        position: { ...target },
        velocity: { x: 0, y: 0 },
        target: { ...target },
        active: false,
      });
      return;
    }
    const { spring, start: s, stop } = createSpringLoop(
      initial.x,
      initial.y,
      opts,
      (nextState: { position: Vector2; velocity: Vector2; active: boolean }) => {
        setState((s) => ({ ...s, ...nextState }));
      },
    );
    loopRef.current = { spring, start: s, stop, step: spring.step.bind(spring) };
    s();
    return stop;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { state, setTarget, snap, start, stop };
}

/* -------------------------------------------------------------------------- */
/*  useSpringValue — 1D damped spring for a single numeric property            */
/* -------------------------------------------------------------------------- */

/**
 * Single numeric damped spring. Ideal for animating scale, opacity, or a
 * single translate axis. Returns { value, setTarget, snap, active }.
 *
 * @param initial - starting number
 * @param opts - SpringOptions or preset
 */
export function useSpringValue(initial: number, opts: Partial<SpringOptions> = {}) {
  const [value, setValue] = useState(initial);
  const [active, setActive] = useState(true);
  const springRef = useRef<SpringValue | null>(null);
  const reducedRef = useRef(prefersReducedMotion());

  const setTarget = useCallback(
    (next: number) => {
      springRef.current?.setTarget(next);
      if (!springRef.current?.active) {
        setActive(true);
      }
    },
    [],
  );

  const snap = useCallback(
    (next: number) => {
      springRef.current?.snap(next);
      setValue(next);
      setActive(false);
    },
    [],
  );

  useEffect(() => {
    const unsub = onReducedMotionChange((matches) => {
      reducedRef.current = matches;
      if (matches) {
        const t = springRef.current?.target ?? initial;
        snap(t);
      } else {
        setActive(true);
      }
    });
    return unsub;
  }, [snap, initial]);

  useEffect(() => {
    if (reducedRef.current) {
      setValue(initial);
      setActive(false);
      return;
    }
    const spring = new SpringValue(initial, opts);
    springRef.current = spring;
    const raf = () => {
      const still = spring.step(1 / 60);
      setValue(spring.value);
      setActive(spring.active);
      if (still) requestAnimationFrame(raf);
    };
    requestAnimationFrame(raf);
    return () => {
      springRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { value, setTarget, snap, active };
}

/* -------------------------------------------------------------------------- */
/*  useMagnetic — magnetic cursor pull for a 2D element                        */
/* -------------------------------------------------------------------------- */

/**
 * Magnetic cursor attraction: each frame pulls the element toward the cursor
 * inside `radius` with inverse-distance falloff, capped at `maxForce`.
 * Returns { position, start, stop, snap }.
 *
 * @param initial - starting {x, y}
 * @param cursor - live {x, y} cursor position (defaults to (0,0))
 * @param opts - MagneticOptions or one of MAGNETIC_PRESETS.cta/card/dock
 */
export function useMagnetic(
  initial: Vector2,
  cursor: Vector2 = { x: 0, y: 0 },
  opts: Partial<MagneticOptions> = {},
) {
  const [position, setPosition] = useState({ ...initial });
  const [active, setActive] = useState(false);
  const loopRef = useRef<ReturnType<typeof createMagneticLoop> | null>(null);
  const reducedRef = useRef(prefersReducedMotion());

  const snap = useCallback(
    (next: Vector2) => {
      loopRef.current?.mover.snap(next.x, next.y);
      setPosition({ ...next });
      setActive(false);
      loopRef.current?.stop();
    },
    [],
  );

  const start = useCallback(() => loopRef.current?.start(), []);
  const stop = useCallback(() => loopRef.current?.stop(), []);

  useEffect(() => {
    const unsub = onReducedMotionChange((matches) => {
      reducedRef.current = matches;
      if (matches) {
        snap(cursor);
      } else {
        start();
      }
    });
    return unsub;
  }, [snap, start, cursor]);

  useEffect(() => {
    if (reducedRef.current) {
      setPosition({ ...cursor });
      setActive(false);
      return;
    }
    const { start: s, stop } = createMagneticLoop(
      initial.x,
      initial.y,
      opts,
      (next: Vector2) => {
        setPosition({ ...next });
        setActive(true);
      },
      () => cursor,
    );
    loopRef.current = { mover: new MagneticMover(initial.x, initial.y, opts), start: s, stop, step: (_cursor: Vector2, _dt: number) => false };
    s();
    return stop;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { position, active, start, stop, snap };
}

/* -------------------------------------------------------------------------- */
/*  useMagneticForce — one-shot force computation                             */
/* -------------------------------------------------------------------------- */

/**
 * Compute a single magnetic force vector from `position` toward `cursor`.
 * Useful for imperative imperative positioning outside a render loop.
 */
export function useMagneticForce(
  position: Vector2,
  cursor: Vector2,
  opts: Partial<MagneticOptions> = {},
) {
  return useCallback(() => magneticForce(position, cursor, opts), [position, cursor, opts]);
}

export function useMagneticLoop(
  initial: Vector2 = { x: 0, y: 0 },
  opts: Partial<SpringOptions & MagneticOptions> = {},
): [Vector2, (next: Vector2) => void] {
  const { state, setTarget } = useSpring2D(initial, initial, {
    stiffness: opts.stiffness ?? DEFAULT_SPRING.stiffness,
    damping: opts.damping ?? DEFAULT_SPRING.damping,
  });
  return [state.position, setTarget];
}

/* -------------------------------------------------------------------------- */
/*  Preset re-exports                                                          */
/* -------------------------------------------------------------------------- */

export { DEFAULT_SPRING, DEFAULT_MAGNETIC, SPRING_PRESETS, MAGNETIC_PRESETS, prefersReducedMotion };
export type { Vector2, SpringOptions, MagneticOptions };
