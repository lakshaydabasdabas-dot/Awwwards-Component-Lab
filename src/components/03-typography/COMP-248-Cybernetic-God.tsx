import React, { useCallback, useEffect, useRef, useState } from 'react';

/* -------------------------------------------------------------
   COMP-248 — CyberneticTypography
   Bio-phosphor cybernetic terminal + SVG turbulence filter +
   magnetic cursor + full-stage Canvas 2D vector particle mesh +
   scanline telemetry. Zero props required; mounts standalone.
   ------------------------------------------------------------- */

type CyberneticTypographyProps = {
  headline?: string;
  subline?: string;
  onSystemReady?: () => void;
  className?: string;
};

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export default function COMP049CyberneticTypographyGod({
  headline = 'NEURAL // LINK',
  subline = 'TERMINAL SESSION ACTIVE',
  onSystemReady,
  className = '',
}: CyberneticTypographyProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLElement | null>(null);
  const targetRef = useRef({ x: -9999, y: -9999 });

  const [phase, setPhase] = useState<'idle' | 'loading' | 'error' | 'empty'>('idle');
  const [reducedMotion, setReducedMotion] = useState(false);
  const [channel, setChannel] = useState<'SIGNAL' | 'VECTOR' | 'DECODE'>('SIGNAL');

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    onSystemReady?.();
  }, [onSystemReady]);

  // Full-stage Canvas 2D cybernetic vector & constellation field
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container || phase !== 'idle') return undefined;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let disposed = false;
    let raf = 0;
    let width = Math.max(container.clientWidth, 1);
    let height = Math.max(container.clientHeight, 1);

    // Pre-cache cursor glow sprite once (never createRadialGradient per frame)
    const glowSize = 280;
    const glowSprite = document.createElement('canvas');
    glowSprite.width = glowSize;
    glowSprite.height = glowSize;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const gctx = glowSprite.getContext('2d');
    if (gctx) {
      const grad = gctx.createRadialGradient(140, 140, 0, 140, 140, 140);
      grad.addColorStop(0, 'rgba(0, 255, 163, 0.24)');
      grad.addColorStop(0.5, 'rgba(34, 211, 238, 0.08)');
      grad.addColorStop(1, 'rgba(0, 255, 163, 0)');
      gctx.fillStyle = grad;
      gctx.fillRect(0, 0, glowSize, glowSize);
    }

    const resize = () => {
      width = Math.max(container.clientWidth, 1);
      height = Math.max(container.clientHeight, 1);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(container);
    window.addEventListener('resize', resize);

    const particleCount = 80;
    const particles = Array.from({ length: particleCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 1.1,
      vy: (Math.random() - 0.5) * 1.1,
      size: 1 + Math.random() * 1.8,
    }));

    const animate = () => {
      if (disposed) return;
      ctx.clearRect(0, 0, width, height);

      const mx = targetRef.current.x;
      const my = targetRef.current.y;

      // Subtle cybernetic perspective grid lines
      ctx.strokeStyle = 'rgba(0, 255, 163, 0.06)';
      ctx.lineWidth = 1;
      const step = 64;
      ctx.beginPath();
      for (let gx = step; gx < width; gx += step) {
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, height);
      }
      for (let gy = step; gy < height; gy += step) {
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
      }
      ctx.stroke();

      // Update & draw cybernetic nodes + trails
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!reducedMotion) {
          if (mx > -100) {
            const dx = mx - p.x;
            const dy = my - p.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 180 && dist > 1) {
              const force = (1 - dist / 180) * 0.14;
              p.vx += (dx / dist) * force;
              p.vy += (dy / dist) * force;
            }
          }
          p.vx *= 0.985;
          p.vy *= 0.985;
          if (Math.hypot(p.vx, p.vy) < 0.35) {
            p.vx += (Math.random() - 0.5) * 0.12;
            p.vy += (Math.random() - 0.5) * 0.12;
          }
          p.x += p.vx;
          p.y += p.vy;

          if (p.x < 0) p.x = width;
          if (p.x > width) p.x = 0;
          if (p.y < 0) p.y = height;
          if (p.y > height) p.y = 0;
        }

        ctx.fillStyle = i % 3 === 0 ? 'rgba(34, 211, 238, 0.8)' : 'rgba(0, 255, 163, 0.85)';
        ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
      }

      // Draw proximity links
      ctx.strokeStyle = 'rgba(0, 255, 163, 0.18)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const d = Math.hypot(particles[i].x - particles[j].x, particles[i].y - particles[j].y);
          if (d < 95) {
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
          }
        }
      }
      ctx.stroke();

      // Blit cached cursor glow sprite
      if (mx > -100) {
        ctx.drawImage(glowSprite, mx - 140, my - 140);
      }

      if (!reducedMotion && !disposed) {
        raf = requestAnimationFrame(animate);
      }
    };

    animate();

    return () => {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, [phase, reducedMotion]);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    targetRef.current.x = e.clientX - rect.left;
    targetRef.current.y = e.clientY - rect.top;
  }, []);

  const handlePointerLeave = useCallback(() => {
    targetRef.current.x = -9999;
    targetRef.current.y = -9999;
  }, []);

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === '1') setPhase('idle');
    if (e.key === '2') setPhase('loading');
    if (e.key === '3') setPhase('empty');
    if (e.key === '4') setPhase('error');
  }, []);

  if (phase === 'error') {
    return (
      <section
        ref={containerRef}
        onKeyDown={handleKeyDown}
        className={`relative w-full min-h-[640px] flex items-center justify-center p-6 bg-[#030a07] text-[#ff6b6b] border border-red-500/30 ${className}`}
        role="region"
        aria-label="Cybernetic typography system error"
        tabIndex={0}
      >
        <div className="text-center font-mono text-sm">
          <p>SYSTEM ERROR — TERMINAL UNREACHABLE</p>
          <button
            type="button"
            onClick={() => setPhase('idle')}
            className="mt-4 inline-block px-5 py-2.5 bg-[#00ffa3] text-[#030a07] font-bold rounded hover:scale-105 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00ffa3]"
          >
            REBOOT LINK
          </button>
        </div>
      </section>
    );
  }

  if (phase === 'empty') {
    return (
      <section
        ref={containerRef}
        onKeyDown={handleKeyDown}
        className={`relative w-full min-h-[640px] flex flex-col items-center justify-center p-6 bg-[#030a07] text-[#80bda5] border border-[#00ffa3]/15 ${className}`}
        role="region"
        aria-label="Cybernetic typography empty state"
        tabIndex={0}
      >
        <div className="text-center font-mono text-sm">NO SIGNAL — AWAITING INPUT</div>
        <button
          type="button"
          onClick={() => setPhase('idle')}
          className="mt-4 px-4 py-2 border border-[#00ffa3]/40 text-[#00ffa3] font-mono text-xs uppercase tracking-widest hover:bg-[#00ffa3]/10"
        >
          Restore Carrier
        </button>
      </section>
    );
  }

  return (
    <section
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onKeyDown={handleKeyDown}
      className={`relative w-full min-h-[680px] bg-[#030a07] text-[#b8ffe1] overflow-hidden flex flex-col justify-between border border-[#00ffa3]/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00ffa3] ${className}`}
      role="region"
      aria-label="Cybernetic terminal typography — interactive phosphor glitch system"
      tabIndex={0}
    >
      {/* Hidden SVG filter definitions */}
      <svg aria-hidden="true" className="absolute w-0 h-0 pointer-events-none overflow-hidden">
        <defs>
          <filter id="cyber-turbulence" x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence type="turbulence" baseFrequency="0.015" numOctaves="2" result="noise" seed={42} />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="4" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>

      {/* Live Canvas 2D cybernetic particle mesh (z-0, directly addressable) */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 block" aria-hidden="true" />

      {/* CRT scanline & sweep bar */}
      <div
        className="absolute inset-0 w-full h-full pointer-events-none z-[1] opacity-40"
        style={{
          backgroundImage:
            'linear-gradient(rgba(3, 10, 7, 0.45) 50%, transparent 50%), linear-gradient(90deg, rgba(0, 255, 163, 0.03) 1px, transparent 1px)',
          backgroundSize: '100% 4px, 4px 100%',
        }}
      />

      {/* Top terminal bar */}
      <header className="relative z-10 pointer-events-none flex items-center justify-between px-6 md:px-12 pt-7 pb-4 border-b border-[#00ffa3]/15 font-mono text-xs tracking-widest uppercase">
        <div className="flex items-center gap-2.5 text-[#00ffa3]">
          <span className="w-2 h-2 bg-[#00ffa3] rounded-full shadow-[0_0_10px_#00ffa3]" aria-hidden="true" />
          <span>SYS://01</span>
          <span className="text-[#80bda5]/50">&middot;</span>
          <span className="text-[#b8ffe1]">TERMINAL TYPE</span>
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          {(['SIGNAL', 'VECTOR', 'DECODE'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setChannel(mode)}
              className={`px-2.5 py-1 rounded text-[10px] font-mono tracking-widest border transition-colors cursor-pointer ${
                channel === mode
                  ? 'bg-[#00ffa3] text-[#030a07] border-[#00ffa3] font-bold'
                  : 'border-[#00ffa3]/25 text-[#80bda5] hover:text-[#b8ffe1]'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </header>

      {/* Main terminal composition */}
      <div className="relative z-10 pointer-events-none flex-1 flex flex-col justify-center px-6 md:px-14 py-12 font-mono">
        <div className="inline-flex items-center gap-2 text-[11px] tracking-[0.28em] uppercase text-[#22d3ee] mb-4">
          <span>MODE // {channel}</span>
          <span>&middot;</span>
          <span>v2.4.0</span>
        </div>

        <h1
          className="text-[clamp(2.75rem,8vw,6.25rem)] font-black tracking-tighter leading-none text-[#00ffa3] drop-shadow-[0_0_20px_rgba(0,255,163,0.45)]"
          style={{
            filter: !reducedMotion && channel === 'DECODE' ? 'url(#cyber-turbulence)' : 'none',
          }}
        >
          {headline}
        </h1>

        <p className="mt-5 text-base md:text-xl text-[#b8ffe1]/85 tracking-[0.22em] leading-relaxed max-w-xl">
          {subline}
        </p>

        {/* Telemetry divider + active cursor pulse */}
        <div className="mt-10 max-w-xl flex items-center gap-4">
          <div className="h-px flex-1 bg-[#00ffa3]/35 relative">
            <div
              className={`absolute left-0 -top-[3px] w-12 h-[7px] bg-[#00ffa3] ${
                reducedMotion ? '' : 'animate-pulse'
              }`}
            />
          </div>
          <span className="text-xs text-[#22d3ee] tracking-widest">CURSOR_ACTIVE</span>
        </div>

        {phase === 'loading' && (
          <div className="mt-6 inline-block px-4 py-2 border border-[#00ffa3]/40 bg-[#030a07]/85 text-xs tracking-widest text-[#00ffa3] uppercase max-w-max">
            RECALIBRATING PHOSPHOR BUS…
          </div>
        )}
      </div>

      {/* Footer status & state switches */}
      <footer className="relative z-10 pointer-events-none flex flex-wrap items-center justify-between gap-4 px-6 md:px-12 py-4 border-t border-[#00ffa3]/15 font-mono text-[10px] tracking-[0.2em] uppercase text-[#80bda5]">
        <span>MAGNETIC VECTOR MESH &middot; {reducedMotion ? 'STATIC' : 'LIVE'}</span>
        <div className="pointer-events-auto flex items-center gap-2">
          {(['idle', 'loading', 'empty', 'error'] as const).map((st, idx) => (
            <button
              key={st}
              type="button"
              onClick={() => setPhase(st)}
              className={`px-2 py-0.5 border text-[10px] uppercase transition-colors cursor-pointer ${
                phase === st ? 'border-[#00ffa3] text-[#00ffa3]' : 'border-[#00ffa3]/20 hover:text-[#b8ffe1]'
              }`}
            >
              {idx + 1}&middot;{st}
            </button>
          ))}
        </div>
      </footer>
    </section>
  );
}

COMP049CyberneticTypographyGod.displayName = 'COMP049CyberneticTypographyGod';
