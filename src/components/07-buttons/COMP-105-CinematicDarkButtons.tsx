/**
 * COMP-105 — Cinematic Dark Buttons
 * Category: 07-buttons · Visual style: Cinematic dark interfaces (Obsidian Indigo #06070A / Mercury #6366F1)
 *
 * A family of cinematic dark interface buttons with magnetic spring choreography,
 * live Canvas 2D starfield/aurora flux backdrop, valid rgba glow rings, and command log telemetry.
 * Mounts at frame 0. Zero required props. Full keyboard ARIA + prefers-reduced-motion.
 */
import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../../motion/useReducedMotion';

interface COMP105ButtonProps {
  label?: string;
  variant?: 'primary' | 'ghost' | 'emerald';
  selected?: boolean;
  onClick?: () => void;
  className?: string;
}

interface COMP105Props {
  className?: string;
}

const BTN_VARIANTS: Record<
  'primary' | 'ghost' | 'emerald',
  { base: string; glowHex: string; glowRgba: string; text: string; border: string }
> = {
  primary: {
    base: '#0b0e18',
    glowHex: '#6366f1',
    glowRgba: 'rgba(99, 102, 241, 0.42)',
    text: '#f8fafc',
    border: 'rgba(99, 102, 241, 0.72)',
  },
  ghost: {
    base: 'rgba(15, 23, 42, 0.55)',
    glowHex: '#818cf8',
    glowRgba: 'rgba(129, 140, 248, 0.36)',
    text: '#c7d2fe',
    border: 'rgba(129, 140, 248, 0.45)',
  },
  emerald: {
    base: '#061510',
    glowHex: '#10b981',
    glowRgba: 'rgba(16, 185, 129, 0.42)',
    text: '#ecfdf5',
    border: 'rgba(16, 185, 129, 0.72)',
  },
};

// <----INSERT YOUR BUTTON / CTA DESIGN----->
const COMMAND_ITEMS: Array<{ label: string; variant: 'primary' | 'ghost' | 'emerald'; code: string }> = [
  { label: 'Launch sequence', variant: 'primary', code: 'CMD-01 // IGNITION' },
  { label: 'View briefing', variant: 'ghost', code: 'CMD-02 // TELEMETRY' },
  { label: 'Arm core', variant: 'emerald', code: 'CMD-03 // CONTAINMENT' },
  { label: 'Override protocol', variant: 'primary', code: 'CMD-04 // PRIVILEGED' },
  { label: 'System status', variant: 'ghost', code: 'CMD-05 // DIAGNOSTIC' },
  { label: 'Execute', variant: 'emerald', code: 'CMD-06 // COMMIT' },
];

