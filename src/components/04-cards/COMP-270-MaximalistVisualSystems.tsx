import React, { useCallback, useEffect, useRef, useState } from 'react';

interface MaximalistVisualSystemsCardProps {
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
 * COMP-270 — Maximalist Visual Systems Card
 * Visual Style: Maximalist visual systems
 *
 * Pop-maximalist editorial card framed in a saturated indigo gallery stage:
 *  - High-contrast ivory card surface (#fffdf8) with crimson, cobalt, & marigold accents
 *  - Active Canvas 2D chromatic particle & geometric vector layer (non-occluded z-0)
 *  - Pointer-steered magnetic card tilt + live variant switcher
 */

// <----INSERT YOUR CARD DESIGN----->
export function MaximalistVisualSystemsCard({
  className = '',
  title = 'System Layer',
  body = 'Dense overlapping color layers establish expressive visual order through chromatic asymmetry and crisp typographic hierarchy.',
  label = 'EXPLORE SYSTEM',
  href,
  onClick,
  variant: propVariant = 'default',
  'aria-label': ariaLabel,
}: MaximalistVisualSystemsCardProps) {
  const cardRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef({ x: 0.5, y: 0.5, active: false });

  const [variant, setVariant] = useState<'default' | 'loading' | 'empty' | 'error'>(propVariant);
  const [isPressed, setIsPressed] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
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

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setIsPressed(true);
        onClick?.();
      }
    },
    [onClick],
  );

  // Canvas 2D chromatic maximalist particle & ring layer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // <----INSERT YOUR CARD DESIGN----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      const w = canvas.clientWidth || 640;
      const h = canvas.clientHeight || 380;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const palette = ['#e11d48', '#2563eb', '#f59e0b', '#7c3aed', '#06b6d4'];
    const particles = Array.from({ length: 36 }, (_, i) => ({
      x: ((i * 67) % 100) / 100,
      y: ((i * 43) % 100) / 100,
      vx: Math.cos(i) * 0.0009,
      vy: Math.sin(i * 1.2) * 0.0009,
      r: 3 + (i % 4) * 2.5,
      color: palette[i % palette.length],
      ring: i % 3 === 0,
    }));

    let disposed = false;
    let rafId = 0;

    const animate = () => {
      if (disposed) return;
      const w = canvas.clientWidth || 640;
      const h = canvas.clientHeight || 380;
      ctx.clearRect(0, 0, w, h);

      const px = pointerRef.current.x;
      const py = pointerRef.current.y;

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0.02 || p.x > 0.98) p.vx *= -1;
        if (p.y < 0.02 || p.y > 0.98) p.vy *= -1;

        if (pointerRef.current.active) {
          const dx = px - p.x;
          const dy = py - p.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist < 0.25) {
            const force = ((0.25 - dist) / 0.25) * 0.008;
            p.x -= (dx / dist) * force;
            p.y -= (dy / dist) * force;
          }
        }

        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
        if (p.ring) {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 2;
          ctx.stroke();
        } else {
          ctx.fillStyle = p.color;
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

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
        <div className="flex flex-col gap-3 py-4">
          <div className="h-5 w-32 bg-[#111827] animate-pulse" />
          <div className="h-8 w-3/4 bg-[#111827] animate-pulse" />
          <div className="h-4 w-full bg-[#334155]/50 animate-pulse" />
          <div className="h-4 w-2/3 bg-[#334155]/50 animate-pulse" />
        </div>
      );
    }
    if (variant === 'empty') {
      return (
        <div className="flex flex-col items-center justify-center gap-3 text-center py-10">
          <span className="px-3 py-1 bg-[#111827] text-white text-xs font-mono tracking-[0.24em] uppercase font-bold">
            NO LAYERS
          </span>
          <p className="text-sm text-[#475569]">No maximalist visual strata mounted.</p>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setVariant('default');
            }}
            className="pointer-events-auto px-4 py-1.5 bg-[#2563eb] text-white text-xs font-mono font-bold uppercase tracking-[0.18em] cursor-pointer"
          >
            Restore Layers
          </button>
        </div>
      );
    }
    if (variant === 'error') {
      return (
        <div className="flex flex-col gap-3 border-l-4 border-[#e11d48] pl-5 py-2">
          <span className="text-[#e11d48] text-xs font-mono tracking-[0.22em] uppercase font-black">
            LAYER FAULT
          </span>
          <p className="text-[#111827] text-sm leading-relaxed">
            Chromatic layer pipeline unavailable — retry mount.
          </p>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setVariant('default');
            }}
            className="pointer-events-auto w-fit px-4 py-1.5 bg-[#e11d48] text-white text-xs font-mono font-bold uppercase tracking-[0.18em] cursor-pointer"
          >
            Retry
          </button>
        </div>
      );
    }

    return (
      <>
        <div className="flex items-center justify-between gap-3 mb-5">
          <span className="inline-block px-3 py-1 bg-[#e11d48] text-white text-[10px] font-mono tracking-[0.26em] uppercase font-black">
            {label}
          </span>
          <span className="text-[10px] font-mono font-bold tracking-[0.24em] uppercase text-[#2563eb]">
            CHROMA STRATA // 04
          </span>
        </div>

        <h3 className="text-3xl md:text-5xl font-black tracking-tighter leading-none text-[#0f172a]">
          {title}
        </h3>

        <div className="mt-5">
          <span className="text-[#475569] text-[10px] font-mono tracking-[0.28em] uppercase font-bold block mb-1.5">
            System Description
          </span>
          <p className="text-[#1e293b] text-sm md:text-base leading-relaxed max-w-[48ch] font-medium">
            {body}
          </p>
        </div>

        <div className="mt-8 flex items-center justify-between gap-4 pt-4 border-t-2 border-[#0f172a]/15">
          {href ? (
            <a
              href={href}
              className="pointer-events-auto text-[#0f172a] text-xs font-mono tracking-[0.22em] uppercase font-black hover:text-[#e11d48]"
            >
              Read more →
            </a>
          ) : (
            <span className="text-[#0f172a] text-xs font-mono tracking-[0.22em] uppercase font-black">
              Read more →
            </span>
          )}
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="w-6 h-1.5 bg-[#e11d48]" />
            <span className="w-6 h-1.5 bg-[#2563eb]" />
            <span className="w-6 h-1.5 bg-[#f59e0b]" />
          </div>
        </div>
      </>
    );
  };

  return (
    <div
      className="w-full min-h-[680px] flex flex-col items-center justify-between p-6 md:p-12 bg-[#110a24] text-[#fffdf8]"
      style={{
        backgroundImage:
          'radial-gradient(circle at 18% 22%, rgba(225, 29, 72, 0.28), transparent 45%), radial-gradient(circle at 84% 78%, rgba(37, 99, 235, 0.28), transparent 45%)',
      }}
    >
      {/* Stage Controls */}
      <div className="w-full max-w-2xl flex flex-wrap items-center justify-between gap-3">
        <span className="text-[11px] font-mono tracking-[0.24em] uppercase text-[#e2e8f0]">
          COMP-270 // MAXIMALIST VISUAL SYSTEM
        </span>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Maximalist card variants">
          {(['default', 'loading', 'empty', 'error'] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setVariant(v)}
              aria-pressed={variant === v}
              className={`px-3 py-1 text-[10px] font-mono font-bold uppercase tracking-[0.18em] border cursor-pointer transition-colors ${
                variant === v
                  ? 'bg-[#f59e0b] text-[#110a24] border-[#f59e0b]'
                  : 'bg-[#1b1238] text-[#e2e8f0] border-white/20 hover:border-[#f59e0b]'
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {/* Card Specimen */}
      <article
        ref={cardRef}
        role={href ? 'article' : 'button'}
        tabIndex={href ? -1 : 0}
        aria-label={ariaLabel || `${title} card`}
        aria-busy={variant === 'loading'}
        onKeyDown={handleKeyDown}
        onKeyUp={() => setIsPressed(false)}
        onFocus={() => setHasFocus(true)}
        onBlur={() => setHasFocus(false)}
        onPointerMove={(e) => {
          const rect = cardRef.current?.getBoundingClientRect();
          if (!rect || !rect.width || !rect.height) return;
          const nx = (e.clientX - rect.left) / rect.width;
          const ny = (e.clientY - rect.top) / rect.height;
          pointerRef.current = { x: nx, y: ny, active: true };
          if (!reducedMotion) {
            setTilt({ x: (nx - 0.5) * 10, y: -(ny - 0.5) * 10 });
          }
        }}
        onPointerLeave={() => {
          pointerRef.current.active = false;
          setTilt({ x: 0, y: 0 });
        }}
        onClick={onClick}
        className={`relative w-full max-w-2xl overflow-hidden border-2 border-[#0f172a] bg-[#fffdf8] text-[#0f172a] cursor-pointer select-none ${
          isPressed ? 'scale-[0.98]' : ''
        } ${hasFocus ? 'ring-4 ring-[#f59e0b] ring-offset-4 ring-offset-[#110a24]' : ''} ${className}`}
        style={
          reducedMotion
            ? { boxShadow: '14px 14px 0px #e11d48' }
            : {
                transform: `perspective(1000px) rotateY(${tilt.x * 0.45}deg) rotateX(${tilt.y * 0.45}deg)`,
                transition: 'transform 110ms cubic-bezier(0.23, 1, 0.32, 1)',
                boxShadow: '14px 14px 0px #e11d48',
              }
        }
      >
        {/* Non-occluded Canvas 2D chromatic burst layer */}
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0" aria-hidden="true" />

        {/* Saturated Translucent Maximalist Blobs (multiply works crisply on ivory) */}
        <div
          className="pointer-events-none absolute -top-12 -left-10 w-52 h-52 rounded-full opacity-25 blur-2xl z-[1]"
          style={{ backgroundColor: '#f59e0b' }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-14 -right-10 w-56 h-56 rounded-full opacity-20 blur-2xl z-[1]"
          style={{ backgroundColor: '#2563eb' }}
          aria-hidden="true"
        />

        {/* Corner Registration Marks */}
        <div className="pointer-events-none absolute top-0 left-0 w-8 h-1 bg-[#e11d48] z-[2]" />
        <div className="pointer-events-none absolute top-0 left-0 w-1 h-8 bg-[#e11d48] z-[2]" />
        <div className="pointer-events-none absolute bottom-0 right-0 w-8 h-1 bg-[#2563eb] z-[2]" />
        <div className="pointer-events-none absolute bottom-0 right-0 w-1 h-8 bg-[#2563eb] z-[2]" />

        <div className="relative z-10 p-8 md:p-10 pointer-events-none">{renderContent()}</div>
      </article>

      <p className="text-[10px] font-mono tracking-[0.24em] uppercase text-[#cbd5e1]">
        POINTER TILT + CHROMATIC PARTICLE FIELD
      </p>
    </div>
  );
}

MaximalistVisualSystemsCard.displayName = 'MaximalistVisualSystemsCard';

export default MaximalistVisualSystemsCard;
