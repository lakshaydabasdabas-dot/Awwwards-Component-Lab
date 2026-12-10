/**
 * @fileoverview src/motion/webgl.ts
 * Tier-2 Motion & Shader Utilities — Three.js canvas lifecycle & PBR shaders.
 *
 * Zero-bloat TypeScript primitives for hardware-accelerated Awwwards/Lusion/Igloo-grade
 * motion worlds. Everything here is utility-grade (no presentational color), safe under
 * `prefers-reduced-motion`, NaN-guarded, and isolation-modules compatible.
 *
 * Re-exports THREE for convenience and exposes `noise3D` / `grain` aliases.
 */

import * as THREE from "three";
import { useEffect, useRef, useState } from "react";

// ┌──────────────────────────────────────────────────────────────────────────────┐
// │ 0. TYPE DEFINITIONS                                                          │
// └──────────────────────────────────────────────────────────────────────────────┘

/** High-DPI pixel-ratio clamp bounds. */
export interface PixelRatioOpts {
  min?: number;
  max?: number;
}

/** Canvas lifecycle options. */
export interface CanvasLifecycleOpts {
  canvas?: HTMLCanvasElement | null;
  width?: number;
  height?: number;
  pixelRatio?: number;
  antialias?: boolean;
  alpha?: boolean;
  preserveDrawingBuffer?: boolean;
  powerPreference?: "default" | "low-power" | "high-performance";
  toneMapping?: THREE.ToneMapping;
  toneMappingExposure?: number;
  shadowMap?: boolean;
  shadowMapType?: THREE.ShadowMapType;
  colorSpace?: THREE.ColorSpace;
  onResize?: (width: number, height: number) => void;
}

/** Returned by createCanvasLifecycle. */
export interface CanvasLifecycle {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  resize: (width?: number, height?: number) => void;
  render: (delta?: number) => void;
  dispose: () => void;
  setSize: (width: number, height: number) => void;
  setPixelRatio: (ratio: number) => void;
  requestAnimationFrame: (cb: FrameRequestCallback) => number;
  cancelAnimationFrame: (handle: number) => void;
  isReducedMotion: boolean;
}

/** Returned by useWebGLLifecycle. */
export interface WebGLLifecycleReturn {
  ref: React.RefObject<HTMLDivElement | null>;
  renderer: THREE.WebGLRenderer | null;
  scene: THREE.Scene | null;
  camera: THREE.PerspectiveCamera | null;
  isReady: boolean;
  isReducedMotion: boolean;
}

/** Verlet particle. */
export interface VerletParticle {
  id: number;
  pos: THREE.Vector3;
  prev: THREE.Vector3;
  acc: THREE.Vector3;
  pinned: boolean;
  mass: number;
  damping: number;
}

/** Physics world options. */
export interface PhysicsWorldOpts {
  gravity?: THREE.Vector3;
  damping?: number;
  subSteps?: number;
}

/** Physics world handle. */
export interface PhysicsWorld {
  particles: Map<number, VerletParticle>;
  add: (pos: THREE.Vector3, opts?: Partial<VerletParticle>) => VerletParticle;
  remove: (id: number) => boolean;
  step: (delta: number) => void;
  dispose: () => void;
}

/** Full PBR uniform set for fragment shaders. */
export interface PBRUniforms {
  albedo: THREE.Uniform<THREE.Color>;
  metalness: THREE.Uniform<number>;
  roughness: THREE.Uniform<number>;
  normalScale: THREE.Uniform<THREE.Vector2>;
  emissive: THREE.Uniform<THREE.Color>;
  emissiveIntensity: THREE.Uniform<number>;
  ao: THREE.Uniform<number>;
  lightPosition: THREE.Uniform<THREE.Vector3>;
  lightColor: THREE.Uniform<THREE.Color>;
  lightIntensity: THREE.Uniform<number>;
  ambientLightColor: THREE.Uniform<THREE.Color>;
  ambientLightIntensity: THREE.Uniform<number>;
  cameraPosition: THREE.Uniform<THREE.Vector3>;
  time: THREE.Uniform<number>;
  resolution: THREE.Uniform<THREE.Vector2>;
}

