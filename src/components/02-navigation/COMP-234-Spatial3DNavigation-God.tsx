"use client";

/**
 * @file src/components/02-navigation/COMP-234-Spatial3DNavigation-God.tsx
 * @module sub_2_w5 — Kinetic Menu Architect
 * @description COMP-234: Spatial & 3D Navigation — Awwwards SOTY-caliber spatial
 * navigation with Three.js wireframe icosahedron, orbital ring, and bounded starfield
 * behind depth-layered coordinates. Zero-prop standalone mount.
 */

import type * as React from 'react';
import * as THREE from 'three';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
} from 'react';
import { prefersReducedMotion } from '../../motion/reduced-motion.ts';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

type NavItem = {
  id: string;
  label: string;
  href?: string;
  desc?: string;
  depth?: number; // 0 = background layer, 1 = mid, 2 = foreground
  coords?: string;
};

type COMP234Props = {
  items?: NavItem[];
  onItemSelect?: (item: NavItem) => void;
  isOpen?: boolean;
  onClose?: () => void;
};

// <----INSERT YOUR NAV LINKS----->
const DEFAULT_ITEMS: NavItem[] = [
  { id: 'x-axis', label: 'X-AXIS', desc: 'Horizontal traversal', depth: 2, coords: '[ +1.00, 0.00, 0.00 ]' },
  { id: 'y-axis', label: 'Y-AXIS', desc: 'Vertical elevation', depth: 1, coords: '[ 0.00, +1.00, 0.00 ]' },
  { id: 'z-axis', label: 'Z-AXIS', desc: 'Depth penetration', depth: 2, coords: '[ 0.00, 0.00, +1.00 ]' },
  { id: 'w-axis', label: 'W-AXIS', desc: 'Temporal dimension', depth: 0, coords: '[ 0.42, 0.42, -0.78 ]' },
  { id: 'origin', label: 'ORIGIN POINT', desc: 'Return to orbital center', depth: 1, coords: '[ 0.00, 0.00, 0.00 ]' },
];

