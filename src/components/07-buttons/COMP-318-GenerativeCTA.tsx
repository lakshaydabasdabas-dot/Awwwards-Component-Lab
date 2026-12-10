import React, { useCallback, useEffect, useRef, useState } from 'react';

/**
 * COMP-115 — Generative CTA trigger (07-buttons) — GOD-LEVEL
 *
 * A full-stage CTA experience driven by a procedural Canvas 2D flow field
 * with spring-based pointer physics, magnetic repulsion, and burst
 * particle explosions on click. Renders interactive / loading / empty /
 * error states. Keyboard (Enter/Space) activated. Respects
 * prefers-reduced-motion.
 */

export interface GenerativeCTAProps {
  label?: string;
  onClick?: () => void;
  status?: 'idle' | 'loading' | 'empty' | 'error';
  disabled?: boolean;
  className?: string;
}

const PARTICLE_COUNT = 180;

// <----INSERT YOUR FORM INPUTS----->
const FIELD_MODES = [
  { id: 'aurora', name: 'Aurora Drift', hue: 174 },
  { id: 'solar', name: 'Solar Flare', hue: 28 },
  { id: 'ion', name: 'Ion Pulse', hue: 205 },
] as const;

function rand(min: number, max: number) {
  return Math.random() * (max - min) + min;
}