/** Easing function signature: t in [0,1] => y in [0,1] (overshoot allowed). */
export type EasingFn = (t: number) => number;

/// ┌────────────────────────────────────────────────────────────────────────────┐
/// │ 1. MOTION SAFETY                                                             │
/// └────────────────────────────────────────────────────────────────────────────┘

/** Media-query listener for prefers-reduced-motion. Caches the initial value. */
let _reducedMotionCached = false;
let _reducedMotionListener: ((m: MediaQueryListEvent) => void) | null = null;
let _reducedMotionMQ: MediaQueryList | null = null;

/**
 * Returns true if the OS/requested prefers-reduced-motion is active.
 * Installs a change listener on first call so the cached value stays fresh.
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof matchMedia === "undefined") {
    return false;
  }
  if (_reducedMotionMQ === null) {
    _reducedMotionMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
    _reducedMotionCached = !!_reducedMotionMQ.matches;
    _reducedMotionListener = (m) => {
      _reducedMotionCached = !!m.matches;
    };
    _reducedMotionMQ.addEventListener("change", _reducedMotionListener);
  }
  return _reducedMotionCached;
}

/**
 * Clamp a raw frame delta to a sane maximum (defends against tab-switch spikes).
 * Returns 0 for NaN/Infinity/negative inputs.
 */
export function safeDelta(rawMs: number | undefined | null, capMs = 64): number {
  const d = rawMs == null ? 0 : Number(rawMs);
  if (!Number.isFinite(d) || d < 0) return 0;
  return Math.min(d, capMs);
}

/**
 * Guard a numeric value against NaN/Infinity. Returns fallback when unsafe.
 */
export function guardNum(value: unknown, fallback = 0): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return n;
}

/**
 * Guard a THREE.Vector3-like value against NaN/Infinity components.
 * Returns fallback (a new zero vector) when any component is unsafe.
 */
export function guardVector(
  v: THREE.Vector3 | { x: number; y: number; z: number } | null | undefined,
  fallback: THREE.Vector3 = new THREE.Vector3()
): THREE.Vector3 {
  if (v == null) return fallback.clone();
  const x = guardNum(v.x, fallback.x);
  const y = guardNum(v.y, fallback.y);
  const z = guardNum(v.z, fallback.z);
  return new THREE.Vector3(x, y, z);
}

/// ┌────────────────────────────────────────────────────────────────────────────┐
/// │ 2. EASING (Awwwards / Lusion / Igloo grade)                                  │
/// └────────────────────────────────────────────────────────────────────────────┘

/**
 * Exponential ease-in.
 */
export function expoIn(t: number): number {
  return t === 0 ? 0 : Math.pow(2, 10 * (t - 1));
}

/**
 * Exponential ease-out.
 */
