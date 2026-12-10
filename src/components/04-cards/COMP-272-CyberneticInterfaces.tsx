import React, { useCallback, useEffect, useRef, useState } from 'react';

interface CyberneticInterfacesCardProps {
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
const MODES = [
  { id: 'synaptic', label: 'SYNAPTIC', linkDist: 0.11, speed: 1.0, primary: '#22F3D1', secondary: '#FF4D8D' },
  { id: 'resonance', label: 'RESONANCE', linkDist: 0.16, speed: 1.45, primary: '#38BDF8', secondary: '#22F3D1' },
  { id: 'overdrive', label: 'OVERDRIVE', linkDist: 0.2, speed: 2.1, primary: '#FF4D8D', secondary: '#F59E0B' },
] as const;

/**
 * COMP-272 — Cybernetic Interfaces Card
 * Visual Style: Bio-Digital Cybernetic Interface
 *
 * Features:
 *  - SVG turbulence/gooey displacement filter applied to bio-luminescent blobs
 *  - Reactive Canvas 2D neural particle network with live synaptic pulses
 *  - Bespoke deep abyssal navy, bio-cyan & coral palette with high contrast
 *  - Interactive neural mode switcher + keyboard navigation + reduced-motion support
 *  - Zero-prop standalone mountable on a centered dark stage
 */
// <----INSERT YOUR CARD DESIGN----->
export function CyberneticInterfacesCard({
  className = '',
  title = 'Neural Interface',
  body = 'Cybernetic systems merge biological signaling with digital circuitry, rendered through gooey displacement fields and synaptic particle networks that respond to touch.',
  label = 'CYBERNETIC 01',
  href,
  onClick,
  variant = 'default',
  'aria-label': ariaLabel,
}: CyberneticInterfacesCardProps) {
  const cardRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [modeIdx, setModeIdx] = useState(0);
  const [isPressed, setIsPressed] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);
  const [pulseCount, setPulseCount] = useState(0);

