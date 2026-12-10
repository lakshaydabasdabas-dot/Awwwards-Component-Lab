import React, { useCallback, useEffect, useRef, useState } from 'react';

interface ArchitecturalCardProps {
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
const LAYERS = [
  { id: 'grid', label: 'MODULAR GRID', cols: 6, rows: 4 },
  { id: 'datum', label: 'DATUM AXES', cols: 8, rows: 5 },
  { id: 'elevation', label: 'ELEVATION', cols: 4, rows: 3 },
] as const;

/**
 * COMP-274 — Architectural Card
 * Visual Style: Vellum Blueprint & Architectural Vermilion
 *
 * Features:
 *  - Precision Canvas 2D modular drafting grid, golden arcs & pointer datum crosshair
 *  - Structural corner load-bearing bracket accents
 *  - Bespoke drafting paper + vermilion + architectural ink palette (no Showcase lime)
 *  - Interactive drafting layer switcher + live X/Y datum readout
 *  - Real loading / empty / error states, keyboard nav, reduced-motion support
 *  - Zero-prop standalone mountable
 */
// <----INSERT YOUR CARD DESIGN----->
export function ArchitecturalCard({
  className = '',
  title = 'Structural Frame',
  body = 'Architectural interfaces treat content as structure: modular grids, load-bearing beam accents, and drafting-line precision anchor every element with clear intent.',
  label = 'FRAME 01',
  href,
  onClick,
  variant = 'default',
  'aria-label': ariaLabel,
}: ArchitecturalCardProps) {
  const cardRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [layerIdx, setLayerIdx] = useState(0);
  const [coords, setCoords] = useState({ x: 52, y: 44 });
  const [isPressed, setIsPressed] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);