export function expoOut(t: number): number {
  return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

/**
 * Exponential ease-in-out.
 */
export function expoInOut(t: number): number {
  if (t === 0) return 0;
  if (t === 1) return 1;
  t = t * 2;
  if (t < 1) return 0.5 * Math.pow(2, 10 * (t - 1));
  return 0.5 * (2 - Math.pow(2, -10 * (t - 1)));
}

/**
 * Newton–Raphson cubic-bezier solver. Returns y for a given x (t in [0,1]).
 * p1x,p1y,p2x,p2y in [0,1]. Falls back to linear on non-finite input.
 */
export function cubicBezier(
  p1x: number,
  p1y: number,
  p2x: number,
  p2y: number
): EasingFn {
  const validate = (v: number) => Number.isFinite(v) ? v : 0;
  const a = validate(p1x);
  const b = validate(p1y);
  const c = validate(p2x);
  const d = validate(p2y);

  // Precompute polynomial coefficients for x(t) = a*t + b*t^2 + c*t^3 style.
  const cx = 3 * a;
  const bx = 3 * (c - a) - cx;
  const ax = 1 - cx - bx;

  const cy = 3 * b;
  const by = 3 * (d - b) - cy;
  const ay = 1 - cy - by;

  // Newton–Raphson solve for t given x.
  const solveX = (x: number, epsilon = 1e-6): number => {
    let t = x;
    for (let i = 0; i < 8; i++) {
      const x2 = t * t;
      const x3 = x2 * t;
      const dx = ax * x3 + bx * x2 + cx * t - x;
      const deriv = 3 * ax * x2 + 2 * bx * t + cx;
      if (Math.abs(deriv) < 1e-6) break;
      const nt = t - dx / deriv;
      if (!Number.isFinite(nt) || Math.abs(nt - t) < epsilon) {
        t = nt;
        break;
      }
      t = nt;
    }
    return t;
  };

  return (t: number) => {
    const tt = guardNum(t, 0);
    const clamped = Math.max(0, Math.min(1, tt));
    const solvedT = solveX(clamped);
    const t2 = solvedT * solvedT;
    const t3 = t2 * solvedT;
    const y = ay * t3 + by * t2 + cy * solvedT;
    return y;
  };
}

/**
 * Baked easing namespace (curves tuned for hero/typography reveals).
 */
export const easings: Record<string, EasingFn> = {
  linear: (t) => t,
  swiftOut: cubicBezier(0.2, 0, 0.1, 1),
  springOut: cubicBezier(0.34, 1.56, 0.64, 1),
  smoothStep: (t) => t * t * (3 - 2 * t),
  smootherStep: (t) => t * t * t * (t * (6 * t - 15) + 10),
  expoIn,
  expoOut,
  expoInOut,
  // Gentle ease-in-out well suited to staggered text.
  quintOut: (t) => 1 - Math.pow(1 - t, 5),
  quintIn: (t) => Math.pow(t, 5),
  circOut: (t) => Math.sqrt(1 - Math.pow(t - 1, 2)),
  backOut: (t) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
};

/// ┌────────────────────────────────────────────────────────────────────────────┐
/// │ 3. GLSL SHADERS                                                              │
/// └────────────────────────────────────────────────────────────────────────────┘

/**
 * 3D Perlin-style value noise + fractal Brownian motion (fbm3).
 * Returns a single header+functions block to inject into a fragment shader.
 */
export const glslNoise3D = `
// Hash / noise utilities (3D value noise + fbm)
float hash3(vec3 p) {
  p = vec3(dot(p, vec3(127.1, 311.7, 74.7)),
           dot(p, vec3(269.5, 183.3, 246.1)),
           dot(p, vec3(345.2, 124.6, 93.5)));
  return fract(sin(p.x * 0.1031) * p.x +
               sin(p.y * 0.1134) * p.y +
               sin(p.z * 0.1248) * p.z * 43758.5453);
}

float noise3(vec3 x) {
  vec3 p = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  float n = p.x + p.y * 157.0 + 113.0 * p.z;
  return mix(mix(mix(hash3(p + vec3(0,0,0)),
                     hash3(p + vec3(1,0,0)), f.x),
                 mix(hash3(p + vec3(0,1,0)),
                     hash3(p + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash3(p + vec3(0,0,1)),
                     hash3(p + vec3(1,0,1)), f.x),
                 mix(hash3(p + vec3(0,1,1)),
                     hash3(p + vec3(1,1,1)), f.x), f.y), f.z);
}

float fbm3(vec3 x, int octaves) {
  float v = 0.0;
  float a = 0.5;
  vec3 shift = vec3(100.0);
  for (int i = 0; i < 4; i++) {
    if (i >= octaves) break;
    v += a * noise3(x);
    x = x * 2.0 + shift;
    a *= 0.5;
  }
  return v;
}
`;

/**
 * 2D film/post grain shader block. Returns `grain` in [0,1] based on uv + time.
 */
export const glslGrain = `
float grain(vec2 uv, float time) {
  vec2 uvShift = uv + vec2(time * 0.05, -time * 0.03);
  return fract(sin(dot(uvShift, vec2(12.9898, 78.233))) * 43758.5453);
}
`;

/**
 * PBR fragment-shader header: GGX NDF, Smith geometry, Schlick Fresnel,
 * Cook–Torrance lighting with optional subsurface scatter hook.
 * Designed to be injected at the top of a custom ShaderMaterial fragment shader.
 */
export const pbrFragmentHeader = `
uniform vec3  uAlbedo;
uniform float uMetalness;
uniform float uRoughness;
uniform vec2  uNormalScale;
uniform vec3  uEmissive;
uniform float uEmissiveIntensity;
uniform float uAO;
uniform vec3  uLightPosition;
uniform vec3  uLightColor;
uniform float uLightIntensity;
uniform vec3  uAmbientLightColor;
uniform float uAmbientLightIntensity;
uniform vec3  uCameraPosition;
uniform float uTime;
uniform vec2  uResolution;

vec3 FresnelSchlick(float cosTheta, vec3 F0) {
  return F0 + (1.0 - F0) * pow(1.0 - cosTheta, 5.0);
}

float DistributionGGX(float cosTheta, float roughness) {
  float a = roughness * roughness;
  float a2 = a * a;
  float cos2 = cosTheta * cosTheta;
  float denom = cos2 * (a2 - 1.0) + 1.0;
  return a2 / (PI * denom * denom);
}

float GeometrySmith(float NdotV, float NdotL, float roughness) {
  float r = (roughness + 1.0);
  float k = r * r / 8.0;
  float ggx1 = NdotV / (NdotV * (1.0 - k) + k);
  float ggx2 = NdotL / (NdotL * (1.0 - k) + k);
  return ggx1 * ggx2;
}

vec3 CookTorrance(vec3 N, vec3 L, vec3 V, vec3 albedo, float metalness, float roughness) {
  vec3 R = reflect(-L, N);
  float NdotV = max(dot(N, V), 0.0);
  float NdotL = max(dot(N, L), 0.0);
  float NdotR = max(dot(N, R), 0.0);
  float VdotR = max(dot(V, R), 0.0);

  vec3 F0 = mix(vec3(0.04), albedo, metalness);
  vec3 F = FresnelSchlick(VdotR, F0);

  float D = DistributionGGX(NdotR, roughness);
  float G = GeometrySmith(NdotV, NdotL, roughness);
  vec3 numerator = D * G * F;
  float denominator = 4.0 * NdotV * NdotL + 0.001;
  vec3 specular = numerator / denominator;

  vec3 kS = F;
  vec3 kD = vec3(1.0) - kS;
  kD *= 1.0 - metalness;

  return (kD * albedo / PI + specular) * NdotL;
}

// Thin-wall subsurface scatter helper. Call with surface normal & view dir.
// Returns a scatter factor in [0,1] to tint translucent edges.
float SubsurfaceScatter(vec3 N, vec3 V, float thickness) {
  float rim = 1.0 - max(dot(N, V), 0.0);
  float scatter = pow(rim, 3.0) * thickness;
  return clamp(scatter, 0.0, 1.0);
}
`;

/**
 * Build the full PBR uniform set (Three.js Uniform objects).
 */
export function pbrCreateUniforms(): PBRUniforms {
  return {
    albedo: new THREE.Uniform(new THREE.Color(0xffffff)),
    metalness: new THREE.Uniform(0.0),
    roughness: new THREE.Uniform(0.5),
    normalScale: new THREE.Uniform(new THREE.Vector2(1, 1)),
    emissive: new THREE.Uniform(new THREE.Color(0x000000)),
    emissiveIntensity: new THREE.Uniform(1.0),
    ao: new THREE.Uniform(1.0),
    lightPosition: new THREE.Uniform(new THREE.Vector3(5, 5, 5)),
    lightColor: new THREE.Uniform(new THREE.Color(0xffffff)),
    lightIntensity: new THREE.Uniform(1.0),
    ambientLightColor: new THREE.Uniform(new THREE.Color(0xffffff)),
    ambientLightIntensity: new THREE.Uniform(0.3),
    cameraPosition: new THREE.Uniform(new THREE.Vector3()),
    time: new THREE.Uniform(0),
    resolution: new THREE.Uniform(new THREE.Vector2(window.innerWidth, window.innerHeight)),
  };
}

/// ┌────────────────────────────────────────────────────────────────────────────┐
/// │ 4. CANVAS LIFECYCLE                                                          │
/// └────────────────────────────────────────────────────────────────────────────┘

const DEFAULT_RATIO = { min: 0.5, max: 4 };

/**
 * Create a hardware-accelerated Three.js renderer/scene/camera trio with
 * NaN/resize guards, ACES tone mapping, SRGB color space and soft PCF shadows.
 *
 * Returns an imperative lifecycle handle. Call `render()` inside your RAF loop
 * (or let useWebGLLifecycle drive it).
 */
export function createCanvasLifecycle(opts: CanvasLifecycleOpts = {}): CanvasLifecycle {
  const {
    canvas: optCanvas,
    width: optWidth = 800,
    height: optHeight = 600,
    pixelRatio: optPixelRatio,
    antialias = true,
    alpha = true,
    preserveDrawingBuffer = false,
    powerPreference = "high-performance",
    toneMapping = THREE.ACESFilmicToneMapping,
    toneMappingExposure = 1.0,
    shadowMap = false,
    shadowMapType = THREE.PCFSoftShadowMap,
    colorSpace = THREE.SRGBColorSpace,
    onResize,
  } = opts;

  const reducedMotion = prefersReducedMotion();

  // Resolve canvas (create offscreen if none provided).
  let canvas = optCanvas;
  let ownsCanvas = false;
  if (!canvas) {
    canvas = document.createElement("canvas");
    canvas.style.display = "block";
    ownsCanvas = true;
  }

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias,
    alpha,
    preserveDrawingBuffer,
    powerPreference,
  });

  renderer.setPixelRatio(
    guardNum(optPixelRatio, Math.min(Math.max(window.devicePixelRatio || 1, DEFAULT_RATIO.min), DEFAULT_RATIO.max))
  );
  renderer.setSize(guardNum(optWidth, 800), guardNum(optHeight, 600), false);
  renderer.toneMapping = toneMapping;
  renderer.toneMappingExposure = guardNum(toneMappingExposure, 1.0);
  renderer.outputColorSpace = colorSpace;

  if (shadowMap) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = shadowMapType;
  }

  const scene = new THREE.Scene();

  const aspect = guardNum(optWidth, 800) / guardNum(optHeight, 600);
  const camera = new THREE.PerspectiveCamera(45, aspect, 0.1, 1000);
  camera.position.set(0, 0, 5);

  let rafId: number | null = null;
  let renderFn: ((delta: number) => void) | null = null;
  let width = guardNum(optWidth, 800);
  let height = guardNum(optHeight, 600);

  const setPixelRatio = (ratio: number) => {
    const r = guardNum(ratio, renderer.getPixelRatio());
    const clamped = Math.min(Math.max(r, DEFAULT_RATIO.min), DEFAULT_RATIO.max);
    renderer.setPixelRatio(clamped);
    renderer.setSize(width, height, false);
  };

  const setSize = (w: number, h: number) => {
    const nw = guardNum(w, width);
    const nh = guardNum(h, height);
    if (!Number.isFinite(nw) || !Number.isFinite(nh) || nw <= 0 || nh <= 0) return;
    width = nw;
    height = nh;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    if (onResize) onResize(width, height);
  };

  const resize = (w?: number, h?: number) => {
    if (w == null || h == null) {
      // Read from canvas / window.
      const cw = canvas ? canvas.clientWidth : window.innerWidth;
      const ch = canvas ? canvas.clientHeight : window.innerHeight;
      setSize(cw, ch);
      return;
    }
    setSize(w, h);
  };

  const render = (delta: number = 0) => {
    renderer.render(scene, camera);
  };

  const dispose = () => {
    if (rafId != null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    renderFn = null;
    renderer.dispose();
    if (ownsCanvas && canvas && canvas.parentNode) {
      canvas.parentNode.removeChild(canvas);
    }
  };

  const requestAnimationFrame = (cb: FrameRequestCallback): number => {
    rafId = window.requestAnimationFrame(cb);
    return rafId;
  };

  const cancelAnimationFrame = (handle: number): void => {
    window.cancelAnimationFrame(handle);
    if (rafId === handle) rafId = null;
  };

  return {
    renderer,
    scene,
    camera,
    resize,
    render,
    dispose,
    setSize,
    setPixelRatio,
    requestAnimationFrame,
    cancelAnimationFrame,
    isReducedMotion: reducedMotion,
  };
}

