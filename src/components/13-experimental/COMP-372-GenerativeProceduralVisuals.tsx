import React, { useState, useCallback, useEffect, useRef } from 'react';

/**
 * COMP-195 — Generative and Procedural Visuals
 * Category: 13-experimental · Visual style: Generative and procedural visuals
 *
 * A canvas-driven generative component that procedurally draws a particle
 * field with noise-based motion, color cycling, and interactive repulsion
 * on pointer move. Built as a hero background or standalone visual piece.
 *
 * States: idle / loading / empty / error
 * Keyboard: Space to pause/resume, R to reseed, S to switch color scheme.
 * Reduced motion: freezes particle animation, keeps static field.
 */
type Scheme = 'solar' | 'abyssal' | 'prism';

export function GenerativeProceduralVisuals() {
  const [state, setState] = useState<'idle' | 'loading' | 'empty' | 'error'>('idle');
  const [paused, setPaused] = useState<boolean>(false);
  const [colorScheme, setColorScheme] = useState<Scheme>('solar');
  const [seedVersion, setSeedVersion] = useState<number>(0);
  const [isReducedMotion, setIsReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const schemeRef = useRef(colorScheme);
  schemeRef.current = colorScheme;
  const reducedRef = useRef(isReducedMotion);
  reducedRef.current = isReducedMotion;
  const mouseRef = useRef({ x: -1000, y: -1000 });

  const particleCount = 135;

  const cycleScheme = useCallback(() => {
    setColorScheme((c) => (c === 'solar' ? 'abyssal' : c === 'abyssal' ? 'prism' : 'solar'));
  }, []);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent | React.KeyboardEvent) => {
      if (state !== 'idle') return;
      if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key.toLowerCase() === 'r') {
        setSeedVersion((v) => v + 1);
      } else if (e.key.toLowerCase() === 's') {
        cycleScheme();
      }
    },
    [state, cycleScheme]
  );

  useEffect(() => {
    const onWinKey = (e: KeyboardEvent) => handleKeyDown(e);
    window.addEventListener('keydown', onWinKey);
    return () => window.removeEventListener('keydown', onWinKey);
  }, [handleKeyDown]);

  const handleRetry = useCallback(() => {
    setState('loading');
    setTimeout(() => {
      setState('idle');
    }, 600);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setIsReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || state !== 'idle') return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 1;
    let h = 1;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, canvas.parentElement?.clientWidth || canvas.clientWidth || 1200);
      h = Math.max(1, canvas.parentElement?.clientHeight || canvas.clientHeight || 700);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const particles = Array.from({ length: particleCount }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.75,
      vy: (Math.random() - 0.5) * 0.75,
      size: Math.random() * 2.2 + 1.0,
      baseHue: Math.random() * 55,
    }));

    const noise = (x: number, y: number) => Math.sin(x * 0.0045) * Math.cos(y * 0.0045);

    let t = 0;
    let disposed = false;
    let raf = 0;

    const draw = () => {
      if (disposed) return;
      if (!pausedRef.current && !reducedRef.current) {
        t += 0.015;
      }

      ctx.clearRect(0, 0, w, h);

      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;
      const scheme = schemeRef.current;

      for (const p of particles) {
        if (!pausedRef.current && !reducedRef.current) {
          const nx = noise(p.x + t * 24, p.y + t * 24);
          p.x += p.vx + nx * 0.65;
          p.y += p.vy + nx * 0.65;
          if (p.x < 0) p.x = w;
          if (p.x > w) p.x = 0;
          if (p.y < 0) p.y = h;
          if (p.y > h) p.y = 0;
        }

        const dx = p.x - mx;
        const dy = p.y - my;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const force = Math.max(0, 140 - dist) / 140;
        if (force > 0 && !pausedRef.current && !reducedRef.current) {
          p.x += (dx / Math.max(dist, 1)) * force * 2.1;
          p.y += (dy / Math.max(dist, 1)) * force * 2.1;
        }

        let hue: number;
        if (scheme === 'solar') hue = 14 + (p.baseHue + t * 18) % 40;
        else if (scheme === 'abyssal') hue = 188 + (p.baseHue + t * 20) % 62;
        else hue = (150 + p.baseHue * 3 + t * 25) % 360;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size + force * 1.6, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${hue}, 90%, 66%, ${0.48 + force * 0.5})`;
        ctx.fill();
      }

      const linkHue = scheme === 'solar' ? 28 : scheme === 'abyssal' ? 205 : 285;
      ctx.lineWidth = 0.8;
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const a = particles[i];
          const b = particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 130) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `hsla(${linkHue}, 85%, 64%, ${0.22 * (1 - dist / 130)})`;
            ctx.stroke();
          }
        }
      }

      if (!reducedRef.current) {
        raf = requestAnimationFrame(draw);
      }
    };
    raf = requestAnimationFrame(draw);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [state, seedVersion]);

  if (state === 'loading') {
    return (
      <section
        role="region"
        aria-label="Generative procedural visuals loading"
        className="relative w-full min-h-[700px] bg-[#050814] text-[#f8fafc] flex flex-col items-center justify-center overflow-hidden"
      >
        <div className="relative z-10 flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-2 border-[#38bdf8]/30 border-t-[#38bdf8] rounded-full animate-spin" />
          <p className="text-xs tracking-[0.4em] uppercase text-[#94a3b8]">Seeding particle field</p>
        </div>
      </section>
    );
  }

  if (state === 'empty') {
    return (
      <section
        role="region"
        aria-label="Generative procedural visuals empty"
        className="relative w-full min-h-[700px] bg-[#050814] text-[#f8fafc] flex flex-col items-center justify-center px-6"
      >
        <div className="text-center">
          <h2 className="text-3xl font-mono font-bold tracking-tighter text-[#f8fafc] mb-3">Field Empty</h2>
          <p className="text-[#94a3b8] text-xs tracking-widest uppercase mb-8">No procedural particles to render.</p>
          <button
            type="button"
            onClick={handleRetry}
            className="px-8 py-3 border border-[#ff6b4a]/50 bg-transparent text-[#ff6b4a] text-xs tracking-widest uppercase hover:bg-[#ff6b4a] hover:text-[#050814] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff6b4a]"
            aria-label="Seed procedural particle field"
          >
            Seed field
          </button>
        </div>
      </section>
    );
  }

  if (state === 'error') {
    return (
      <section
        role="region"
        aria-label="Generative procedural visuals error"
        className="relative w-full min-h-[700px] bg-[#050814] text-[#f8fafc] flex flex-col items-center justify-center px-6"
      >
        <div className="text-center">
          <h2 className="text-3xl font-mono font-bold tracking-tighter text-[#f8fafc] mb-3">Render Failed</h2>
          <p className="text-[#94a3b8] text-xs tracking-widest uppercase mb-8">Canvas context unavailable.</p>
          <button
            type="button"
            onClick={handleRetry}
            className="px-8 py-3 border border-[#ff4d6d]/50 bg-transparent text-[#ff4d6d] text-xs tracking-widest uppercase hover:bg-[#ff4d6d] hover:text-[#050814] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff4d6d]"
            aria-label="Retry rendering generative visuals"
          >
            Retry render
          </button>
        </div>
      </section>
    );
  }

  const schemeColors: Record<Scheme, string> = {
    solar: '#ff6b4a',
    abyssal: '#38bdf8',
    prism: '#34d399',
  };
  const accent = schemeColors[colorScheme];

  return (
    <section
      role="region"
      aria-label="Generative procedural visuals canvas"
      tabIndex={0}
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        mouseRef.current = {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
        };
      }}
      className="relative w-full min-h-[700px] h-[78vh] bg-[#050814] text-[#f8fafc] overflow-hidden flex flex-col justify-between p-6 md:p-10 focus:outline-none"
    >
      {/* Full-stage Canvas 2D generative particle field */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block z-0 pointer-events-none"
        aria-label="Procedural particle field"
        role="img"
      />

      {/* Ambient radial depth glow */}
      <div className="absolute inset-0 pointer-events-none z-0 opacity-35" aria-hidden="true">
        <div
          className="absolute top-1/4 left-1/4 w-72 h-72 rounded-full blur-[110px]"
          style={{ backgroundColor: `${accent}33` }}
        />
        <div className="absolute bottom-1/4 right-1/4 w-72 h-72 rounded-full bg-[#6366f1]/25 blur-[110px]" />
      </div>

      {/* Top editorial telemetry */}
      <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="text-[10px] font-mono tracking-[0.35em] uppercase" style={{ color: accent }}>
            PROCEDURAL FIELD · COMP-195
          </span>
          <h2 className="text-2xl md:text-4xl font-black tracking-tight text-white mt-1">
            Harmonic Lattice
          </h2>
        </div>
        <div className="px-3.5 py-1.5 rounded-full border border-white/15 bg-[#090e24]/80 backdrop-blur-md text-[11px] font-mono uppercase tracking-widest text-slate-200">
          {particleCount} NODES · {paused ? 'PAUSED' : 'LIVE FLOW'}
        </div>
      </div>

      {/* Bottom controls HUD */}
      <div className="relative z-10 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 bg-[#080d20]/80 backdrop-blur-md border border-white/15 rounded-xl px-4 py-3">
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="w-9 h-9 rounded-full border border-white/25 flex items-center justify-center text-white hover:border-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8]"
            aria-label={paused ? 'Resume particle animation' : 'Pause particle animation'}
            title={paused ? 'Resume (Space)' : 'Pause (Space)'}
          >
            {paused ? '▶' : '❚❚'}
          </button>

          <button
            type="button"
            onClick={cycleScheme}
            className="px-3.5 py-1.5 border rounded-lg text-[11px] font-mono tracking-widest uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8]"
            style={{
              color: accent,
              borderColor: `${accent}66`,
              backgroundColor: `${accent}15`,
            }}
            aria-label={`Switch color scheme from ${colorScheme}`}
          >
            SCHEME: {colorScheme.toUpperCase()}
          </button>

          <button
            type="button"
            onClick={() => setSeedVersion((v) => v + 1)}
            className="px-3.5 py-1.5 border border-white/20 rounded-lg text-[11px] font-mono tracking-widest uppercase text-slate-200 hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8]"
          >
            RESEED
          </button>
        </div>

        <div className="text-[11px] font-mono tracking-widest uppercase text-slate-300 bg-[#080d20]/70 px-3 py-1.5 rounded-lg border border-white/10">
          SPACE · PAUSE · R · RESEED · S · SCHEME
        </div>
      </div>
    </section>
  );
}

GenerativeProceduralVisuals.displayName = 'GenerativeProceduralVisuals';
