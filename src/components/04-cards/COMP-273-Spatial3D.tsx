import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface Spatial3DCardProps {
  className?: string;
  title?: string;
  body?: string;
  label?: string;
  href?: string;
  onClick?: () => void;
  variant?: 'default' | 'loading' | 'empty' | 'error';
  'aria-label'?: string;
}

// <----INSERT YOUR CARD DESIGN----->
const VOLUMES = [
  { id: 'torus', label: 'TORUS KNOT', color: 0x1d4ed8, accent: '#1D4ED8', wireframe: true },
  { id: 'sculpt', label: 'SCULPTED', color: 0x0284c7, accent: '#0284C7', wireframe: false },
  { id: 'orbital', label: 'ORBITAL', color: 0x0f766e, accent: '#0F766E', wireframe: true },
] as const;

/**
 * COMP-273 — Spatial 3D Card
 * Visual Style: Porcelain Spatial Computing & 3D Depth
 *
 * Features:
 *  - Three.js rotating 3D geometry + orbital ring with real directional lighting
 *  - Pointer-reactive parallax and spring rotation via ref (zero WebGL recreations)
 *  - Bespoke warm alabaster + deep cobalt palette with crisp editorial contrast
 *  - Interactive volume projection toggle (`TORUS KNOT` / `SCULPTED` / `ORBITAL`)
 *  - Real loading / empty / error states, keyboard nav, reduced-motion support
 *  - Zero-prop standalone mountable
 */