  const pointerRef = useRef({ x: 0.65, y: 0.45 });
  const modeRef = useRef(0);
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
    modeRef.current = modeIdx;
    renderOnceRef.current?.();
  }, [modeIdx]);

  // Reactive Canvas 2D neural particle network
  useEffect(() => {
    const canvas = canvasRef.current;
    const card = cardRef.current;
    if (!canvas || !card) return;
    // <----INSERT YOUR CARD DESIGN----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    let rafId = 0;

    const nodes = Array.from({ length: 28 }, (_, i) => ({
      x: ((i * 37) % 100) / 100,
      y: ((i * 53 + 17) % 100) / 100,
      vx: (((i % 7) - 3) * 0.00035) || 0.00025,
      vy: ((((i + 3) % 5) - 2) * 0.00035) || -0.00025,
      phase: i * 0.6,
    }));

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
      const mode = MODES[modeRef.current];
      if (!reducedMotion) {
        time += 0.025 * mode.speed;
      }

      // Opaque deep cybernetic void backdrop directly in canvas
      ctx.fillStyle = '#060913';
      ctx.fillRect(0, 0, w, h);

      // Subtle atmospheric aura around pointer
      const px = pointerRef.current.x * w;
      const py = pointerRef.current.y * h;
      const aura = ctx.createRadialGradient(px, py, 0, px, py, Math.max(w, h) * 0.48);
      aura.addColorStop(0, modeRef.current === 2 ? 'rgba(255, 77, 141, 0.16)' : 'rgba(34, 243, 209, 0.15)');
      aura.addColorStop(1, 'rgba(6, 9, 19, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, w, h);

      if (!reducedMotion) {
        for (const n of nodes) {
          n.x += n.vx * mode.speed;
          n.y += n.vy * mode.speed;
          if (n.x < 0.02 || n.x > 0.98) n.vx *= -1;
          if (n.y < 0.02 || n.y > 0.98) n.vy *= -1;
        }
      }

      // Neural links
      ctx.lineWidth = 1;
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < mode.linkDist) {
            const strength = 1 - d2 / mode.linkDist;
            ctx.strokeStyle =
              modeRef.current === 2
                ? `rgba(255, 77, 141, ${0.14 + strength * 0.34})`
                : `rgba(34, 243, 209, ${0.12 + strength * 0.32})`;
            ctx.beginPath();
            ctx.moveTo(a.x * w, a.y * h);
            ctx.lineTo(b.x * w, b.y * h);
            ctx.stroke();

            // Traveling synaptic pulse along tight links
            if (strength > 0.55) {
              const t = (Math.sin(time + a.phase) * 0.5 + 0.5);
              const sx = (a.x + (b.x - a.x) * t) * w;
              const sy = (a.y + (b.y - a.y) * t) * h;
              ctx.fillStyle = mode.secondary;
              ctx.beginPath();
              ctx.arc(sx, sy, 1.5, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }

      // Nodes
      for (const n of nodes) {
        const dx = pointerRef.current.x - n.x;
        const dy = pointerRef.current.y - n.y;
        const d2 = dx * dx + dy * dy;
        const near = d2 < 0.05;
        const r = near ? 3.2 : 1.8;
        ctx.beginPath();
        ctx.arc(n.x * w, n.y * h, r, 0, Math.PI * 2);
        ctx.fillStyle = near ? mode.secondary : mode.primary;
        ctx.fill();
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
    pointerRef.current = { x: 0.65, y: 0.45 };
    setTilt({ x: 0, y: 0 });
  }, []);

  const handlePrimaryAction = useCallback(() => {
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

  const activeMode = MODES[modeIdx];

  const renderContent = () => {
    if (variant === 'loading') {
      return (
        <div className="flex flex-col gap-4 py-4">
          <div className="h-3 w-1/3 bg-[#22F3D1]/25 animate-pulse" />
          <div className="h-7 w-2/3 bg-[#22F3D1]/20 animate-pulse" />
          <div className="h-3 w-full bg-[#22F3D1]/15 animate-pulse" />
          <div className="h-px w-full bg-[#22F3D1]/30 mt-2" />
        </div>
      );
    }
    if (variant === 'empty') {
      return (
        <div className="flex flex-col items-center justify-center gap-3 text-center py-12">
          <span className="text-[#22F3D1] text-xs tracking-[0.35em] uppercase font-mono font-semibold">
            SYNAPSE IDLE
          </span>
          <div className="w-12 h-px bg-[#22F3D1]/40" />
        </div>
      );
    }
    if (variant === 'error') {
      return (
        <div className="flex flex-col gap-4 border-l-2 border-[#FF4D8D] pl-5 py-2 pointer-events-auto">
          <span className="text-[#FF4D8D] text-xs tracking-[0.25em] uppercase font-mono font-bold">
            NEURAL FAULT
          </span>
          <span className="text-[#E6FAFF] text-sm font-mono leading-relaxed">
            Interface offline — re-synchronize cortical bus.
          </span>
          <div>
            <button
              type="button"
              onClick={handlePrimaryAction}
              className="inline-flex items-center gap-2 text-[#060913] text-xs tracking-[0.18em] uppercase font-bold bg-[#22F3D1] hover:bg-[#6DFCE5] py-2 px-4 transition-colors"
            >
              Reconnect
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
              className="w-2 h-2 rounded-full animate-pulse"
              style={{ backgroundColor: activeMode.primary, boxShadow: `0 0 10px ${activeMode.primary}` }}
              aria-hidden="true"
            />
            <span
              className="text-[11px] tracking-[0.42em] uppercase font-bold leading-none font-mono"
              style={{ color: activeMode.primary }}
            >
              {label}
            </span>
          </div>
          <span className="px-2.5 py-1 border border-white/15 bg-[#060913]/80 text-[#BCEEE4] text-[10px] tracking-[0.2em] uppercase font-mono">
            {activeMode.label} · 28 NODES · SIG {pulseCount.toString().padStart(2, '0')}
          </span>
        </div>

        <div className="my-7">
          <h3 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight leading-tight text-[#F0FDFA] font-mono">
            {title}
          </h3>
          <div className="mt-5">
            <span className="text-[#7DECE0] text-[10px] tracking-[0.32em] uppercase font-semibold font-mono block mb-2">
              Interface Status
            </span>
            <p className="text-[#D4F3EE] text-sm sm:text-base font-mono leading-relaxed max-w-[52ch]">
              {body}
            </p>
          </div>
        </div>

        <div className="pt-5 border-t border-white/15 flex flex-wrap items-center justify-between gap-3 pointer-events-auto">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Neural mode">
            {MODES.map((m, idx) => {
              const active = idx === modeIdx;
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={active}
                  onClick={(e) => {
                    e.stopPropagation();
                    setModeIdx(idx);
                  }}
                  className={`px-3 py-1.5 text-[10px] tracking-[0.18em] uppercase font-mono font-bold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4D8D] ${
                    active
                      ? 'bg-[#22F3D1] text-[#060913] border-[#22F3D1]'
                      : 'bg-[#060913]/80 text-[#BCEEE4] border-white/20 hover:border-[#22F3D1]/70 hover:text-white'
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
              className="inline-flex items-center gap-2 text-[11px] tracking-[0.2em] uppercase font-mono font-bold text-[#F0FDFA] hover:text-[#22F3D1] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4D8D] px-2 py-1"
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
              className="inline-flex items-center gap-2 text-[11px] tracking-[0.2em] uppercase font-mono font-bold text-[#F0FDFA] hover:text-[#22F3D1] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4D8D] px-2 py-1"
            >
              <span>Emit Synapse</span>
              <span aria-hidden="true">→</span>
            </button>
          )}
        </div>
      </>
    );
  };

  return (
    <div className="relative min-h-[680px] md:min-h-screen w-full flex items-center justify-center bg-[#04060E] p-4 sm:p-8 md:p-12 overflow-hidden">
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
          ${hasFocus ? 'ring-2 ring-[#FF4D8D] ring-offset-4 ring-offset-[#04060E]' : ''}
          ${variant === 'loading' ? 'opacity-65' : ''}
          ${variant === 'error' ? 'border-[#FF4D8D]' : 'border-[#22F3D1]/70'}
          ${className}
        `}
        style={
          reducedMotion
            ? { transition: 'none' }
            : {
                transform: `translate3d(${tilt.x}px, ${tilt.y}px, 0) rotate(${tilt.y * 0.18}deg)`,
                boxShadow: `0 28px 90px -24px ${activeMode.primary}40`,
              }
        }
      >
        {/* SVG gooey displacement filter (kept rendered at 0x0 so filter resolves across browsers) */}
        <svg className="absolute w-0 h-0 overflow-hidden pointer-events-none" aria-hidden="true">
          <defs>
            <filter id="cyber-gooey-272" x="-25%" y="-25%" width="150%" height="150%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="12" result="blur" />
              <feColorMatrix
                in="blur"
                mode="matrix"
                values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9"
                result="goo"
              />
              <feBlend in="SourceGraphic" in2="goo" />
            </filter>
          </defs>
        </svg>

        <canvas
          ref={canvasRef}
          className="absolute inset-0 z-0 block w-full h-full"
          aria-hidden="true"
        />

        {/* Gooey cybernetic nodes cluster */}
        <div
          className="absolute inset-0 z-[1] pointer-events-none overflow-hidden"
          style={{ filter: 'url(#cyber-gooey-272)' }}
          aria-hidden="true"
        >
          <div
            className="absolute -top-12 right-8 w-36 h-36 rounded-full opacity-25 blur-sm"
            style={{ backgroundColor: activeMode.primary }}
          />
          <div
            className="absolute top-6 right-20 w-24 h-24 rounded-full opacity-25 blur-sm"
            style={{ backgroundColor: activeMode.secondary }}
          />
          <div
            className="absolute -bottom-10 left-12 w-32 h-32 rounded-full opacity-20 blur-sm"
            style={{ backgroundColor: '#38BDF8' }}
          />
        </div>

        {/* Corner brackets */}
        <div className="absolute top-0 left-0 z-10 w-8 h-0.5 bg-[#22F3D1] pointer-events-none" aria-hidden="true" />
        <div className="absolute top-0 left-0 z-10 w-0.5 h-8 bg-[#22F3D1] pointer-events-none" aria-hidden="true" />
        <div className="absolute bottom-0 right-0 z-10 w-8 h-0.5 bg-[#FF4D8D] pointer-events-none" aria-hidden="true" />
        <div className="absolute bottom-0 right-0 z-10 w-0.5 h-8 bg-[#FF4D8D] pointer-events-none" aria-hidden="true" />

        <div className="relative z-10 flex flex-1 flex-col justify-between p-6 sm:p-9 md:p-10 font-mono pointer-events-none">
          {renderContent()}
        </div>
      </article>
    </div>
  );
}

CyberneticInterfacesCard.displayName = 'CyberneticInterfacesCard';

export default CyberneticInterfacesCard;