function MagneticButton(props: COMP105ButtonProps) {
  // <----INSERT YOUR BUTTON / CTA DESIGN----->
  const { label = 'Cinematic', variant = 'primary', selected = false, onClick, className = '' } = props;
  const spec = BTN_VARIANTS[variant] ?? BTN_VARIANTS.primary;
  const btnRef = useRef<HTMLButtonElement>(null);
  const targetRef = useRef({ x: 0, y: 0 });
  const hoveredRef = useRef(false);
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = btnRef.current;
    if (!el || reduced) {
      if (el) el.style.transform = '';
      return;
    }
    let disposed = false;
    let ax = 0;
    let ay = 0;
    let rafId = 0;

    const spring = () => {
      if (disposed) return;
      ax += (targetRef.current.x - ax) * 0.18;
      ay += (targetRef.current.y - ay) * 0.18;
      if (Math.abs(ax) > 0.05 || Math.abs(ay) > 0.05 || hoveredRef.current) {
        el.style.transform = `translate3d(${ax.toFixed(2)}px, ${ay.toFixed(2)}px, 0)`;
        rafId = requestAnimationFrame(spring);
      } else {
        el.style.transform = 'translate3d(0px, 0px, 0)';
        rafId = 0;
      }
    };

    const wake = () => {
      if (!rafId && !disposed) rafId = requestAnimationFrame(spring);
    };

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      targetRef.current = {
        x: (e.clientX - r.left - r.width / 2) * 0.28,
        y: (e.clientY - r.top - r.height / 2) * 0.28,
      };
      wake();
    };
    const onEnter = () => {
      hoveredRef.current = true;
      setHovered(true);
      wake();
    };
    const onLeave = () => {
      hoveredRef.current = false;
      setHovered(false);
      setPressed(false);
      targetRef.current = { x: 0, y: 0 };
      wake();
    };

    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerenter', onEnter);
    el.addEventListener('pointerleave', onLeave);
    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerenter', onEnter);
      el.removeEventListener('pointerleave', onLeave);
    };
  }, [reduced]);

  return (
    <button
      ref={btnRef}
      type="button"
      className={[
        'relative inline-flex items-center justify-center gap-2.5 overflow-hidden rounded-xl',
        'border px-7 py-3.5 text-sm font-semibold tracking-wider uppercase',
        'transition-[background-color,box-shadow,border-color] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400',
        pressed ? 'scale-[0.97]' : '',
        className,
      ]
        .join(' ')
        .trim()}
      style={{
        backgroundColor: spec.base,
        color: spec.text,
        borderColor: hovered || selected ? spec.glowHex : spec.border,
        boxShadow:
          hovered || selected
            ? `0 0 0 1px ${spec.glowHex}, 0 0 32px ${spec.glowRgba}`
            : `0 8px 24px rgba(0, 0, 0, 0.45)`,
      }}
      aria-pressed={selected || pressed}
      onMouseDown={() => setPressed(true)}
      onMouseUp={() => setPressed(false)}
      onBlur={() => setPressed(false)}
      onClick={onClick}
    >
      <span
        className="h-2 w-2 rounded-full transition-transform duration-200"
        style={{
          backgroundColor: spec.glowHex,
          boxShadow: `0 0 10px ${spec.glowHex}`,
          transform: hovered || selected ? 'scale(1.3)' : 'scale(1)',
        }}
        aria-hidden="true"
      />
      <span className="relative z-10">{label}</span>
      <span
        className="pointer-events-none absolute inset-0 rounded-xl transition-opacity duration-300"
        style={{
          opacity: (hovered || selected) && !reduced ? 0.55 : 0,
          background: `radial-gradient(circle at 50% 0%, ${spec.glowRgba}, transparent 72%)`,
        }}
        aria-hidden="true"
      />
    </button>
  );
}