// <----INSERT YOUR CARD DESIGN----->
export function Spatial3DCard({
  className = '',
  title = 'Spatial Depth',
  body = 'Spatial interfaces dissolve the flat screen into calibrated depth, pairing rotating volumetric geometry, crisp optical planes, and responsive parallax.',
  label = 'SPACE 01',
  href,
  onClick,
  variant = 'default',
  'aria-label': ariaLabel,
}: Spatial3DCardProps) {
  const cardRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [volumeIdx, setVolumeIdx] = useState(0);
  const [isPressed, setIsPressed] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);

  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerCurrentRef = useRef({ x: 0, y: 0 });
  const volumeRef = useRef(0);
  const renderOnceRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    volumeRef.current = volumeIdx;
    renderOnceRef.current?.();
  }, [volumeIdx]);

  // Three.js rotating 3D geometry initialized ONCE
  useEffect(() => {
    const canvas = canvasRef.current;
    const card = cardRef.current;
    if (!canvas || !card) return;

    let disposed = false;
    let rafId = 0;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: false,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const initW = card.clientWidth || 720;
    const initH = card.clientHeight || 440;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initW, initH, false);
    renderer.setClearColor(0xfaf8f4, 1);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, initW / initH, 0.1, 100);
    camera.position.set(0, 0, 4.2);

    const ambient = new THREE.AmbientLight(0xffffff, 0.9);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.4);
    keyLight.position.set(3, 4, 5);
    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.9);
    rimLight.position.set(-4, -2, 2);
    scene.add(ambient, keyLight, rimLight);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const knotGeo = new THREE.TorusKnotGeometry(0.68, 0.21, 110, 20);
    const knotMat = new THREE.MeshStandardMaterial({
      color: VOLUMES[0].color,
      wireframe: true,
      roughness: 0.25,
      metalness: 0.35,
      transparent: true,
      opacity: 0.38,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const knotMesh = new THREE.Mesh(knotGeo, knotMat);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const ringGeo = new THREE.TorusGeometry(1.12, 0.012, 16, 96);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x1e3a8a,
      transparent: true,
      opacity: 0.22,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI * 0.35;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const group = new THREE.Group();
    group.add(knotMesh, ringMesh);
    group.position.set(initW >= 640 ? 1.1 : 0.35, 0.05, 0);
    scene.add(group);

    let lastVolume = -1;

    const renderFrame = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const vIdx = volumeRef.current;
      if (vIdx !== lastVolume) {
        const cfg = VOLUMES[vIdx];
        knotMat.color.setHex(cfg.color);
        knotMat.wireframe = cfg.wireframe;
        knotMat.opacity = cfg.wireframe ? 0.42 : 0.26;
        lastVolume = vIdx;
      }

      pointerCurrentRef.current.x += (pointerTargetRef.current.x - pointerCurrentRef.current.x) * (reducedMotion ? 1 : 0.09);
      pointerCurrentRef.current.y += (pointerTargetRef.current.y - pointerCurrentRef.current.y) * (reducedMotion ? 1 : 0.09);

      if (!reducedMotion) {
        knotMesh.rotation.x += 0.007;
        knotMesh.rotation.y += 0.011;
        ringMesh.rotation.z += 0.005;
      } else {
        knotMesh.rotation.set(0.45, 0.65, 0.15);
      }

      const desktop = (card.clientWidth || 720) >= 640;
      const anchorX = desktop ? 1.15 : 0.35;
      group.position.x = anchorX + pointerCurrentRef.current.x * 0.25;
      group.position.y = 0.05 + pointerCurrentRef.current.y * 0.2;
      group.rotation.x = -pointerCurrentRef.current.y * 0.35;
      group.rotation.y = pointerCurrentRef.current.x * 0.4;

      renderer.render(scene, camera);
    };

    renderOnceRef.current = renderFrame;

    const syncSize = () => {
      if (disposed || !card) return;
      const w = card.clientWidth;
      const h = card.clientHeight;
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      if (reducedMotion) renderFrame();
    };

    const ro = new ResizeObserver(syncSize);
    ro.observe(card);

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      renderFrame();
      if (!reducedMotion) {
        rafId = requestAnimationFrame(animate);
      }
    };
    animate();

    return () => {
      disposed = true;
      renderOnceRef.current = null;
      ro.disconnect();
      cancelAnimationFrame(rafId);
      scene.remove(group);
      knotGeo.dispose();
      knotMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      renderer.dispose();
    };
  }, [reducedMotion]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (reducedMotion || !cardRef.current) return;
      const rect = cardRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = -((e.clientY - rect.top) / rect.height - 0.5) * 2;
      pointerTargetRef.current = { x: nx, y: ny };
      setTilt({ x: nx * 5, y: -ny * 5 });
    },
    [reducedMotion]
  );

  const handlePointerLeave = useCallback(() => {
    pointerTargetRef.current = { x: 0, y: 0 };
    setTilt({ x: 0, y: 0 });
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLElement>) => {
      if (e.target !== e.currentTarget) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setIsPressed(true);
        onClick?.();
      }
    },
    [onClick]
  );

  const activeVolume = VOLUMES[volumeIdx];

  const renderContent = () => {
    if (variant === 'loading') {
      return (
        <div className="flex flex-col gap-4 py-4">
          <div className="h-3 w-1/3 bg-[#1E293B]/20 animate-pulse" />
          <div className="h-7 w-2/3 bg-[#1E293B]/15 animate-pulse" />
          <div className="h-3 w-full bg-[#1E293B]/10 animate-pulse" />
          <div className="h-px w-full bg-[#CBD5E1] mt-2" />
        </div>
      );
    }
    if (variant === 'empty') {
      return (
        <div className="flex flex-col items-center justify-center gap-3 text-center py-12">
          <span className="text-[#475569] text-xs tracking-[0.3em] uppercase font-semibold">No Volume</span>
          <div className="w-10 h-px bg-[#CBD5E1]" />
        </div>
      );
    }
    if (variant === 'error') {
      return (
        <div className="flex flex-col gap-4 border-l-2 border-[#B91C1C] pl-5 py-2 pointer-events-auto">
          <span className="text-[#B91C1C] text-xs tracking-[0.2em] uppercase font-bold">Projection Error</span>
          <span className="text-[#334155] text-sm leading-relaxed">Spatial volume unavailable — retry mount.</span>
          <div>
            <button
              type="button"
              onClick={onClick}
              className="inline-flex items-center px-4 py-2 bg-[#1D4ED8] text-white text-xs tracking-[0.15em] uppercase font-bold hover:bg-[#1E40AF] transition-colors"
            >
              Retry
            </button>
          </div>
        </div>
      );
    }

    return (
      <>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: activeVolume.accent }}
              aria-hidden="true"
            />
            <span
              className="text-[11px] tracking-[0.38em] uppercase font-bold leading-none"
              style={{ color: activeVolume.accent }}
            >
              {label}
            </span>
          </div>
          <span className="px-2.5 py-1 border border-[#1E293B]/15 bg-[#FAF8F4]/90 text-[#334155] text-[10px] font-mono tracking-[0.18em] uppercase">
            3D PROJECTION · {activeVolume.label}
          </span>
        </div>

        <div className="my-7 max-w-[46ch]">
          <h3 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight leading-tight text-[#0F172A]">
            {title}
          </h3>
          <div className="mt-5">
            <span className="text-[#475569] text-[10px] tracking-[0.3em] uppercase font-semibold block mb-2">
              Volume Description
            </span>
            <p className="text-[#1E293B] text-sm sm:text-base leading-relaxed">{body}</p>
          </div>
        </div>

        <div className="pt-5 border-t border-[#CBD5E1] flex flex-wrap items-center justify-between gap-3 pointer-events-auto">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="3D geometry mode">
            {VOLUMES.map((vol, idx) => {
              const active = idx === volumeIdx;
              return (
                <button
                  key={vol.id}
                  type="button"
                  aria-pressed={active}
                  onClick={(e) => {
                    e.stopPropagation();
                    setVolumeIdx(idx);
                  }}
                  className={`px-3 py-1.5 text-[10px] tracking-[0.18em] uppercase font-bold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                    active
                      ? 'bg-[#0F172A] text-[#FAF8F4] border-[#0F172A]'
                      : 'bg-[#FAF8F4]/90 text-[#334155] border-[#CBD5E1] hover:border-[#1D4ED8] hover:text-[#1D4ED8]'
                  }`}
                >
                  {vol.label}
                </button>
              );
            })}
          </div>

          {href ? (
            <a
              href={href}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-2 text-[11px] tracking-[0.18em] uppercase font-bold text-[#0F172A] hover:text-[#1D4ED8] transition-colors px-2 py-1"
            >
              <span>Read More</span>
              <span aria-hidden="true">→</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setVolumeIdx((i) => (i + 1) % VOLUMES.length);
                onClick?.();
              }}
              className="inline-flex items-center gap-2 text-[11px] tracking-[0.18em] uppercase font-bold text-[#0F172A] hover:text-[#1D4ED8] transition-colors px-2 py-1"
            >
              <span>Cycle Volume</span>
              <span aria-hidden="true">→</span>
            </button>
          )}
        </div>
      </>
    );
  };

  return (
    <div className="relative min-h-[680px] md:min-h-screen w-full flex items-center justify-center bg-[#ECEAE4] p-4 sm:p-8 md:p-12 overflow-hidden">
      <article
        ref={cardRef}
        role="region"
        tabIndex={0}
        aria-label={ariaLabel || title}
        aria-busy={variant === 'loading'}
        aria-disabled={variant === 'loading' || variant === 'error'}
        onKeyDown={handleKeyDown}
        onKeyUp={() => setIsPressed(false)}
        onFocus={() => setHasFocus(true)}
        onBlur={() => setHasFocus(false)}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onClick={onClick ? () => onClick() : undefined}
        className={`
          relative isolate w-full max-w-[780px] min-h-[430px] flex flex-col justify-between overflow-hidden rounded-none border border-[#94A3B8] bg-transparent
          transition-all duration-200 ease-out
          ${isPressed ? 'scale-[0.985]' : ''}
          ${hasFocus ? 'ring-2 ring-[#1D4ED8] ring-offset-4 ring-offset-[#ECEAE4]' : ''}
          ${variant === 'loading' ? 'opacity-65' : ''}
          ${variant === 'error' ? 'border-[#B91C1C]' : ''}
          ${className}
        `}
        style={
          reducedMotion
            ? { transition: 'none' }
            : {
                transform: `translate3d(${tilt.x}px, ${tilt.y}px, 0) rotate(${tilt.y * 0.16}deg)`,
                boxShadow: '0 28px 80px -28px rgba(15, 23, 42, 0.28)',
              }
        }
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 z-0 block w-full h-full"
          aria-hidden="true"
        />

        {/* Subtle clip-path depth plane accent */}
        <div
          className="absolute inset-0 z-[1] pointer-events-none bg-gradient-to-br from-transparent via-transparent to-[#1D4ED8]/10"
          style={{ clipPath: 'polygon(52% 0%, 100% 0%, 100% 100%, 34% 100%)' }}
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-1 flex-col justify-between p-6 sm:p-9 md:p-10 pointer-events-none">
          {renderContent()}
        </div>
      </article>
    </div>
  );
}

Spatial3DCard.displayName = 'Spatial3DCard';

export default Spatial3DCard;
