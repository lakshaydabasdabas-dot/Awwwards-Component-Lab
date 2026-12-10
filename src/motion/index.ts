/**
 * src/motion/index.ts
 * Barrel export for the motion primitives package.
 *
 * Aligned via sub_8 (Motion & Interaction Lead).
 * Tier-2: sub_8_w3 Scroll Progress Choreographer.
 */

export {
  prefersReducedMotion,
  finite,
  clamp,
  normalize,
  type Easing,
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
  type SpringState,
  type SpringConfig,
  glslNoise,
  glslGrain,
  scroll,
} from './scroll';

/* ------------------------------------------------------------------ */
/*  Kinetic Text Splitter (sub_8_w5) — grapheme/line reveal,          */
/*  variable-font motion, GLSL shaders, guarded RAF loop              */
/* ------------------------------------------------------------------ */

export {
  // Safety — prefers-reduced-motion
  REDUCED_MOTION_QUERY,
  respectReducedMotion,
  usePrefersReducedMotion,
  safeRequestReducedMotionFrame,
  // Unicode grapheme & line splitting
  splitGraphemes,
  splitLines,
  // NaN / resize guards
  clamp01,
  lerp,
  safeClamp,
  isFiniteNumber,
  // Bespoke easing curves
  easeLinear,
  easeExpoIn,
  easeExpoOut,
  easeExpoInOut,
  easeExpo,
  easeCircIn,
  easeCircOut,
  easeCircInOut,
  easeBackIn,
  easeBackOut,
  easeBackInOut,
  easeElasticOut,
  easeSpring,
  easeSignature,
  makeCubicBezier,
  EASINGS,
  makeStagger,
  // Variable-font axis motion
  useVariableFontAxis,
  clampAxis,
  setAxisValue,
  // Procedural GLSL shaders
  GLSL_GRAIN,
  GLSL_NOISE,
  GLSL_TEXT_REVEAL_VERTEX,
  GLSL_TEXT_REVEAL_FRAGMENT,
  // Guarded RAF loop
  useGuardedLoop,
  // Reveal configuration
  DEFAULT_REVEAL_CONFIG,
  buildRevealConfig,
} from './text';

export type {
  Grapheme,
  LineMetric,
  VariableFontAxis,
  GuardedLoopOptions,
  RevealConfig,
} from './text';
