import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface Spatial3DCardProps {
  className?: string;
  title?: string;
  subtitle?: string;
  body?: string;
  label?: string;
  onAction?: () => void;
}

// <----INSERT YOUR CARD DESIGN----->
const PALETTES = [
  { name: 'CYAN FIELD', hex: 0x06b6d4, accent: '#22D3EE' },
  { name: 'VIOLET CORE', hex: 0x8b5cf6, accent: '#A78BFA' },
  { name: 'MINT VECTOR', hex: 0x10b981, accent: '#34D399' },
] as const;

/**
 * COMP-279 — Spatial 3D Card
 * Visual Style: Deep Space Holographic 3D Interface
 *
 * Features:
 *  - Three.js volumetric shader-displaced icosahedron + wireframe shell
 *  - Pointer-reactive 3D parallax and spring rotation via persistent refs
 *  - Clean, non-overlapping header telemetry + docked coordinate bar
 *  - Real loading / empty / error states, keyboard nav, reduced-motion support
 *  - Zero-prop standalone mountable
 */
// <----INSERT YOUR CARD DESIGN----->
export default function Spatial3DCard({
  className = '',
  title = 'Spatial Interface',
  subtitle = 'Depth-driven navigation',
  body = 'A volumetric container that responds to cursor position with calibrated 3D parallax and displaced shader geometry.',
  label = 'SPACE TELEMETRY',
  onAction,
  variant = 'default',
}: Spatial3DCardProps & { variant?: 'default' | 'loading' | 'empty' | 'error' }) {
  const [active, setActive] = useState(false);
  const [paletteIdx, setPaletteIdx] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLElement>(null);
  const pointerTargetRef = useRef({ x: 0.2, y: 0.1 });
  const pointerCurrentRef = useRef({ x: 0.2, y: 0.1 });
  const paletteRef = useRef(0);
  const activeRef = useRef(false);
  const renderOnceRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const h = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);

  useEffect(() => {
    paletteRef.current = paletteIdx;
    activeRef.current = active;
    renderOnceRef.current?.();
  }, [paletteIdx, active]);

  // Single persistent Three.js WebGL context
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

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

    const initW = container.clientWidth || 720;
    const initH = container.clientHeight || 460;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initW, initH, false);
    renderer.setClearColor(0x060b16, 1);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, initW / initH, 0.1, 100);
    camera.position.z = 4.2;

    const uniforms = {
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uColor: { value: new THREE.Color(PALETTES[0].hex) },
      uBoost: { value: 0 },
    };

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.IcosahedronGeometry(1.05, 2);
    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: `
        uniform float uTime;
        uniform vec2 uPointer;
        uniform float uBoost;
        varying vec3 vNormal;
        varying float vElevation;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec3 pos = position;
          float wave = sin(pos.x * 2.4 + uTime * 1.1) * cos(pos.y * 2.4 - uTime * 0.9) * sin(pos.z * 2.4 + uTime);
          pos += normal * wave * (0.12 + uBoost * 0.1);
          float d = distance(normal.xy, uPointer * 1.4);
          pos += normal * exp(-d * 2.2) * 0.18;
          vElevation = wave;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColor;
        varying vec3 vNormal;
        varying float vElevation;
        void main() {
          vec3 n = normalize(vNormal);
          float lit = max(dot(n, normalize(vec3(0.5, 0.7, 1.0))), 0.0);
          float fresnel = pow(1.0 - max(n.z, 0.0), 2.0);
          vec3 color = uColor * (0.28 + lit * 0.65 + vElevation * 0.25);
          color += vec3(0.75, 0.92, 1.0) * fresnel * 0.55;
          gl_FragColor = vec4(color, 0.92);
        }
      `,
      transparent: true,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const coreMesh = new THREE.Mesh(geometry, material);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const wireGeo = new THREE.IcosahedronGeometry(1.22, 1);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      wireframe: true,
      transparent: true,
      opacity: 0.28,
    });
    const wireMesh = new THREE.Mesh(wireGeo, wireMat);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const group = new THREE.Group();
    group.add(coreMesh, wireMesh);
    group.position.set(initW >= 640 ? 1.15 : 0.3, 0, 0);
    scene.add(group);

    const targetColor = new THREE.Color(PALETTES[0].hex);
    const clock = new THREE.Clock();

    const renderFrame = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const elapsed = reducedMotion ? 0.6 : clock.getElapsedTime();
      targetColor.setHex(PALETTES[paletteRef.current].hex);
      uniforms.uColor.value.lerp(targetColor, reducedMotion ? 1 : 0.1);
      wireMat.color.copy(uniforms.uColor.value);
      uniforms.uBoost.value += ((activeRef.current ? 1 : 0) - uniforms.uBoost.value) * (reducedMotion ? 1 : 0.1);
      uniforms.uTime.value = elapsed;

      pointerCurrentRef.current.x += (pointerTargetRef.current.x - pointerCurrentRef.current.x) * (reducedMotion ? 1 : 0.08);
      pointerCurrentRef.current.y += (pointerTargetRef.current.y - pointerCurrentRef.current.y) * (reducedMotion ? 1 : 0.08);
      uniforms.uPointer.value.set(pointerCurrentRef.current.x, pointerCurrentRef.current.y);

      const desktop = (container.clientWidth || 720) >= 640;
      group.position.x = (desktop ? 1.15 : 0.35) + pointerCurrentRef.current.x * 0.24;
      group.position.y = pointerCurrentRef.current.y * 0.2;

      if (!reducedMotion) {
        coreMesh.rotation.x += 0.005;
        coreMesh.rotation.y += 0.008;
        wireMesh.rotation.x -= 0.003;
        wireMesh.rotation.y += 0.005;
      } else {
        coreMesh.rotation.set(0.35, 0.55, 0);
      }

      group.rotation.x = -pointerCurrentRef.current.y * 0.35;
      group.rotation.y = pointerCurrentRef.current.x * 0.4;

      renderer.render(scene, camera);
    };

    renderOnceRef.current = renderFrame;

    const syncSize = () => {
      if (disposed || !container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      if (reducedMotion) renderFrame();
    };

    const ro = new ResizeObserver(syncSize);
    ro.observe(container);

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
      geometry.dispose();
      material.dispose();
      wireGeo.dispose();
      wireMat.dispose();
      renderer.dispose();
    };
  }, [reducedMotion]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (reducedMotion || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const y = -((e.clientY - rect.top) / rect.height - 0.5) * 2;
      pointerTargetRef.current = { x, y };
    },
    [reducedMotion]
  );

  const handlePointerLeave = useCallback(() => {
    pointerTargetRef.current = { x: 0.2, y: 0.1 };
    setHovered(false);
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLElement>) => {
      if (e.target !== e.currentTarget) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onAction?.();
        setActive((prev) => !prev);
      }
    },
    [onAction]
  );

  const activePalette = PALETTES[paletteIdx];

  const renderContent = () => {
    if (variant === 'loading') {
      return (
        <div className="flex flex-col gap-4 py-4">
          <div className="h-4 w-1/3 bg-[#22D3EE]/20 animate-pulse" />
          <div className="h-8 w-2/3 bg-white/15 animate-pulse" />
          <div className="h-3 w-full bg-white/10 animate-pulse" />
          <div className="h-px w-full bg-[#22D3EE]/30 mt-2" />
        </div>
      );
    }
    if (variant === 'empty') {
      return (
        <div className="flex flex-col items-center justify-center gap-3 text-center py-12">
          <span className="text-[#94A3B8] text-xs tracking-[0.3em] uppercase font-medium">No Spatial Telemetry</span>
          <div className="w-10 h-px bg-[#22D3EE]/35" />
        </div>
      );
    }
    if (variant === 'error') {
      return (
        <div className="flex flex-col gap-4 border-l-2 border-[#F472B6] pl-5 py-2 pointer-events-auto">
          <span className="text-[#F472B6] text-xs tracking-[0.2em] uppercase font-bold">Spatial Fault</span>
          <span className="text-[#E2E8F0] text-sm leading-relaxed">Volume unavailable — please retry mount.</span>
          <div>
            <button
              type="button"
              onClick={() => {
                onAction?.();
                setActive((prev) => !prev);
              }}
              className="inline-flex items-center px-4 py-2 bg-[#F472B6] text-[#060B16] text-xs tracking-[0.15em] uppercase font-bold hover:bg-[#F9A8D4] transition-colors"
            >
              Retry
            </button>
          </div>
        </div>
      );
    }

    return (
      <>
        {/* Non-overlapping top telemetry row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full border bg-[#060B16]/80 text-[10px] font-bold tracking-[0.2em] uppercase"
              style={{ borderColor: `${activePalette.accent}55`, color: activePalette.accent }}
            >
              <span
                className="w-1.5 h-1.5 rounded-full animate-pulse"
                style={{ backgroundColor: activePalette.accent }}
                aria-hidden="true"
              />
              XYZ
            </span>
            <span className="px-3 py-1 rounded-full border border-white/15 bg-[#060B16]/75 text-[#E2E8F0] text-[10px] font-bold tracking-[0.18em] uppercase">
              {label}
            </span>
          </div>
          <span className={`text-[10px] font-mono text-[#94A3B8] ${hovered ? 'text-[#22D3EE]' : ''}`}>
            [{active ? 'ACTIVE LOCK' : 'RENDERING'}]
          </span>
        </div>

        {/* Main copy */}
        <div className="my-6 max-w-[44ch] space-y-3">
          <h3 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight leading-tight text-white">
            {title}
          </h3>
          <p className="text-sm sm:text-base font-medium tracking-wide" style={{ color: activePalette.accent }}>
            {subtitle}
          </p>
          <p className="text-sm sm:text-base text-[#E2E8F0] leading-relaxed">{body}</p>
        </div>

        {/* Docked coordinate readout when expanded */}
        {active && (
          <div className="mb-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5 border border-[#22D3EE]/30 bg-[#060B16]/80 p-3.5 rounded-xl backdrop-blur-sm">
            {['X · +0.42', 'Y · -0.18', 'Z · +4.20', 'FOV · 42°'].map((axis) => (
              <div key={axis} className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#22D3EE]" aria-hidden="true" />
                <span className="text-[10px] font-mono text-[#E0F2FE]">{axis}</span>
              </div>
            ))}
          </div>
        )}

        {/* Controls & primary action */}
        <div className="pt-5 border-t border-white/15 flex flex-wrap items-center justify-between gap-3 pointer-events-auto">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Spatial shader theme">
            {PALETTES.map((pal, idx) => {
              const isCur = idx === paletteIdx;
              return (
                <button
                  key={pal.name}
                  type="button"
                  aria-pressed={isCur}
                  onClick={(e) => {
                    e.stopPropagation();
                    setPaletteIdx(idx);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-[10px] tracking-[0.15em] uppercase font-bold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE] ${
                    isCur
                      ? 'bg-[#22D3EE] text-[#060B16] border-[#22D3EE]'
                      : 'bg-[#060B16]/80 text-[#CBD5E1] border-white/20 hover:border-[#22D3EE]/60 hover:text-white'
                  }`}
                >
                  {pal.name}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-pressed={active}
            onClick={(e) => {
              e.stopPropagation();
              onAction?.();
              setActive((prev) => !prev);
            }}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-bold tracking-wider text-[11px] uppercase transition-colors border border-[#22D3EE] bg-[#060B16]/80 text-[#22D3EE] hover:bg-[#22D3EE] hover:text-[#060B16] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
          >
            <span>{active ? 'EXIT SPACE' : 'ENTER SPACE'}</span>
            <span className={`text-[11px] transition-transform duration-300 ${active ? 'rotate-180' : ''}`} aria-hidden="true">
              ↦
            </span>
          </button>
        </div>
      </>
    );
  };

  return (
    <div className="relative min-h-[680px] md:min-h-screen w-full flex items-center justify-center bg-[#040710] p-4 sm:p-8 md:p-12 overflow-hidden">
      <section
        ref={containerRef}
        role="region"
        aria-label={title}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onPointerMove={handlePointerMove}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={handlePointerLeave}
        className={`relative isolate w-full max-w-[780px] min-h-[450px] flex flex-col justify-between rounded-3xl p-7 sm:p-10 border bg-transparent text-[#E5E7EB] overflow-hidden transition-shadow duration-300 border-white/20 hover:border-[#22D3EE]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE] focus-visible:ring-offset-4 focus-visible:ring-offset-[#040710] ${className}`}
        style={{
          boxShadow: '0 28px 90px -24px rgba(6, 182, 212, 0.25)',
        }}
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 z-0 block w-full h-full"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-1 flex-col justify-between pointer-events-none">
          {renderContent()}
        </div>
      </section>
    </div>
  );
}

export { Spatial3DCard };
Spatial3DCard.displayName = 'Spatial3DCard';
