import {
  useRef,
  useEffect,
  useState,
  useCallback,
} from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/*------------------------------------------------------------------
  COMP-376 (COMP-211) · Architectural Canvas — Spatial WebGL Terrain
  Museum-grade architectural heightfield & magnetic particle field.

  • Valid GLSL vertex displacement + illuminated architectural grid shader
  • Reactive particle field with cursor parallax & state choreography
  • Single-init WebGLRenderer with ResizeObserver & full GPU disposal
  • Keyboard [1-4] scene states · [R] reset · [Esc] toggle cursor tracking
  • prefers-reduced-motion respected · Zero props standalone mount
------------------------------------------------------------------*/

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const VERTEX_SHADER = `
  varying vec2 vUv;
  varying vec3 vPosition;
  varying float vElevation;
  uniform float uTime;
  uniform float uNoiseAmp;
  uniform vec2 uMouse;
  uniform float uState;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise2d(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 3; i++) {
      v += amp * noise2d(p);
      p = p * 2.03 + vec2(17.1, 31.7);
      amp *= 0.5;
    }
    return v;
  }

  void main() {
    vUv = uv;
    vec3 pos = position;
    float n = fbm(pos.xz * 0.22 + vec2(uTime * 0.16, -uTime * 0.11));
    float terraces = floor(n * 8.0) / 8.0;
    float structureBlend = mix(n, terraces, smoothstep(0.5, 1.5, uState));
    float heightScale = mix(0.85, 2.35, clamp(uState / 3.0, 0.0, 1.0));
    pos.y += (structureBlend - 0.35) * heightScale * uNoiseAmp;

    float dist = length(pos.xz - uMouse * 7.5);
    pos.y += exp(-dist * 0.32) * 0.75 * uNoiseAmp * (0.65 + 0.35 * sin(uTime * 2.2 - dist));

    vPosition = pos;
    vElevation = pos.y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const FRAGMENT_SHADER = `
  varying vec2 vUv;
  varying vec3 vPosition;
  varying float vElevation;
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uAccent;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise2d(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  void main() {
    float n = noise2d(vUv * 8.0 + uTime * 0.12);
    float elevFactor = clamp(vElevation * 0.45 + 0.42, 0.0, 1.0);
    vec3 col = mix(uColorA, uColorB, smoothstep(0.15, 0.85, elevFactor * 0.75 + n * 0.25));

    vec2 gridUv = fract(vUv * 36.0);
    vec2 gridEdge = step(vec2(0.955), gridUv);
    float grid = max(gridEdge.x, gridEdge.y);

    float contour = smoothstep(0.92, 0.99, abs(sin(vElevation * 8.0)));
    col = mix(col, uAccent, clamp(grid * 0.38 + contour * 0.45, 0.0, 0.85));

    float radialFade = 1.0 - smoothstep(0.32, 0.52, length(vUv - vec2(0.5)));
    gl_FragColor = vec4(col, radialFade * 0.92);
  }
`;

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const SCENES = [
  { label: 'FOUNDATION', sub: 'Primary datum / load-bearing plane', accent: '#60a5fa', colorA: 0x0b101b, colorB: 0x1d2d4e, accentHex: 0x60a5fa },
  { label: 'STRUCTURE', sub: 'Stepped volume / terraced displacement', accent: '#38bdf8', colorA: 0x0a131f, colorB: 0x164e63, accentHex: 0x38bdf8 },
  { label: 'LATTICE', sub: 'Particle mesh / spatial scaffolding', accent: '#a78bfa', colorA: 0x100d1d, colorB: 0x312e81, accentHex: 0xa78bfa },
  { label: 'VOID', sub: 'Negative space / atmospheric relief', accent: '#f472b6', colorA: 0x140b14, colorB: 0x4a1d3d, accentHex: 0xf472b6 },
] as const;

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export default function Comp211GodLevelArchitectural({
  className = '',
}: { className?: string } = {}) {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const containerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const targetMouse = useRef({ x: 0, y: 0 });
  const smoothMouse = useRef({ x: 0, y: 0 });

  const [state, setState] = useState(0);
  const [isReduced, setIsReduced] = useState(false);
  const [isInteractive, setIsInteractive] = useState(true);
  const [error, setError] = useState(false);

  const stateRef = useRef(0);
  const smoothStateRef = useRef(0);
  const reducedRef = useRef(false);
  const isScrollRef = useRef(isScrollMode);
  const scrollProgressRef = useRef(0);
  const interactiveRef = useRef(true);

  isScrollRef.current = isScrollMode;
  scrollProgressRef.current = scrollProgress;

  useEffect(() => {
    if (!isScrollMode) return;
    const idx = Math.min(SCENES.length - 1, Math.floor(scrollProgress * SCENES.length));
    setState((prev) => (prev === idx ? prev : idx));
  }, [isScrollMode, scrollProgress]);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    interactiveRef.current = isInteractive;
  }, [isInteractive]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setIsReduced(mq.matches);
      reducedRef.current = mq.matches;
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    setError(false);

    let disposed = false;
    let scene: THREE.Scene | null = null;
    let camera: THREE.PerspectiveCamera | null = null;
    let renderer: THREE.WebGLRenderer | null = null;
    let ro: ResizeObserver | null = null;

    try {
      const width = container.clientWidth || 960;
      const height = container.clientHeight || 680;

      // <----3D-DESIGN OF YOUR CHOICE----->
      scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(0x06080d, 0.025);

      camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
      camera.position.set(0, 7.2, 13.5);
      camera.lookAt(0, 0, 0);

      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.setSize(width, height, false);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setClearColor(0x06080d, 1);

      // <----3D-DESIGN OF YOUR CHOICE----->
      const group = new THREE.Group();
      const geometry = new THREE.PlaneGeometry(26, 26, 72, 72);
      geometry.rotateX(-Math.PI / 2);

      const targetColorA = new THREE.Color(SCENES[0].colorA);
      const targetColorB = new THREE.Color(SCENES[0].colorB);
      const targetAccent = new THREE.Color(SCENES[0].accentHex);

      const uniforms: Record<string, THREE.IUniform> = {
        uTime: { value: 0 },
        uNoiseAmp: { value: reducedRef.current ? 0.35 : 1.15 },
        uMouse: { value: new THREE.Vector2(0, 0) },
        uState: { value: 0 },
        uColorA: { value: targetColorA.clone() },
        uColorB: { value: targetColorB.clone() },
        uAccent: { value: targetAccent.clone() },
      };

      // <----3D-DESIGN OF YOUR CHOICE----->
      const material = new THREE.ShaderMaterial({
        uniforms,
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
      });

      // <----3D-DESIGN OF YOUR CHOICE----->
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.y = -0.8;
      group.add(mesh);

      // Structural wireframe accent ribs hovering above the datum
      // <----3D-DESIGN OF YOUR CHOICE----->
      const wireGeo = new THREE.PlaneGeometry(24, 24, 24, 24);
      wireGeo.rotateX(-Math.PI / 2);
      const wireMat = new THREE.MeshBasicMaterial({
        color: 0x3b82f6,
        wireframe: true,
        transparent: true,
        opacity: 0.12,
      });
      const wireMesh = new THREE.Mesh(wireGeo, wireMat);
      wireMesh.position.y = -0.82;
      group.add(wireMesh);

      const pCount = 1800;
      // <----3D-DESIGN OF YOUR CHOICE----->
      const pGeo = new THREE.BufferGeometry();
      const positions = new Float32Array(pCount * 3);
      const colors = new Float32Array(pCount * 3);
      for (let i = 0; i < pCount; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 32;
        positions[i * 3 + 1] = Math.random() * 6.5 - 1.5;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 32;
        colors[i * 3] = 0.45 + Math.random() * 0.4;
        colors[i * 3 + 1] = 0.65 + Math.random() * 0.3;
        colors[i * 3 + 2] = 0.9 + Math.random() * 0.1;
      }
      pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      // <----3D-DESIGN OF YOUR CHOICE----->
      const pMat = new THREE.PointsMaterial({
        size: 0.09,
        vertexColors: true,
        transparent: true,
        opacity: 0.72,
        sizeAttenuation: true,
      });
      // <----3D-DESIGN OF YOUR CHOICE----->
      const particles = new THREE.Points(pGeo, pMat);
      group.add(particles);

      scene.add(group);

      const handleResize = () => {
        if (!container || !camera || !renderer || disposed) return;
        const w = container.clientWidth;
        const h = container.clientHeight;
        if (w <= 0 || h <= 0) return;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      };

      ro = new ResizeObserver(handleResize);
      ro.observe(container);

      const clock = new THREE.Clock();
      const animate = () => {
        if (disposed || !renderer || !scene || !camera) return;
        if (renderer.getContext().isContextLost()) {
          setError(true);
          return;
        }
        rafRef.current = requestAnimationFrame(animate);

        const elapsed = reducedRef.current ? 0 : clock.getElapsedTime();
        const activeScene = SCENES[stateRef.current] ?? SCENES[0];

        smoothStateRef.current += (stateRef.current - smoothStateRef.current) * 0.18;
        smoothMouse.current.x += (targetMouse.current.x - smoothMouse.current.x) * 0.18;
        smoothMouse.current.y += (targetMouse.current.y - smoothMouse.current.y) * 0.18;

        targetColorA.setHex(activeScene.colorA);
        targetColorB.setHex(activeScene.colorB);
        targetAccent.setHex(activeScene.accentHex);

        (uniforms.uColorA.value as THREE.Color).lerp(targetColorA, 0.06);
        (uniforms.uColorB.value as THREE.Color).lerp(targetColorB, 0.06);
        (uniforms.uAccent.value as THREE.Color).lerp(targetAccent, 0.08);
        wireMat.color.lerp(targetAccent, 0.08);

        uniforms.uTime.value = elapsed;
        uniforms.uState.value = smoothStateRef.current;
        uniforms.uNoiseAmp.value = reducedRef.current ? 0.35 : 1.15;
        (uniforms.uMouse.value as THREE.Vector2).set(smoothMouse.current.x, smoothMouse.current.y);

        if (!reducedRef.current) {
          const sp = isScrollRef.current ? scrollProgressRef.current : 0;
          particles.rotation.y = elapsed * 0.025 + sp * 1.4;
          group.rotation.y = isScrollRef.current
            ? (sp - 0.5) * 0.9
            : Math.sin(elapsed * 0.14) * 0.16 + smoothMouse.current.x * 0.22;
          group.rotation.x = isScrollRef.current ? 0.14 + Math.sin(sp * Math.PI) * 0.12 : 0.08 + smoothMouse.current.y * 0.1;
          camera.position.x = isScrollRef.current ? (sp - 0.5) * 3.2 : Math.sin(elapsed * 0.18) * 1.4 + smoothMouse.current.x * 0.9;
          camera.position.z = isScrollRef.current ? 14.5 - sp * 4.2 : 13.5 + Math.cos(elapsed * 0.18) * 0.8;
          camera.lookAt(0, -0.3, 0);
        }

        renderer.render(scene, camera);
      };
      animate();
    } catch {
      setError(true);
    }

    return () => {
      disposed = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      ro?.disconnect();
      scene?.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.Points).isPoints) {
          const renderable = obj as THREE.Mesh | THREE.Points;
          renderable.geometry?.dispose();
          const mat = renderable.material;
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat?.dispose();
        }
      });
      renderer?.dispose();
    };
  }, []);

  const handlePointerMove = useCallback((e: MouseEvent | TouchEvent) => {
    if (!interactiveRef.current || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const touch = 'touches' in e ? e.touches[0] : null;
    if ('touches' in e && !touch) return;
    const clientX = touch ? touch.clientX : (e as MouseEvent).clientX;
    const clientY = touch ? touch.clientY : (e as MouseEvent).clientY;
    targetMouse.current.x = ((clientX - rect.left) / rect.width - 0.5) * 2;
    targetMouse.current.y = (0.5 - (clientY - rect.top) / rect.height) * 2;
  }, []);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key >= '1' && e.key <= '4') setState(Number(e.key) - 1);
    else if (e.key.toLowerCase() === 'r') {
      setState(0);
      targetMouse.current = { x: 0, y: 0 };
    } else if (e.key === 'Escape') {
      targetMouse.current = { x: 0, y: 0 };
      setIsInteractive((p) => !p);
    }
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    container.addEventListener('mousemove', handlePointerMove, { passive: true });
    container.addEventListener('touchmove', handlePointerMove, { passive: true });
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      container.removeEventListener('mousemove', handlePointerMove);
      container.removeEventListener('touchmove', handlePointerMove);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handlePointerMove, handleKeyDown]);

  const active = SCENES[state];

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative w-full min-h-[250vh] overflow-x-clip bg-[#06080d]' : 'relative w-full'}
    >
    <section
      ref={containerRef}
      aria-label="Architectural WebGL spatial terrain"
      onMouseEnter={() => setIsInteractive(true)}
      className={`${
        isScrollMode
          ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full bg-[#06080d] text-white overflow-hidden select-none'
          : 'relative w-full min-h-[680px] bg-[#06080d] text-white overflow-hidden select-none'
      } ${className}`}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 w-full h-full block pointer-events-none"
      />

      {error && (
        <div className="relative z-20 m-8 inline-block rounded-lg border border-red-500/30 bg-[#0b0e14]/90 px-5 py-3 text-xs font-mono text-red-300">
          WebGL context unavailable — terrain shader fallback active
        </div>
      )}

      <div className={`relative z-10 flex flex-col justify-between p-6 md:p-10 pointer-events-none ${isScrollMode ? 'h-full' : 'min-h-[680px]'}`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-md">
            <div className="mb-4 h-px w-24 bg-white/30" />
            <p className="text-[10px] font-mono uppercase tracking-[0.35em] text-slate-400">
              {isScrollMode
                ? `SCROLL · ${String(Math.round(scrollProgress * 100)).padStart(2, '0')}% · ${active.label}`
                : 'SPATIAL TOPOGRAPHY · COMP-376'}
            </p>
            <h2 className="mt-2 text-2xl md:text-4xl font-bold tracking-tight uppercase text-white">
              {active.label}
            </h2>
            <p className="mt-1.5 text-xs font-mono tracking-[0.2em] text-slate-300/80">
              {active.sub}
            </p>
          </div>

          <div className="pointer-events-auto flex flex-wrap gap-2">
            {SCENES.map((s, idx) => {
              const isSelected = idx === state;
              return (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => setState(idx)}
                  aria-pressed={isSelected}
                  className={`rounded-full border px-3.5 py-1.5 text-[10px] font-mono uppercase tracking-widest transition-all focus:outline-none focus:ring-2 focus:ring-sky-400 ${
                    isSelected
                      ? 'border-white/50 bg-white/15 text-white shadow-[0_0_20px_rgba(96,165,250,0.28)]'
                      : 'border-white/15 bg-[#0b101b]/70 text-slate-300 hover:border-white/35 hover:text-white'
                  }`}
                >
                  0{idx + 1} · {s.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-slate-400">
            {isReduced ? 'Reduced motion · static elevation' : isInteractive ? 'Pointer magnetic field · active' : 'Cursor locked · [Esc] unlock'}
          </div>

          <div className="pointer-events-auto flex items-center gap-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-[#0b101b]/80 px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-widest text-white backdrop-blur-sm">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: active.accent }} />
              STATE {state + 1} / 4
            </div>
            <button
              type="button"
              onClick={() => {
                setState(0);
                targetMouse.current = { x: 0, y: 0 };
              }}
              className="rounded-full border border-white/15 bg-[#0b101b]/80 px-3 py-1.5 text-[10px] font-mono uppercase tracking-widest text-slate-300 hover:border-white/40 hover:text-white transition"
            >
              [R] Reset
            </button>
          </div>
        </div>
      </div>
    </section>
    </div>
  );
}
