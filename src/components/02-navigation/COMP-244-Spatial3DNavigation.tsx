"use client";

import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

export interface NavItem {
  id: string;
  label: string;
  href?: string;
  description?: string;
  disabled?: boolean;
}

export interface Spatial3DNavigationProps {
  items?: NavItem[];
  onItemSelect?: (item: NavItem) => void;
  className?: string;
  defaultOpen?: boolean;
}

// <----INSERT YOUR NAV LINKS----->
const DEFAULT_ITEMS: NavItem[] = [
  { id: 'orbit', label: 'Orbit', description: 'Celestial paths' },
  { id: 'nexus', label: 'Nexus', description: 'Connection point' },
  { id: 'void', label: 'Void', description: 'Deep field space' },
  { id: 'pulse', label: 'Pulse', description: 'Resonance wave' },
];

/**
 * COMP-244 — Spatial 3D Navigation
 *
 * Full-stage Three.js orbital gyroscope + starfield navigation HUD.
 * Mounts open by default inside a responsive spatial viewport with cursor
 * parallax, active depth targeting, and accessible keyboard traversal.
 */
// <----INSERT YOUR NAV LINKS----->
export function Spatial3DNavigation({
  items = DEFAULT_ITEMS,
  onItemSelect,
  className,
  defaultOpen = true,
}: Spatial3DNavigationProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [activeIndex, setActiveIndex] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  const stageRef = useRef<HTMLElement | null>(null);
  const scrollWrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const activeRef = useRef(0);
  activeRef.current = activeIndex;

  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  useEffect(() => {
    if (!isScrollMode || items.length === 0) return;
    if (!isOpen) setIsOpen(true);
    const nextIdx = Math.min(items.length - 1, Math.floor(scrollProgress * items.length));
    setActiveIndex(nextIdx);
    const angle = scrollProgress * Math.PI * 2;
    pointerRef.current = {
      x: Math.cos(angle) * 0.78,
      y: Math.sin(angle * 0.85) * 0.65,
    };
  }, [isScrollMode, scrollProgress, items.length, isOpen]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return undefined;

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
    scene.fog = new THREE.FogExp2(0x060913, 0.045);

    const w0 = Math.max(stage.clientWidth, 1);
    const h0 = Math.max(stage.clientHeight, 1);
    const camera = new THREE.PerspectiveCamera(50, w0 / h0, 0.1, 100);
    camera.position.set(0, 0, 7.5);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w0, h0, false);

    // Spatial assembly anchored slightly right of the nav column
    // <----3D-DESIGN OF YOUR CHOICE----->
    const rig = new THREE.Group();
    rig.position.set(1.2, 0, 0);
    scene.add(rig);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const icoGeo = new THREE.IcosahedronGeometry(1.35, 1);
    const icoMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      wireframe: true,
      transparent: true,
      opacity: 0.75,
    });
    const coreMesh = new THREE.Mesh(icoGeo, icoMat);
    rig.add(coreMesh);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const innerGeo = new THREE.OctahedronGeometry(0.68, 0);
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0xa78bfa,
      wireframe: true,
      transparent: true,
      opacity: 0.85,
    });
    const innerMesh = new THREE.Mesh(innerGeo, innerMat);
    rig.add(innerMesh);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const ring1Geo = new THREE.TorusGeometry(2.1, 0.014, 12, 96);
    const ring1Mat = new THREE.MeshBasicMaterial({
      color: 0x60a5fa,
      transparent: true,
      opacity: 0.45,
    });
    const ring1 = new THREE.Mesh(ring1Geo, ring1Mat);
    ring1.rotation.x = Math.PI * 0.35;
    rig.add(ring1);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const ring2Geo = new THREE.TorusGeometry(2.65, 0.01, 12, 96);
    const ring2Mat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.3,
    });
    const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
    ring2.rotation.y = Math.PI * 0.3;
    rig.add(ring2);

    // Depth starfield
    const starCount = 320;
    // <----3D-DESIGN OF YOUR CHOICE----->
    const particles = new THREE.BufferGeometry();
    const positions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 18;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 14;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 12;
    }
    particles.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    // <----3D-DESIGN OF YOUR CHOICE----->
    const particleMaterial = new THREE.PointsMaterial({
      color: 0x34d399,
      size: 0.06,
      transparent: true,
      opacity: 0.75,
    });
    const particleSystem = new THREE.Points(particles, particleMaterial);
    scene.add(particleSystem);

    const onResize = () => {
      const w = Math.max(stage.clientWidth, 1);
      const h = Math.max(stage.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      rig.position.x = w < 768 ? 0 : 1.35;
    };
    onResize();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(stage);
    window.addEventListener('resize', onResize);

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;

      const targetYaw = activeRef.current * 0.75 + pointerRef.current.x * 0.55;
      const targetPitch = activeRef.current * 0.25 + pointerRef.current.y * 0.45;

      if (!reducedMotion) {
        coreMesh.rotation.x += 0.005;
        coreMesh.rotation.y += 0.008;
        innerMesh.rotation.x -= 0.009;
        innerMesh.rotation.z += 0.007;
        ring1.rotation.z += 0.004;
        ring2.rotation.x -= 0.003;
        particleSystem.rotation.y -= 0.0015;
      }

      rig.rotation.y += (targetYaw - rig.rotation.y) * 0.16;
      rig.rotation.x += (targetPitch - rig.rotation.x) * 0.16;
      camera.position.x += (pointerRef.current.x * 0.35 - camera.position.x) * 0.33;
      camera.position.y += (-pointerRef.current.y * 0.25 - camera.position.y) * 0.33;
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
      if (!reducedMotion && !disposed) {
        raf = requestAnimationFrame(animate);
      }
    };

    animate();

    return () => {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener('resize', onResize);
      icoGeo.dispose();
      icoMat.dispose();
      innerGeo.dispose();
      innerMat.dispose();
      ring1Geo.dispose();
      ring1Mat.dispose();
      ring2Geo.dispose();
      ring2Mat.dispose();
      particles.dispose();
      particleMaterial.dispose();
      renderer.dispose();
    };
  }, [reducedMotion]);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    pointerRef.current.x = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
    pointerRef.current.y = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (items.length === 0) return;
      if (!isOpen && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        setIsOpen(true);
        return;
      }
      if (!isOpen) return;
      if (e.key === 'Escape') {
        setIsOpen(false);
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => (i + 1) % items.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => (i - 1 + items.length) % items.length);
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const item = items[activeIndex];
        if (item && !item.disabled) {
          onItemSelect?.(item);
        }
      }
    },
    [isOpen, activeIndex, items, onItemSelect]
  );

  const toggle = () => setIsOpen((prev) => !prev);
  const currentItem = items[activeIndex] ?? items[0];

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative min-h-[250vh] w-full overflow-x-clip bg-[#060913]' : 'relative w-full'}
    >
      <nav
        ref={stageRef}
        onPointerMove={handlePointerMove}
        onKeyDown={handleKeyDown}
        tabIndex={0}
        aria-label="Spatial 3D navigation"
        className={`${
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px]'
            : 'relative min-h-[680px]'
        } w-full bg-[#060913] text-[#f1f5f9] overflow-hidden flex flex-col justify-between font-serif selection:bg-[#38bdf8]/30 ${className ?? ''}`}
      >
      {/* Full-stage 3D WebGL scene */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 block" aria-hidden="true" />

      {/* Top Spatial Control Header */}
      <header className="relative z-20 pointer-events-none flex items-center justify-between px-6 md:px-12 pt-7 pb-4 border-b border-white/10">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={toggle}
            aria-label={isOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={isOpen}
            className="pointer-events-auto w-12 h-12 rounded-full bg-white/5 border border-[#38bdf8]/40 text-[#f1f5f9] flex items-center justify-center hover:bg-[#38bdf8]/15 transition-colors duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8]"
          >
            <span className="sr-only">{isOpen ? 'Close spatial menu' : 'Open spatial menu'}</span>
            <svg
              className="w-5 h-5 text-[#38bdf8]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" />
              <line x1="12" y1="7" x2="12" y2="17" />
              <line x1="7" y1="12" x2="17" y2="12" />
            </svg>
          </button>

          <div>
            <p className="font-mono text-[10px] tracking-[0.35em] uppercase text-[#38bdf8]">
              Gyroscopic Telemetry
            </p>
            <div className="flex items-baseline gap-3">
              <span className="text-xl font-light tracking-[0.15em]">SPACE</span>
              <span className="text-xs font-mono tracking-[0.4em] text-white/45">NAV</span>
            </div>
          </div>
        </div>

        <div className="font-mono text-[11px] tracking-[0.22em] uppercase text-[#94a3b8]">
          Sector 0{activeIndex + 1} / {currentItem?.label}
        </div>
      </header>

      {/* Main Spatial HUD */}
      <div className="relative z-10 pointer-events-none flex-1 max-w-7xl w-full mx-auto px-6 md:px-12 py-8 flex flex-col justify-center">
        {isOpen ? (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-6 lg:col-span-5 pointer-events-auto">
              <div className="flex items-baseline gap-4 mb-6 border-b border-white/10 pb-5">
                <h1 className="text-4xl md:text-5xl font-light tracking-[0.12em] text-white leading-tight">
                  SPACE
                </h1>
                <span className="text-xl text-[#38bdf8] tracking-[0.45em] font-light">NAV</span>
              </div>

              <ul role="menu" className="space-y-3">
                {items.map((item, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onFocus={() => setActiveIndex(idx)}
                        onClick={() => {
                          setActiveIndex(idx);
                          if (!item.disabled) onItemSelect?.(item);
                        }}
                        className={`w-full flex items-center justify-between px-6 py-4 rounded-2xl border transition-all duration-300 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8] ${
                          isActive
                            ? 'bg-[#0f172a]/85 border-[#38bdf8]/60 text-white shadow-[0_0_36px_rgba(56,189,248,0.18)]'
                            : 'bg-[#090e1c]/55 border-white/10 text-white/60 hover:text-white hover:bg-white/5 hover:border-white/20'
                        }`}
                        role="menuitem"
                        aria-current={isActive ? 'true' : undefined}
                      >
                        <div className="flex items-center gap-4">
                          <div
                            className={`w-1.5 h-6 rounded-full transition-colors ${
                              isActive ? 'bg-[#38bdf8]' : 'bg-white/20'
                            }`}
                          />
                          <span className="text-xl font-medium tracking-tight">{item.label}</span>
                        </div>
                        <span className="font-mono text-[11px] tracking-[0.18em] text-[#94a3b8] uppercase">
                          {item.description}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="md:col-span-6 lg:col-span-7 flex flex-col items-end justify-end min-h-[280px]">
              <div className="rounded-2xl border border-white/10 bg-[#080d1a]/70 backdrop-blur-md px-5 py-4 text-right">
                <p className="font-mono text-[10px] tracking-[0.28em] uppercase text-[#34d399]">
                  Orbital Lock // Active
                </p>
                <p className="mt-1 text-lg text-white font-medium">{currentItem?.label}</p>
                <p className="font-mono text-xs text-[#94a3b8]">
                  Z-Axis +{(activeIndex * 1.4 + 2.4).toFixed(1)} &middot; {currentItem?.description}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="pointer-events-auto max-w-md rounded-2xl border border-white/15 bg-[#080d1a]/80 backdrop-blur-md p-6">
            <p className="font-mono text-xs tracking-[0.25em] uppercase text-[#38bdf8]">
              HUD Minimized
            </p>
            <h2 className="mt-2 text-2xl font-light text-white">Free-Orbit Spatial View</h2>
            <p className="mt-2 font-sans text-sm text-[#94a3b8]">
              Move your pointer to steer the gyroscopic polyhedron, or expand the navigation overlay.
            </p>
            <button
              type="button"
              onClick={() => setIsOpen(true)}
              className="mt-4 font-mono px-4 py-2 rounded-lg border border-[#38bdf8]/50 text-[#38bdf8] text-xs uppercase tracking-widest hover:bg-[#38bdf8]/15 transition-colors"
            >
              Open Spatial Nav
            </button>
          </div>
        )}
      </div>

      {/* Footer Hints */}
      <footer className="relative z-10 pointer-events-none px-6 md:px-12 py-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 font-mono text-[11px] tracking-widest uppercase text-[#94a3b8]">
        <div className="flex items-center gap-4">
          <span>&uarr;&darr; navigate</span>
          <span className="w-px h-3 bg-white/20" />
          <span>ESC toggle</span>
          <span className="w-px h-3 bg-white/20" />
          <span>Enter select</span>
        </div>
        <span>{reducedMotion ? 'Static geometry' : 'Three.js WebGL orbital'}</span>
      </footer>
      </nav>
    </div>
  );
}

export default Spatial3DNavigation;
