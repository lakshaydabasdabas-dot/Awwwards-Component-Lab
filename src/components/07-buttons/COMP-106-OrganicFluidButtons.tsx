/**
 * COMP-106 — Organic Fluid Buttons
 * Category: 07-buttons · Visual style: Organic and fluid layouts (Mineral Stone #EAE8E3 / #C85A32)
 *
 * Organic, fluid buttons with reactive Canvas 2D metaball fluid simulation, verlet
 * spring micro-interactions, and tactile studio stage. Uses stable JSX <canvas> elements
 * driven by refs so pressing never recreates canvases or triggers occlusion.
 * Zero required props. Full keyboard ARIA + prefers-reduced-motion.
 */
import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../../motion/useReducedMotion';

interface COMP106ButtonProps {
  label?: string;
  selected?: boolean;
  viscosity?: number;
  onClick?: () => void;
  className?: string;
}

interface COMP106Props {
  className?: string;
}

// <----INSERT YOUR BUTTON / CTA DESIGN----->
const FLUID_ACTIONS = [
  { label: 'Gather', note: 'Cohesive surface tension draws droplets inward toward center.' },
  { label: 'Merge', note: 'Dual metaball nuclei bridge smoothly across capillary threshold.' },
  { label: 'Flow', note: 'Low-viscosity laminar glide responds directly to pointer shear.' },
  { label: 'Settle', note: 'Overdamped verlet spring dissipation stabilizes equilibrium state.' },
  { label: 'Bloom', note: 'Radial terracotta dispersion expands cleanly across mineral stone.' },
];

