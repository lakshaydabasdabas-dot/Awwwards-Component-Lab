import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface SwissGridCardProps {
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
const GRID_SYSTEMS = [
  { id: '6-col', label: '6-COL MODULAR', cols: 6.0, rows: 4.0 },
  { id: '4-col', label: '4-COL ASYMMETRIC', cols: 4.0, rows: 3.0 },
  { id: 'golden', label: 'GOLDEN RATIO', cols: 8.0, rows: 5.0 },
] as const;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const SWISS_VS = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const SWISS_FS = `
  uniform float uTime;
  uniform vec2 uPointer;
  uniform vec2 uResolution;
  uniform float uCols;
  uniform float uRows;
  varying vec2 vUv;

  void main() {
    vec2 st = vUv;
    vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);

    // Warm Swiss archival ivory surface (high contrast for black ink typography)
    vec3 ivory = vec3(0.98, 0.972, 0.952);
    vec3 warmSand = vec3(0.94, 0.925, 0.895);
    vec3 vermilion = vec3(0.88, 0.18, 0.11);
    vec3 ink = vec3(0.08, 0.08, 0.08);

    // Subtle pointer-reactive harmonic wave field
    float d = length((st - uPointer) * aspect);
    float ripple = sin(d * 18.0 - uTime * 1.4) * exp(-d * 3.2);
    float band = smoothstep(0.0, 0.7, sin(st.x * 3.5 + st.y * 2.2 - uTime * 0.35) * 0.5 + 0.5);

    vec3 color = mix(ivory, warmSand, band * 0.35);

    // Crisp hairline modular Swiss grid rules (never a heavy checkerboard!)
    vec2 gx = fract(st * vec2(uCols, uRows));
    float lineX = 1.0 - smoothstep(0.0, 0.012, min(gx.x, 1.0 - gx.x));
    float lineY = 1.0 - smoothstep(0.0, 0.015, min(gx.y, 1.0 - gx.y));
    float rule = max(lineX, lineY);
    color = mix(color, ink, rule * 0.11);

    // Sculpted vermilion optical corner accent + pointer pulse ring
    float ring = exp(-abs(d - 0.16) * 28.0) * 0.28 + max(ripple, 0.0) * 0.16;
    float cornerAccent = smoothstep(0.65, 1.15, st.x * 0.85 + (1.0 - st.y) * 0.35) * 0.12;
    color = mix(color, vermilion, clamp(ring + cornerAccent, 0.0, 0.45));

    gl_FragColor = vec4(color, 1.0);
  }
`;

/**
 * COMP-280 — SwissGrid Card
 * Visual Style: Swiss International Typography (Ivory / Vermilion / Ink)
 *
 * Features:
 *  - Three.js hairline modular grid & optical vermilion contour field (high contrast)
 *  - Asymmetric sans-serif hierarchy with optical negative tracking
 *  - Interactive modular grid system switcher (`6-COL` / `4-COL` / `GOLDEN RATIO`)
 *  - Real loading / empty / error states, keyboard nav, reduced-motion support
 *  - Zero-prop standalone mountable
 */
// <----INSERT YOUR CARD DESIGN----->
export function SwissGridCard({
  className = '',
  title = 'Typographic Systems',
  body = 'A modular grid establishes visual order through asymmetric alignment, rigorous hierarchy, and objective typographic clarity.',
  label = '01 · SWISS',
  href,
  onClick,
  variant = 'default',
  'aria-label': ariaLabel,
}: SwissGridCardProps) {
  const cardRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gridIdx, setGridIdx] = useState(0);
  const [isPressed, setIsPressed] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);

  const pointerTargetRef = useRef({ x: 0.78, y: 0.38 });
  const pointerCurrentRef = useRef({ x: 0.78, y: 0.38 });
  const gridRef = useRef(0);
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
    gridRef.current = gridIdx;
    renderOnceRef.current?.();
  }, [gridIdx]);

  // Three.js Swiss modular rule & optical contour shader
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
    renderer.setClearColor(0xfaf8f3, 1);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.z = 1;

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPointer: { value: new THREE.Vector2(0.78, 0.38) },
        uResolution: { value: new THREE.Vector2(initW, initH) },
        uCols: { value: GRID_SYSTEMS[0].cols },
        uRows: { value: GRID_SYSTEMS[0].rows },
      },
      vertexShader: SWISS_VS,
      fragmentShader: SWISS_FS,
    });

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const clock = new THREE.Clock();

    const renderFrame = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const elapsed = reducedMotion ? 0.8 : clock.getElapsedTime();
      const cfg = GRID_SYSTEMS[gridRef.current];

      pointerCurrentRef.current.x += (pointerTargetRef.current.x - pointerCurrentRef.current.x) * (reducedMotion ? 1 : 0.1);
      pointerCurrentRef.current.y += (pointerTargetRef.current.y - pointerCurrentRef.current.y) * (reducedMotion ? 1 : 0.1);

      material.uniforms.uTime.value = elapsed;
      material.uniforms.uCols.value = cfg.cols;
      material.uniforms.uRows.value = cfg.rows;
      (material.uniforms.uPointer.value as THREE.Vector2).set(
        pointerCurrentRef.current.x,
        pointerCurrentRef.current.y
      );

      renderer.render(scene, camera);
    };

    renderOnceRef.current = renderFrame;

    const syncSize = () => {
      if (disposed || !card) return;
      const w = card.clientWidth;
      const h = card.clientHeight;
      if (w <= 0 || h <= 0) return;
      renderer.setSize(w, h, false);
      (material.uniforms.uResolution.value as THREE.Vector2).set(w, h);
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
      scene.remove(mesh);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, [reducedMotion]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (reducedMotion || !cardRef.current) return;
      const rect = cardRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = (e.clientY - rect.top) / rect.height;
      pointerTargetRef.current = { x: nx, y: 1.0 - ny };
      setTilt({ x: (nx - 0.5) * 4, y: (ny - 0.5) * 4 });
    },
    [reducedMotion]
  );

  const handlePointerLeave = useCallback(() => {
    pointerTargetRef.current = { x: 0.78, y: 0.38 };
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

  const activeGrid = GRID_SYSTEMS[gridIdx];

  const renderContent = () => {
    if (variant === 'loading') {
      return (
        <div className="flex flex-col gap-4 py-4">
          <div className="h-3 w-1/3 bg-[#141414]/20 animate-pulse" />
          <div className="h-7 w-2/3 bg-[#141414]/15 animate-pulse" />
          <div className="h-3 w-full bg-[#141414]/10 animate-pulse" />
          <div className="h-px w-full bg-[#D4D0C8] mt-2" />
        </div>
      );
    }
    if (variant === 'empty') {
      return (
        <div className="flex flex-col items-center justify-center gap-3 text-center py-12">
          <span className="text-[#525252] text-xs tracking-[0.3em] uppercase font-semibold">No Content</span>
          <div className="w-10 h-px bg-[#D4D0C8]" />
        </div>
      );
    }
    if (variant === 'error') {
      return (
        <div className="flex flex-col gap-4 border-l-2 border-[#E12D1C] pl-5 py-2 pointer-events-auto">
          <span className="text-[#E12D1C] text-xs tracking-[0.2em] uppercase font-bold">Grid Error</span>
          <span className="text-[#262626] text-sm leading-relaxed">Content unavailable — please retry mount.</span>
          <div>
            <button
              type="button"
              onClick={onClick}
              className="inline-flex items-center px-4 py-2 bg-[#141414] text-[#FAF8F3] text-xs tracking-[0.15em] uppercase font-bold hover:bg-[#E12D1C] transition-colors"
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
            <span className="w-2.5 h-2.5 bg-[#E12D1C]" aria-hidden="true" />
            <span className="text-[#E12D1C] text-[11px] tracking-[0.34em] uppercase font-bold leading-none">
              {label}
            </span>
          </div>
          <span className="text-[#404040] text-[10px] font-mono tracking-[0.2em] uppercase">
            {activeGrid.label}
          </span>
        </div>

        <div className="my-7 max-w-[52ch]">
          <h3
            className="text-2xl sm:text-3xl md:text-4xl font-bold leading-tight text-[#141414]"
            style={{ letterSpacing: '-0.025em' }}
          >
            {title}
          </h3>
          <div className="mt-5">
            <span className="text-[#525252] text-[10px] tracking-[0.28em] uppercase font-semibold block mb-2">
              Objective Grid
            </span>
            <p className="text-[#262626] text-sm sm:text-base leading-relaxed">{body}</p>
          </div>
        </div>

        <div className="pt-5 border-t border-[#141414]/20 flex flex-wrap items-center justify-between gap-3 pointer-events-auto">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Swiss modular grid division">
            {GRID_SYSTEMS.map((grid, idx) => {
              const active = idx === gridIdx;
              return (
                <button
                  key={grid.id}
                  type="button"
                  aria-pressed={active}
                  onClick={(e) => {
                    e.stopPropagation();
                    setGridIdx(idx);
                  }}
                  className={`px-3 py-1.5 text-[10px] tracking-[0.15em] uppercase font-bold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E12D1C] ${
                    active
                      ? 'bg-[#E12D1C] text-white border-[#E12D1C]'
                      : 'bg-[#FAF8F3]/90 text-[#141414] border-[#141414]/25 hover:border-[#E12D1C] hover:text-[#E12D1C]'
                  }`}
                >
                  {grid.label}
                </button>
              );
            })}
          </div>

          {href ? (
            <a
              href={href}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-2 text-[11px] tracking-[0.2em] uppercase font-bold text-[#141414] hover:text-[#E12D1C] transition-colors px-2 py-1"
            >
              <span>Read More</span>
              <span aria-hidden="true">→</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setGridIdx((i) => (i + 1) % GRID_SYSTEMS.length);
                onClick?.();
              }}
              className="inline-flex items-center gap-2 text-[11px] tracking-[0.2em] uppercase font-bold text-[#141414] hover:text-[#E12D1C] transition-colors px-2 py-1"
            >
              <span>Cycle Grid</span>
              <span aria-hidden="true">→</span>
            </button>
          )}
        </div>
      </>
    );
  };

  return (
    <div className="relative min-h-[680px] md:min-h-screen w-full flex items-center justify-center bg-[#EFECE4] p-4 sm:p-8 md:p-12 overflow-hidden">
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
          relative isolate w-full max-w-[780px] min-h-[430px] flex flex-col justify-between overflow-hidden rounded-none border bg-transparent
          transition-all duration-200 ease-out
          ${isPressed ? 'scale-[0.985]' : ''}
          ${hasFocus ? 'ring-2 ring-[#E12D1C] ring-offset-4 ring-offset-[#EFECE4]' : ''}
          ${variant === 'loading' ? 'opacity-65' : ''}
          ${variant === 'error' ? 'border-[#E12D1C]' : 'border-[#141414]/35'}
          ${className}
        `}
        style={
          reducedMotion
            ? { transition: 'none', boxShadow: '0 24px 70px -26px rgba(20, 20, 20, 0.22)' }
            : {
                transform: `translate3d(${tilt.x}px, ${tilt.y}px, 0) rotate(${-tilt.y * 0.14}deg)`,
                boxShadow: '0 24px 70px -26px rgba(20, 20, 20, 0.22)',
              }
        }
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 z-0 block w-full h-full"
          aria-hidden="true"
        />

        {/* Swiss ruled baselines */}
        <div className="absolute top-0 left-0 z-10 w-full h-[2px] bg-[#141414] pointer-events-none" aria-hidden="true" />
        <div className="absolute top-0 bottom-0 left-0 z-10 w-[3px] bg-[#E12D1C] pointer-events-none" aria-hidden="true" />

        <div className="relative z-10 flex flex-1 flex-col justify-between p-6 sm:p-9 md:p-10 pointer-events-none">
          {renderContent()}
        </div>
      </article>
    </div>
  );
}

SwissGridCard.displayName = 'SwissGridCard';

export default SwissGridCard;
