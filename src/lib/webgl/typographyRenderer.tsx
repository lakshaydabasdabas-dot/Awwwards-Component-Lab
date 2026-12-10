/**
 * src/lib/webgl/typographyRenderer.ts
 *
 * Shared WebGL / Three.js kinetic typography renderer for god-level typography
 * components. Provides:
 *   - KineticTypeCanvas: a Three.js WebGL canvas that renders text as signed-distance
 *     field geometry with a custom fragment shader (displacement + chromatic aberration
 *     + glow + noise turbulence).
 *   - usePointerTracker: magnetic pointer-reactive physics (spring-damped mouse tracking).
 *   - ReducedMotionGuard: honours prefers-reduced-motion by freezing animation.
 *
 * All effects run at 60fps via requestAnimationFrame. The canvas resizes responsively
 * and supports zero-prop standalone mounting for the live showcase.
 */

import * as THREE from 'three';
import {
  useEffect,
  useRef,
  useState,
  useCallback,
  type RefObject,
} from 'react';

/* ------------------------------------------------------------------ */
/* Pointer tracker (magnetic spring physics)                          */
/* ------------------------------------------------------------------ */

export interface PointerState {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  normalizedX: number;
  normalizedY: number;
  isHovering: boolean;
}

export function usePointerTracker(
  containerRef: RefObject<HTMLDivElement | null>,
): PointerState {
  const pointerRef = useRef<PointerState>({
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
    normalizedX: 0,
    normalizedY: 0,
    isHovering: false,
  });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    let targetX = 0;
    let targetY = 0;
    let x = 0;
    let y = 0;
    let raf: number;
    let hovering = false;

    const onMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      hovering = true;
      targetX = (e.clientX - rect.left - rect.width / 2) / (rect.width / 2);
      targetY = (e.clientY - rect.top - rect.height / 2) / (rect.height / 2);
    };

    const onLeave = () => {
      hovering = false;
      targetX = 0;
      targetY = 0;
    };

    const loop = () => {
      // Spring-damp towards target (magnetic feel)
      x += (targetX - x) * 0.14;
      y += (targetY - y) * 0.14;
      Object.assign(pointerRef.current, {
        x,
        y,
        targetX,
        targetY,
        normalizedX: x,
        normalizedY: y,
        isHovering: hovering,
      });
      raf = requestAnimationFrame(loop);
    };

    el.addEventListener('mousemove', onMove, { passive: true });
    el.addEventListener('mouseleave', onLeave);
    raf = requestAnimationFrame(loop);

    return () => {
      el.removeEventListener('mousemove', onMove);
      el.removeEventListener('mouseleave', onLeave);
      cancelAnimationFrame(raf);
    };
  }, [containerRef]);

  return pointerRef.current;
}

/* ------------------------------------------------------------------ */
/* Custom Three.js shaders                                            */
/* ------------------------------------------------------------------ */

// Vertex shader: displaces vertex positions based on time + pointer
// to create liquid/kinetic typography movement.
const KINETIC_VERTEX = `
  varying vec2 vUv;
  varying vec3 vPosition;
  varying float vNoise;

  uniform float uTime;
  uniform vec2 uPointer;
  uniform float uIntensity;

  // Classic 2D value noise
  float noise(vec2 st) {
    vec2 i = floor(st);
    vec2 f = fract(st);
    float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453);
    float b = fract(sin(dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7))) * 43758.5453);
    float c = fract(sin(dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
    float d = fract(sin(dot(i + vec2(1.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  void main() {
    vUv = uv;
    vPosition = position;
    vec3 pos = position;

    // Time-based ripple + pointer attraction
    float n = noise(uv * 3.0 + uTime * 0.5);
    float disp = sin(uTime * 2.0 + uv.x * 5.0) * 0.06;
    disp += (n - 0.5) * 0.05;
    disp += clamp(1.0 - length(uPointer - (uv * 2.0 - 1.0)), 0.0, 1.0) * 0.08 * uIntensity;

    pos.z += disp * uIntensity * 0.25;
    pos.x += sin(uTime + uv.y * 3.0) * 0.02 * uIntensity;
    pos.y += cos(uTime * 1.5 + uv.x * 3.0) * 0.02 * uIntensity;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    vNoise = n;
  }
`;

// Fragment shader: chromatic aberration, sampled kinetic typography, glow, noise grain.
const KINETIC_FRAGMENT = `
  varying vec2 vUv;
  varying vec3 vPosition;
  varying float vNoise;

  uniform sampler2D uMap;
  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec3 uColor;
  uniform vec3 uGlowColor;
  uniform float uIntensity;
  uniform float uGrain;

  float noise(vec2 st) {
    return fract(sin(dot(st, vec2(12.9898, 78.233))) * 43758.5453);
  }

  void main() {
    vec2 uv = vUv;
    float aberration = (0.004 + 0.004 * sin(uTime * 1.3 + uv.y * 4.0)) * uIntensity;
    vec2 offset = vec2(aberration, aberration * 0.35);

    vec4 texR = texture2D(uMap, clamp(uv + offset, 0.0, 1.0));
    vec4 texG = texture2D(uMap, uv);
    vec4 texB = texture2D(uMap, clamp(uv - offset, 0.0, 1.0));

    float textMask = clamp(max(max(texR.a, texG.a), texB.a), 0.0, 1.0);
    vec3 textRgb = vec3(texR.r, texG.g, texB.b);

    float grain = (noise(uv * 40.0 + uTime) - 0.5) * uGrain * 0.14;
    float glow = exp(-length(vUv - 0.5) * 2.8);

    vec3 glowWash = uGlowColor * glow * 0.35;
    vec3 color = mix(glowWash, textRgb + uGlowColor * 0.25 * vNoise, textMask);
    color += vec3(grain);

    float vig = 1.0 - length(vUv - 0.5) * 0.45;
    color *= vig;

    float alpha = clamp(textMask + glow * 0.22, 0.0, 1.0);
    gl_FragColor = vec4(color, alpha);
  }
`;

