import React, { useRef, useEffect, useState } from 'react';

/**
 * COMP-177-MonochromaticFooter
 * Tier-2 Creative Technologist • sub_6_w6 • Form Matrix & Step Flow Builder
 *
 * Monochromatic visual systems footer. Obsidian Indigo/Mercury studio world
 * (#06070A / #6366F1). Canvas 2D pointer-reactive indigo constellation field
 * with iridescent gradient typography, concentric orbital guides, and kinetic
 * node cards. Mounts interactive at frame 0 — zero WebGL, zero external assets.
 *
 * Palette:
 *   bg:      #06070A (Obsidian Indigo)
 *   ink:     #F4F4F0 (Mercury)
 *   accent:  #6366F1 (Indigo)
 */

interface COMP177Props {
  className?: string;
  headline?: string;
  deck?: string;
  reducedMotion?: boolean;
}

// <----INSERT YOUR FOOTER CONTENT----->
export function COMP177MonochromaticFooter({
  className = '',
  headline = 'Monochromatic Systems',
  deck = 'Pointer-reactive indigo particle field & iridescent typography',
  reducedMotion = false,
}: COMP177Props): React.ReactElement | null {
  const footerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);

  const [mode, setMode] = useState<'constellation' | 'orbit'>('constellation');
  const modeRef = useRef(mode);
  modeRef.current = mode;

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const reduced = reducedMotion || prefersReduced;

  useEffect(() => {
    const canvas = canvasRef.current;
    const footer = footerRef.current;
    if (!canvas || !footer || typeof window === 'undefined') return undefined;

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let disposed = false;
    let width = 0;
    let height = 0;
    const pointer = { x: -1000, y: -1000 };

    type Particle = {
      x: number;
      y: number;
      vx: number;
      vy: number;
      size: number;
      baseAlpha: number;
      phase: number;
    };

    const particles: Particle[] = [];
    const count = reduced ? 28 : 76;

    const seedParticles = () => {
      particles.length = 0;
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.55,
          vy: (Math.random() - 0.5) * 0.55,
          size: 1.4 + (i % 4) * 0.8,
          baseAlpha: 0.25 + (i % 5) * 0.1,
          phase: i * 0.4,
        });
      }
    };

    const resize = () => {
      if (disposed) return;
      const rect = footer.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (particles.length === 0) {
        seedParticles();
      } else {
        for (const p of particles) {
          p.x = Math.min(width, Math.max(0, p.x));
          p.y = Math.min(height, Math.max(0, p.y));
        }
      }
    };

    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(footer);
    window.addEventListener('resize', resize);

    const handlePointerMove = (e: PointerEvent) => {
      const rect = footer.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
    };
    const handlePointerLeave = () => {
      pointer.x = -1000;
      pointer.y = -1000;
    };
    footer.addEventListener('pointermove', handlePointerMove, { passive: true });
    footer.addEventListener('pointerleave', handlePointerLeave);

    let t = 0;
    const draw = () => {
      if (disposed) return;
      if (!reduced) t += 0.016;

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#06070a';
      ctx.fillRect(0, 0, width, height);

      // Subtle monochromatic indigo orbital rings
      const cx = width * 0.68;
      const cy = height * 0.48;
      ctx.strokeStyle = 'rgba(99, 102, 241, 0.14)';
      ctx.lineWidth = 1;
      for (let r = 1; r <= 4; r++) {
        ctx.beginPath();
        ctx.arc(cx, cy, r * 95 + (reduced ? 0 : Math.sin(t + r) * 8), 0, Math.PI * 2);
        ctx.stroke();
      }

      const orbitMode = modeRef.current === 'orbit';
      const px = pointer.x;
      const py = pointer.y;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!reduced) {
          if (orbitMode) {
            const dxC = p.x - cx;
            const dyC = p.y - cy;
            const distC = Math.max(20, Math.hypot(dxC, dyC));
            p.vx += (-dyC / distC) * 0.045 - (dxC / distC) * 0.01;
            p.vy += (dxC / distC) * 0.045 - (dyC / distC) * 0.01;
          }
          if (px >= 0) {
            const dx = px - p.x;
            const dy = py - p.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 220 && dist > 1) {
              p.vx += (dx / dist) * 0.08;
              p.vy += (dy / dist) * 0.08;
            }
          }
          p.vx *= 0.96;
          p.vy *= 0.96;
          p.x += p.vx;
          p.y += p.vy;

          if (p.x < 0) p.x = width;
          if (p.x > width) p.x = 0;
          if (p.y < 0) p.y = height;
          if (p.y > height) p.y = 0;
        }

        const pulse = reduced ? 0.8 : Math.sin(t * 2 + p.phase) * 0.25 + 0.75;
        const distToPointer = px >= 0 ? Math.hypot(px - p.x, py - p.y) : 999;
        const glow = distToPointer < 140 ? 1 - distToPointer / 140 : 0;
        const alpha = Math.min(p.baseAlpha * pulse + glow * 0.55, 0.95);

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size + glow * 1.5, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(129, 140, 248, ${alpha})`;
        ctx.fill();

        // Constellation edges between nearby particles
        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const d = Math.hypot(p.x - q.x, p.y - q.y);
          if (d < 135) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = `rgba(99, 102, 241, ${(1 - d / 135) * 0.24})`;
            ctx.lineWidth = 0.85;
            ctx.stroke();
          }
        }
      }

      if (!reduced) {
        rafRef.current = requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      disposed = true;
      ro?.disconnect();
      window.removeEventListener('resize', resize);
      footer.removeEventListener('pointermove', handlePointerMove);
      footer.removeEventListener('pointerleave', handlePointerLeave);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [reduced]);

  return (
    <footer
      ref={footerRef}
      className={`
        relative w-full min-h-[760px] flex flex-col justify-between overflow-hidden bg-[#06070a] text-[#f4f4f0]
        ${className}
      `}
      aria-label="Footer — monochromatic visual systems"
    >
      {/* Canvas 2D pointer-reactive indigo particle field */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block z-0 pointer-events-auto"
        aria-hidden="true"
      />

      <div className="relative z-10 pointer-events-none flex-1 flex flex-col justify-between w-full mx-auto max-w-[1380px] px-6 py-16 md:px-10 md:py-24 lg:px-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Column 1: Monochromatic headline — 7/12 width prevents right clipping */}
          <div className="pointer-events-auto lg:col-span-7 min-w-0">
            <span className="inline-block rounded-sm bg-[#6366f1]/20 px-4 py-1.5 text-[#a5b4fc] text-xs font-bold tracking-[0.16em] uppercase mb-5 border border-[#6366f1]/45">
              Category 12 • Footers
            </span>
            <h2
              className="text-[clamp(2.3rem,4.7vw,4.45rem)] font-black tracking-[-0.035em] leading-[0.9] mb-6 pr-3 pb-1"
              style={{
                background: 'linear-gradient(135deg, #f4f4f0 0%, #c7d2fe 45%, #818cf8 78%, #f4f4f0 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              {headline}
            </h2>
            <p className="text-[clamp(1rem,1.4vw,1.2rem)] leading-relaxed text-[#c7d2fe]/90 max-w-[46ch]">
              {deck}
            </p>
            <div
              className="mt-8 h-[1px] w-40 bg-[#6366f1] shadow-[0_0_20px_rgba(99,102,241,0.75)]"
              aria-hidden="true"
            />
          </div>

          {/* Column 2: Glow card stack */}
          <div className="pointer-events-auto lg:col-span-5 min-w-0 flex flex-col gap-6">
            <div className="rounded-[4px] border border-[#6366f1]/40 bg-[#0b0d17]/82 p-7 sm:p-8 shadow-[0_24px_60px_-12px_rgba(99,102,241,0.28)] backdrop-blur-md">
              <h3 className="text-[clamp(1.15rem,2vw,1.4rem)] font-bold tracking-tight text-[#f4f4f0] mb-3">
                Primary Node
              </h3>
              <p className="text-[#c7d2fe]/85 leading-relaxed text-sm mb-5">
                Monochromatic indigo constellation field with orbital rings and
                iridescent gradient typography.
              </p>
              <button
                type="button"
                onClick={() => setMode((m) => (m === 'constellation' ? 'orbit' : 'constellation'))}
                className="inline-flex items-center gap-2 rounded bg-[#6366f1] px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#ffffff] transition-colors hover:bg-[#4f46e5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a5b4fc] focus-visible:ring-offset-2 focus-visible:ring-offset-[#06070a]"
              >
                {mode === 'constellation' ? 'Engage Orbit Mode' : 'Constellation Mode'}
              </button>
            </div>

            <div className="rounded-[4px] border border-[#6366f1]/25 bg-[#0b0d17]/72 p-7 sm:p-8 shadow-[0_20px_50px_-10px_rgba(99,102,241,0.18)] backdrop-blur-md">
              <h3 className="text-[clamp(1.05rem,1.8vw,1.25rem)] font-bold tracking-tight text-[#f4f4f0] mb-2">
                Secondary Node
              </h3>
              <p className="text-[#c7d2fe]/82 leading-relaxed text-sm">
                Canvas 2D monochromatic particle system — active mode:{' '}
                <span className="text-[#a5b4fc] font-mono uppercase">{mode}</span>.
              </p>
            </div>
          </div>
        </div>

        {/* Bottom divider */}
        <div className="pointer-events-auto mt-14 border-t border-[#6366f1]/25 pt-8 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="text-sm text-[#c7d2fe]/75 leading-relaxed max-w-[45ch]">
            © 2026 Monochromatic Studio. Indigo glow systems.
          </div>
          <nav className="flex gap-8 text-sm text-[#c7d2fe]/85 font-medium" aria-label="Footer links">
            {['Studio', 'Archive', 'Contact'].map((label) => (
              <a
                key={label}
                href={`#${label.toLowerCase()}`}
                onClick={(e) => e.preventDefault()}
                className="hover:text-[#ffffff] transition-colors focus-visible:outline-none focus-visible:underline focus-visible:underline-offset-4"
              >
                {label}
              </a>
            ))}
          </nav>
        </div>
      </div>

      {reduced && (
        <div className="absolute bottom-4 right-4 z-20 text-xs text-[#c7d2fe]/80 bg-[#06070a]/85 px-3 py-1.5 rounded border border-[#6366f1]/30">
          Reduced motion active
        </div>
      )}
    </footer>
  );
}

export default COMP177MonochromaticFooter;