export function COMP_105_CinematicDarkButtons(props: COMP105Props = {}) {
  // <----INSERT YOUR BUTTON / CTA DESIGN----->
  const { className = '' } = props;
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef<{ x: number; y: number }>({ x: 0.5, y: 0.45 });
  const pulseRef = useRef<number>(0);

  const [lastCommand, setLastCommand] = useState(COMMAND_ITEMS[0]);
  const [execCount, setExecCount] = useState(0);
  const reduced = useReducedMotion();

  // Live volumetric particle field + radial aurora cursor aura on Canvas 2D.
  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    let rafId = 0;
    let width = Math.max(320, section.clientWidth);
    let height = Math.max(480, section.clientHeight);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      if (!section || !canvas) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(320, section.clientWidth);
      height = Math.max(480, section.clientHeight);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(section);
    window.addEventListener('resize', resize);

    const stars = Array.from({ length: 64 }, (_, i) => ({
      x: ((i * 73) % 100) / 100,
      y: ((i * 41) % 100) / 100,
      r: 0.8 + (i % 3) * 0.6,
      speed: 0.2 + (i % 5) * 0.12,
      phase: i * 0.6,
    }));

    const start = performance.now();
    const render = (now: number) => {
      if (disposed) return;
      const t = (now - start) * 0.001;
      const px = pointerRef.current.x * width;
      const py = pointerRef.current.y * height;

      ctx.clearRect(0, 0, width, height);

      // Subtle dark obsidian grid hairlines
      ctx.strokeStyle = 'rgba(99, 102, 241, 0.07)';
      ctx.lineWidth = 1;
      const step = 48;
      for (let x = step; x < width; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = step; y < height; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Reactive pointer nebula glow
      const glowRadius = 240 + pulseRef.current * 90;
      const grad = ctx.createRadialGradient(px, py, 0, px, py, glowRadius);
      grad.addColorStop(0, `rgba(99, 102, 241, ${0.22 + pulseRef.current * 0.18})`);
      grad.addColorStop(0.5, 'rgba(16, 185, 129, 0.07)');
      grad.addColorStop(1, 'rgba(6, 7, 10, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
      pulseRef.current *= 0.92;

      for (const s of stars) {
        const sx = s.x * width + (reduced ? 0 : Math.sin(t * s.speed + s.phase) * 14);
        const sy = s.y * height + (reduced ? 0 : Math.cos(t * s.speed + s.phase) * 10);
        const alpha = 0.2 + Math.abs(Math.sin(t + s.phase)) * 0.5;
        ctx.fillStyle = `rgba(165, 180, 252, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reduced) {
        rafId = requestAnimationFrame(render);
      }
    };
    rafId = requestAnimationFrame(render);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, [reduced]);

  return (
    <section
      ref={sectionRef}
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        pointerRef.current = {
          x: (e.clientX - rect.left) / Math.max(1, rect.width),
          y: (e.clientY - rect.top) / Math.max(1, rect.height),
        };
      }}
      className={[
        'relative w-full min-h-[680px] rounded-[2rem] overflow-hidden border border-[#1e293b]/70 bg-[#06070a] text-white px-8 py-10 md:px-14 md:py-12 flex flex-col justify-between',
        className,
      ]
        .join(' ')
        .trim()}
      data-preview-ready="true"
      data-component="COMP-105"
      role="region"
      aria-label="Cinematic dark interface button collection"
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 block" />

      {/* Top Status Masthead */}
      <header className="relative z-10 pointer-events-none flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div className="flex items-center gap-3">
          <span className="h-2.5 w-2.5 rounded-full bg-indigo-500 shadow-[0_0_12px_#6366f1]" aria-hidden="true" />
          <p className="text-xs font-mono font-semibold tracking-[0.22em] text-indigo-300 uppercase">
            Cinematic interface primitives · Obsidian Mercury
          </p>
        </div>
        <span className="font-mono text-xs text-slate-400 tabular-nums">
          DISPATCHED: {String(execCount).padStart(2, '0')}
        </span>
      </header>

      {/* Center Magnetic Trigger Matrix */}
      <div className="relative z-10 pointer-events-none my-auto py-10">
        <div className="pointer-events-auto grid grid-cols-1 gap-5 sm:grid-cols-3 lg:gap-7 max-w-4xl mx-auto">
          {COMMAND_ITEMS.map((item) => (
            <MagneticButton
              key={item.label}
              label={item.label}
              variant={item.variant}
              selected={lastCommand.label === item.label}
              onClick={() => {
                pulseRef.current = 1;
                setLastCommand(item);
                setExecCount((c) => c + 1);
              }}
              className="w-full"
            />
          ))}
        </div>
      </div>

      {/* Bottom Live Telemetry Readout */}
      <footer className="relative z-10 pointer-events-none flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5 text-xs font-mono">
        <div className="flex items-center gap-3 text-slate-300">
          <span className="text-indigo-400">ACTIVE:</span>
          <span className="text-white font-semibold">{lastCommand.code}</span>
          <span className="text-slate-400">({lastCommand.label})</span>
        </div>
        <div className="text-slate-400">
          Magnetic spring choreography · volumetric starfield · reduced-motion aware
        </div>
      </footer>
    </section>
  );
}

export default COMP_105_CinematicDarkButtons;
