import React, { useCallback, useEffect, useRef, useState } from 'react';

interface BrutalistSurfaceCardProps {
  className?: string;
  title?: string;
  body?: string;
  label?: string;
  href?: string;
  onClick?: () => void;
  variant?: 'default' | 'loading' | 'empty' | 'error';
  'aria-label'?: string;
}

/**
 * COMP-264 — Brutalist Surface Card
 * Visual Style: Neo-brutalism
 *
 * Neo-brutalist card specimen framed in an architectural drafting gallery:
 *  - Thick hard-shadow borders, Signal Yellow (#ffe600) + Pitch Black (#0a0a0a) + Vermilion (#ff2e00)
 *  - Interactive Canvas 2D magnetic repulsion particle field (non-occluded z-0)
 *  - Crisp high-contrast typography & exposed structural badge
 *  - Live variant selector (default / loading / empty / error) + keyboard support
 */

// <----INSERT YOUR CARD DESIGN----->
export function BrutalistSurfaceCard({
  className = '',
  title = 'Raw Surface',
  body = 'Brutalism exposes structure without ornament. Thick borders, hard shadows, and high contrast create deliberate tension.',
  label = '02',
  href,
  onClick,
  variant: propVariant = 'default',
  'aria-label': ariaLabel,
}: BrutalistSurfaceCardProps) {
  const cardRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef({ x: -1000, y: -1000, active: false });

  const [variant, setVariant] = useState<'default' | 'loading' | 'empty' | 'error'>(propVariant);
  const [isPressed, setIsPressed] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [clicks, setClicks] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    setVariant(propVariant);
  }, [propVariant]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const triggerClick = useCallback(() => {
    setClicks((c) => c + 1);
    onClick?.();
  }, [onClick]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setIsPressed(true);
        triggerClick();
      }
    },
    [triggerClick],
  );

  // Canvas 2D particle field with magnetic pointer repulsion
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // <----INSERT YOUR CARD DESIGN----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      const w = canvas.clientWidth || 560;
      const h = canvas.clientHeight || 360;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const w0 = canvas.clientWidth || 560;
    const h0 = canvas.clientHeight || 360;
    const particles = Array.from({ length: 42 }, (_, i) => ({
      x: ((i * 59) % 100) * 0.01 * w0,
      y: ((i * 37) % 100) * 0.01 * h0,
      vx: Math.cos(i) * 0.85,
      vy: Math.sin(i * 1.4) * 0.85,
      size: 2.5 + (i % 4) * 1.4,
    }));

    let disposed = false;
    let rafId = 0;

    const animate = () => {
      if (disposed) return;
      const width = canvas.clientWidth || 560;
      const height = canvas.clientHeight || 360;
      ctx.clearRect(0, 0, width, height);

      const px = pointerRef.current.active ? pointerRef.current.x : width * 0.72;
      const py = pointerRef.current.active ? pointerRef.current.y : height * 0.45;

      for (const p of particles) {
        if (pointerRef.current.active) {
          const dx = px - p.x;
          const dy = py - p.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist < 130) {
            const force = ((130 - dist) / 130) * 1.4;
            p.vx -= (dx / dist) * force;
            p.vy -= (dy / dist) * force;
          }
        }

        p.vx *= 0.96;
        p.vy *= 0.96;
        if (Math.hypot(p.vx, p.vy) < 0.25) {
          p.vx += (Math.random() - 0.5) * 0.2;
          p.vy += (Math.random() - 0.5) * 0.2;
        }
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 4) {
          p.x = 4;
          p.vx *= -1;
        } else if (p.x > width - 4) {
          p.x = width - 4;
          p.vx *= -1;
        }
        if (p.y < 4) {
          p.y = 4;
          p.vy *= -1;
        } else if (p.y > height - 4) {
          p.y = height - 4;
          p.vy *= -1;
        }

        // Sharp brutalist square dots with hard offset shadows
        ctx.fillStyle = 'rgba(10, 10, 10, 0.28)';
        ctx.fillRect(p.x + 2, p.y + 2, p.size, p.size);
        ctx.fillStyle = '#ff2e00';
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(animate);
      }
    };

    animate();
    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [reducedMotion]);

  const renderContent = () => {
    if (variant === 'loading') {
      return (
        <div className="flex flex-col gap-4 py-4">
          <div className="h-6 w-28 bg-[#0a0a0a] animate-pulse" />
          <div className="h-9 w-3/4 bg-[#0a0a0a] animate-pulse" />
          <div className="h-4 w-full bg-[#0a0a0a]/80 animate-pulse" />
          <div className="h-4 w-2/3 bg-[#0a0a0a]/80 animate-pulse" />
        </div>
      );
    }
    if (variant === 'empty') {
      return (
        <div className="flex flex-col items-center justify-center gap-4 text-center py-10">
          <span className="px-3 py-1 bg-[#0a0a0a] text-[#ffe600] text-xs font-mono tracking-[0.28em] uppercase font-bold">
            EMPTY SPECIMEN
          </span>
          <p className="text-sm font-mono text-[#0a0a0a]">No surface payload attached.</p>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setVariant('default');
            }}
            className="pointer-events-auto px-4 py-2 border-2 border-[#0a0a0a] bg-white text-[#0a0a0a] text-xs font-mono font-bold uppercase tracking-[0.18em] hover:bg-[#0a0a0a] hover:text-[#ffe600] transition-colors cursor-pointer"
          >
            Restore Surface
          </button>
        </div>
      );
    }
    if (variant === 'error') {
      return (
        <div className="flex flex-col gap-4 border-l-4 border-[#ff2e00] pl-5 py-2">
          <span className="inline-block w-fit px-2.5 py-0.5 bg-[#ff2e00] text-white text-xs font-mono tracking-[0.2em] uppercase font-bold">
            STRUCTURAL FAULT
          </span>
          <p className="text-white text-sm leading-relaxed font-mono">
            Surface data unavailable — re-mount specimen.
          </p>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setVariant('default');
            }}
            className="pointer-events-auto w-fit text-[#ffe600] text-xs font-mono tracking-[0.18em] uppercase font-bold border-2 border-[#ffe600] px-4 py-2 hover:bg-[#ffe600] hover:text-[#0a0a0a] transition-colors cursor-pointer"
          >
            Retry Mount
          </button>
        </div>
      );
    }

    return (
      <>
        <div className="flex items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 bg-[#0a0a0a] text-[#ffe600] text-xs font-mono tracking-[0.28em] uppercase font-black">
              {label}
            </span>
            <span className="text-[11px] font-mono tracking-[0.2em] uppercase font-bold text-[#0a0a0a]">
              RAW STRUCTURE
            </span>
          </div>
          <span className="px-2 py-0.5 bg-[#ff2e00] text-white text-[10px] font-mono font-bold uppercase tracking-[0.18em]">
            CLICKS: {clicks}
          </span>
        </div>

        <h3 className="text-3xl md:text-5xl font-black tracking-tight leading-none text-[#0a0a0a] uppercase">
          {title}
        </h3>

        <div className="mt-5">
          <span className="text-[#0a0a0a] text-[11px] font-mono tracking-[0.25em] uppercase font-bold block mb-2">
            Specification
          </span>
          <p className="text-[#0a0a0a] text-sm md:text-base leading-relaxed max-w-[48ch] font-medium">
            {body}
          </p>
        </div>

        <div className="mt-8 flex items-center justify-between gap-4 pt-4 border-t-2 border-[#0a0a0a]">
          {href ? (
            <a
              href={href}
              className="pointer-events-auto inline-flex items-center gap-2 text-[#0a0a0a] text-xs font-mono tracking-[0.22em] uppercase font-black hover:text-[#ff2e00]"
            >
              <span>Inspect Spec</span>
              <span aria-hidden="true">→</span>
            </a>
          ) : (
            <span className="text-[#0a0a0a] text-xs font-mono tracking-[0.22em] uppercase font-black">
              Click Card to Stamp →
            </span>
          )}
          <span className="h-[3px] flex-1 bg-[#0a0a0a]" />
        </div>
      </>
    );
  };

  return (
    <div
      className="w-full min-h-[680px] flex flex-col items-center justify-between p-6 md:p-12 bg-[#ece8de] text-[#0a0a0a]"
      style={{
        backgroundImage:
          'linear-gradient(rgba(10,10,10,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(10,10,10,0.06) 1px, transparent 1px)',
        backgroundSize: '36px 36px',
      }}
    >
      {/* Stage Controls Header */}
      <div className="w-full max-w-2xl flex flex-wrap items-center justify-between gap-3">
        <span className="text-[11px] font-mono font-bold tracking-[0.24em] uppercase">
          COMP-264 // NEO-BRUTALIST SURFACE
        </span>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Card state variants">
          {(['default', 'loading', 'empty', 'error'] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setVariant(v)}
              aria-pressed={variant === v}
              className={`px-3 py-1 text-[10px] font-mono font-bold uppercase tracking-[0.18em] border-2 border-[#0a0a0a] transition-colors cursor-pointer ${
                variant === v
                  ? 'bg-[#0a0a0a] text-[#ffe600]'
                  : 'bg-white text-[#0a0a0a] hover:bg-[#ffe600]'
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {/* Neo-Brutalist Card Specimen */}
      <article
        ref={cardRef}
        role={href ? 'article' : 'button'}
        tabIndex={href ? -1 : 0}
        aria-label={ariaLabel || `${title} brutalist card`}
        aria-busy={variant === 'loading'}
        onKeyDown={handleKeyDown}
        onKeyUp={() => setIsPressed(false)}
        onFocus={() => setHasFocus(true)}
        onBlur={() => setHasFocus(false)}
        onPointerMove={(e) => {
          const rect = cardRef.current?.getBoundingClientRect();
          if (!rect || !rect.width || !rect.height) return;
          const lx = e.clientX - rect.left;
          const ly = e.clientY - rect.top;
          pointerRef.current = { x: lx, y: ly, active: true };
          if (!reducedMotion) {
            setTilt({
              x: ((lx / rect.width) - 0.5) * 10,
              y: ((ly / rect.height) - 0.5) * 10,
            });
          }
        }}
        onPointerLeave={() => {
          pointerRef.current.active = false;
          setTilt({ x: 0, y: 0 });
        }}
        onClick={triggerClick}
        className={`relative w-full max-w-2xl overflow-hidden border-4 border-[#0a0a0a] cursor-pointer select-none transition-colors ${
          variant === 'error' ? 'bg-[#0a0a0a] text-[#ffe600]' : 'bg-[#ffe600] text-[#0a0a0a]'
        } ${hasFocus ? 'ring-4 ring-[#ff2e00] ring-offset-4 ring-offset-[#ece8de]' : ''} ${className}`}
        style={
          reducedMotion
            ? { boxShadow: '12px 12px 0px #0a0a0a' }
            : {
                transform: isPressed
                  ? 'translate(4px, 4px)'
                  : `translate(${tilt.x * 0.5}px, ${tilt.y * 0.5}px)`,
                transition: 'transform 90ms cubic-bezier(0.23, 1, 0.32, 1)',
                boxShadow: isPressed ? '4px 4px 0px #0a0a0a' : '12px 12px 0px #0a0a0a',
              }
        }
      >
        {/* Non-occluded Canvas 2D magnetic particle layer */}
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0" aria-hidden="true" />

        {/* Exposed brutalist structural frame bars */}
        <div className="pointer-events-none absolute top-0 left-0 right-0 h-3 bg-[#0a0a0a] z-[1]" />
        <div className="pointer-events-none absolute top-0 bottom-0 left-0 w-3 bg-[#0a0a0a] z-[1]" />

        <div className="relative z-10 p-8 md:p-10 pl-10 md:pl-12 pointer-events-none">
          {renderContent()}
        </div>
      </article>

      <p className="text-[10px] font-mono tracking-[0.24em] uppercase text-[#0a0a0a]/75">
        HOVER TO REPEL PARTICLES · ENTER/SPACE TO STAMP
      </p>
    </div>
  );
}

BrutalistSurfaceCard.displayName = 'BrutalistSurfaceCard';

export default BrutalistSurfaceCard;
