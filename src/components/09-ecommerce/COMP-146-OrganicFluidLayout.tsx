import * as React from 'react';
import type { JSX } from 'react';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/* ------------------------------------------------------------------ */
/*  COMP-146 · Organic Fluid Layout                                   */
/*  Category: 09-ecommerce                                            */
/*  Palette: Botanical Deep Green (#0B1712 / #8FD694)                */
/*  Tech: Canvas 2D verlet fluid mesh, flowing organic motion,       */
/*         spring choreography, verlet integration                    */
/* ------------------------------------------------------------------ */

interface COMP146Props {
  className?: string;
  productName?: string;
  accentColor?: string;
  flowSpeed?: number;
  disabled?: boolean;
}

const DEEP_GREEN = '#0B1712';
const LEAF_GREEN = '#8FD694';
const MOSS = '#1B2E23';

// <----INSERT YOUR FORM INPUTS----->
const NOTES = [
  { id: 'neroli', label: '01 · Neroli Stem', origin: 'Calabria · Cold Press', rgb: '143, 214, 148', core: '#d4f5d6' },
  { id: 'vetiver', label: '02 · Vetiver Root', origin: 'Java · Steam Distilled', rgb: '94, 234, 180', core: '#ccfbf1' },
  { id: 'hinoki', label: '03 · Hinoki Bark', origin: 'Kiso · Reserve Oil', rgb: '167, 243, 130', core: '#ecfccb' },
];

function createGlowSprite(rgb: string): HTMLCanvasElement {
  const sprite = document.createElement('canvas');
  sprite.width = 64;
  sprite.height = 64;
  // <----INSERT YOUR SHADER / VISUAL EFFECT----->
  const sctx = sprite.getContext('2d');
  if (sctx) {
    const grad = sctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, `rgba(${rgb}, 0.85)`);
    grad.addColorStop(0.45, `rgba(${rgb}, 0.28)`);
    grad.addColorStop(1, `rgba(${rgb}, 0)`);
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 64, 64);
  }
  return sprite;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
}