// <----INSERT YOUR NAV LINKS----->
export default function COMP234Spatial3DNavigation({
  items = DEFAULT_ITEMS,
  onItemSelect,
  isOpen: propIsOpen,
  onClose,
}: COMP234Props = {}) {
  const [isOpen, setIsOpen] = useState<boolean>(propIsOpen ?? true);
  const [hoveredIndex, setHoveredIndex] = useState<number>(0);
  const [lockedAxis, setLockedAxis] = useState<string | null>(null);
  const [webglReady, setWebglReady] = useState<boolean>(true);
  const [isReduced, setIsReduced] = useState<boolean>(() => prefersReducedMotion());

  const outerRef = useRef<HTMLElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const hoverRef = useRef<number>(0);
  const [, startTransition] = useTransition();

  const isScrollMode = useInteractionMode() === 'scroll';
  const scrollProgress = useScrollProgress(outerRef, isScrollMode);
  const scrollRef = useRef(0);
  scrollRef.current = scrollProgress;
  const isScrollModeRef = useRef(isScrollMode);
  isScrollModeRef.current = isScrollMode;

  useEffect(() => {
    if (!isScrollMode) return;
    setIsOpen(true);
    const nextIdx = Math.min(items.length - 1, Math.floor(scrollProgress * items.length));
    setHoveredIndex(nextIdx);
  }, [isScrollMode, scrollProgress, items.length]);

  useEffect(() => {
    hoverRef.current = hoveredIndex;
  }, [hoveredIndex]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setIsReduced(mq.matches);
    const handler = () => setIsReduced(mq.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    if (propIsOpen === undefined) return;
    startTransition(() => setIsOpen(propIsOpen));
  }, [propIsOpen]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (isReduced) return;
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect || rect.width === 0 || rect.height === 0) return;
      pointerRef.current = {
        x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
        y: -((e.clientY - rect.top) / rect.height) * 2 + 1,
      };
    },
    [isReduced]
  );

  // ── Three.js wireframe icosahedron + orbital torus + starfield ────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    const host = containerRef.current;
    if (!canvas || !host) return;

    let disposed = false;
    let rafId = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    let icoGeo: THREE.IcosahedronGeometry | null = null;
    let icoMat: THREE.MeshBasicMaterial | null = null;
    let ringGeo: THREE.TorusGeometry | null = null;
    let ringMat: THREE.MeshBasicMaterial | null = null;
    let ptGeo: THREE.BufferGeometry | null = null;
    let ptMat: THREE.PointsMaterial | null = null;

    const getSize = () => ({
      w: Math.max(1, host.clientWidth || 800),
      h: Math.max(1, host.clientHeight || 600),
    });

    try {
      const { w, h } = getSize();
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);

      // <----3D-DESIGN OF YOUR CHOICE----->
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
      camera.position.set(0, 0, 5.4);

      // <----3D-DESIGN OF YOUR CHOICE----->
      const group = new THREE.Group();
      group.position.x = w > 900 ? 0.9 : 0;
      scene.add(group);

      // <----3D-DESIGN OF YOUR CHOICE----->
      icoGeo = new THREE.IcosahedronGeometry(1.35, 1);
      icoMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        wireframe: true,
        transparent: true,
        opacity: 0.45,
      });
      // <----INSERT YOUR CARD DESIGN----->
      const wireframe = new THREE.Mesh(icoGeo, icoMat);
      group.add(wireframe);

      // <----3D-DESIGN OF YOUR CHOICE----->
      ringGeo = new THREE.TorusGeometry(2.05, 0.014, 12, 96);
      ringMat = new THREE.MeshBasicMaterial({
        color: 0x818cf8,
        transparent: true,
        opacity: 0.5,
      });
      const orbitalRing = new THREE.Mesh(ringGeo, ringMat);
      orbitalRing.rotation.x = Math.PI * 0.36;
      group.add(orbitalRing);

      // Bounded particle field
      const count = 320;
      // <----3D-DESIGN OF YOUR CHOICE----->
      ptGeo = new THREE.BufferGeometry();
      const positions = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 11;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 8;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 6;
      }
      ptGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      // <----3D-DESIGN OF YOUR CHOICE----->
      ptMat = new THREE.PointsMaterial({
        color: 0xbae6fd,
        size: 0.032,
        transparent: true,
        opacity: 0.72,
      });
      const particles = new THREE.Points(ptGeo, ptMat);
      scene.add(particles);

      const handleResize = () => {
        if (disposed || !renderer) return;
        const next = getSize();
        renderer.setSize(next.w, next.h, false);
        camera.aspect = next.w / next.h;
        camera.updateProjectionMatrix();
        group.position.x = next.w > 900 ? 0.9 : 0;
      };
      const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
      ro?.observe(host);
      window.addEventListener('resize', handleResize);

      const start = performance.now();
      let smoothedHover = 0;
      let smoothSp = 0;

      const animate = (now: number) => {
        if (disposed || !renderer) return;
        const gl = renderer.getContext();
        if (gl && gl.isContextLost()) return;

        const t = isReduced ? 0.4 : (now - start) * 0.001;
        const spTarget = isScrollModeRef.current ? scrollRef.current : 0;
        smoothSp += (spTarget - smoothSp) * 0.25;
        smoothedHover += (hoverRef.current - smoothedHover) * 0.08;

        group.rotation.y = t * 0.28 + pointerRef.current.x * 0.45 + smoothedHover * 0.45 + smoothSp * Math.PI * 2.5;
        group.rotation.x = Math.sin(t * 0.35) * 0.18 + pointerRef.current.y * 0.25 + (smoothSp - 0.5) * 1.1;
        group.rotation.z = (smoothSp - 0.5) * 0.6;
        group.position.y = Math.sin(t * 0.9) * 0.16 + (0.5 - smoothSp) * 0.65;
        group.scale.setScalar(1 + smoothSp * 0.28);

        camera.position.z = 5.4 - Math.sin(smoothSp * Math.PI) * 1.8;
        camera.position.y = (0.5 - smoothSp) * 0.85;

        orbitalRing.rotation.x = Math.PI * 0.36 + smoothSp * Math.PI * 0.9;
        orbitalRing.rotation.z = t * 0.35 + smoothSp * 4.2;
        particles.rotation.y = t * 0.04 + smoothSp * 1.6;
        particles.position.z = (smoothSp - 0.5) * 4.2;

        renderer.render(scene, camera);
        if (!isReduced || isScrollModeRef.current) {
          rafId = requestAnimationFrame(animate);
        }
      };

      animate(start);

      return () => {
        disposed = true;
        cancelAnimationFrame(rafId);
        ro?.disconnect();
        window.removeEventListener('resize', handleResize);
        icoGeo?.dispose();
        icoMat?.dispose();
        ringGeo?.dispose();
        ringMat?.dispose();
        ptGeo?.dispose();
        ptMat?.dispose();
        renderer?.dispose();
      };
    } catch {
      setWebglReady(false);
      return () => {
        disposed = true;
        cancelAnimationFrame(rafId);
      };
    }
  }, [isReduced]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen((o) => {
          const next = !o;
          if (!next) onClose?.();
          return next;
        });
        return;
      }
      if (!isOpen) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHoveredIndex((i) => (i + 1) % items.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHoveredIndex((i) => (i - 1 + items.length) % items.length);
      } else if (e.key === 'Enter') {
        const item = items[hoveredIndex];
        if (item) {
          onItemSelect?.(item);
          setLockedAxis(`LOCKED: ${item.label}`);
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, items, hoveredIndex, onItemSelect, onClose]);

  const activeItem = items[hoveredIndex] ?? items[0];
  const scrollPct = Math.round(scrollProgress * 100);

  return (
    <section
      ref={outerRef}
      className={`relative w-full ${isScrollMode ? 'min-h-[260vh] overflow-x-clip' : 'min-h-screen overflow-hidden flex flex-col justify-between'} bg-[#050714] text-[#edf2ff]`}
      aria-label="Spatial 3D navigation"
    >
      <div
        ref={containerRef}
        onPointerMove={handlePointerMove}
        className={
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip flex flex-col justify-between'
            : 'relative min-h-screen w-full flex flex-col justify-between'
        }
      >
      {/* WebGL 3D Wireframe Stage */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full z-0 pointer-events-none"
        aria-hidden="true"
      />
      {!webglReady && (
        <div
          className="absolute inset-0 z-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 70% 45%, rgba(56,189,248,0.22), transparent 48%), radial-gradient(circle at 28% 72%, rgba(129,140,248,0.18), transparent 52%)',
          }}
          aria-hidden="true"
        />
      )}

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between gap-4 px-6 sm:px-10 py-6 border-b border-[#edf2ff]/10">
        <div className="flex items-center gap-3">
          <span
            className="w-2.5 h-2.5 rounded-full bg-[#38bdf8] shadow-[0_0_12px_rgba(56,189,248,0.8)]"
            aria-hidden="true"
          />
          <h1 className="font-mono text-xs sm:text-sm font-bold tracking-[0.26em] uppercase italic">
            SPATIAL<span className="text-[#38bdf8]">_3D</span>
          </h1>
        </div>

        <div className="flex items-center gap-4">
          {isScrollMode && (
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-[11px] font-bold tracking-[0.2em] uppercase text-[#38bdf8]">
                SCROLL · {String(scrollPct).padStart(2, '0')}%
              </span>
              <span className="w-20 h-[2px] bg-[#edf2ff]/15 overflow-hidden rounded-full" aria-hidden="true">
                <span className="block h-full bg-[#38bdf8]" style={{ width: `${scrollPct}%` }} />
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              const next = !isOpen;
              setIsOpen(next);
              if (!next) onClose?.();
            }}
            aria-expanded={isOpen}
            className="px-4 py-2 rounded-full border border-[#38bdf8]/40 bg-[#38bdf8]/10 hover:bg-[#38bdf8] hover:text-[#050714] font-mono text-[11px] uppercase tracking-[0.22em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8]"
          >
            {isOpen ? 'Exit Orbit' : 'Enter Orbit'}
          </button>
        </div>
      </header>

      {isOpen ? (
        <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-6 sm:px-10 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left: Depth-Layered Spatial Items */}
          <div className="lg:col-span-6">
            <div className="mb-6 flex items-baseline justify-between">
              <h2 className="font-serif italic text-4xl sm:text-5xl leading-none tracking-tight text-[#edf2ff]">
                Coordinates
              </h2>
              <span className="font-mono text-[10px] tracking-[0.28em] uppercase text-[#38bdf8]">
                DEPTH LAYER D{activeItem?.depth ?? 1}
              </span>
            </div>

            <div className="space-y-3" role="menu">
              {items.map((item, idx) => {
                const depth = item.depth ?? 1;
                const isActive = hoveredIndex === idx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitem"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => {
                      setHoveredIndex(idx);
                      onItemSelect?.(item);
                      setLockedAxis(`LOCKED: ${item.label}`);
                    }}
                    onMouseEnter={() => setHoveredIndex(idx)}
                    onFocus={() => setHoveredIndex(idx)}
                    className={`group relative w-full text-left px-5 py-4 rounded-xl border backdrop-blur-md transition-all ${
                      isReduced ? 'duration-0' : 'duration-300'
                    } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8] ${
                      isActive
                        ? 'bg-[#0d152e]/75 border-[#38bdf8]/65 translate-x-2 shadow-[0_0_28px_rgba(56,189,248,0.18)]'
                        : 'bg-[#050714]/45 border-[#edf2ff]/12 hover:border-[#818cf8]/45'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <span
                          className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold border ${
                            isActive
                              ? 'bg-[#38bdf8] text-[#050714] border-[#38bdf8]'
                              : 'bg-[#edf2ff]/5 text-[#38bdf8]/80 border-[#edf2ff]/15'
                          }`}
                        >
                          D{depth}
                        </span>
                        <div>
                          <span className="block font-serif text-xl sm:text-2xl text-[#edf2ff]">
                            {item.label}
                          </span>
                          {item.desc && (
                            <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#edf2ff]/60 mt-0.5">
                              {item.desc}
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="font-mono text-[11px] text-[#818cf8]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Live Vector Coordinate HUD anchored cleanly at bottom-right so 3D wireframe shines above */}
          <aside className="lg:col-span-6 flex flex-col justify-end lg:min-h-[380px]">
            <div className="lg:ml-auto lg:max-w-sm w-full border border-[#38bdf8]/30 bg-[#070b1f]/65 backdrop-blur-md rounded-2xl p-6">
              <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.24em] uppercase text-[#38bdf8] mb-3">
                <span>VECTOR TARGET</span>
                <span>{activeItem?.coords ?? '[ 0.00, 0.00, 0.00 ]'}</span>
              </div>
              <h3 className="font-serif italic text-3xl text-[#edf2ff]">
                {activeItem?.label}
              </h3>
              <p className="text-sm text-[#edf2ff]/70 mt-1.5">{activeItem?.desc}</p>
              {lockedAxis && (
                <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.2em] text-[#38bdf8]">
                  {lockedAxis}
                </p>
              )}
            </div>
          </aside>
        </main>
      ) : (
        <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 text-center">
          <p className="font-mono text-[10px] tracking-[0.34em] uppercase text-[#38bdf8] mb-3">
            ORIGIN (0, 0, 0) · STANDBY
          </p>
          <h2 className="font-serif italic text-5xl text-[#edf2ff] mb-6">
            Spatial Field
          </h2>
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="px-7 py-3.5 rounded-full bg-[#38bdf8] text-[#050714] font-mono text-xs font-bold uppercase tracking-[0.22em] hover:bg-[#818cf8] hover:text-white transition-colors"
          >
            Enter 3D Coordinates →
          </button>
        </main>
      )}

      <footer className="relative z-10 px-6 sm:px-10 py-5 border-t border-[#edf2ff]/10 flex flex-wrap items-center justify-between gap-3 font-mono text-[10px] text-[#edf2ff]/50 tracking-[0.24em] uppercase">
        <span>ORIGIN (0,0,0) · WEBGL ICOSAHEDRON</span>
        <span>↑↓ Navigate · Enter Lock · Esc Toggle</span>
      </footer>
      </div>
    </section>
  );
}