// <----INSERT YOUR BUTTON / CTA DESIGN----->
export function GenerativeCTAButton({
  label = 'Trigger Sequence',
  onClick,
  status = 'idle',
  disabled = false,
  className,
}: GenerativeCTAProps) {
  const stageRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const animRef = useRef<number>(0);

  const pointerRef = useRef({ x: 0, y: 0, active: false });
  const statusRef = useRef(status);
  const hueRef = useRef<number>(FIELD_MODES[0].hue);
  const burstRef = useRef(0);
  const reducedRef = useRef<boolean>(false);

  const [modeIdx, setModeIdx] = useState(0);
  const [burstCount, setBurstCount] = useState(0);

  statusRef.current = status;
  hueRef.current = status === 'error' ? 350 : status === 'loading' ? 195 : FIELD_MODES[modeIdx].hue;

  const particles = useRef<
    {
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
      size: number;
      ox: number;
      oy: number;
    }[]
  >([]);

  const seedParticles = useCallback((w: number, h: number) => {
    particles.current = Array.from({ length: PARTICLE_COUNT }, () => {
      const x = rand(0, w);
      const y = rand(0, h);
      return {
        x,
        y,
        vx: rand(-0.2, 0.2),
        vy: rand(-0.2, 0.2),
        life: rand(0.2, 1),
        size: rand(1.4, 3.6),
        ox: x,
        oy: y,
      };
    });
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedRef.current = mq.matches;
    const h = () => {
      reducedRef.current = mq.matches;
    };
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);

  const burst = useCallback(() => {
    setBurstCount((c) => c + 1);
    if (reducedRef.current) return;
    burstRef.current = 1;
    for (let i = 0; i < particles.current.length; i++) {
      const p = particles.current[i];
      const ang = Math.random() * Math.PI * 2;
      const sp = rand(3, 10);
      p.vx = Math.cos(ang) * sp;
      p.vy = Math.sin(ang) * sp;
      p.life = 1;
    }
  }, []);

  // Single persistent Canvas 2D loop (never re-created on pointer move; zero per-particle radial gradients)
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = c.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let logicalW = 800;
    let logicalH = 680;

    const resize = () => {
      const rect = c.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      logicalW = Math.max(1, rect.width);
      logicalH = Math.max(1, rect.height);
      c.width = Math.floor(logicalW * dpr);
      c.height = Math.floor(logicalH * dpr);
      if (particles.current.length === 0) {
        seedParticles(logicalW, logicalH);
      }
    };
    resize();
    window.addEventListener('resize', resize);

    let t = 0;
    const loop = () => {
      if (disposed) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, logicalW, logicalH);

      if (!reducedRef.current) t += 0.014;
      if (burstRef.current > 0.01) burstRef.current *= 0.93;
      else burstRef.current = 0;

      const baseHue = hueRef.current;
      const px = pointerRef.current.active ? pointerRef.current.x : logicalW * 0.5;
      const py = pointerRef.current.active ? pointerRef.current.y : logicalH * 0.5;
      const pointerActive = pointerRef.current.active ? 1 : 0;

      // Subtle center aura (1 gradient max per frame, only when active or bursting)
      const auraRadius = 170 + burstRef.current * 110;
      const aura = ctx.createRadialGradient(px, py, 0, px, py, auraRadius);
      aura.addColorStop(0, `hsla(${baseHue}, 90%, 60%, ${0.18 + burstRef.current * 0.25})`);
      aura.addColorStop(1, `hsla(${baseHue}, 90%, 60%, 0)`);
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(px, py, auraRadius, 0, Math.PI * 2);
      ctx.fill();

      for (const p of particles.current) {
        if (!reducedRef.current) {
          const angle =
            Math.sin(t + p.x * 0.005 + Math.cos(p.y * 0.005)) +
            Math.cos(t * 0.7 + p.y * 0.004);
          const force = 0.45 + pointerActive * 0.55;
          p.vx += Math.cos(angle) * force * 0.06;
          p.vy += Math.sin(angle) * force * 0.06;

          const dx = p.x - px;
          const dy = p.y - py;
          const dist = Math.hypot(dx, dy);
          if (dist < 140 && dist > 1 && pointerActive) {
            const repel = (140 - dist) / 140;
            p.vx += (dx / dist) * repel * 0.9;
            p.vy += (dy / dist) * repel * 0.9;
          }

          p.vx += (p.ox - p.x) * 0.008;
          p.vy += (p.oy - p.y) * 0.008;
          p.vx *= 0.93;
          p.vy *= 0.93;
          p.x += p.vx;
          p.y += p.vy;

          if (p.x < 0) p.x = logicalW;
          if (p.x > logicalW) p.x = 0;
          if (p.y < 0) p.y = logicalH;
          if (p.y > logicalH) p.y = 0;

          p.life -= 0.004;
          if (p.life <= 0) {
            p.life = 1;
            p.x = rand(0, logicalW);
            p.y = rand(0, logicalH);
            p.ox = p.x;
            p.oy = p.y;
          }
        }

        const distToPointer = Math.hypot(p.x - px, p.y - py);
        const alpha = Math.max(0.18, 0.9 - distToPointer / 280);
        const size = p.size * (0.75 + 0.25 * Math.sin(t * 2 + p.life * 6));

        ctx.fillStyle = `hsla(${baseHue}, 88%, 64%, ${alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reducedRef.current) {
        animRef.current = requestAnimationFrame(loop);
      }
    };
    animRef.current = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', resize);
    };
  }, [seedParticles]);

  const handleStageMove = (e: React.MouseEvent<HTMLElement>) => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    pointerRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    };
  };

  const handleStageLeave = () => {
    pointerRef.current.active = false;
  };

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (disabled) return;
    burst();
    onClick?.();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      burst();
      onClick?.();
    }
  };

  const isLoading = status === 'loading';
  const isEmpty = status === 'empty';
  const isError = status === 'error';
  const activeMode = FIELD_MODES[modeIdx];

  return (
    <section
      ref={stageRef}
      onMouseMove={handleStageMove}
      onMouseLeave={handleStageLeave}
      className={`relative w-full min-h-[680px] flex flex-col justify-between overflow-hidden bg-[#060912] text-[#f4f7fb] p-8 md:p-12 ${className || ''}`}
      role="region"
      aria-label="Generative flow CTA stage"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full z-0 pointer-events-none"
        aria-hidden="true"
      />

      {/* Top field metadata */}
      <div className="relative z-10 flex items-center justify-between text-[11px] font-mono tracking-[0.22em] uppercase text-white/60 pointer-events-none">
        <span>GENERATIVE FLOW FIELD · {PARTICLE_COUNT} NODES</span>
        <span>BURSTS: {burstCount}</span>
      </div>

      {/* Centered primary CTA trigger */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center gap-6 pointer-events-none">
        <button
          ref={btnRef}
          type="button"
          aria-label={label}
          aria-disabled={disabled || undefined}
          data-status={status}
          disabled={disabled}
          onClick={handleClick}
          onKeyDown={handleKeyDown}
          className={`
            pointer-events-auto relative inline-flex items-center justify-center gap-3
            rounded-full border border-white/25 bg-[#0c1324]/85 backdrop-blur-md
            px-9 py-4 text-xs font-semibold tracking-[0.26em] uppercase text-white
            shadow-[0_0_40px_rgba(20,184,166,0.22)] transition-all duration-200
            hover:scale-[1.04] hover:border-teal-300/70 hover:bg-[#111c33]
            active:scale-95 focus-visible:outline-none focus-visible:ring-2
            focus-visible:ring-teal-400 focus-visible:ring-offset-2
            focus-visible:ring-offset-[#060912] disabled:opacity-40 disabled:pointer-events-none
            ${isError ? 'border-rose-400/70 text-rose-200' : ''}
            ${isLoading ? 'opacity-80' : ''}
          `.trim()}
        >
          {isLoading ? (
            <span className="inline-block animate-spin" aria-label="Loading">⟳</span>
          ) : isEmpty ? (
            <span className="text-white/60">—</span>
          ) : isError ? (
            <span className="text-rose-400" aria-label="Error">!</span>
          ) : (
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: `hsl(${activeMode.hue}, 85%, 60%)` }}
              aria-hidden="true"
            />
          )}
          {!isEmpty && <span>{label}</span>}
        </button>

        <p className="text-xs font-mono tracking-widest uppercase text-white/50">
          Move cursor to deflect particles · Click or press Space to burst
        </p>
      </div>

      {/* Bottom mode switcher */}
      <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-5">
        <div className="flex items-center gap-2">
          {FIELD_MODES.map((m, idx) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setModeIdx(idx)}
              className={`px-3 py-1.5 rounded-full text-[10px] font-mono tracking-widest uppercase border transition-colors ${
                modeIdx === idx
                  ? 'border-white/50 bg-white/15 text-white'
                  : 'border-white/15 text-white/55 hover:text-white'
              }`}
            >
              {m.name}
            </button>
          ))}
        </div>
        <span className="text-[10px] font-mono tracking-widest uppercase text-white/45">
          STATUS: {status}
        </span>
      </div>
    </section>
  );
}
