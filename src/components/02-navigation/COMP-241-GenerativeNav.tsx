import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useReducedMotion } from './useReducedMotion';
import type { NavItem, SpatialNavProps } from './nav-types';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

// <----INSERT YOUR NAV LINKS----->
const DEFAULT_ITEMS: NavItem[] = [
  { id: 'field-atlas', label: 'Field Atlas', description: 'Orbital cartography', href: '#field-atlas' },
  { id: 'harmonics', label: 'Harmonic Index', description: 'Resonance telemetry', href: '#harmonics' },
  { id: 'attractors', label: 'Attractor Archive', description: 'Phase-space studies', href: '#attractors' },
  { id: 'kinetics', label: 'Kinetic Lab', description: 'Procedural systems', href: '#kinetics' },
  { id: 'colophon', label: 'Colophon', description: 'Specification 04', href: '#colophon' },
];

/**
 * COMP-241 — Generative Navigation
 *
 * A generative navigation where a full-stage Three.js WebGL particle field
 * reacts to the cursor and gravitates toward the active destination node.
 *
 * States: idle / loading / empty / error
 * Keyboard: ArrowDown/Up to move focus, Enter/Space to activate, Esc to toggle
 * Motion: respects prefers-reduced-motion (renders static constellation frame)
 */
// <----INSERT YOUR NAV LINKS----->
export function GenerativeNav({
  items = DEFAULT_ITEMS,
  status = 'idle',
  onItemSelect,
  className,
  'aria-label': ariaLabel = 'Generative navigation',
}: SpatialNavProps) {
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(true);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLElement | null>(null);
  const scrollWrapRef = useRef<HTMLDivElement | null>(null);
  const focusRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const activeIndexRef = useRef<number>(0);
  const itemCountRef = useRef<number>(0);

  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);
  const isScrollModeRef = useRef(isScrollMode);
  const scrollTargetRef = useRef({ x: 0.25, y: 0 });

  const listItems = items.filter((i) => !i.disabled);
  activeIndexRef.current = activeIndex;
  itemCountRef.current = listItems.length;

  useEffect(() => {
    isScrollModeRef.current = isScrollMode;
    if (!isScrollMode || status !== 'idle' || listItems.length === 0) return;
    if (!open) setOpen(true);
    const nextIdx = Math.min(listItems.length - 1, Math.floor(scrollProgress * listItems.length));
    setActiveIndex(nextIdx);
    const angle = scrollProgress * Math.PI * 2;
    scrollTargetRef.current = {
      x: Math.cos(angle) * 0.72,
      y: Math.sin(angle * 0.85) * 0.56,
    };
  }, [isScrollMode, scrollProgress, status, listItems.length, open]);

  // Full-stage Three.js generative particle + orbital field
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container || status !== 'idle') return undefined;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return undefined;
    }

    let disposed = false;
    let raf = 0;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.z = 5;

    const updateSize = () => {
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      const aspect = w / h;
      camera.left = -aspect;
      camera.right = aspect;
      camera.top = 1;
      camera.bottom = -1;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
    };
    updateSize();

    const particleCount = 240;
    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const originals = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const c1 = new THREE.Color('#38bdf8');
    const c2 = new THREE.Color('#818cf8');

    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2 * 3;
      const radius = 0.25 + (i / particleCount) * 1.15;
      const x = Math.cos(angle) * radius * 1.2 + (Math.random() - 0.5) * 0.35;
      const y = Math.sin(angle) * radius * 0.78 + (Math.random() - 0.5) * 0.25;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = 0;
      originals[i * 3] = x;
      originals[i * 3 + 1] = y;
      originals[i * 3 + 2] = 0;

      const mix = c1.clone().lerp(c2, i / particleCount);
      colors[i * 3] = mix.r;
      colors[i * 3 + 1] = mix.g;
      colors[i * 3 + 2] = mix.b;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    // <----3D-DESIGN OF YOUR CHOICE----->
    const material = new THREE.PointsMaterial({
      size: 4.5,
      sizeAttenuation: false,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const particles = new THREE.Points(geometry, material);
    scene.add(particles);

    // Subtle orbital ring guide
    // <----3D-DESIGN OF YOUR CHOICE----->
    const ringGeo = new THREE.RingGeometry(0.58, 0.585, 96);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x6366f1,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(0.28, 0, 0);
    scene.add(ring);

    const target = { x: 0.25, y: 0 };
    const pointer = { x: 0.25, y: 0 };

    const handleMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const aspect = Math.max(rect.width, 1) / Math.max(rect.height, 1);
      target.x = (((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1) * aspect;
      target.y = -(((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1);
    };

    const handleLeave = () => {
      target.x = 0.25;
      target.y = 0;
    };

    container.addEventListener('pointermove', handleMove, { passive: true });
    container.addEventListener('pointerleave', handleLeave);

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateSize) : null;
    ro?.observe(container);
    window.addEventListener('resize', updateSize);

    let time = 0;
    const renderFrame = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      time += 0.016;

      // Blend cursor attractor with active node harmonic position
      const count = Math.max(itemCountRef.current, 1);
      const normIdx = (activeIndexRef.current / Math.max(count - 1, 1)) * 2 - 1;
      const nodeTargetY = -normIdx * 0.42;

      if (isScrollModeRef.current) {
        target.x = scrollTargetRef.current.x;
        target.y = scrollTargetRef.current.y;
      }

      pointer.x += (target.x - pointer.x) * 0.16;
      pointer.y += (target.y - pointer.y) * 0.16;

      const posAttr = geometry.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < particleCount; i++) {
        const ix = i * 3;
        const iy = ix + 1;
        const ox = originals[ix];
        const oy = originals[iy];

        const waveX = reduced ? 0 : Math.cos(time * 0.7 + i * 0.13) * 0.04;
        const waveY = reduced ? 0 : Math.sin(time * 0.85 + i * 0.17) * 0.04;

        const dx = pointer.x - arr[ix];
        const dy = pointer.y - arr[iy];
        const dist = Math.hypot(dx, dy);
        const pull = Math.max(0, 0.75 - dist) * 0.035;

        const ax = 0.35 - arr[ix];
        const ay = nodeTargetY - arr[iy];
        const aDist = Math.hypot(ax, ay);
        const nodePull = Math.max(0, 0.6 - aDist) * 0.015;

        arr[ix] += dx * pull + ax * nodePull + (ox + waveX - arr[ix]) * 0.03;
        arr[iy] += dy * pull + ay * nodePull + (oy + waveY - arr[iy]) * 0.03;
      }
      posAttr.needsUpdate = true;

      ring.position.y += (nodeTargetY - ring.position.y) * 0.06;
      ring.rotation.z = time * 0.15;

      renderer.render(scene, camera);
      if (!reduced && !disposed) {
        raf = requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    return () => {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener('resize', updateSize);
      container.removeEventListener('pointermove', handleMove);
      container.removeEventListener('pointerleave', handleLeave);
      geometry.dispose();
      material.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      renderer.dispose();
    };
  }, [reduced, status]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    const handleKey = (e: KeyboardEvent) => {
      if (!open || listItems.length === 0) return;
      const current = focusRefs.current.findIndex((node) => node && document.activeElement === node);
      let next = current;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        next = current < 0 ? 0 : (current + 1) % listItems.length;
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        next = current <= 0 ? listItems.length - 1 : (current - 1 + listItems.length) % listItems.length;
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
      if (next !== current && focusRefs.current[next]) {
        setActiveIndex(next);
        focusRefs.current[next]?.focus();
      }
    };
    el.addEventListener('keydown', handleKey);
    return () => el.removeEventListener('keydown', handleKey);
  }, [open, listItems.length]);

  const toggle = useCallback(() => setOpen((o) => !o), []);

  const selectItem = useCallback(
    (item: NavItem) => {
      if (item.disabled) return;
      onItemSelect?.(item);
    },
    [onItemSelect]
  );

  if (status === 'loading') {
    return (
      <nav
        className={`relative min-h-[680px] bg-[#06070a] text-[#f4f4f0] flex items-center justify-center ${className ?? ''}`}
        aria-label={ariaLabel}
        aria-busy="true"
      >
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-full border-2 border-[#38bdf8] border-t-transparent animate-spin" />
          <p className="text-[#94a3b8] tracking-[0.2em] uppercase text-xs font-mono">Generating field&hellip;</p>
        </div>
      </nav>
    );
  }

  if (status === 'empty') {
    return (
      <nav
        className={`relative min-h-[680px] bg-[#06070a] text-[#f4f4f0] flex items-center justify-center ${className ?? ''}`}
        aria-label={ariaLabel}
      >
        <div className="px-6 py-20 flex flex-col items-center text-center">
          <div className="w-16 h-16 rounded-full border border-[#6366f1]/40 mb-6 flex items-center justify-center text-[#38bdf8]">
            &#9675;
          </div>
          <p className="text-[#94a3b8] tracking-[0.2em] uppercase text-xs font-mono">No particles to bind</p>
          <p className="mt-2 text-sm text-[#cbd5e1]/70">Add destinations to seed the generative field.</p>
        </div>
      </nav>
    );
  }

  if (status === 'error') {
    return (
      <nav
        className={`relative min-h-[680px] bg-[#06070a] text-[#f4f4f0] flex items-center justify-center ${className ?? ''}`}
        aria-label={ariaLabel}
      >
        <div className="px-6 py-20 flex flex-col items-center text-center">
          <div className="w-16 h-16 rounded-full border-2 border-[#ef4444]/60 mb-6 flex items-center justify-center">
            <span className="text-[#ef4444]">&#10007;</span>
          </div>
          <p className="text-[#ef4444] tracking-[0.2em] uppercase text-xs font-medium">Field unstable</p>
          <p className="mt-2 text-sm text-[#cbd5e1]/70">
            The generative field could not initialize. Restart the procedure.
          </p>
          <button
            type="button"
            onClick={toggle}
            className="mt-6 px-4 py-2 rounded-full border border-[#38bdf8]/40 text-[#38bdf8] text-xs tracking-widest uppercase hover:bg-[#38bdf8]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8]"
          >
            Restart procedure
          </button>
        </div>
      </nav>
    );
  }

  const activeItem = listItems[activeIndex] ?? listItems[0];

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative min-h-[250vh] w-full overflow-x-clip bg-[#06070a]' : 'relative w-full'}
    >
      <nav
        className={`${
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px]'
            : 'relative min-h-[680px]'
        } w-full bg-[#06070a] text-[#f4f4f0] overflow-hidden flex flex-col justify-between ${className ?? ''}`}
        aria-label={ariaLabel}
        ref={containerRef}
      >
      {/* Full-stage interactive WebGL particle field */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 block" aria-hidden="true" />

      {/* Subtle atmospheric indigo gradient */}
      <div
        className="absolute inset-0 z-[1] pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 72% 48%, rgba(99, 102, 241, 0.14) 0%, rgba(56, 189, 248, 0.05) 35%, transparent 70%)',
        }}
      />

      {/* Top header & field toggle */}
      <div className="relative z-10 pointer-events-none flex items-center justify-between px-6 md:px-12 pt-8 pb-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <span className="w-2 h-2 rounded-full bg-[#38bdf8] shadow-[0_0_12px_#38bdf8]" />
          <span className="text-xs font-mono tracking-[0.25em] uppercase text-[#e2e8f0]">
            Generative Field // 240 Nodes
          </span>
        </div>

        <button
          type="button"
          onClick={toggle}
          className="pointer-events-auto inline-flex items-center gap-3 px-4 py-2 rounded-full border border-[#6366f1]/40 bg-[#0d111d]/80 backdrop-blur-md text-xs font-mono uppercase tracking-[0.18em] text-[#e2e8f0] hover:border-[#38bdf8] hover:text-[#38bdf8] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8]"
          aria-expanded={open}
          aria-controls="generative-nav-list"
        >
          <span>{open ? 'Collapse field' : 'Initialize field'}</span>
          <span className="text-[#38bdf8]">{open ? '−' : '+'}</span>
        </button>
      </div>

      {/* Main split stage: left interactive menu, right live particle observatory */}
      <div className="relative z-10 pointer-events-none flex-1 grid grid-cols-1 md:grid-cols-12 items-center gap-8 px-6 md:px-12 py-10">
        <div
          id="generative-nav-list"
          role="menu"
          className={`md:col-span-6 lg:col-span-5 pointer-events-auto transition-all duration-300 ${
            open ? 'opacity-100 translate-y-0' : 'opacity-0 pointer-events-none -translate-y-4 hidden'
          }`}
        >
          <p className="text-[11px] font-mono tracking-[0.28em] uppercase text-[#94a3b8] mb-4">
            Attractor Destinations
          </p>
          <div className="space-y-2">
            {listItems.map((item, i) => {
              const isActive = activeIndex === i;
              return (
                <a
                  key={item.id}
                  ref={(el) => {
                    focusRefs.current[i] = el;
                  }}
                  href={item.href ?? '#'}
                  target={item.external ? '_blank' : undefined}
                  rel={item.external ? 'noopener noreferrer' : undefined}
                  onMouseEnter={() => setActiveIndex(i)}
                  onFocus={() => setActiveIndex(i)}
                  onClick={(e) => {
                    if (!item.href || item.href.startsWith('#')) e.preventDefault();
                    setActiveIndex(i);
                    selectItem(item);
                  }}
                  className={`group flex items-center gap-4 w-full px-4 py-4 rounded-xl border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8] ${
                    isActive
                      ? 'bg-[#0f1629]/85 border-[#38bdf8]/60 text-[#f8fafc] shadow-[0_0_28px_rgba(56,189,248,0.16)] translate-x-1'
                      : 'bg-[#090c14]/50 border-white/10 text-[#cbd5e1]/80 hover:border-[#6366f1]/50 hover:text-white'
                  }`}
                  role="menuitem"
                  aria-current={isActive ? 'true' : undefined}
                >
                  <span
                    className={`w-2.5 h-2.5 rounded-full transition-transform duration-200 ${
                      isActive
                        ? 'bg-[#38bdf8] shadow-[0_0_10px_#38bdf8] scale-125'
                        : 'bg-[#6366f1]/40 group-hover:bg-[#818cf8]'
                    }`}
                  />
                  <span className="text-base md:text-lg font-medium tracking-tight">{item.label}</span>
                  {item.description && (
                    <span className="ml-auto text-[11px] font-mono tracking-wider uppercase text-[#94a3b8]">
                      {item.description}
                    </span>
                  )}
                </a>
              );
            })}
          </div>
        </div>

        {/* Right telemetry callout over open WebGL particle observatory */}
        <div className="md:col-span-6 lg:col-span-7 flex flex-col items-start md:items-end justify-center text-left md:text-right">
          {!open && (
            <div className="pointer-events-auto max-w-md rounded-2xl border border-white/10 bg-[#0b0f1b]/80 backdrop-blur-md p-6">
              <p className="text-xs font-mono uppercase tracking-[0.25em] text-[#38bdf8]">Field Dormant</p>
              <p className="mt-2 text-sm text-[#cbd5e1]">
                Move cursor across the constellation or re-open the attractor index.
              </p>
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="mt-4 px-4 py-2 rounded-lg bg-[#38bdf8] text-[#06070a] text-xs font-mono font-semibold uppercase tracking-widest hover:bg-[#7dd3fc] transition-colors"
              >
                Expand Navigation
              </button>
            </div>
          )}

          {open && activeItem && (
            <div className="max-w-sm rounded-2xl border border-[#6366f1]/30 bg-[#080c18]/70 backdrop-blur-md px-6 py-5">
              <p className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#38bdf8]">
                Active Node // 0{activeIndex + 1}
              </p>
              <h2 className="mt-2 text-2xl md:text-3xl font-semibold tracking-tight text-white">
                {activeItem.label}
              </h2>
              <p className="mt-1.5 text-sm text-[#94a3b8]">
                {activeItem.description ?? 'Pointer-coupled orbital particle cluster.'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Footer telemetry bar */}
      <div className="relative z-10 pointer-events-none flex flex-wrap items-center justify-between gap-4 px-6 md:px-12 py-5 border-t border-white/10 text-[11px] font-mono tracking-[0.2em] uppercase text-[#94a3b8]">
        <span>
          Generative node {activeIndex + 1} of {Math.max(listItems.length, 1)}
        </span>
        <span>
          Procedural field &middot; {reduced ? 'static' : 'live'} &middot; &uarr;&darr; navigate &middot; esc toggle
        </span>
      </div>
      </nav>
    </div>
  );
}

GenerativeNav.displayName = 'GenerativeNav';
export default GenerativeNav;