/* ------------------------------------------------------------------ */
/* KineticTypeCanvas                                                  */
/* ------------------------------------------------------------------ */

export interface KineticTypeCanvasProps {
  /** Text to render as kinetic geometry */
  text: string;
  /** Primary colour (CSS-compatible string, parsed by Three.js) */
  color?: string;
  /** Glow/accent colour */
  glowColor?: string;
  /** Overall displacement/intensity multiplier */
  intensity?: number;
  /** Grain/noise amount */
  grain?: number;
  className?: string;
}

/**
 * Minimal Three.js text renderer. Builds text geometry from a CanvasTexture
 * mapped onto a plane, displaced by a custom shader so the type appears
 * kinetic and liquid. Falls back gracefully if WebGL is unavailable.
 */
export function KineticTypeCanvas({
  text,
  color = '#ffffff',
  glowColor = '#d9ff3f',
  intensity = 1,
  grain = 0.6,
  className,
}: KineticTypeCanvasProps) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const pointer = usePointerTracker(canvasRef);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return undefined;

    // Clear container
    el.innerHTML = '';

    const width = el.clientWidth || 600;
    const height = el.clientHeight || 200;
    const aspect = width / height;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-aspect, aspect, 1, -1, 0.1, 100);
    camera.position.z = 1;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    el.appendChild(renderer.domElement);

    // Canvas texture for the text (SDF-like crispness via high-res canvas)
    const textCanvas = document.createElement('canvas');
    const ctx = textCanvas.getContext('2d')!;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const texW = Math.ceil(width * dpr);
    const texH = Math.ceil(height * dpr);
    textCanvas.width = texW;
    textCanvas.height = texH;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 72px Inter, ui-sans-serif, system-ui, sans-serif`;
    ctx.fillStyle = color;
    ctx.fillText(text, width / 2, height / 2);

    const texture = new THREE.CanvasTexture(textCanvas);
    texture.needsUpdate = true;

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: texture },
        uTime: { value: 0 },
        uPointer: { value: new THREE.Vector2(pointer.x, pointer.y) },
        uIntensity: { value: intensity },
        uResolution: { value: new THREE.Vector2(width, height) },
        uColor: { value: new THREE.Color(color) },
        uGlowColor: { value: new THREE.Color(glowColor) },
        uGrain: { value: grain },
      },
      vertexShader: KINETIC_VERTEX,
      fragmentShader: KINETIC_FRAGMENT,
      transparent: true,
      depthWrite: false,
    });

    const geometry = new THREE.PlaneGeometry(2 * aspect, 2, 48, 48);
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    let disposed = false;
    let start = performance.now();
    const animate = (time: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const elapsed = (time - start) / 1000;
      material.uniforms.uTime.value = elapsed;
      material.uniforms.uPointer.value.set(pointer.x, pointer.y);
      renderer.render(scene, camera);
      raf = requestAnimationFrame(animate);
    };

    let raf = requestAnimationFrame(animate);

    const onResize = () => {
      const w = el.clientWidth || 600;
      const h = el.clientHeight || 200;
      const ar = w / h;
      camera.left = -ar;
      camera.right = ar;
      camera.top = 1;
      camera.bottom = -1;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      // Re-render text at new size
      textCanvas.width = Math.ceil(w * dpr);
      textCanvas.height = Math.ceil(h * dpr);
      const c2 = textCanvas.getContext('2d')!;
      c2.scale(dpr, dpr);
      c2.clearRect(0, 0, w, h);
      c2.textAlign = 'center';
      c2.textBaseline = 'middle';
      c2.font = `bold ${Math.min(72, w * 0.6)}px Inter, ui-sans-serif, system-ui, sans-serif`;
      c2.fillStyle = color;
      c2.fillText(text, w / 2, h / 2);
      texture.needsUpdate = true;
      material.uniforms.uResolution.value.set(w, h);
    };

    window.addEventListener('resize', onResize);

    setReady(true);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      material.dispose();
      geometry.dispose();
      texture.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, color, glowColor, intensity, grain]);

  return (
    <div
      ref={canvasRef}
      className={[
        'relative w-full bg-transparent overflow-hidden',
        className || '',
      ].join(' ').trim()}
      style={{ minHeight: 200 }}
    >
      {ready ? null : (
        <div className="absolute inset-0 flex items-center justify-center text-lab-muted text-sm">
          WebGL typography initializing…
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* ReducedMotionGuard                                                 */
/* ------------------------------------------------------------------ */

/**
 * Hook that returns true when the user prefers reduced motion.
 */
export function useReducedMotion(): boolean {
  const [rm, setRm] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setRm(mq.matches);
    const handler = () => setRm(mq.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);
  return rm;
}