  const pointerRef = useRef({ x: 0.52, y: 0.44 });
  const layerRef = useRef(0);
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
    layerRef.current = layerIdx;
    renderOnceRef.current?.();
  }, [layerIdx]);

  // Reactive Canvas 2D architectural drafting field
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

    const drawFrame = () => {
      if (disposed) return;
      const w = card.clientWidth || 720;
      const h = card.clientHeight || 440;
      const cfg = LAYERS[layerRef.current];

      // Opaque archival drafting paper surface inside canvas
      ctx.fillStyle = '#FAF8F3';
      ctx.fillRect(0, 0, w, h);

      // Architectural modular grid
      ctx.strokeStyle = 'rgba(24, 24, 27, 0.10)';
      ctx.lineWidth = 1;
      for (let c = 1; c < cfg.cols; c++) {
        const x = (c / cfg.cols) * w;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let r = 1; r < cfg.rows; r++) {
        const y = (r / cfg.rows) * h;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Drafting proportion arc on right edge
      ctx.strokeStyle = 'rgba(30, 64, 175, 0.16)';
      ctx.beginPath();
      ctx.arc(w * 0.86, h * 0.5, Math.min(w, h) * 0.34, 0, Math.PI * 2);
      ctx.stroke();

      // Pointer-reactive vermilion datum crosshair
      const px = pointerRef.current.x * w;
      const py = pointerRef.current.y * h;
      ctx.strokeStyle = 'rgba(217, 56, 30, 0.55)';
      ctx.lineWidth = 1.25;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, h);
      ctx.moveTo(0, py);
      ctx.lineTo(w, py);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#D9381E';
      ctx.beginPath();
      ctx.arc(px, py, 3, 0, Math.PI * 2);
      ctx.fill();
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
      const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      pointerRef.current = { x: nx, y: ny };
      setCoords({ x: Math.round(nx * 100), y: Math.round(ny * 100) });
      if (!reducedMotion) {
        setTilt({ x: (nx - 0.5) * 6, y: (ny - 0.5) * 6 });
      }
    },
    [reducedMotion]
  );

  const handlePointerLeave = useCallback(() => {
    pointerRef.current = { x: 0.52, y: 0.44 };
    setCoords({ x: 52, y: 44 });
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

  const activeLayer = LAYERS[layerIdx];

  const renderContent = () => {
    if (variant === 'loading') {
      return (
        <div className="flex flex-col gap-4 py-4">
          <div className="h-3 w-1/3 bg-[#18181B]/20 animate-pulse" />
          <div className="h-7 w-2/3 bg-[#18181B]/15 animate-pulse" />
          <div className="h-3 w-full bg-[#18181B]/10 animate-pulse" />
          <div className="h-px w-full bg-[#D4D0C7] mt-2" />
        </div>
      );
    }
    if (variant === 'empty') {
      return (
        <div className="flex flex-col items-center justify-center gap-3 text-center py-12">
          <span className="text-[#52525B] text-xs tracking-[0.3em] uppercase font-semibold">No Frame</span>
          <div className="w-10 h-px bg-[#D4D0C7]" />
        </div>
      );
    }
    if (variant === 'error') {
      return (
        <div className="flex flex-col gap-4 border-l-2 border-[#D9381E] pl-5 py-2 pointer-events-auto">
          <span className="text-[#D9381E] text-xs tracking-[0.2em] uppercase font-bold">Structural Fault</span>
          <span className="text-[#27272A] text-sm leading-relaxed">Blueprint frame unavailable — retry load.</span>
          <div>
            <button
              type="button"
              onClick={onClick}
              className="inline-flex items-center px-4 py-2 bg-[#18181B] text-[#FAF8F3] text-xs tracking-[0.15em] uppercase font-bold hover:bg-[#D9381E] transition-colors"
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
            <span className="w-2 h-2 bg-[#D9381E]" aria-hidden="true" />
            <span className="text-[#D9381E] text-[11px] tracking-[0.38em] uppercase font-bold leading-none font-mono">
              {label}
            </span>
          </div>
          <span className="px-2.5 py-1 border border-[#18181B]/20 bg-[#FAF8F3]/90 text-[#18181B] text-[10px] font-mono tracking-[0.18em] uppercase">
            X:{coords.x} · Y:{coords.y} MM · {activeLayer.cols}×{activeLayer.rows}
          </span>
        </div>

        <div className="my-7 max-w-[52ch]">
          <h3 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight leading-tight text-[#18181B]">
            {title}
          </h3>
          <div className="mt-5">
            <span className="text-[#52525B] text-[10px] tracking-[0.3em] uppercase font-semibold font-mono block mb-2">
              Structural Description
            </span>
            <p className="text-[#27272A] text-sm sm:text-base leading-relaxed">{body}</p>
          </div>
        </div>

        <div className="pt-5 border-t border-[#18181B]/20 flex flex-wrap items-center justify-between gap-3 pointer-events-auto">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Drafting overlay mode">
            {LAYERS.map((layer, idx) => {
              const active = idx === layerIdx;
              return (
                <button
                  key={layer.id}
                  type="button"
                  aria-pressed={active}
                  onClick={(e) => {
                    e.stopPropagation();
                    setLayerIdx(idx);
                  }}
                  className={`px-3 py-1.5 text-[10px] tracking-[0.16em] uppercase font-mono font-bold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9381E] ${
                    active
                      ? 'bg-[#18181B] text-[#FAF8F3] border-[#18181B]'
                      : 'bg-[#FAF8F3]/90 text-[#27272A] border-[#18181B]/25 hover:border-[#D9381E] hover:text-[#D9381E]'
                  }`}
                >
                  {layer.label}
                </button>
              );
            })}
          </div>

          {href ? (
            <a
              href={href}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-2 text-[11px] tracking-[0.18em] uppercase font-mono font-bold text-[#18181B] hover:text-[#D9381E] transition-colors px-2 py-1"
            >
              <span>Inspect Spec</span>
              <span aria-hidden="true">→</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLayerIdx((i) => (i + 1) % LAYERS.length);
                onClick?.();
              }}
              className="inline-flex items-center gap-2 text-[11px] tracking-[0.18em] uppercase font-mono font-bold text-[#18181B] hover:text-[#D9381E] transition-colors px-2 py-1"
            >
              <span>Next Elevation</span>
              <span aria-hidden="true">→</span>
            </button>
          )}
        </div>
      </>
    );
  };

  return (
    <div className="relative min-h-[680px] md:min-h-screen w-full flex items-center justify-center bg-[#E8E4DA] p-4 sm:p-8 md:p-12 overflow-hidden">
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
          relative isolate w-full max-w-[780px] min-h-[430px] flex flex-col justify-between overflow-hidden rounded-none border-2 bg-transparent
          transition-all duration-200 ease-out
          ${isPressed ? 'scale-[0.985]' : ''}
          ${hasFocus ? 'ring-2 ring-[#D9381E] ring-offset-4 ring-offset-[#E8E4DA]' : ''}
          ${variant === 'loading' ? 'opacity-65' : ''}
          ${variant === 'error' ? 'border-[#D9381E]' : 'border-[#18181B]'}
          ${className}
        `}
        style={
          reducedMotion
            ? { transition: 'none' }
            : {
                transform: `translate3d(${tilt.x}px, ${tilt.y}px, 0) rotate(${tilt.y * 0.16}deg)`,
                boxShadow: '10px 10px 0px rgba(24, 24, 27, 0.14)',
              }
        }
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 z-0 block w-full h-full"
          aria-hidden="true"
        />

        {/* Structural corner beam accents */}
        <div className="absolute top-0 left-0 z-10 w-10 h-[2px] bg-[#D9381E] pointer-events-none" aria-hidden="true" />
        <div className="absolute top-0 left-0 z-10 w-[2px] h-10 bg-[#D9381E] pointer-events-none" aria-hidden="true" />
        <div className="absolute bottom-0 right-0 z-10 w-10 h-[2px] bg-[#18181B] pointer-events-none" aria-hidden="true" />
        <div className="absolute bottom-0 right-0 z-10 w-[2px] h-10 bg-[#18181B] pointer-events-none" aria-hidden="true" />

        <div className="relative z-10 flex flex-1 flex-col justify-between p-6 sm:p-9 md:p-10 pointer-events-none">
          {renderContent()}
        </div>
      </article>
    </div>
  );
}

ArchitecturalCard.displayName = 'ArchitecturalCard';

export default ArchitecturalCard;