// <----INSERT YOUR FORM INPUTS----->
function COMP146Inner({
  className = '',
  productName = 'Verdant Serum',
  accentColor = LEAF_GREEN,
  flowSpeed = 1,
  disabled = false,
}: COMP146Props): JSX.Element {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollWrapRef = React.useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const containerRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const [flow, setFlow] = React.useState<number>(flowSpeed);
  const [activeNote, setActiveNote] = React.useState<number>(0);

  React.useEffect(() => {
    if (!isScrollMode) return;
    setActiveNote(Math.min(NOTES.length - 1, Math.floor(scrollProgress * NOTES.length)));
  }, [isScrollMode, scrollProgress]);
  const flowRef = React.useRef<number>(flow);
  const noteRef = React.useRef<number>(activeNote);

  React.useEffect(() => {
    flowRef.current = flow;
  }, [flow]);
  React.useEffect(() => {
    noteRef.current = activeNote;
  }, [activeNote]);

  const [reducedMotion, setReducedMotion] = React.useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  React.useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  React.useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas || disabled) return undefined;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let disposed = false;
    let rafId = 0;
    let width = 0;
    let height = 0;
    let time = 0;
    const particles: Particle[] = [];
    const count = 48;
    // Pre-bake one radial glow sprite per botanical extract to avoid per-frame gradient allocations
    const glowSprites = NOTES.map((n) => createGlowSprite(n.rgb));

    function initParticles() {
      particles.length = 0;
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * Math.max(width, 320),
          y: Math.random() * Math.max(height, 320),
          vx: (Math.random() - 0.5) * 0.6,
          vy: (Math.random() - 0.5) * 0.6,
          radius: 3 + Math.random() * 7,
          angle: Math.random() * Math.PI * 2,
        });
      }
    }

    function resize() {
      if (disposed || !container || !canvas) return;
      const r = container.getBoundingClientRect();
      width = Math.max(1, r.width);
      height = Math.max(1, r.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (particles.length === 0) initParticles();
    }
    resize();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(container);
    window.addEventListener('resize', resize);

    const host = container.parentElement ?? container;
    const onPointerMove = (e: PointerEvent) => {
      const r = container.getBoundingClientRect();
      const mx = e.clientX - r.left;
      const my = e.clientY - r.top;
      for (const p of particles) {
        const dx = mx - p.x;
        const dy = my - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.001 && dist < 210) {
          const influence = 1 - dist / 210;
          p.vx += (dx / dist) * influence * 0.45;
          p.vy += (dy / dist) * influence * 0.45;
        }
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      const r = container.getBoundingClientRect();
      const mx = e.clientX - r.left;
      const my = e.clientY - r.top;
      for (const p of particles) {
        const dx = p.x - mx;
        const dy = p.y - my;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.001 && dist < 260) {
          const impulse = (1 - dist / 260) * 6;
          p.vx += (dx / dist) * impulse;
          p.vy += (dy / dist) * impulse;
        }
      }
    };
    host.addEventListener('pointermove', onPointerMove as EventListener);
    host.addEventListener('pointerdown', onPointerDown as EventListener);

    function verletUpdate() {
      const spd = flowRef.current;
      const friction = 0.965;
      for (const p of particles) {
        p.vx *= friction;
        p.vy *= friction;
        p.angle += 0.018 * spd;
        const wave = Math.sin(time * 0.025 + p.x * 0.006) * Math.cos(time * 0.02 + p.y * 0.006);
        p.vx += Math.cos(p.angle + wave) * 0.045 * spd;
        p.vy += Math.sin(p.angle + wave) * 0.045 * spd;
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 12) {
          p.x = 12;
          p.vx = Math.abs(p.vx) * 0.8;
        } else if (p.x > width - 12) {
          p.x = width - 12;
          p.vx = -Math.abs(p.vx) * 0.8;
        }
        if (p.y < 12) {
          p.y = 12;
          p.vy = Math.abs(p.vy) * 0.8;
        } else if (p.y > height - 12) {
          p.y = height - 12;
          p.vy = -Math.abs(p.vy) * 0.8;
        }
      }

      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const a = particles[i];
          const b = particles[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          const minDist = (a.radius + b.radius) * 2.2;
          if (dist < minDist && dist > 0.001) {
            const force = (minDist - dist) * 0.08;
            const fx = (dx / dist) * force;
            const fy = (dy / dist) * force;
            a.x -= fx;
            a.y -= fy;
            b.x += fx;
            b.y += fy;
          }
        }
      }
    }

    function draw() {
      ctx!.clearRect(0, 0, width, height);
      const activeIdx = noteRef.current;
      const noteSpec = NOTES[activeIdx] ?? NOTES[0];
      const sprite = glowSprites[activeIdx] ?? glowSprites[0];

      // Draw organic curved botanical mesh filaments
      ctx!.lineWidth = 1.1;
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const a = particles[i];
          const b = particles[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 145) {
            const alpha = Math.max(0, 1 - dist / 145) * 0.4;
            ctx!.strokeStyle = `rgba(${noteSpec.rgb}, ${alpha})`;
            ctx!.beginPath();
            const mx = (a.x + b.x) * 0.5 + Math.sin(time * 0.14 + i) * 8;
            const my = (a.y + b.y) * 0.5 + Math.cos(time * 0.14 + j) * 8;
            ctx!.moveTo(a.x, a.y);
            ctx!.quadraticCurveTo(mx, my, b.x, b.y);
            ctx!.stroke();
          }
        }
      }

      // Draw luminous droplets using cached radial sprite
      for (const p of particles) {
        const glowRadius = p.radius * 3.2;
        ctx!.drawImage(sprite, p.x - glowRadius, p.y - glowRadius, glowRadius * 2, glowRadius * 2);

        ctx!.fillStyle = noteSpec.core;
        ctx!.beginPath();
        ctx!.arc(p.x, p.y, Math.max(1.5, p.radius * 0.35), 0, Math.PI * 2);
        ctx!.fill();
      }
    }

    function loop() {
      if (disposed) return;
      time += 0.6 * flowRef.current;
      if (!reducedMotion) {
        verletUpdate();
      }
      draw();
      if (!reducedMotion) {
        rafId = requestAnimationFrame(loop);
      }
    }
    loop();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      host.removeEventListener('pointermove', onPointerMove as EventListener);
      host.removeEventListener('pointerdown', onPointerDown as EventListener);
      window.removeEventListener('resize', resize);
    };
  }, [disabled, reducedMotion]);

  const currentNote = NOTES[activeNote] ?? NOTES[0];

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative w-full min-h-[250vh] overflow-x-clip rounded-[2rem]' : 'relative w-full'}
      style={{ backgroundColor: DEEP_GREEN }}
    >
    <section
      className={`${
        isScrollMode
          ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[600px] w-full text-white overflow-hidden rounded-[2rem] border border-white/10 shadow-2xl'
          : 'relative w-full h-[75vh] min-h-[600px] text-white overflow-hidden rounded-[2rem] border border-white/10 shadow-2xl'
      } ${className}`}
      style={{ backgroundColor: DEEP_GREEN }}
      role="region"
      aria-label="Organic fluid product configurator"
      aria-roledescription="organic fluid layout"
    >
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div
          className="absolute top-0 left-1/4 w-[480px] h-[480px] rounded-full blur-[160px] opacity-20"
          style={{ backgroundColor: accentColor }}
        />
        <div
          className="absolute bottom-0 right-1/5 w-[400px] h-[400px] rounded-full blur-[140px] opacity-35"
          style={{ backgroundColor: MOSS }}
        />
      </div>

      <div ref={containerRef} className="absolute inset-0 z-0" aria-hidden="true">
        <canvas ref={canvasRef} className="w-full h-full block" />
      </div>

      <div className="relative z-10 h-full flex flex-col justify-between p-6 sm:p-10 pointer-events-none">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
          <div className="flex flex-col gap-2 max-w-lg rounded-2xl border border-emerald-300/15 bg-[#0B1712]/72 px-5 py-4 backdrop-blur-sm">
            <span className="text-xs font-mono tracking-widest uppercase" style={{ color: LEAF_GREEN }}>
              {isScrollMode
                ? `SCROLL · ${String(Math.round(scrollProgress * 100)).padStart(2, '0')}% · ${currentNote.label}`
                : '09 · E-Commerce · Organic'}
            </span>
            <h2 className={`text-4xl sm:text-6xl font-black tracking-tighter leading-none text-white ${reducedMotion ? 'not-italic' : 'italic'}`}>
              {productName}
            </h2>
            <p className="text-emerald-100/85 text-sm sm:text-base leading-relaxed mt-1">
              Verlet fluid mesh · flowing botanical motion · click anywhere to ripple
            </p>
          </div>

          {/* Botanical extract selector */}
          <div
            className="pointer-events-auto flex flex-col gap-2 rounded-2xl border border-emerald-300/20 bg-[#0B1712]/80 p-4 backdrop-blur-md max-w-xs"
            role="group"
            aria-label="Botanical extract notes"
          >
            <span className="text-[10px] font-mono uppercase tracking-[0.22em]" style={{ color: LEAF_GREEN }}>
              Active Formulation
            </span>
            {NOTES.map((note, idx) => {
              const selected = activeNote === idx;
              return (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => setActiveNote(idx)}
                  aria-pressed={selected}
                  className={`text-left px-3 py-2 rounded-xl border transition-all cursor-pointer ${
                    selected
                      ? 'border-[#8FD694] bg-[#8FD694]/15 text-white'
                      : 'border-white/10 bg-white/5 text-emerald-100/75 hover:border-white/25'
                  }`}
                >
                  <div className="text-xs font-bold">{note.label}</div>
                  <div className="text-[11px] font-mono text-emerald-200/70">{note.origin}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-3 pointer-events-auto max-w-md bg-[#0B1712]/80 border border-emerald-300/20 rounded-2xl p-4 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <label htmlFor="comp146-flow" className="text-xs font-mono uppercase tracking-wider min-w-[44px]" style={{ color: LEAF_GREEN }}>
              Flow
            </label>
            <input
              id="comp146-flow"
              type="range"
              min="0.2"
              max="3"
              step="0.1"
              value={flow}
              onChange={(e) => setFlow(parseFloat(e.target.value))}
              className="w-36 cursor-pointer"
              style={{ accentColor: LEAF_GREEN }}
              aria-label="Flow speed"
            />
            <span className="text-xs font-mono text-emerald-100">{flow.toFixed(1)}×</span>
          </div>
          <p className="text-[10px] font-mono text-emerald-200/80 tracking-widest uppercase m-0">
            {currentNote.label} · verlet fluid mesh
          </p>
        </div>
      </div>
    </section>
    </div>
  );
}

export function COMP146OrganicFluidLayout(props: COMP146Props): JSX.Element {
  return <COMP146Inner {...props} />;
}

export default COMP146Inner;
