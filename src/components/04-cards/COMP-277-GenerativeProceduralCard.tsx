import React, { useCallback, useEffect, useRef, useState } from 'react';

interface GenerativeProceduralCardProps {
  className?: string;
  title?: string;
  heading?: string;
  body?: string;
  label?: string;
  href?: string;
  onClick?: () => void;
  variant?: 'default' | 'loading' | 'empty' | 'error';
  'aria-label'?: string;
}

// <----INSERT YOUR FORM INPUTS----->
const FIELD_MODES = [
  { id: 'harmonic', label: 'HARMONIC FLOW' },
  { id: 'attractor', label: 'ATTRACTOR' },
  { id: 'lattice', label: 'VECTOR LATTICE' },
] as const;

/**
 * COMP-277 — Generative Procedural Card
 * Visual Style: Dark Botanical-Matrix Procedural Vector Field
 *
 * Features:
 *  - Canvas 2D procedural contour ribbons & magnetic vector field evolving in real time
 *  - High-contrast luminous mint & alabaster typography on deep emerald-obsidian surface
 *  - Interactive seed regeneration + field algorithm switcher (`HARMONIC` / `ATTRACTOR` / `LATTICE`)
 *  - Real loading / empty / error states, keyboard nav, reduced-motion support
 *  - Zero-prop standalone mountable
 */
