"use client";

/**
 * @file src/components/02-navigation/COMP-229-CinematicDarkNavigation-God.tsx
 * @module sub_2_w5 — Kinetic Menu Architect
 * @description COMP-229: Cinematic Dark Navigation — Awwwards SOTY-caliber full-stage
 * cinematic navigation with Three.js anamorphic spotlight shader, magnetic cursor physics,
 * asymmetric serif typography kinetics, and live film-frame preview panel. Zero-prop standalone mount.
 */

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import * as THREE from 'three';
import { prefersReducedMotion } from '../../motion/reduced-motion.ts';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

type NavItem = {
  id: string;
  label: string;
  href?: string;
  desc?: string;
  badge?: string;
  reel?: string;
};

type COMP229Props = {
  items?: NavItem[];
  onItemSelect?: (item: NavItem) => void;
  isOpen?: boolean;
  onClose?: () => void;
};

// <----INSERT YOUR NAV LINKS----->
const DEFAULT_ITEMS: NavItem[] = [
  { id: 'work', label: 'Work', desc: 'Selected projects & case studies', badge: '01', reel: 'REEL 01 · 24FPS ANAMORPHIC' },
  { id: 'studio', label: 'Studio', desc: 'About the practice & directors', badge: '02', reel: 'REEL 02 · ATELIER PROFILE' },
  { id: 'services', label: 'Services', desc: 'Direction, motion & interactive craft', badge: '03', reel: 'REEL 03 · CAPABILITIES' },
  { id: 'journal', label: 'Journal', desc: 'Thoughts, essays & field notes', badge: '04', reel: 'REEL 04 · MONOGRAPH' },
  { id: 'contact', label: 'Contact', desc: 'Commissions & studio inquiries', badge: '05', reel: 'REEL 05 · PARIS / TOKYO' },
];

