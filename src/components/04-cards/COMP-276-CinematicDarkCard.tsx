import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface CinematicDarkCardProps {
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
const LENS_MODES = [
  { id: 'noir', label: 'NOIR SAPPHIRE', aperture: 'f/1.8', mode: 0.0 },
  { id: 'anamorphic', label: 'ANAMORPHIC', aperture: 'f/1.4', mode: 1.0 },
  { id: 'tungsten', label: 'TUNGSTEN RIM', aperture: 'f/2.4', mode: 2.0 },
] as const;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const NOIR_VS = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const NOIR_FS = `
  uniform float uTime;
  uniform vec2 uPointer;
  uniform vec2 uResolution;
  uniform float uMode;
  uniform float uGlint;
  varying vec2 vUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  void main() {
    vec2 st = vUv;
    vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
    vec2 p = (st - 0.5) * 2.0;

    // Volumetric spotlight tracking pointer
    float dist = length((st - uPointer) * aspect);
    float spot = exp(-dist * (2.6 - uGlint * 0.5)) * (0.58 + uGlint * 0.28);

    // Anamorphic horizontal streak
    float streak = exp(-abs(st.y - uPointer.y) * 14.0) * exp(-dist * 1.2) * (0.28 + step(0.5, uMode) * 0.25);

    // Moving atmospheric wave interference
    float wave = sin(st.x * 5.0 + uTime * 0.45 + sin(st.y * 3.5 - uTime * 0.35));
    float caustic = smoothstep(-0.3, 0.9, wave) * 0.16;

    // Subsurface rim edge glow
    float edge = smoothstep(0.55, 1.05, length(p));
    float rim = edge * 0.22;

    vec3 bg = vec3(0.02, 0.024, 0.045);
    vec3 sapphire = vec3(0.23, 0.51, 0.98);
    vec3 ice = vec3(0.78, 0.88, 1.0);
    vec3 tungsten = vec3(0.96, 0.65, 0.32);

    vec3 lightCol = mix(sapphire, ice * 0.85, clamp(uMode, 0.0, 1.0));
    lightCol = mix(lightCol, tungsten, clamp(uMode - 1.0, 0.0, 1.0) * 0.85);

    vec3 color = bg;
    color += lightCol * (spot + caustic * 0.5 + rim * 0.45);
    color += ice * streak * 0.55;

    // Keep left copy legibility deep & velvety
    float leftGuard = mix(0.65, 1.0, smoothstep(0.05, 0.68, st.x));
    color *= leftGuard;

    // Fine 35mm cinema grain
    float grain = hash21(st * 480.0 + fract(uTime * 0.7)) - 0.5;
    color += grain * 0.025;

    gl_FragColor = vec4(color, 1.0);
  }
`;

/**
 * COMP-276 — Cinematic Dark Card
 * Visual Style: Deep Noir Cinema & Volumetric Glint
 *
 * Features:
 *  - Three.js volumetric spotlight, anamorphic flare & 35mm film grain GLSL shader
 *  - Pointer-reactive glint physics via refs (zero renderer recreations)
 *  - Interactive lens sequence switcher (`NOIR SAPPHIRE` / `ANAMORPHIC` / `TUNGSTEN RIM`)
 *  - Real loading / empty / error states, keyboard nav, reduced-motion support
 *  - Zero-prop standalone mountable on an obsidian cinema stage
 */
// <----INSERT YOUR CARD DESIGN----->
export function CinematicDarkCard({
  className = '',
  title = 'Cinematic Interface',
  body = 'Deep noir cinema sculpted with volumetric sapphire light, anamorphic lens streaks, and subtle 35mm grain for quiet depth.',
  label = 'SCENE 05',
  href,
  onClick,
  variant = 'default',
  'aria-label': ariaLabel,
}: CinematicDarkCardProps) {
  const cardRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [lensIdx, setLensIdx] = useState(0);
  const [isPressed, setIsPressed] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);

  const pointerTargetRef = useRef({ x: 0.72, y: 0.54 });
  const pointerCurrentRef = useRef({ x: 0.72, y: 0.54 });
  const modeRef = useRef(0);
  const glintRef = useRef(0);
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
    modeRef.current = lensIdx;
    glintRef.current = 1.0;
    renderOnceRef.current?.();
  }, [lensIdx]);

  // Three.js volumetric cinematic shader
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
    renderer.setClearColor(0x05060c, 1);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.z = 1;

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPointer: { value: new THREE.Vector2(0.72, 0.54) },
        uResolution: { value: new THREE.Vector2(initW, initH) },
        uMode: { value: modeRef.current },
        uGlint: { value: 0 },
      },
      vertexShader: NOIR_VS,
      fragmentShader: NOIR_FS,
    });

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const clock = new THREE.Clock();

    const renderFrame = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const elapsed = reducedMotion ? 1.0 : clock.getElapsedTime();
      glintRef.current *= 0.93;
      pointerCurrentRef.current.x += (pointerTargetRef.current.x - pointerCurrentRef.current.x) * (reducedMotion ? 1 : 0.1);
      pointerCurrentRef.current.y += (pointerTargetRef.current.y - pointerCurrentRef.current.y) * (reducedMotion ? 1 : 0.1);

      material.uniforms.uTime.value = elapsed;
      material.uniforms.uMode.value += (modeRef.current - material.uniforms.uMode.value) * (reducedMotion ? 1 : 0.1);
      material.uniforms.uGlint.value = glintRef.current;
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
      setTilt({ x: (nx - 0.5) * 5, y: (ny - 0.5) * 5 });
    },
    [reducedMotion]
  );

  const handlePointerLeave = useCallback(() => {
    pointerTargetRef.current = { x: 0.72, y: 0.54 };
    setTilt({ x: 0, y: 0 });
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLElement>) => {
      if (e.target !== e.currentTarget) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setIsPressed(true);
        glintRef.current = 1.0;
        onClick?.();
      }
    },
    [onClick]
  );

  const activeLens = LENS_MODES[lensIdx];

  const renderContent = () => {
    if (variant === 'loading') {
      return (
        <div className="flex flex-col gap-4 py-4">
          <div className="h-3 w-1/3 bg-[#3B82F6]/25 animate-pulse" />
          <div className="h-7 w-2/3 bg-[#E2E8F0]/15 animate-pulse" />
          <div className="h-3 w-full bg-[#E2E8F0]/10 animate-pulse" />
          <div className="h-px w-full bg-[#3B82F6]/25 mt-2" />
        </div>
      );
    }
    if (variant === 'empty') {
      return (
        <div className="flex flex-col items-center justify-center gap-3 text-center py-12">
          <span className="text-[#94A3B8] text-xs tracking-[0.3em] uppercase font-medium">No Frame</span>
          <div className="w-10 h-px bg-[#3B82F6]/30" />
        </div>
      );
    }
    if (variant === 'error') {
      return (
        <div className="flex flex-col gap-4 border-l-2 border-[#60A5FA] pl-5 py-2 pointer-events-auto">
          <span className="text-[#60A5FA] text-xs tracking-[0.2em] uppercase font-bold">Reel Interrupted</span>
          <span className="text-[#CBD5E1] text-sm leading-relaxed">Content unavailable — please retry projection.</span>
          <div>
            <button
              type="button"
              onClick={onClick}
              className="inline-flex items-center px-4 py-2 bg-[#3B82F6] text-white text-xs tracking-[0.15em] uppercase font-bold hover:bg-[#60A5FA] transition-colors"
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
            <span className="w-2 h-2 rounded-full bg-[#60A5FA] shadow-[0_0_10px_#3B82F6]" aria-hidden="true" />
            <span className="text-[#93C5FD] text-[11px] tracking-[0.36em] uppercase font-bold leading-none">
              {label}
            </span>
          </div>
          <span className="px-2.5 py-1 border border-[#60A5FA]/30 bg-[#05060C]/75 text-[#CBD5E1] text-[10px] font-mono tracking-[0.2em] uppercase">
            {activeLens.label} · {activeLens.aperture}
          </span>
        </div>

        <div className="my-7 max-w-[50ch]">
          <h3 className="text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight leading-tight text-[#F8FAFC]">
            {title}
          </h3>
          <div className="mt-5">
            <span className="text-[#94A3B8] text-[10px] tracking-[0.28em] uppercase font-semibold block mb-2">
              Scene Notes
            </span>
            <p className="text-[#E2E8F0] text-sm sm:text-base leading-relaxed">{body}</p>
          </div>
        </div>

        <div className="pt-5 border-t border-white/15 flex flex-wrap items-center justify-between gap-3 pointer-events-auto">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Cinema lens mode">
            {LENS_MODES.map((lens, idx) => {
              const active = idx === lensIdx;
              return (
                <button
                  key={lens.id}
                  type="button"
                  aria-pressed={active}
                  onClick={(e) => {
                    e.stopPropagation();
                    setLensIdx(idx);
                  }}
                  className={`px-3 py-1.5 text-[10px] tracking-[0.16em] uppercase font-bold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA] ${
                    active
                      ? 'bg-[#3B82F6] text-white border-[#60A5FA]'
                      : 'bg-[#05060C]/80 text-[#CBD5E1] border-white/15 hover:border-[#60A5FA]/60 hover:text-white'
                  }`}
                >
                  {lens.label}
                </button>
              );
            })}
          </div>

          {href ? (
            <a
              href={href}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-2 text-[11px] tracking-[0.2em] uppercase font-bold text-[#F8FAFC] hover:text-[#93C5FD] transition-colors px-2 py-1"
            >
              <span>Read More</span>
              <span aria-hidden="true">→</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                glintRef.current = 1.0;
                onClick?.();
              }}
              className="inline-flex items-center gap-2 text-[11px] tracking-[0.2em] uppercase font-bold text-[#F8FAFC] hover:text-[#93C5FD] transition-colors px-2 py-1"
            >
              <span>Trigger Flare</span>
              <span aria-hidden="true">→</span>
            </button>
          )}
        </div>
      </>
    );
  };

  return (
    <div className="relative min-h-[680px] md:min-h-screen w-full flex items-center justify-center bg-[#04050B] p-4 sm:p-8 md:p-12 overflow-hidden">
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
          relative isolate w-full max-w-[780px] min-h-[430px] flex flex-col justify-between overflow-hidden rounded-none border border-[#3B82F6]/35 bg-transparent
          transition-all duration-200 ease-out
          ${isPressed ? 'scale-[0.985]' : ''}
          ${hasFocus ? 'ring-2 ring-[#60A5FA] ring-offset-4 ring-offset-[#04050B]' : ''}
          ${variant === 'loading' ? 'opacity-65' : ''}
          ${variant === 'error' ? 'border-[#60A5FA]' : ''}
          ${className}
        `}
        style={
          reducedMotion
            ? { transition: 'none', boxShadow: '0 28px 90px -24px rgba(59, 130, 246, 0.25)' }
            : {
                transform: `translate3d(${tilt.x}px, ${tilt.y}px, 0)`,
                boxShadow: '0 28px 90px -24px rgba(59, 130, 246, 0.28)',
              }
        }
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 z-0 block w-full h-full"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-1 flex-col justify-between p-6 sm:p-9 md:p-10 pointer-events-none">
          {renderContent()}
        </div>
      </article>
    </div>
  );
}

CinematicDarkCard.displayName = 'CinematicDarkCard';

export default CinematicDarkCard;
