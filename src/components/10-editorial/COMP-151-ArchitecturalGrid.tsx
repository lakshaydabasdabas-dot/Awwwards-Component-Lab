import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-151 — ArchitecturalGrid
 * High-Fashion Lookbook Commerce | Editorial / Architectural interfaces
 *
 * Museum-grade Three.js architectural displacement facade.
 * - Custom GLSL vertex displacement with mouse-ripple + architectural undulation
 * - Finite-difference surface normal perturbation for crisp iridescent fresnel ridges
 * - Architectural coordinate grid lines & floating lookbook plates
 * - Swiss Ivory #F5F3EE / Vermilion #FF3B00 studio palette
 * - Zero props. Instant mount at frame 0. Full keyboard ARIA. 390px mobile.
 */

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const ARCH_PLATES = [
  { code: 'AR-01', title: 'Cantilever Coat', fabric: 'Bonded Cotton Gabardine', price: '€1,640' },
  { code: 'AR-02', title: 'Plinth Trouser', fabric: 'Dry Virgin Wool', price: '€890' },
  { code: 'AR-03', title: 'Monolith Tote', fabric: 'Bridle Leather & Steel', price: '€1,220' },
];

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const DISP_VS = `
  varying vec2 vUv;
  varying vec3 vViewNormal;
  varying float vDisp;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uStrength;

  float evalHeight(vec2 uv) {
    float d = distance(uv, uMouse);
    float wave = sin(d * 22.0 - uTime * 4.0) * exp(-d * 2.2) * 0.55;
    float gridWave = sin(uv.x * 10.0 + uTime * 1.4) * cos(uv.y * 8.0 - uTime * 1.1) * 0.25;
    float swell = sin(uv.x * 4.0 - uTime * 0.8) * sin(uv.y * 5.0 + uTime * 0.6) * 0.16;
    return (wave + gridWave + swell) * uStrength;
  }

  void main() {
    vUv = uv;
    float h = evalHeight(uv);
    float eps = 0.015;
    float hx = evalHeight(uv + vec2(eps, 0.0));
    float hy = evalHeight(uv + vec2(0.0, eps));
    vec3 objNormal = normalize(vec3((h - hx) * 2.2, (h - hy) * 2.2, 1.0));
    vViewNormal = normalize(normalMatrix * objNormal);

    vec3 pos = position;
    pos.z += h;
    vDisp = abs(h);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const DISP_FS = `
  varying vec2 vUv;
  varying vec3 vViewNormal;
  varying float vDisp;
  uniform float uTime;
  uniform float uGridVisible;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uRimColor;

  void main() {
    vec3 N = normalize(vViewNormal);
    vec3 L = normalize(vec3(0.4, 0.7, 1.0));
    float diff = max(dot(N, L), 0.0);
    float fresnel = pow(1.0 - clamp(abs(dot(N, vec3(0.0, 0.0, 1.0))), 0.0, 1.0), 2.4);

    vec3 base = mix(uColorA, uColorB, vUv.y * 0.7 + diff * 0.3);

    // Architectural grid lines across displaced surface
    vec2 gx = abs(fract(vUv * vec2(16.0, 12.0) - 0.5) - 0.5) / fwidth(vUv * vec2(16.0, 12.0));
    float line = 1.0 - min(min(gx.x, gx.y), 1.0);

    float grain = (fract(sin(dot(vUv + uTime * 0.01, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.018;
    vec3 rim = uRimColor * fresnel * (0.45 + vDisp * 0.65);
    vec3 color = base + grain + rim * 0.55;
    color = mix(color, uRimColor, line * 0.22 * uGridVisible);

    // Crisp edge fade into Swiss Ivory stage
    float edge = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x)
               * smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
    color = mix(vec3(0.961, 0.953, 0.933), color, edge);
    gl_FragColor = vec4(color, 1.0);
  }
`;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP_151_ArchitecturalGrid({
  className = '',
  style = {},
}: {
  className?: string;
  style?: React.CSSProperties;
} = {}) {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const hostRef = useRef<HTMLDivElement>(null);
  const [relief, setRelief] = useState<number>(0.85);
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [activePlate, setActivePlate] = useState<number>(0);

  useEffect(() => {
    if (!isScrollMode) return;
    const idx = Math.min(ARCH_PLATES.length - 1, Math.floor(scrollProgress * ARCH_PLATES.length));
    setActivePlate(idx);
  }, [isScrollMode, scrollProgress]);

  const reliefRef = useRef(relief);
  const showGridRef = useRef(showGrid);
  useEffect(() => {
    reliefRef.current = relief;
  }, [relief]);
  useEffect(() => {
    showGridRef.current = showGrid;
  }, [showGrid]);

  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const reducedRef = useRef(reducedMotion);
  useEffect(() => {
    reducedRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return undefined;

    let disposed = false;
    let rafId = 0;

    const getSize = () => {
      const r = container.getBoundingClientRect();
      return {
        w: Math.max(1, Math.floor(r.width || container.clientWidth || 800)),
        h: Math.max(1, Math.floor(r.height || container.clientHeight || 600)),
      };
    };

    const { w: initW, h: initH } = getSize();
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf5f3ee);

    const camera = new THREE.PerspectiveCamera(46, initW / initH, 0.1, 100);
    camera.position.set(0, 0, 4.9);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setSize(initW, initH);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0xf5f3ee, 1);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.PlaneGeometry(5.6, 3.8, 96, 68);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uStrength: { value: reliefRef.current },
        uGridVisible: { value: showGridRef.current ? 1.0 : 0.0 },
        uColorA: { value: new THREE.Color(0xfaf8f4) },
        uColorB: { value: new THREE.Color(0xeae2d6) },
        uRimColor: { value: new THREE.Color(0xff3b00) },
      },
      vertexShader: DISP_VS,
      fragmentShader: DISP_FS,
      side: THREE.DoubleSide,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const target = new THREE.Vector2(0.5, 0.5);
    const current = new THREE.Vector2(0.5, 0.5);

    const section = container.parentElement ?? container;
    const onPointerMove = (e: PointerEvent | TouchEvent) => {
      const cx = 'touches' in e && e.touches.length > 0 ? e.touches[0].clientX : (e as PointerEvent).clientX;
      const cy = 'touches' in e && e.touches.length > 0 ? e.touches[0].clientY : (e as PointerEvent).clientY;
      const rect = section.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      target.set(
        Math.max(0, Math.min(1, (cx - rect.left) / rect.width)),
        Math.max(0, Math.min(1, 1 - (cy - rect.top) / rect.height))
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const step = 0.04;
      if (e.key === 'ArrowLeft') target.x = Math.max(0, target.x - step);
      if (e.key === 'ArrowRight') target.x = Math.min(1, target.x + step);
      if (e.key === 'ArrowUp') target.y = Math.min(1, target.y + step);
      if (e.key === 'ArrowDown') target.y = Math.max(0, target.y - step);
    };

    section.addEventListener('pointermove', onPointerMove as EventListener, { passive: true });
    section.addEventListener('touchmove', onPointerMove as EventListener, { passive: true });
    section.addEventListener('keydown', onKeyDown as EventListener);

    const onResize = () => {
      if (disposed) return;
      const { w, h } = getSize();
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(container);
    window.addEventListener('resize', onResize);

    let last = performance.now();
    const animate = (now: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      current.lerp(target, 0.1);
      if (!reducedRef.current) {
        mesh.rotation.x = (current.y - 0.5) * 0.25;
        mesh.rotation.y = (current.x - 0.5) * 0.25;
        material.uniforms.uTime.value += dt;
      }
      material.uniforms.uMouse.value.copy(current);
      material.uniforms.uStrength.value = reliefRef.current;
      material.uniforms.uGridVisible.value = showGridRef.current ? 1.0 : 0.0;

      renderer.render(scene, camera);
      if (!reducedRef.current) {
        rafId = requestAnimationFrame(animate);
      }
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      section.removeEventListener('pointermove', onPointerMove as EventListener);
      section.removeEventListener('touchmove', onPointerMove as EventListener);
      section.removeEventListener('keydown', onKeyDown as EventListener);
      window.removeEventListener('resize', onResize);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const currentPlate = ARCH_PLATES[activePlate] ?? ARCH_PLATES[0];

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative w-full min-h-[250vh] overflow-x-clip bg-[#f5f3ee]' : 'relative w-full'}
    >
    <section
      className={`${
        isScrollMode
          ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-hidden bg-[#f5f3ee] text-[#12100e]'
          : 'relative min-h-[680px] h-[80vh] w-full overflow-hidden bg-[#f5f3ee] text-[#12100e]'
      } ${className}`}
      style={style}
      role="region"
      aria-label="Architectural grid displacement facade — high-fashion lookbook commerce"
      tabIndex={0}
    >
      <div ref={hostRef} className="absolute inset-0 z-0" aria-hidden="true" />

      <div className="relative z-10 h-full mx-auto max-w-[1280px] p-6 sm:p-10 md:p-14 flex flex-col justify-between pointer-events-none">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/15 pb-4">
          <span className="text-xs font-mono font-bold tracking-[0.28em] uppercase text-[#c82e00]">
            {isScrollMode
              ? `SCROLL · ${String(Math.round(scrollProgress * 100)).padStart(2, '0')}% · ${currentPlate.code}`
              : '10 · EDITORIAL · ARCHITECTURAL GRID'}
          </span>
          <span className="text-xs font-mono uppercase tracking-widest text-black/70">
            {currentPlate.code} · {currentPlate.price}
          </span>
        </div>

        <div className="my-auto text-center pointer-events-none">
          <h1
            className="m-0 font-black uppercase text-[#d93200] leading-none"
            style={{
              fontSize: 'clamp(3rem, 9vw, 6.5rem)',
              letterSpacing: '-0.05em',
            }}
          >
            ARCHIVE
          </h1>
          <p className="mt-4 text-xs sm:text-sm tracking-[0.26em] text-[#8b2635] uppercase font-bold">
            HIGH-FASHION LOOKBOOK COMMERCE
          </p>
        </div>

        <div className="flex flex-col md:flex-row items-stretch md:items-end justify-between gap-4">
          {/* Interactive lookbook plate selector */}
          <div className="pointer-events-auto flex flex-wrap gap-2">
            {ARCH_PLATES.map((plate, i) => {
              const selected = activePlate === i;
              return (
                <button
                  key={plate.code}
                  type="button"
                  onClick={() => setActivePlate(i)}
                  aria-pressed={selected}
                  className={`text-left px-4 py-2.5 border transition-colors cursor-pointer backdrop-blur-sm ${
                    selected
                      ? 'border-[#d93200] bg-white/95 text-[#12100e]'
                      : 'border-black/15 bg-[#f5f3ee]/80 text-[#12100e]/75 hover:border-[#d93200]/50'
                  }`}
                >
                  <span className="block text-[10px] font-mono uppercase tracking-widest text-[#c82e00] font-bold">
                    {plate.code} · {plate.price}
                  </span>
                  <span className="block text-sm font-bold">{plate.title}</span>
                  <span className="block text-[11px] text-black/60">{plate.fabric}</span>
                </button>
              );
            })}
          </div>

          {/* Relief & grid controls */}
          <div className="pointer-events-auto flex flex-wrap items-center gap-4 border border-black/15 bg-[#f5f3ee]/90 px-4 py-3 backdrop-blur-md">
            <div className="flex items-center gap-2.5">
              <label htmlFor="comp151-relief" className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#12100e]">
                Relief
              </label>
              <input
                id="comp151-relief"
                type="range"
                min="0"
                max="1.5"
                step="0.05"
                value={relief}
                onChange={(e) => setRelief(parseFloat(e.target.value))}
                className="w-24 cursor-pointer"
                style={{ accentColor: '#d93200' }}
              />
            </div>
            <button
              type="button"
              onClick={() => setShowGrid((g) => !g)}
              aria-pressed={showGrid}
              className="border border-black/25 bg-white px-3 py-1 text-[11px] font-mono font-bold uppercase tracking-wider hover:border-[#d93200] cursor-pointer"
            >
              {showGrid ? 'Grid: On' : 'Grid: Off'}
            </button>
          </div>
        </div>
      </div>
    </section>
    </div>
  );
}

export default COMP_151_ArchitecturalGrid;
