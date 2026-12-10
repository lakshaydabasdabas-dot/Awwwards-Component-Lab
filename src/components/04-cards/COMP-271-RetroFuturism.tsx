import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface RetroFuturismCardProps {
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
const CHANNELS = [
  { id: 'phosphor', label: 'PHOSPHOR', code: 'CH-01 · 60HZ', tint: 0.0 },
  { id: 'amber', label: 'AMBER CRT', code: 'CH-02 · 50HZ', tint: 1.0 },
  { id: 'telemetry', label: 'TELEMETRY', code: 'CH-03 · SYNC', tint: 2.0 },
] as const;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const CRT_VS = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const CRT_FS = `
  uniform float uTime;
  uniform vec2 uPointer;
  uniform vec2 uResolution;
  uniform float uChannel;
  uniform float uPulse;
  varying vec2 vUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  void main() {
    vec2 st = vUv;
    vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);

    // Subtle CRT barrel curvature vignette
    vec2 centered = st - 0.5;
    float r2 = dot(centered, centered);
    float vignette = smoothstep(0.62, 0.14, r2);

    // Phosphor scanline raster & rolling vertical sync bar
    float scan = sin(st.y * 190.0 + uTime * 2.5) * 0.5 + 0.5;
    float scanlineMask = 0.84 + 0.16 * scan;
    float syncBand = exp(-abs(fract(st.y - uTime * 0.08) - 0.5) * 14.0) * 0.16;

    // Fine digital grid hairline
    vec2 gridUv = fract(st * vec2(14.0 * aspect.x, 9.0));
    float grid = (step(0.975, gridUv.x) + step(0.975, gridUv.y)) * 0.09;

    // Pointer-reactive phosphor bloom
    float ptrDist = length((st - uPointer) * aspect);
    float beam = exp(-ptrDist * 3.4) * (0.38 + uPulse * 0.25);

    // Occasional horizontal telemetry glitch line
    float barSeed = floor(st.y * 28.0);
    float glitchGate = step(0.96, sin(uTime * 1.9 + barSeed * 7.3) * 0.5 + 0.5);
    float glitch = glitchGate * step(0.88, hash21(vec2(barSeed, floor(uTime * 4.0)))) * 0.12;

    vec3 baseBg = vec3(0.016, 0.035, 0.028);
    vec3 emerald = vec3(0.06, 0.96, 0.63);
    vec3 amber = vec3(1.0, 0.68, 0.24);
    vec3 cyan = vec3(0.18, 0.85, 0.96);

    vec3 primary = mix(emerald, amber, clamp(uChannel, 0.0, 1.0));
    primary = mix(primary, cyan, clamp(uChannel - 1.0, 0.0, 1.0));

    vec3 color = baseBg;
    color += primary * (0.08 + syncBand + grid + beam * 0.55);
    color += vec3(0.95, 0.45, 0.25) * beam * 0.14;
    color += primary * glitch;
    color *= scanlineMask * (0.55 + 0.45 * vignette);
    color += (hash21(st * 420.0 + fract(uTime)) - 0.5) * 0.025;

    gl_FragColor = vec4(color, 1.0);
  }
`;

/**
 * COMP-271 — Retro-Futurism Card
 * Visual Style: Retro-Futurist CRT Mainframe
 *
 * Features:
 *  - Three.js CRT phosphor scanline, sync-band & pointer-reactive bloom shader
 *  - Bespoke phosphor emerald + warm amber palette with crisp legibility
 *  - Interactive CRT channel switcher (`PHOSPHOR` / `AMBER CRT` / `TELEMETRY`)
 *  - Real loading / empty / error states, keyboard nav, prefers-reduced-motion support
 *  - Zero-prop standalone mountable on an intentional dark phosphor stage
 */
// <----INSERT YOUR CARD DESIGN----->
export function RetroFuturismCard({
  className = '',
  title = 'Terminal Interface',
  body = 'Retro-futurist systems blend vintage CRT phosphor optics with razor-sharp telemetry accents, projecting 1980s mainframe terminals into a tactile modern frame.',
  label = 'TERMINAL 01',
  href,
  onClick,
  variant = 'default',
  'aria-label': ariaLabel,
}: RetroFuturismCardProps) {
  const cardRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [channelIdx, setChannelIdx] = useState(0);
  const [isPressed, setIsPressed] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);
  const [pulseCount, setPulseCount] = useState(0);

  const pointerTargetRef = useRef({ x: 0.65, y: 0.48 });
  const pointerCurrentRef = useRef({ x: 0.65, y: 0.48 });
  const channelRef = useRef(0);
  const pulseRef = useRef(0);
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
    channelRef.current = channelIdx;
    pulseRef.current = 1.0;
    renderOnceRef.current?.();
  }, [channelIdx]);

  // Three.js CRT scanline + phosphor bloom field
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
    renderer.setClearColor(0x040907, 1);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.z = 1;

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPointer: { value: new THREE.Vector2(0.65, 0.48) },
        uResolution: { value: new THREE.Vector2(initW, initH) },
        uChannel: { value: channelRef.current },
        uPulse: { value: 0 },
      },
      vertexShader: CRT_VS,
      fragmentShader: CRT_FS,
    });

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const clock = new THREE.Clock();

    const renderFrame = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const elapsed = reducedMotion ? 1.2 : clock.getElapsedTime();
      pulseRef.current *= 0.92;
      pointerCurrentRef.current.x += (pointerTargetRef.current.x - pointerCurrentRef.current.x) * (reducedMotion ? 1 : 0.12);
      pointerCurrentRef.current.y += (pointerTargetRef.current.y - pointerCurrentRef.current.y) * (reducedMotion ? 1 : 0.12);

      material.uniforms.uTime.value = elapsed;
      material.uniforms.uChannel.value += (channelRef.current - material.uniforms.uChannel.value) * (reducedMotion ? 1 : 0.12);
      material.uniforms.uPulse.value = pulseRef.current;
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
      cancelAnimationFrame(rafId);
      ro.disconnect();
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
      setTilt({ x: (nx - 0.5) * 6, y: (ny - 0.5) * 6 });
    },
    [reducedMotion]
  );

  const handlePointerLeave = useCallback(() => {
    pointerTargetRef.current = { x: 0.65, y: 0.48 };
    setTilt({ x: 0, y: 0 });
  }, []);

  const handlePrimaryAction = useCallback(() => {
    pulseRef.current = 1.0;
    setPulseCount((c) => c + 1);
    onClick?.();
  }, [onClick]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLElement>) => {
      if (e.target !== e.currentTarget) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setIsPressed(true);
        handlePrimaryAction();
      }
    },
    [handlePrimaryAction]
  );

  const activeChannel = CHANNELS[channelIdx];
  const accentHex = channelIdx === 1 ? '#FFB347' : channelIdx === 2 ? '#38BDF8' : '#10F5A0';

  const renderContent = () => {
    if (variant === 'loading') {
      return (
        <div className="flex flex-col gap-4 py-4">
          <div className="h-3 w-1/3 bg-[#10F5A0]/25 animate-pulse" />
          <div className="h-7 w-2/3 bg-[#10F5A0]/20 animate-pulse" />
          <div className="h-3 w-full bg-[#10F5A0]/15 animate-pulse" />
          <div className="h-3 w-4/5 bg-[#10F5A0]/15 animate-pulse" />
          <div className="h-px w-full bg-[#10F5A0]/30 mt-2" />
        </div>
      );
    }
    if (variant === 'empty') {
      return (
        <div className="flex flex-col items-center justify-center gap-3 text-center py-12">
          <span className="text-[#10F5A0] text-xs tracking-[0.35em] uppercase font-mono font-semibold">
            NO CARRIER SIGNAL
          </span>
          <div className="w-12 h-px bg-[#10F5A0]/40" />
        </div>
      );
    }
    if (variant === 'error') {
      return (
        <div className="flex flex-col gap-4 border-l-2 border-[#FF6B6B] pl-5 py-2 pointer-events-auto">
          <span className="text-[#FF8585] text-xs tracking-[0.25em] uppercase font-mono font-bold">
            SYNC FAULT
          </span>
          <span className="text-[#E2EFEA] text-sm font-mono leading-relaxed">
            Terminal unreachable — re-initialize link.
          </span>
          <div>
            <button
              type="button"
              onClick={handlePrimaryAction}
              className="inline-flex items-center gap-2 text-[#040907] text-xs tracking-[0.18em] uppercase font-bold bg-[#10F5A0] hover:bg-[#4FFFC0] py-2 px-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB347]"
            >
              Retry Connection
            </button>
          </div>
        </div>
      );
    }

    return (
      <>
        {/* Header strip */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className="w-2 h-2 rounded-full animate-pulse"
              style={{ backgroundColor: accentHex, boxShadow: `0 0 10px ${accentHex}` }}
              aria-hidden="true"
            />
            <span
              className="text-[11px] tracking-[0.38em] uppercase font-bold leading-none font-mono"
              style={{ color: accentHex }}
            >
              {label}
            </span>
          </div>
          <span className="px-2.5 py-1 border border-white/15 bg-[#040907]/75 text-[#B9E8D6] text-[10px] tracking-[0.2em] uppercase font-mono">
            {activeChannel.code} · PKT {pulseCount.toString().padStart(2, '0')}
          </span>
        </div>

        {/* Title + Copy */}
        <div className="my-7">
          <h3 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight leading-tight text-[#ECFDF7] font-mono">
            {title}
          </h3>
          <div className="mt-5">
            <span className="text-[#8CE9C6] text-[10px] tracking-[0.32em] uppercase font-semibold font-mono block mb-2">
              System Log
            </span>
            <p className="text-[#D4F5E8] text-sm sm:text-base font-mono leading-relaxed max-w-[52ch]">
              {body}
            </p>
          </div>
        </div>

        {/* Channel controls + Action */}
        <div className="pt-5 border-t border-white/15 flex flex-wrap items-center justify-between gap-3 pointer-events-auto">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="CRT display mode">
            {CHANNELS.map((ch, idx) => {
              const active = idx === channelIdx;
              return (
                <button
                  key={ch.id}
                  type="button"
                  aria-pressed={active}
                  onClick={(e) => {
                    e.stopPropagation();
                    setChannelIdx(idx);
                  }}
                  className={`px-3 py-1.5 text-[10px] tracking-[0.18em] uppercase font-mono font-bold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB347] ${
                    active
                      ? 'bg-[#10F5A0] text-[#040907] border-[#10F5A0]'
                      : 'bg-[#040907]/80 text-[#B9E8D6] border-white/20 hover:border-[#10F5A0]/70 hover:text-white'
                  }`}
                >
                  {ch.label}
                </button>
              );
            })}
          </div>

          {href ? (
            <a
              href={href}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-2 text-[11px] tracking-[0.2em] uppercase font-mono font-bold text-[#ECFDF7] hover:text-[#10F5A0] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB347] px-2 py-1"
            >
              <span>Read More</span>
              <span aria-hidden="true">→</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handlePrimaryAction();
              }}
              className="inline-flex items-center gap-2 text-[11px] tracking-[0.2em] uppercase font-mono font-bold text-[#ECFDF7] hover:text-[#10F5A0] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB347] px-2 py-1"
            >
              <span>Ping Terminal</span>
              <span aria-hidden="true">→</span>
            </button>
          )}
        </div>
      </>
    );
  };

  return (
    <div className="relative min-h-[680px] md:min-h-screen w-full flex items-center justify-center bg-[#030705] p-4 sm:p-8 md:p-12 overflow-hidden">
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
        onClick={onClick ? () => handlePrimaryAction() : undefined}
        className={`
          relative isolate w-full max-w-[780px] min-h-[430px] flex flex-col justify-between overflow-hidden rounded-none border-2 bg-transparent
          transition-all duration-200 ease-out
          ${isPressed ? 'scale-[0.985]' : ''}
          ${hasFocus ? 'ring-2 ring-[#FFB347] ring-offset-4 ring-offset-[#030705]' : ''}
          ${variant === 'loading' ? 'opacity-65' : ''}
          ${variant === 'error' ? 'border-[#FF6B6B]' : 'border-[#10F5A0]/70'}
          ${className}
        `}
        style={
          reducedMotion
            ? { transition: 'none' }
            : {
                transform: `translate3d(${tilt.x}px, ${tilt.y}px, 0) rotate(${tilt.y * 0.18}deg)`,
                boxShadow: `0 28px 90px -24px ${accentHex}44`,
              }
        }
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 z-0 block w-full h-full"
          aria-hidden="true"
        />

        {/* Phosphor corner brackets */}
        <div className="absolute top-0 left-0 z-10 w-8 h-0.5 bg-[#10F5A0] pointer-events-none" aria-hidden="true" />
        <div className="absolute top-0 left-0 z-10 w-0.5 h-8 bg-[#10F5A0] pointer-events-none" aria-hidden="true" />
        <div className="absolute top-0 right-0 z-10 w-8 h-0.5 bg-[#FFB347] pointer-events-none" aria-hidden="true" />
        <div className="absolute top-0 right-0 z-10 w-0.5 h-8 bg-[#FFB347] pointer-events-none" aria-hidden="true" />
        <div className="absolute bottom-0 left-0 z-10 w-8 h-0.5 bg-[#38BDF8] pointer-events-none" aria-hidden="true" />
        <div className="absolute bottom-0 left-0 z-10 w-0.5 h-8 bg-[#38BDF8] pointer-events-none" aria-hidden="true" />

        <div className="relative z-10 flex flex-1 flex-col justify-between p-6 sm:p-9 md:p-10 font-mono pointer-events-none">
          {renderContent()}
        </div>
      </article>
    </div>
  );
}

RetroFuturismCard.displayName = 'RetroFuturismCard';

export default RetroFuturismCard;