// <----INSERT YOUR CARD DESIGN----->
export function GenerativeProceduralCard({
  className = '',
  title = 'Procedural Surface',
  heading,
  body = 'Generative geometry evolves in real time. A structured vector field bends toward pointer coordinates with organic, deterministic motion.',
  label = 'FIELD 03',
  href,
  onClick,
  variant = 'default',
  'aria-label': ariaLabel,
}: GenerativeProceduralCardProps) {
  const cardRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fieldIdx, setFieldIdx] = useState(0);
  const [seed, setSeed] = useState(1);
  const [isPressed, setIsPressed] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);

  const pointerRef = useRef({ x: 0.7, y: 0.45 });
  const fieldRef = useRef(0);
  const seedRef = useRef(1);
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
    fieldRef.current = fieldIdx;
    seedRef.current = seed;
    renderOnceRef.current?.();
  }, [fieldIdx, seed]);

  // Canvas 2D structured procedural vector field
  useEffect(() => {
    const canvas = canvasRef.current;
    const card = cardRef.current;
    if (!canvas || !card) return;
    // <----INSERT YOUR CARD DESIGN----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    let rafId = 0;

    const syncSize = () => {
      if (disposed) return;
      const w = card.clientWidth || 720;
      const h = card.clientHeight || 440;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(card);

    let time = 0;
    const drawFrame = () => {
      if (disposed) return;
      const w = card.clientWidth || 720;
      const h = card.clientHeight || 440;
      const mode = fieldRef.current;
      const s = seedRef.current;
      if (!reducedMotion) {
        time += 0.018;
      }

      // Opaque deep emerald-obsidian canvas backdrop
      ctx.fillStyle = '#060F0B';
      ctx.fillRect(0, 0, w, h);

      const px = pointerRef.current.x * w;
      const py = pointerRef.current.y * h;

      // Soft emerald radial glow near pointer
      const glow = ctx.createRadialGradient(px, py, 0, px, py, Math.max(w, h) * 0.45);
      glow.addColorStop(0, 'rgba(16, 185, 129, 0.16)');
      glow.addColorStop(1, 'rgba(6, 15, 11, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      if (mode === 0) {
        // Harmonic contour ribbons
        const ribbons = 12;
        const steps = 28;
        for (let r = 0; r < ribbons; r++) {
          const baseY = ((r + 0.5) / ribbons) * h;
          ctx.beginPath();
          for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const x = t * w;
            const wave =
              Math.sin(t * 5.5 + time * 0.9 + r * 0.45 + s * 0.7) * 18 +
              Math.cos(t * 9.0 - time * 0.6 + r * 0.3) * 8;
            const dx = x - px;
            const dy = baseY - py;
            const d = Math.hypot(dx, dy) || 1;
            const pull = Math.max(0, 1 - d / 190) * 24;
            const y = baseY + wave + (dy / d) * pull;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = r % 3 === 0 ? 'rgba(52, 211, 153, 0.35)' : 'rgba(16, 185, 129, 0.18)';
          ctx.lineWidth = r % 3 === 0 ? 1.5 : 1;
          ctx.stroke();
        }
      } else if (mode === 1) {
        // Orbital attractor arcs
        const rings = 10;
        for (let i = 1; i <= rings; i++) {
          const radius = i * 24 + Math.sin(time + i + s) * 6;
          ctx.beginPath();
          ctx.arc(px * 0.3 + w * 0.55, py * 0.3 + h * 0.35, radius, time * 0.2 + i, time * 0.2 + i + Math.PI * 1.35);
          ctx.strokeStyle = i % 2 === 0 ? 'rgba(52, 211, 153, 0.38)' : 'rgba(167, 243, 208, 0.18)';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
      } else {
        // Oriented vector lattice
        const cols = 14;
        const rows = 8;
        for (let c = 0; c <= cols; c++) {
          for (let r = 0; r <= rows; r++) {
            const gx = (c / cols) * w;
            const gy = (r / rows) * h;
            const ang = Math.atan2(py - gy, px - gx) + Math.sin(time + c * 0.4 + r * 0.3 + s) * 0.35;
            const len = 13;
            ctx.strokeStyle = 'rgba(52, 211, 153, 0.32)';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(gx, gy);
            ctx.lineTo(gx + Math.cos(ang) * len, gy + Math.sin(ang) * len);
            ctx.stroke();
          }
        }
      }
    };

    renderOnceRef.current = drawFrame;

    const animate = () => {
      if (disposed) return;
      drawFrame();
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
    };
  }, [reducedMotion]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (!cardRef.current) return;
      const rect = cardRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = (e.clientY - rect.top) / rect.height;
      pointerRef.current = { x: nx, y: ny };
      if (!reducedMotion) {
        setTilt({ x: (nx - 0.5) * 6, y: (ny - 0.5) * 6 });
      }
    },
    [reducedMotion]
  );

  const handlePointerLeave = useCallback(() => {
    pointerRef.current = { x: 0.7, y: 0.45 };
    setTilt({ x: 0, y: 0 });
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLElement>) => {
      if (e.target !== e.currentTarget) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setIsPressed(true);
        setSeed((s) => s + 1);
        onClick?.();
      }
    },
    [onClick]
  );

  const displayTitle = heading || title;
  const activeMode = FIELD_MODES[fieldIdx];

  const renderContent = () => {
    if (variant === 'loading') {
      return (
        <div className="flex flex-col gap-4 py-4">
          <div className="h-3 w-1/3 bg-[#34D399]/25 animate-pulse" />
          <div className="h-7 w-2/3 bg-[#ECFDF5]/15 animate-pulse" />
          <div className="h-3 w-full bg-[#ECFDF5]/10 animate-pulse" />
          <div className="h-px w-full bg-[#34D399]/30 mt-2" />
        </div>
      );
    }
    if (variant === 'empty') {
      return (
        <div className="flex flex-col items-center justify-center gap-3 text-center py-12">
          <span className="text-[#34D399] text-xs tracking-[0.3em] uppercase font-semibold">Empty Vector Space</span>
          <div className="w-10 h-px bg-[#34D399]/40" />
        </div>
      );
    }
    if (variant === 'error') {
      return (
        <div className="flex flex-col gap-4 border-l-2 border-[#F87171] pl-5 py-2 pointer-events-auto">
          <span className="text-[#FCA5A5] text-xs tracking-[0.2em] uppercase font-bold">Solver Error</span>
          <span className="text-[#ECFDF5] text-sm leading-relaxed">Field computation interrupted — retry seed.</span>
          <div>
            <button
              type="button"
              onClick={onClick}
              className="inline-flex items-center px-4 py-2 bg-[#34D399] text-[#040B07] text-xs tracking-[0.15em] uppercase font-bold hover:bg-[#6EE7B7] transition-colors"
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
            <span className="w-2 h-2 rounded-full bg-[#34D399] shadow-[0_0_10px_#10B981]" aria-hidden="true" />
            <span className="text-[#34D399] text-[11px] tracking-[0.36em] uppercase font-bold leading-none font-mono">
              {label}
            </span>
          </div>
          <span className="px-2.5 py-1 border border-[#34D399]/30 bg-[#060F0B]/85 text-[#A7F3D0] text-[10px] font-mono tracking-[0.18em] uppercase">
            {activeMode.label} · SEED #{seed.toString().padStart(2, '0')}
          </span>
        </div>

        <div className="my-7 max-w-[52ch]">
          <h3 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight leading-tight text-[#ECFDF5]">
            {displayTitle}
          </h3>
          <div className="mt-5">
            <span className="text-[#6EE7B7] text-[10px] tracking-[0.28em] uppercase font-semibold font-mono block mb-2">
              Vector Specification
            </span>
            <p className="text-[#D1FAE5] text-sm sm:text-base leading-relaxed">{body}</p>
          </div>
        </div>

        <div className="pt-5 border-t border-[#34D399]/25 flex flex-wrap items-center justify-between gap-3 pointer-events-auto">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Procedural algorithm">
            {FIELD_MODES.map((m, idx) => {
              const active = idx === fieldIdx;
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={active}
                  onClick={(e) => {
                    e.stopPropagation();
                    setFieldIdx(idx);
                  }}
                  className={`px-3 py-1.5 text-[10px] tracking-[0.15em] uppercase font-mono font-bold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399] ${
                    active
                      ? 'bg-[#34D399] text-[#040B07] border-[#34D399]'
                      : 'bg-[#060F0B]/85 text-[#A7F3D0] border-[#34D399]/30 hover:border-[#34D399] hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          {href ? (
            <a
              href={href}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-2 text-[11px] tracking-[0.2em] uppercase font-mono font-bold text-[#ECFDF5] hover:text-[#34D399] transition-colors px-2 py-1"
            >
              <span>Read More</span>
              <span aria-hidden="true">→</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSeed((s) => s + 1);
                onClick?.();
              }}
              className="inline-flex items-center gap-2 text-[11px] tracking-[0.2em] uppercase font-mono font-bold text-[#ECFDF5] hover:text-[#34D399] transition-colors px-2 py-1"
            >
              <span>Regenerate</span>
              <span aria-hidden="true">↻</span>
            </button>
          )}
        </div>
      </>
    );
  };

  return (
    <div className="relative min-h-[680px] md:min-h-screen w-full flex items-center justify-center bg-[#040806] p-4 sm:p-8 md:p-12 overflow-hidden">
      <article
        ref={cardRef}
        role="region"
        tabIndex={0}
        aria-label={ariaLabel || displayTitle}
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
          relative isolate w-full max-w-[780px] min-h-[430px] flex flex-col justify-between overflow-hidden rounded-none border-2 bg-transparent
          transition-all duration-150 ease-out
          ${isPressed ? 'scale-[0.985]' : ''}
          ${hasFocus ? 'ring-2 ring-[#34D399] ring-offset-4 ring-offset-[#040806]' : ''}
          ${variant === 'loading' ? 'opacity-65' : ''}
          ${variant === 'error' ? 'border-[#F87171]' : 'border-[#34D399]/60'}
          ${className}
        `}
        style={
          reducedMotion
            ? { transition: 'none', boxShadow: '10px 10px 0px rgba(16, 185, 129, 0.25)' }
            : {
                transform: `translate3d(${tilt.x}px, ${tilt.y}px, 0)`,
                boxShadow: '10px 10px 0px rgba(16, 185, 129, 0.28)',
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

GenerativeProceduralCard.displayName = 'GenerativeProceduralCard';

export default GenerativeProceduralCard;