/// ┌────────────────────────────────────────────────────────────────────────────┐
/// │ 5. REACT HOOK — useWebGLLifecycle                                            │
/// └────────────────────────────────────────────────────────────────────────────┘

/**
 * React hook that owns a Three.js canvas lifecycle. Hook-safe: must be called
 * unconditionally at the top of the component body, never after an early return.
 *
 * Returns `{ ref, renderer, scene, camera, isReady, isReducedMotion }`.
 * Attach `ref` to a container div; the canvas is appended automatically.
 */
export function useWebGLLifecycle(
  opts: CanvasLifecycleOpts & { containerClassName?: string } = {},
  deps: unknown[] = []
): WebGLLifecycleReturn {
  const { containerClassName, ...lifecycleOpts } = opts;
  const [lifecycle, setLifecycle] = useState<CanvasLifecycle | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const animatingRef = useRef(true);
  const reducedMotionRef = useRef(prefersReducedMotion());

  // Effect 1: create lifecycle on mount / dep change.
  useEffect(() => {
    if (!containerRef.current) return;
    const lc = createCanvasLifecycle({
      ...lifecycleOpts,
      width: containerRef.current.clientWidth || 800,
      height: containerRef.current.clientHeight || 600,
    });
    setLifecycle(lc);
    reducedMotionRef.current = lc.isReducedMotion;

    // Append canvas into container.
    const canvas = lc.renderer.domElement;
    if (canvas.parentNode !== containerRef.current) {
      containerRef.current.appendChild(canvas);
    }

    // RAF loop (skipped under reduced motion — single static render only).
    const loop = (time: number) => {
      if (!lc) return;
      rafRef.current = lc.requestAnimationFrame(loop);
      if (!reducedMotionRef.current && animatingRef.current) {
        lc.render();
      } else if (reducedMotionRef.current && rafRef.current == null) {
        // Single static render then stop.
        lc.render();
        animatingRef.current = false;
      }
    };
    if (!reducedMotionRef.current) {
      rafRef.current = lc.requestAnimationFrame(loop);
    } else {
      lc.render();
      animatingRef.current = false;
    }

    return () => {
      if (rafRef.current != null) {
        lc.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      lc.dispose();
      setLifecycle(null);
    };
  }, deps);

  // Effect 2: respond to reduced-motion changes.
  useEffect(() => {
    if (typeof window === "undefined" || typeof matchMedia === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handler = (m: MediaQueryListEvent) => {
      reducedMotionRef.current = !!m.matches;
      animatingRef.current = !m.matches;
    };
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const isReady = lifecycle != null;
  const renderer = isReady ? lifecycle.renderer : null;
  const scene = isReady ? lifecycle.scene : null;
  const camera = isReady ? lifecycle.camera : null;

  return {
    ref: containerRef,
    renderer,
    scene,
    camera,
    isReady,
    isReducedMotion: reducedMotionRef.current,
  };
}

/// ┌────────────────────────────────────────────────────────────────────────────┐
/// │ 6. PHYSICS — Verlet integrator                                               │
/// └────────────────────────────────────────────────────────────────────────────┘

let _particleId = 0;

/**
 * Tiny Verlet integrator world with gravity, damping, sub-steps and pinned
 * particles. Every integration step is NaN-guarded.
 */
export function physicsCreateWorld(opts: PhysicsWorldOpts = {}): PhysicsWorld {
  const gravity = opts.gravity ?? new THREE.Vector3(0, -9.81, 0);
  const damping = guardNum(opts.damping, 0.99);
  const subSteps = Math.max(1, Math.floor(guardNum(opts.subSteps, 8)));
  const particles = new Map<number, VerletParticle>();

  const add = (pos: THREE.Vector3, particleOpts: Partial<VerletParticle> = {}): VerletParticle => {
    const safePos = guardVector(pos, new THREE.Vector3());
    const id = _particleId++;
    const p: VerletParticle = {
      id,
      pos: safePos.clone(),
      prev: safePos.clone(),
      acc: new THREE.Vector3(),
      pinned: !!particleOpts.pinned,
      mass: guardNum(particleOpts.mass, 1),
      damping: guardNum(particleOpts.damping, damping),
    };
    particles.set(id, p);
    return p;
  };

  const remove = (id: number): boolean => particles.delete(id);

  const step = (rawDelta: number): void => {
    const dt = safeDelta(rawDelta, 64) / 1000;
    const subDt = dt / subSteps;
    const subDt2 = subDt * subDt;

    for (let s = 0; s < subSteps; s++) {
      for (const p of particles.values()) {
        if (p.pinned) continue;

        // Velocity Verlet: acc accumulates forces; integrate pos.
        const vel = new THREE.Vector3().subVectors(p.pos, p.prev);
        // Guard velocity.
        vel.x = guardNum(vel.x, 0);
        vel.y = guardNum(vel.y, 0);
        vel.z = guardNum(vel.z, 0);

        const nextPos = p.pos
          .clone()
          .add(vel.multiplyScalar(p.damping))
          .add(p.acc.clone().multiplyScalar(subDt2));

        p.prev.copy(p.pos);
        p.pos.copy(guardVector(nextPos, p.pos));
        p.acc.set(0, 0, 0);
      }
    }
  };

  const dispose = () => {
    particles.clear();
  };

  return { particles, add, remove, step, dispose };
}

/// ┌────────────────────────────────────────────────────────────────────────────┐
/// │ 7. NAMESPACE ALIASES & THREE RE-EXPORT                                       │
/// └────────────────────────────────────────────────────────────────────────────┘

export { THREE };

/** Alias for GLSL noise block. */
export const noise3D = glslNoise3D;
/** Alias for GLSL grain block. */
export const grain = glslGrain;

/** Namespace aggregating physics + easing + pbr helpers. */
export const physics = {
  createWorld: physicsCreateWorld,
};

export const pbr = {
  createUniforms: pbrCreateUniforms,
};

export default {
  prefersReducedMotion,
  safeDelta,
  guardNum,
  guardVector,
  expoIn,
  expoOut,
  expoInOut,
  cubicBezier,
  easings,
  glslNoise3D,
  glslGrain,
  pbrFragmentHeader,
  pbrSubsurfaceScatter: glslNoise3D.includes("SubsurfaceScatter")
    ? (pbrFragmentHeader.match(/float SubsurfaceScatter[\s\S]*?\n}/)?.join("") ?? "")
    : "",
  pbrCreateUniforms,
  createCanvasLifecycle,
  useWebGLLifecycle,
  physicsCreateWorld,
  physics,
  pbr,
  noise3D,
  grain,
  THREE,
};
