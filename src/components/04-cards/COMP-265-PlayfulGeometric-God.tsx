import React, { useCallback, useEffect, useRef, useState } from 'react';

/* ----------------------------------------------------------------
   COMP-265 — PlayfulGeometric-God
   Bauhaus / Memphis kinetic physics card with elastic Canvas 2D
   shape collisions, genuine SVG gooey metaball cluster, pointer
   attract/repel physics modes, and impulse burst interaction.
   ---------------------------------------------------------------- */

type GeometricCardProps = {
  title?: string;
  subtitle?: string;
  onPress?: () => void;
  className?: string;
};

// <----INSERT YOUR CARD DESIGN----->
export function COMP054PlayfulGeometricCardGod({
  title = 'PLAYFUL // GEOMETRY',
  subtitle = 'INTERACTIVE PHYSICS',
  onPress,
  className = '',
}: GeometricCardProps) {
  const containerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef({ x: -9999, y: -9999, active: false });
  const forceModeRef = useRef<'attract' | 'repel'>('attract');
  const burstRef = useRef(0);

  const [phase, setPhase] = useState<'idle' | 'empty' | 'error'>('idle');
  const [forceMode, setForceMode] = useState<'attract' | 'repel'>('attract');
  const [burstCount, setBurstCount] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    forceModeRef.current = forceMode;
  }, [forceMode]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Canvas 2D elastic geometric physics field
  useEffect(() => {
    if (phase !== 'idle') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    // <----INSERT YOUR CARD DESIGN----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      const w = canvas.clientWidth || 960;
      const h = canvas.clientHeight || 680;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const w0 = canvas.clientWidth || 960;
    const h0 = canvas.clientHeight || 680;
    const colors = ['#ff6b35', '#2ec4b6', '#ff3d7f', '#ffd166', '#a78bfa'];

    const shapes = Array.from({ length: 18 }, (_, i) => ({
      x: ((i * 83 + 40) % Math.max(w0 - 80, 200)) + 40,
      y: ((i * 59 + 40) % Math.max(h0 - 80, 200)) + 40,
      vx: Math.cos(i * 1.1) * 1.4,
      vy: Math.sin(i * 1.3) * 1.4,
      radius: 18 + (i % 5) * 10,
      kind: i % 3, // 0: filled orb, 1: stroked ring, 2: tilted rounded pill
      angle: i * 0.4,
      spin: (i % 2 === 0 ? 1 : -1) * 0.012,
      color: colors[i % colors.length],
    }));

    let disposed = false;
    let rafId = 0;
    let t = 0;

    const animate = () => {
      if (disposed) return;
      t += 0.016;
      const w = canvas.clientWidth || 960;
      const h = canvas.clientHeight || 680;
      ctx.clearRect(0, 0, w, h);

      const hasPointer = pointerRef.current.active;
      const mx = pointerRef.current.x;
      const my = pointerRef.current.y;

      // Apply radial impulse if triggered by Engage Physics
      if (burstRef.current > 0) {
        const cx = w * 0.5;
        const cy = h * 0.5;
        for (const s of shapes) {
          const dx = s.x - cx;
          const dy = s.y - cy;
          const dist = Math.hypot(dx, dy) || 1;
          s.vx += (dx / dist) * 6.5;
          s.vy += (dy / dist) * 6.5;
        }
        burstRef.current = 0;
      }

      for (const s of shapes) {
        if (hasPointer) {
          const dx = mx - s.x;
          const dy = my - s.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist < 240) {
            const strength = ((240 - dist) / 240) * 0.45;
            const sign = forceModeRef.current === 'attract' ? 1 : -1.5;
            s.vx += (dx / dist) * strength * sign;
            s.vy += (dy / dist) * strength * sign;
          }
        }

        s.vx *= 0.985;
        s.vy *= 0.985;
        s.x += s.vx;
        s.y += s.vy;
        s.angle += s.spin;

        if (s.x < s.radius) {
          s.x = s.radius;
          s.vx *= -0.9;
        } else if (s.x > w - s.radius) {
          s.x = w - s.radius;
          s.vx *= -0.9;
        }
        if (s.y < s.radius) {
          s.y = s.radius;
          s.vy *= -0.9;
        } else if (s.y > h - s.radius) {
          s.y = h - s.radius;
          s.vy *= -0.9;
        }
      }

      // Draw spring connections between nearby bodies
      for (let i = 0; i < shapes.length; i++) {
        for (let j = i + 1; j < shapes.length; j++) {
          const a = shapes[i];
          const b = shapes[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist < 170) {
            ctx.strokeStyle = `rgba(255, 209, 102, ${0.24 * (1 - dist / 170)})`;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // Draw shapes
      for (const s of shapes) {
        const pulse = 1 + Math.sin(t * 2.5 + s.x * 0.01) * 0.08;
        const r = s.radius * pulse;
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.angle);

        if (s.kind === 0) {
          ctx.fillStyle = s.color;
          ctx.globalAlpha = 0.42;
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 0.8;
          ctx.strokeStyle = s.color;
          ctx.lineWidth = 2;
          ctx.stroke();
        } else if (s.kind === 1) {
          ctx.strokeStyle = s.color;
          ctx.globalAlpha = 0.72;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = s.color;
          ctx.globalAlpha = 0.48;
          ctx.beginPath();
          ctx.arc(-r * 0.55, 0, r * 0.42, Math.PI * 0.5, Math.PI * 1.5);
          ctx.arc(r * 0.55, 0, r * 0.42, -Math.PI * 0.5, Math.PI * 0.5);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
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
  }, [phase, reducedMotion]);

  const triggerBurst = useCallback(() => {
    burstRef.current = 1;
    setBurstCount((c) => c + 1);
    onPress?.();
  }, [onPress]);

  return (
    <section
      ref={containerRef}
      onPointerMove={(e) => {
        const rect = containerRef.current?.getBoundingClientRect();
        if (!rect) return;
        pointerRef.current = {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
          active: true,
        };
      }}
      onPointerLeave={() => {
        pointerRef.current.active = false;
      }}
      className={`relative w-full min-h-[680px] flex flex-col justify-between bg-[#0e132d] text-[#fffdf9] overflow-hidden p-6 md:p-12 ${className}`}
      role="region"
      aria-label="Playful geometric card with interactive physics"
      tabIndex={0}
    >
      {/* Non-occluded Canvas 2D Physics Layer */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0" aria-hidden="true" />

      {/* Genuine SVG Gooey Metaball Cluster */}
      <svg
        className="pointer-events-none absolute right-6 top-14 w-64 h-64 opacity-70 z-[1]"
        viewBox="0 0 240 240"
        aria-hidden="true"
      >
        <defs>
          <filter id="gooey-playful-265">
            <feGaussianBlur in="SourceGraphic" stdDeviation="12" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8"
              result="gooey"
            />
            <feBlend in="SourceGraphic" in2="gooey" />
          </filter>
        </defs>
        <g filter="url(#gooey-playful-265)">
          <circle cx="95" cy="95" r="38" fill="#ff3d7f" fillOpacity="0.65" />
          <circle cx="142" cy="110" r="32" fill="#ff6b35" fillOpacity="0.65" />
          <circle cx="112" cy="148" r="28" fill="#ffd166" fillOpacity="0.65" />
        </g>
      </svg>

      {/* Top HUD */}
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-4 pointer-events-none">
        <div className="flex items-center gap-2.5 text-xs font-mono tracking-[0.26em] uppercase text-[#2ec4b6]">
          <span className="w-2.5 h-2.5 rounded-full bg-[#ff3d7f] animate-pulse" />
          <span>PHYSICS ENGINE · {forceMode.toUpperCase()} MODE</span>
        </div>

        <div className="flex flex-wrap gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={() => setForceMode((m) => (m === 'attract' ? 'repel' : 'attract'))}
            className="px-3.5 py-1.5 rounded-full text-[10px] font-mono font-bold tracking-[0.2em] uppercase bg-[#1a224d] text-[#ffd166] border border-[#ffd166]/45 hover:border-[#ffd166] cursor-pointer"
          >
            Force: {forceMode}
          </button>
          {(['idle', 'empty', 'error'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPhase(p)}
              aria-pressed={phase === p}
              className={`px-3 py-1.5 rounded-full text-[10px] font-mono font-bold tracking-[0.2em] uppercase border cursor-pointer ${
                phase === p
                  ? 'bg-[#2ec4b6] text-[#0e132d] border-[#2ec4b6]'
                  : 'bg-[#0e132d]/75 text-[#cbd5e1] border-white/20 hover:text-white'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </header>

      {/* Center Stage */}
      <div className="relative z-10 my-auto py-8 max-w-3xl pointer-events-none">
        {phase === 'error' && (
          <div className="pointer-events-auto p-8 rounded-2xl bg-[#0e132d]/90 border-2 border-[#ff3d7f] max-w-md font-mono">
            <p className="text-sm text-[#ff3d7f] font-bold mb-4">PHYSICS ENGINE OFFLINE</p>
            <button
              type="button"
              onClick={() => setPhase('idle')}
              className="px-5 py-2 bg-[#ffd166] text-[#0e132d] text-xs font-bold uppercase rounded-full cursor-pointer"
            >
              Restart Engine
            </button>
          </div>
        )}

        {phase === 'empty' && (
          <div className="pointer-events-auto p-8 rounded-2xl bg-[#0e132d]/90 border border-white/20 max-w-md font-mono">
            <p className="text-sm text-[#cbd5e1] mb-4">NO GEOMETRY — AWAITING INPUT</p>
            <button
              type="button"
              onClick={() => setPhase('idle')}
              className="px-5 py-2 bg-[#2ec4b6] text-[#0e132d] text-xs font-bold uppercase rounded-full cursor-pointer"
            >
              Spawn Geometry
            </button>
          </div>
        )}

        {phase === 'idle' && (
          <div className="p-7 md:p-10 rounded-3xl bg-[#0e132d]/65 border border-white/15 backdrop-blur-md">
            <h2 className="text-4xl md:text-6xl font-black tracking-tighter leading-[0.95] text-[#fffdf9]">
              {title}
            </h2>
            <p className="mt-4 text-base md:text-lg font-mono tracking-[0.24em] text-[#ffd166]">
              {subtitle}
            </p>
            <p className="mt-3 text-sm text-[#cbd5e1] max-w-lg leading-relaxed">
              Move your pointer across the field to steer elastic geometry bodies, toggle
              attraction/repulsion, or fire a kinetic shockwave burst.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4 pointer-events-auto">
              <button
                type="button"
                onClick={triggerBurst}
                className="px-7 py-3.5 rounded-full bg-[#ff6b35] text-[#0e132d] font-mono text-xs font-black tracking-[0.24em] uppercase hover:bg-[#ffd166] transition-colors shadow-[0_8px_28px_rgba(255,107,53,0.4)] cursor-pointer"
              >
                Engage Physics ({burstCount})
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="relative z-10 pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono tracking-[0.22em] uppercase text-[#94a3b8] pointer-events-none">
        <span>GOOEY SVG METABALLS · ELASTIC PARTICLE FIELD</span>
        <span>CLICK ENGAGE TO SHOCKWAVE</span>
      </footer>
    </section>
  );
}

COMP054PlayfulGeometricCardGod.displayName = 'COMP054PlayfulGeometricCardGod';

export default COMP054PlayfulGeometricCardGod;