// <----INSERT YOUR NAV LINKS----->
export default function COMP229CinematicDarkNavigation({
  items = DEFAULT_ITEMS,
  onItemSelect,
  isOpen: propIsOpen,
  onClose,
}: COMP229Props = {}) {
  const [isOpen, setIsOpen] = useState<boolean>(propIsOpen ?? true);
  const [hoveredIndex, setHoveredIndex] = useState<number>(0);
  const [selectedNotice, setSelectedNotice] = useState<string | null>(null);
  const [webglReady, setWebglReady] = useState<boolean>(true);
  const [isReduced, setIsReduced] = useState<boolean>(() => prefersReducedMotion());

  const containerRef = useRef<HTMLDivElement>(null);
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cursorRef = useRef<{ x: number; y: number }>({ x: 0.5, y: 0.5 });
  const targetCursorRef = useRef<{ x: number; y: number }>({ x: 0.5, y: 0.5 });
  const hoveredRef = useRef<number>(0);
  const [, startTransition] = useTransition();

  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  useEffect(() => {
    hoveredRef.current = hoveredIndex;
  }, [hoveredIndex]);

  useEffect(() => {
    if (!isScrollMode) return;
    if (!isOpen) setIsOpen(true);
    const nextIdx = Math.min(items.length - 1, Math.floor(scrollProgress * items.length));
    setHoveredIndex(nextIdx);
    const angle = scrollProgress * Math.PI * 2;
    targetCursorRef.current = {
      x: 0.5 + Math.cos(angle) * 0.36,
      y: 0.5 + Math.sin(angle * 0.8) * 0.28,
    };
  }, [isScrollMode, scrollProgress, items.length, isOpen]);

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

  // ── Pointer tracking (normalized 0..1 without React state churn) ──────────
  const handlePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (isReduced) return;
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect || rect.width === 0 || rect.height === 0) return;
      targetCursorRef.current = {
        x: Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)),
        y: Math.min(1, Math.max(0, 1 - (e.clientY - rect.top) / rect.height)),
      };
    },
    [isReduced]
  );

  // ── Three.js anamorphic dual-spotlight shader (single init, ref-driven) ───
  useEffect(() => {
    const canvas = canvasRef.current;
    const host = containerRef.current;
    if (!canvas || !host) return;

    let disposed = false;
    let rafId = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    let geometry: THREE.PlaneGeometry | null = null;
    let material: THREE.ShaderMaterial | null = null;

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

      const scene = new THREE.Scene();
      const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
      camera.position.z = 1;

      const vertexShader = `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `;

      const fragmentShader = `
        uniform vec2 uResolution;
        uniform vec2 uMouse;
        uniform float uTime;
        uniform float uFocus;
        varying vec2 vUv;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        void main() {
          vec2 uv = vUv;
          float aspect = uResolution.x / max(1.0, uResolution.y);
          vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);
          vec2 m = vec2((uMouse.x - 0.5) * aspect, uMouse.y - 0.5);

          // Primary warm amber anamorphic key light
          float d1 = length(p - m);
          float keyLight = exp(-d1 * d1 * 2.8);

          // Anamorphic horizontal streak
          float streak = exp(-abs(p.y - m.y) * 14.0) * exp(-abs(p.x - m.x) * 1.4) * 0.45;

          // Secondary sapphire rim light drifting smoothly
          vec2 m2 = vec2(sin(uTime * 0.25) * 0.45, cos(uTime * 0.18 + uFocus * 0.6) * 0.3);
          float d2 = length(p - m2);
          float rimLight = exp(-d2 * d2 * 2.2) * 0.75;

          vec3 base = vec3(0.027, 0.031, 0.059);
          vec3 amber = vec3(0.957, 0.722, 0.376);
          vec3 sapphire = vec3(0.310, 0.486, 0.675);

          vec3 col = base;
          col += amber * (keyLight * 0.42 + streak * 0.38);
          col += sapphire * (rimLight * 0.48);

          // Subtle cinema film grain
          float grain = (hash(uv * 512.0 + fract(uTime)) - 0.5) * 0.028;
          col += grain;

          float vignette = 1.0 - smoothstep(0.2, 1.25, length(p));
          col *= mix(0.45, 1.0, vignette);

          gl_FragColor = vec4(col, 1.0);
        }
      `;

      const uniforms = {
        uResolution: { value: new THREE.Vector2(w, h) },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uTime: { value: 0 },
        uFocus: { value: 0 },
      };

      material = new THREE.ShaderMaterial({
        uniforms,
        vertexShader,
        fragmentShader,
      });

      // <----INSERT YOUR SHADER / VISUAL EFFECT----->
      geometry = new THREE.PlaneGeometry(2, 2);
      const mesh = new THREE.Mesh(geometry, material);
      scene.add(mesh);

      const handleResize = () => {
        if (disposed || !renderer) return;
        const next = getSize();
        renderer.setSize(next.w, next.h, false);
        uniforms.uResolution.value.set(next.w, next.h);
      };
      window.addEventListener('resize', handleResize);

      const start = performance.now();
      const animate = (now: number) => {
        if (disposed || !renderer) return;
        const gl = renderer.getContext();
        if (gl && gl.isContextLost()) return;

        // Smooth cursor lerp
        cursorRef.current.x += (targetCursorRef.current.x - cursorRef.current.x) * 0.18;
        cursorRef.current.y += (targetCursorRef.current.y - cursorRef.current.y) * 0.18;

        uniforms.uTime.value = isReduced ? 0.5 : (now - start) * 0.001;
        uniforms.uMouse.value.set(cursorRef.current.x, cursorRef.current.y);
        uniforms.uFocus.value += (hoveredRef.current - uniforms.uFocus.value) * 0.08;

        renderer.render(scene, camera);
        if (!isReduced) {
          rafId = requestAnimationFrame(animate);
        }
      };

      if (isReduced) {
        animate(start);
      } else {
        rafId = requestAnimationFrame(animate);
      }

      return () => {
        disposed = true;
        cancelAnimationFrame(rafId);
        window.removeEventListener('resize', handleResize);
        geometry?.dispose();
        material?.dispose();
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

  // ── Keyboard navigation ───────────────────────────────────────────────────
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        onClose?.();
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
          setSelectedNotice(`Loaded ${item.label}`);
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, items, hoveredIndex, onItemSelect, onClose]);

  const handleSelect = (item: NavItem, idx: number) => {
    setHoveredIndex(idx);
    onItemSelect?.(item);
    setSelectedNotice(`Selected ${item.label}`);
  };

  const activeItem = items[hoveredIndex] ?? items[0];

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative min-h-[250vh] w-full overflow-x-clip bg-[#07080f]' : 'relative w-full'}
    >
      <section
        ref={containerRef}
        onPointerMove={handlePointerMove}
        className={`${
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px]'
            : 'relative min-h-screen'
        } w-full overflow-hidden bg-[#07080f] text-[#f1efe9] flex flex-col justify-between`}
        aria-label="Cinematic dark navigation"
      >
      {/* Live WebGL anamorphic spotlight shader */}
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
              'radial-gradient(circle at 65% 38%, rgba(244,184,96,0.22), transparent 45%), radial-gradient(circle at 25% 70%, rgba(79,124,172,0.25), transparent 55%)',
          }}
          aria-hidden="true"
        />
      )}

      {/* Letterbox film leader hairlines */}
      <div className="absolute inset-x-0 top-0 h-1 bg-[#040509] z-20 pointer-events-none" aria-hidden="true" />
      <div className="absolute inset-x-0 bottom-0 h-1 bg-[#040509] z-20 pointer-events-none" aria-hidden="true" />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between px-6 sm:px-10 py-6 border-b border-[#f1efe9]/10">
        <div className="flex items-center gap-3">
          <span
            className="w-2.5 h-2.5 rounded-full bg-[#f4b860] shadow-[0_0_12px_rgba(244,184,96,0.85)]"
            aria-hidden="true"
          />
          <span className="font-serif italic text-lg tracking-tight text-[#f1efe9]">
            KINETIC<span className="text-[#f4b860] font-normal not-italic ml-1">CINEMA</span>
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            const next = !isOpen;
            setIsOpen(next);
            if (!next) onClose?.();
          }}
          aria-expanded={isOpen}
          className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full border border-[#f1efe9]/20 bg-[#f1efe9]/5 hover:bg-[#f4b860] hover:text-[#07080f] hover:border-[#f4b860] font-mono text-[11px] uppercase tracking-[0.22em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f4b860]"
        >
          <span>{isOpen ? 'Close Index' : 'Open Index'}</span>
          <span aria-hidden="true">{isOpen ? '×' : '↗'}</span>
        </button>
      </header>

      {/* Main Content */}
      {isOpen ? (
        <main
          className={`relative z-10 flex-1 max-w-6xl w-full mx-auto px-6 sm:px-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center ${
            isScrollMode ? 'py-4 lg:py-6' : 'py-8 lg:py-12'
          }`}
        >
          {/* Left: Asymmetric editorial menu list */}
          <div className="lg:col-span-7">
            <div className="mb-8 flex items-baseline justify-between border-b border-[#f1efe9]/10 pb-4">
              <h2 className="font-serif italic text-4xl sm:text-5xl tracking-tight text-[#f1efe9]">
                Navigate
              </h2>
              <span className="font-mono text-[10px] tracking-[0.3em] uppercase text-[#f4b860]">
                {items.length} CHAPTERS
              </span>
            </div>

            <div className="divide-y divide-[#f1efe9]/10" role="menu">
              {items.map((item, idx) => {
                const isActive = hoveredIndex === idx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitem"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => handleSelect(item, idx)}
                    onMouseEnter={() => setHoveredIndex(idx)}
                    onFocus={() => setHoveredIndex(idx)}
                    className={`group relative w-full text-left py-5 px-4 transition-all ${
                      isReduced ? 'duration-0' : 'duration-300'
                    } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f4b860] ${
                      isActive ? 'bg-[#f1efe9]/[0.06]' : 'hover:bg-[#f1efe9]/[0.03]'
                    }`}
                  >
                    <span
                      className={`absolute left-0 top-0 bottom-0 w-0.5 transition-all ${
                        isActive ? 'bg-[#f4b860] opacity-100' : 'opacity-0'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-baseline gap-5">
                        <span
                          className={`font-mono text-xs tracking-widest ${
                            isActive ? 'text-[#f4b860]' : 'text-[#f1efe9]/35'
                          }`}
                        >
                          {item.badge ?? String(idx + 1).padStart(2, '0')}
                        </span>
                        <div>
                          <span
                            className={`block font-serif text-2xl sm:text-3xl transition-colors ${
                              isActive ? 'text-[#f4b860] italic' : 'text-[#f1efe9]'
                            }`}
                          >
                            {item.label}
                          </span>
                          {item.desc && (
                            <span className="block font-mono text-[10px] uppercase tracking-[0.22em] text-[#f1efe9]/50 mt-1">
                              {item.desc}
                            </span>
                          )}
                        </div>
                      </div>
                      <span
                        className={`font-mono text-xs transition-transform ${
                          isActive ? 'text-[#f4b860] translate-x-0' : 'text-[#f1efe9]/25 -translate-x-2'
                        }`}
                        aria-hidden="true"
                      >
                        →
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Anamorphic Film Reel Preview Card */}
          <aside className="lg:col-span-5">
            <div className="border border-[#f1efe9]/15 bg-[#0a0c16]/65 backdrop-blur-md p-6">
              <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.26em] uppercase text-[#f1efe9]/55 mb-4">
                <span>{activeItem?.reel ?? 'ANAMORPHIC 2.39:1'}</span>
                <span className="text-[#f4b860]">LIVE SHADER</span>
              </div>

              {/* 16:9 Cinema Frame Graphic */}
              <div className="relative aspect-video w-full border border-[#f1efe9]/12 bg-gradient-to-br from-[#121626] via-[#090b12] to-[#1a130b] overflow-hidden flex items-center justify-center mb-5">
                <svg viewBox="0 0 320 180" className="w-full h-full" aria-hidden="true">
                  <line x1="0" y1="90" x2="320" y2="90" stroke="#f4b860" strokeOpacity="0.25" strokeWidth="0.7" />
                  <line x1="160" y1="0" x2="160" y2="180" stroke="#4f7cac" strokeOpacity="0.25" strokeWidth="0.7" />
                  <circle cx="160" cy="90" r={36 + hoveredIndex * 7} fill="none" stroke="#f4b860" strokeOpacity="0.45" strokeWidth="1" />
                  <circle cx="160" cy="90" r="14" fill="#f4b860" fillOpacity="0.25" />
                  <rect x="24" y="24" width="272" height="132" fill="none" stroke="#f1efe9" strokeOpacity="0.14" strokeDasharray="4 4" />
                </svg>
                <span className="absolute bottom-3 left-3 font-mono text-[10px] tracking-[0.3em] uppercase text-[#f1efe9]/70">
                  SCENE {activeItem?.badge ?? '01'}
                </span>
              </div>

              <h3 className="font-serif italic text-3xl text-[#f1efe9] mb-2">
                {activeItem?.label}
              </h3>
              <p className="text-sm text-[#f1efe9]/65 leading-relaxed">
                {activeItem?.desc}
              </p>
              {selectedNotice && (
                <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.2em] text-[#f4b860]">
                  {selectedNotice}
                </p>
              )}
            </div>
          </aside>
        </main>
      ) : (
        <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 text-center">
          <p className="font-mono text-[10px] tracking-[0.36em] uppercase text-[#f4b860] mb-4">
            STANDBY · DIRECTOR VIEW
          </p>
          <h2 className="font-serif italic text-5xl sm:text-6xl text-[#f1efe9] mb-6">
            Cinematic Index
          </h2>
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="px-7 py-3.5 rounded-full border border-[#f4b860]/60 bg-[#f4b860]/15 text-[#f1efe9] font-mono text-xs uppercase tracking-[0.26em] hover:bg-[#f4b860] hover:text-[#07080f] transition-colors"
          >
            Enter Navigation →
          </button>
        </main>
      )}

      {/* Footer */}
      <footer className="relative z-10 px-6 sm:px-10 py-5 border-t border-[#f1efe9]/10 flex flex-wrap items-center justify-between gap-3 font-mono text-[10px] text-[#f1efe9]/45 tracking-[0.26em] uppercase">
        <span>© 2026 KINETIC STUDIO</span>
        <span>↑↓ Navigate · Enter Select · Esc Toggle</span>
      </footer>
      </section>
    </div>
  );
}