function FluidButton(props: COMP106ButtonProps) {
  // <----INSERT YOUR BUTTON / CTA DESIGN----->
  const { label = 'Fluid', selected = false, viscosity = 0.84, onClick, className = '' } = props;
  const btnRef = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pressedRef = useRef(false);
  const hoveredRef = useRef(false);
  const selectedRef = useRef(selected);
  const viscosityRef = useRef(viscosity);
  const pointerRef = useRef({ x: 0.5, y: 0.5 });

  const [pressed, setPressed] = useState(false);
  const [hovered, setHovered] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  useEffect(() => {
    viscosityRef.current = viscosity;
  }, [viscosity]);

  // Stable JSX Canvas 2D metaball simulation — initialized once per mount.
  useEffect(() => {
    const el = btnRef.current;
    const canvas = canvasRef.current;
    if (!el || !canvas) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    let rafId = 0;
    let width = Math.max(120, el.clientWidth);
    let height = Math.max(48, el.clientHeight);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      if (!el || !canvas) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(120, el.clientWidth);
      height = Math.max(48, el.clientHeight);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(el);
    window.addEventListener('resize', resize);

    const blobs: Array<{ x: number; y: number; vx: number; vy: number; r: number; color: string; decay: number }> = [
      { x: 0.38, y: 0.52, vx: 0, vy: 0, r: 0.42, color: '#c85a32', decay: 1 },
      { x: 0.62, y: 0.48, vx: 0, vy: 0, r: 0.34, color: '#e08b67', decay: 1 },
    ];

    const start = performance.now();
    const draw = (now: number) => {
      if (disposed) return;
      const t = (now - start) * 0.001;
      const damping = viscosityRef.current;

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = pressedRef.current ? '#c85a32' : selectedRef.current ? '#f5efe6' : '#f4f2ed';
      ctx.fillRect(0, 0, width, height);

      if ((pressedRef.current || hoveredRef.current) && !reduced && blobs.length < 14 && Math.random() < 0.25) {
        blobs.push({
          x: pointerRef.current.x,
          y: pointerRef.current.y,
          vx: (Math.random() - 0.5) * 0.025,
          vy: (Math.random() - 0.5) * 0.025,
          r: 0.14 + Math.random() * 0.14,
          color: selectedRef.current ? '#5f8d6b' : '#c85a32',
          decay: 0.96,
        });
      }

      const anchorX = hoveredRef.current ? pointerRef.current.x : 0.5 + Math.cos(t * 1.1) * 0.18;
      const anchorY = hoveredRef.current ? pointerRef.current.y : 0.5 + Math.sin(t * 1.4) * 0.18;

      for (let i = blobs.length - 1; i >= 0; i--) {
        const b = blobs[i];
        const tx = i === 0 ? anchorX : 0.5 + (i % 2 === 0 ? 0.12 : -0.12);
        const ty = i === 0 ? anchorY : 0.5;
        if (!reduced) {
          b.vx = (b.vx + (tx - b.x) * 0.065) * damping;
          b.vy = (b.vy + (ty - b.y) * 0.065) * damping;
          b.x += b.vx;
          b.y += b.vy;
        }
        b.r *= b.decay;
        if (b.decay < 1 && b.r < 0.03) {
          blobs.splice(i, 1);
          continue;
        }

        const radiusPx = Math.max(8, b.r * width * 0.65);
        const gx = b.x * width;
        const gy = b.y * height;
        const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, radiusPx);
        const alpha = pressedRef.current ? 0.35 : hoveredRef.current || selectedRef.current ? 0.45 : 0.28;
        grad.addColorStop(0, b.color === '#5f8d6b' ? `rgba(95, 141, 107, ${alpha})` : `rgba(200, 90, 50, ${alpha})`);
        grad.addColorStop(1, 'rgba(200, 90, 50, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(gx, gy, radiusPx, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reduced) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, [reduced]);

  return (
    <button
      ref={btnRef}
      type="button"
      className={[
        'relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full border',
        'px-8 py-3.5 text-sm font-semibold tracking-wide transition-transform duration-150',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c85a32]',
        pressed ? 'scale-[0.96]' : hovered ? 'scale-[1.03]' : '',
        className,
      ]
        .join(' ')
        .trim()}
      style={{
        backgroundColor: 'transparent',
        color: pressed ? '#ffffff' : '#2d2520',
        borderColor: pressed || selected ? '#c85a32' : '#c9beab',
        boxShadow:
          selected || hovered
            ? '0 0 0 1px #c85a32, 0 10px 26px rgba(200,90,50,0.22)'
            : '0 4px 12px rgba(61,53,47,0.08)',
      }}
      aria-pressed={selected || pressed}
      onPointerEnter={() => {
        hoveredRef.current = true;
        setHovered(true);
      }}
      onPointerLeave={() => {
        hoveredRef.current = false;
        pressedRef.current = false;
        setHovered(false);
        setPressed(false);
      }}
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        pointerRef.current = {
          x: (e.clientX - rect.left) / Math.max(1, rect.width),
          y: (e.clientY - rect.top) / Math.max(1, rect.height),
        };
      }}
      onPointerDown={() => {
        pressedRef.current = true;
        setPressed(true);
      }}
      onPointerUp={() => {
        pressedRef.current = false;
        setPressed(false);
      }}
      onClick={onClick}
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 block" />
      <span className="relative z-10 pointer-events-none">{label}</span>
    </button>
  );
}

export function COMP_106_OrganicFluidButtons(props: COMP106Props = {}) {
  // <----INSERT YOUR BUTTON / CTA DESIGN----->
  const { className = '' } = props;
  const [selectedAction, setSelectedAction] = useState(FLUID_ACTIONS[0]);
  const [viscosity, setViscosity] = useState(0.84);

  return (
    <section
      className={[
        'relative w-full min-h-[680px] rounded-[2.5rem] overflow-hidden border border-[#d8cfbe] bg-[#eae8e3] text-[#3d352f] px-8 py-10 md:px-14 md:py-14 flex flex-col justify-between',
        className,
      ]
        .join(' ')
        .trim()}
      data-preview-ready="true"
      data-component="COMP-106"
      role="region"
      aria-label="Organic fluid button collection"
    >
      {/* Decorative Organic SVG Contour Backdrop */}
      <svg
        className="pointer-events-none absolute -right-24 -top-24 w-[420px] h-[420px] opacity-35"
        viewBox="0 0 200 200"
        aria-hidden="true"
      >
        <path
          fill="#c85a32"
          fillOpacity="0.14"
          d="M44.7,-64.2C57.6,-55.4,67.5,-41.9,72.9,-26.6C78.4,-11.3,79.4,5.8,74.1,20.8C68.7,35.8,56.9,48.7,42.7,58.8C28.5,68.9,11.8,76.1,-4.8,81.4C-21.5,86.7,-38.1,90.1,-51.2,82.5C-64.3,74.8,-73.8,56.1,-78.4,37.1C-83,18.1,-82.6,-1.1,-76.4,-18.3C-70.2,-35.4,-58.1,-50.6,-43.7,-58.9C-29.4,-67.2,-12.7,-68.7,2.4,-71.9C17.4,-75.1,31.8,-73.1,44.7,-64.2Z"
          transform="translate(100 100)"
        />
      </svg>

      <header className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b border-[#3d352f]/15 pb-5">
        <div>
          <p className="text-xs font-mono font-bold tracking-[0.22em] text-[#9b4423] uppercase">
            Fluid interface primitives · Mineral Stone
          </p>
          <h2 className="mt-2 font-serif text-2xl md:text-3xl italic text-[#2d2520]">
            Viscous Surface Tension Controls
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-xs uppercase tracking-wider text-[#5c4d44]">
            Damping
          </span>
          <input
            type="range"
            min={65}
            max={94}
            value={Math.round(viscosity * 100)}
            onChange={(e) => setViscosity(Number(e.target.value) / 100)}
            aria-label="Fluid spring damping"
            className="w-28 accent-[#c85a32] cursor-pointer"
          />
          <span className="font-mono text-xs font-bold tabular-nums text-[#9b4423]">
            {viscosity.toFixed(2)}
          </span>
        </div>
      </header>

      <div className="relative z-10 my-auto py-12">
        <div className="flex flex-wrap gap-5 justify-center">
          {FLUID_ACTIONS.map((item) => (
            <FluidButton
              key={item.label}
              label={item.label}
              selected={selectedAction.label === item.label}
              viscosity={viscosity}
              onClick={() => setSelectedAction(item)}
            />
          ))}
        </div>

        <div className="mt-10 mx-auto max-w-xl rounded-2xl border border-[#c9beab] bg-[#f4f2ed]/90 px-6 py-4 text-center">
          <p className="font-mono text-xs font-bold uppercase tracking-widest text-[#9b4423]">
            Active Phase: {selectedAction.label}
          </p>
          <p className="mt-1.5 text-sm text-[#3d352f]">{selectedAction.note}</p>
        </div>
      </div>

      <footer className="relative z-10 border-t border-[#3d352f]/15 pt-5 flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-[#5c4d44]">
        <span>Reactive Canvas 2D metaballs · verlet spring damping</span>
        <span>prefers-reduced-motion respected</span>
      </footer>
    </section>
  );
}

export default COMP_106_OrganicFluidButtons;
