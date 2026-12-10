import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-036 AsymmetricCompositionNav
 *
 * Spatial navigation world in Mineral Stone / Copper (#eae8e3 / #c85a32).
 * An off-balance architectural field of displaced mineral slabs with hairline
 * copper edge wireframes tilts and responds to cursor depth behind crisp
 * chamfered editorial navigation zones.
 *
 * Full keyboard ARIA navigation, prefers-reduced-motion support, clean 390px
 * mobile responsiveness. Mounts instantly at frame 0 — zero required props.
 */

interface COMP_036_Props {
  className?: string;
  zones?: Array<{ title: string; descriptor: string; href: string }>;
}

// <----INSERT YOUR NAV LINKS----->
const DEFAULT_ZONES: NonNullable<COMP_036_Props['zones']> = [
  { title: 'Quarry', descriptor: 'Raw stone foundation', href: '/zone/quarry' },
  { title: 'Furnace', descriptor: 'Copper smelt', href: '/zone/furnace' },
  { title: 'Atelier', descriptor: 'Hand-formed forms', href: '/zone/atelier' },
  { title: 'Archive', descriptor: 'Mineral catalog', href: '/zone/archive' },
];

const SLAB_LAYOUT: Array<{
  w: number;
  h: number;
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
}> = [
  { w: 1.8, h: 3.1, x: 2.3, y: 1.5, z: -0.6, rx: 0.12, ry: -0.25, rz: -0.14 },
  { w: 2.4, h: 1.6, x: 4.1, y: 2.1, z: -0.2, rx: -0.08, ry: -0.3, rz: 0.18 },
  { w: 1.5, h: 2.7, x: 3.6, y: 0.0, z: 0.25, rx: 0.15, ry: -0.2, rz: -0.22 },
  { w: 2.2, h: 2.3, x: 5.1, y: -1.4, z: -0.4, rx: -0.1, ry: -0.35, rz: 0.1 },
  { w: 1.6, h: 2.9, x: 2.8, y: -1.85, z: 0.15, rx: 0.08, ry: -0.18, rz: -0.16 },
  { w: 1.3, h: 2.2, x: -4.6, y: -2.0, z: -0.5, rx: -0.14, ry: 0.25, rz: 0.2 },
  { w: 1.9, h: 1.3, x: -4.9, y: 1.9, z: -0.7, rx: 0.1, ry: 0.28, rz: -0.15 },
  { w: 1.2, h: 2.4, x: 0.8, y: -2.2, z: -0.8, rx: 0.16, ry: -0.1, rz: 0.12 },
];

// <----INSERT YOUR NAV LINKS----->
export function COMP_036_AsymmetricCompositionNav({
  className = '',
  zones = DEFAULT_ZONES,
}: COMP_036_Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const outerRef = useRef<HTMLElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);

  const isScrollMode = useInteractionMode() === 'scroll';
  const scrollProgress = useScrollProgress(outerRef, isScrollMode);
  const scrollRef = useRef(0);
  scrollRef.current = scrollProgress;
  const isScrollModeRef = useRef(isScrollMode);
  isScrollModeRef.current = isScrollMode;

  const [activeIdx, setActiveIdx] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  const activeIdxRef = useRef(activeIdx);
  activeIdxRef.current = activeIdx;
  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;
  const renderOnceRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!isScrollMode || scrollProgress <= 0.02) return;
    const seqNorm = Math.max(0, Math.min(1, (scrollProgress - 0.04) / 0.94));
    const slabIdx = Math.min(SLAB_LAYOUT.length - 1, Math.round(seqNorm * (SLAB_LAYOUT.length - 1)));
    setActiveIdx(slabIdx % zones.length);
  }, [isScrollMode, scrollProgress, zones.length]);

  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    setReducedMotion(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return undefined;

    let disposed = false;
    const width = Math.max(300, container.clientWidth || window.innerWidth);
    const height = Math.max(400, container.clientHeight || window.innerHeight);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 100);
    camera.position.set(0, 0.4, 11.2);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);

    // <----INSERT YOUR CARD DESIGN----->
    const slabMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uColorStone: { value: new THREE.Color('#d6cfc4') },
        uColorCopper: { value: new THREE.Color('#c85a32') },
        uColorBasalt: { value: new THREE.Color('#786a5e') },
        uFocus: { value: 0 },
      },
      vertexShader: `
        uniform float uTime;
        uniform vec2 uMouse;
        varying vec3 vNormal;
        varying vec2 vUv;
        varying float vWave;

        void main() {
          vUv = uv;
          vec3 pos = position;
          float wave = sin(pos.x * 1.4 + uTime * 1.1) * cos(pos.y * 1.2 + uTime * 0.9) * 0.08;
          pos.z += wave + (uMouse.x - 0.5) * pos.y * 0.06;
          vWave = wave;
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColorStone;
        uniform vec3 uColorCopper;
        uniform vec3 uColorBasalt;
        uniform float uFocus;
        varying vec3 vNormal;
        varying vec2 vUv;
        varying float vWave;

        void main() {
          vec3 n = length(vNormal) > 0.0 ? normalize(vNormal) : vec3(0.0, 0.0, 1.0);
          float key = max(0.0, dot(n, normalize(vec3(0.5, 0.6, 0.8))));
          float fresnel = pow(max(0.0001, 1.0 - max(0.05, dot(n, vec3(0.0, 0.0, 1.0)))), 2.4);

          vec3 base = mix(uColorBasalt, uColorStone, vUv.y * 0.5 + key * 0.45);
          vec3 col = mix(base, uColorCopper, fresnel * (0.65 + uFocus * 0.35) + (vUv.x * 0.35 + vWave * 2.0) * 0.45);
          col += fresnel * vec3(0.95, 0.55, 0.35) * uFocus * 0.35;
          float grain = fract(sin(dot(vUv * 24.0, vec2(12.9898, 78.233))) * 43758.5453) * 2.0 - 1.0;
          col += grain * 0.02;

          gl_FragColor = vec4(col, clamp(0.88 + uFocus * 0.11, 0.0, 0.99));
        }
      `,
      transparent: true,
      side: THREE.DoubleSide,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const wireMaterial = new THREE.LineBasicMaterial({
      color: 0xc85a32,
      transparent: true,
      opacity: 0.45,
    });

    const geometries: THREE.BufferGeometry[] = [];
    const slabs: Array<{
      mesh: THREE.Mesh;
      mat: THREE.ShaderMaterial;
      wireMat: THREE.LineBasicMaterial;
      base: (typeof SLAB_LAYOUT)[number];
      index: number;
    }> = [];

    SLAB_LAYOUT.forEach((cfg, i) => {
      // <----INSERT YOUR CARD DESIGN----->
      const geo = new THREE.BoxGeometry(cfg.w, cfg.h, 0.08, 6, 8, 1);
      const baseBox = new THREE.BoxGeometry(cfg.w, cfg.h, 0.08);
      // <----3D-DESIGN OF YOUR CHOICE----->
      const edgeGeo = new THREE.EdgesGeometry(baseBox);
      baseBox.dispose();
      geometries.push(geo, edgeGeo);

      const mat = slabMaterial.clone();
      const wireMat = wireMaterial.clone();
      // <----INSERT YOUR CARD DESIGN----->
      const slab = new THREE.Mesh(geo, mat);
      // <----3D-DESIGN OF YOUR CHOICE----->
      const wire = new THREE.LineSegments(edgeGeo, wireMat);
      slab.add(wire);
      slab.position.set(cfg.x, cfg.y, cfg.z);
      slab.rotation.set(cfg.rx, cfg.ry, cfg.rz);
      slabs.push({ mesh: slab, mat, wireMat, base: cfg, index: i });
      scene.add(slab);
    });

    const pointer = new THREE.Vector2(0.5, 0.5);
    const targetPointer = new THREE.Vector2(0.5, 0.5);

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      targetPointer.set(
        (e.clientX - rect.left) / Math.max(1, rect.width),
        1 - (e.clientY - rect.top) / Math.max(1, rect.height),
      );
    };
    container.addEventListener('pointermove', onPointerMove);

    const onResize = () => {
      if (disposed) return;
      const w = Math.max(300, container.clientWidth);
      const h = Math.max(400, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(container);
    window.addEventListener('resize', onResize);

    let smoothSp = 0;
    const updateSlabs = (t: number) => {
      const dx = pointer.x - 0.5;
      const dy = pointer.y - 0.5;
      const active = activeIdxRef.current;

      const spTarget = isScrollModeRef.current ? scrollRef.current : 0;
      smoothSp += (spTarget - smoothSp) * (reducedMotionRef.current ? 1 : 0.42);
      const scrollEngage = THREE.MathUtils.smoothstep(smoothSp, 0.0, 0.04);
      const seqNorm = THREE.MathUtils.clamp((smoothSp - 0.04) / 0.94, 0, 1);
      const focusIdx = seqNorm * (slabs.length - 1);

      for (let i = 0; i < slabs.length; i++) {
        const s = slabs[i];
        const d = i - focusIdx;
        const focus = scrollEngage * Math.exp(-(d * d) * 2.4);
        const centerPull = THREE.MathUtils.smoothstep(scrollEngage * Math.exp(-(d * d) * 1.4), 0.15, 0.72);
        const isActive = i % zones.length === active;

        const bx = s.base.x + dx * 0.45 * (1 - scrollEngage * 0.7);
        const by = s.base.y + Math.sin(t * 0.9 + s.index) * 0.16 + dy * 0.35 * (1 - scrollEngage * 0.7);
        const bz = s.base.z + (isActive ? 0.55 : 0) - scrollEngage * (1 - focus) * 1.45;

        const tx = THREE.MathUtils.lerp(bx, 0, centerPull);
        const ty = THREE.MathUtils.lerp(by, 0.25, centerPull);
        const tz = THREE.MathUtils.lerp(bz, 6.1, centerPull);
        const trx = THREE.MathUtils.lerp(s.base.rx + dy * 0.32, 0, centerPull);
        const try_ = THREE.MathUtils.lerp(s.base.ry + dx * 0.38, Math.sin(t * 0.7 + i) * 0.05 * focus, centerPull);
        const trz = THREE.MathUtils.lerp(s.base.rz, 0, centerPull);
        const tScale = 1 + centerPull * 0.24 - scrollEngage * (1 - centerPull) * 0.16;

        const lerpFactor = isScrollModeRef.current ? 0.42 : 1;
        s.mesh.position.x += (tx - s.mesh.position.x) * lerpFactor;
        s.mesh.position.y += (ty - s.mesh.position.y) * lerpFactor;
        s.mesh.position.z += (tz - s.mesh.position.z) * lerpFactor;
        s.mesh.rotation.x += (trx - s.mesh.rotation.x) * lerpFactor;
        s.mesh.rotation.y += (try_ - s.mesh.rotation.y) * lerpFactor;
        s.mesh.rotation.z += (trz - s.mesh.rotation.z) * lerpFactor;
        s.mesh.scale.setScalar(s.mesh.scale.x + (tScale - s.mesh.scale.x) * lerpFactor);
        s.mesh.renderOrder = focus > 0.45 ? 20 : i;

        s.mat.uniforms.uTime.value = t;
        s.mat.uniforms.uMouse.value.copy(pointer);
        s.mat.uniforms.uFocus.value = focus;
        s.wireMat.opacity = 0.45 + focus * 0.5;
      }
    };

    renderOnceRef.current = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      updateSlabs(0.7);
      renderer.render(scene, camera);
    };

    if (reducedMotionRef.current && !isScrollModeRef.current) {
      renderOnceRef.current();
    } else {
      const animate = (now: number) => {
        if (disposed || renderer.getContext().isContextLost()) return;
        const t = reducedMotionRef.current ? 0.7 : now * 0.001;
        pointer.lerp(targetPointer, 0.08);
        updateSlabs(t);
        renderer.render(scene, camera);
        rafRef.current = requestAnimationFrame(animate);
      };
      rafRef.current = requestAnimationFrame(animate);
    }

    return () => {
      disposed = true;
      renderOnceRef.current = null;
      cancelAnimationFrame(rafRef.current);
      ro?.disconnect();
      window.removeEventListener('resize', onResize);
      container.removeEventListener('pointermove', onPointerMove);
      geometries.forEach((g) => g.dispose());
      slabs.forEach((s) => {
        s.mat.dispose();
        s.wireMat.dispose();
      });
      slabMaterial.dispose();
      wireMaterial.dispose();
      renderer.dispose();
    };
  }, [zones.length, reducedMotion]);

  useEffect(() => {
    if (reducedMotion) {
      renderOnceRef.current?.();
    }
  }, [activeIdx, reducedMotion]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => (i + 1) % zones.length);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => (i - 1 + zones.length) % zones.length);
      } else if (e.key === 'Escape') {
        const active = document.activeElement as HTMLElement | null;
        if (active && containerRef.current?.contains(active)) active.blur();
      }
    },
    [zones.length],
  );

  const activeZone = zones[activeIdx] ?? zones[0];
  const heroReveal = isScrollMode ? Math.max(0, 1 - scrollProgress * 12) : 1;
  const scrollPct = Math.round(scrollProgress * 100);
  const activeSlabIdx = Math.min(SLAB_LAYOUT.length, Math.max(1, Math.round(Math.max(0, (scrollProgress - 0.04) / 0.94) * (SLAB_LAYOUT.length - 1)) + 1));

  return (
    <section
      ref={outerRef}
      onKeyDown={handleKeyDown}
      aria-label="Asymmetric composition navigation"
      className={`relative w-full ${isScrollMode ? 'min-h-[320vh] overflow-x-clip' : 'min-h-screen overflow-hidden flex flex-col justify-between'} bg-[#eae8e3] text-[#2a2420] ${className}`}
    >
      <div
        ref={containerRef}
        className={
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip flex flex-col justify-between'
            : 'relative min-h-screen w-full flex flex-col justify-between'
        }
      >
      {/* Direct canvas at z-0 without pointer-events-none so pointermove & elementsFromPoint work */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 w-full h-full block"
        aria-hidden="true"
      />

      {isScrollMode && scrollProgress > 0.02 && (
        <div className="relative z-20 mx-auto max-w-6xl w-full px-6 md:px-10 pt-5 flex items-center justify-between gap-4 pointer-events-none">
          <span className="px-3.5 py-1.5 bg-[#2a2420] text-[#eae8e3] font-mono text-[11px] tracking-[0.22em] uppercase">
            SLAB 0{activeSlabIdx} / 0{SLAB_LAYOUT.length} · ZOOMED
          </span>
          <div className="flex items-center gap-2.5 bg-[#eae8e3]/90 border border-[#c85a32]/40 px-3 py-1.5 backdrop-blur-sm">
            <span className="w-20 h-[2px] bg-[#2a2420]/15 overflow-hidden" aria-hidden="true">
              <span className="block h-full bg-[#c85a32]" style={{ width: `${scrollPct}%` }} />
            </span>
            <span className="font-mono text-[11px] font-bold tracking-[0.2em] text-[#c85a32]">
              SCROLL · {String(scrollPct).padStart(2, '0')}%
            </span>
          </div>
        </div>
      )}

      <div
        className={`relative z-10 mx-auto max-w-6xl w-full flex-1 flex flex-col justify-between px-6 py-10 md:px-10 md:py-14 pointer-events-none transition-all duration-200 ${
          heroReveal < 0.08 ? 'invisible' : ''
        }`}
        style={{
          opacity: heroReveal,
          transform: isScrollMode ? `scale(${0.93 + heroReveal * 0.07})` : undefined,
        }}
      >
        <header className="pointer-events-auto max-w-xl bg-[#eae8e3]/88 backdrop-blur-sm border-l-4 border-[#c85a32] pl-5 pr-6 py-4">
          <span
            className="inline-block px-3 py-1 bg-[#2a2420] text-[#eae8e3] font-mono text-[11px] tracking-[0.2em] uppercase"
            style={{ clipPath: 'polygon(0 0, 100% 0, 94% 100%, 0 100%)' }}
          >
            Asymmetric Index · {String(activeIdx + 1).padStart(2, '0')}
          </span>
          <h1
            className="mt-3 text-[clamp(2.1rem,5vw,3.5rem)] font-bold tracking-tight text-[#c85a32] leading-none"
            style={{ letterSpacing: '-0.025em' }}
          >
            Mineral<span className="text-[#2a2420]"> Slabs</span>
          </h1>
          <p className="mt-2.5 text-sm sm:text-base text-[#524940]">
            Asymmetric composition — off-balance architectural planes in stone and copper.
          </p>
        </header>

        <nav aria-label="Material zones" className="my-auto py-8 pointer-events-auto">
          <ul
            role="menubar"
            aria-orientation="horizontal"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            {zones.map((zone, index) => {
              const isActive = activeIdx === index;
              const offsetClass = index % 2 === 1 ? 'lg:translate-y-4' : '';
              return (
                <li key={zone.href} role="none" className={offsetClass}>
                  <a
                    href={zone.href}
                    role="menuitem"
                    aria-current={isActive ? 'page' : undefined}
                    tabIndex={0}
                    onFocus={() => setActiveIdx(index)}
                    onClick={(e) => {
                      e.preventDefault();
                      setActiveIdx(index);
                    }}
                    className="block px-5 py-5 border backdrop-blur-md transition-all duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c85a32]"
                    style={{
                      backgroundColor: isActive
                        ? 'rgba(200, 90, 50, 0.92)'
                        : 'rgba(234, 232, 227, 0.88)',
                      borderColor: isActive ? '#2a2420' : 'rgba(42, 36, 32, 0.25)',
                      color: isActive ? '#fffdf9' : '#2a2420',
                      clipPath: 'polygon(0 0, 100% 0, 100% 84%, 91% 100%, 0 100%)',
                    }}
                  >
                    <span
                      className="block font-mono text-[11px] tracking-[0.2em] uppercase"
                      style={{ color: isActive ? '#fde8df' : '#c85a32' }}
                    >
                      ZONE {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="mt-2 block text-xl font-bold tracking-tight">
                      {zone.title}
                    </span>
                    <span
                      className="mt-1 block text-xs"
                      style={{ color: isActive ? 'rgba(255,253,249,0.9)' : '#5c534a' }}
                    >
                      {zone.descriptor}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>

          <div className="mt-10 max-w-md bg-[#eae8e3]/90 backdrop-blur-md border border-[#2a2420]/20 px-5 py-3.5">
            <span className="font-mono text-[11px] tracking-[0.2em] uppercase text-[#c85a32]">
              ACTIVE SLAB // {activeZone.title.toUpperCase()}
            </span>
            <p className="mt-1 text-sm text-[#3d352e]">{activeZone.descriptor}</p>
          </div>
        </nav>

        <footer className="pointer-events-auto flex flex-wrap items-center justify-between gap-4 border-t border-[#c9c2b6] bg-[#eae8e3]/84 backdrop-blur-sm px-4 py-3.5 font-mono text-xs text-[#574f47] tracking-widest uppercase">
          <span>Mineral Stone · Copper</span>
          <span>
            {reducedMotion ? 'Motion reduced · Static slabs' : 'GLSL Displaced Slabs · ARIA Navigable'}
          </span>
        </footer>
      </div>
      </div>
    </section>
  );
}

export default COMP_036_AsymmetricCompositionNav;
