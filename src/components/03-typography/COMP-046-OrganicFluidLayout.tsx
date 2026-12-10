import React, { useRef, useEffect, useState } from 'react';

interface COMP_046_Props {
  heading?: string;
  subheading?: string;
  accentColor?: string;
  reducedMotion?: boolean;
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const FLUID_LAYERS = [
  {
    id: 'canopy',
    title: 'Canopy Tension',
    metric: 'k = 0.42',
    desc: 'Upper spring lattice anchors softly across the viewport edge with organic wind sway.',
  },
  {
    id: 'mycelium',
    title: 'Mycelium Mesh',
    metric: '40 Nodes',
    desc: 'Verlet constraints resolve across horizontal and vertical botanical fibers each frame.',
  },
  {
    id: 'dew',
    title: 'Dew Surface',
    metric: 'r = 160px',
    desc: 'Pointer proximity parts fluid filaments smoothly without tearing neighbor tension.',
  },
  {
    id: 'turgor',
    title: 'Turgor Pressure',
    metric: '98% Damping',
    desc: 'Calibrated velocity damping prevents overshoot and stabilizes curved quadratic splines.',
  },
  {
    id: 'phloem',
    title: 'Phloem Flow',
    metric: 'feTurbulence',
    desc: 'SVG fractal displacement filter warps botanical aura contours behind crisp typography.',
  },
  {
    id: 'chlorophyll',
    title: 'Chlorophyll Ink',
    metric: '#8FD694',
    desc: 'Deep forest substrate pairs high-legibility ivory headlines with moss luminous accents.',
  },
] as const;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP_046_OrganicFluidLayout({
  heading = 'ORGANIC FLUID',
  subheading = 'Botanical deep green with moss Canvas-2D verlet fluid mesh, SVG feTurbulence distortion, and organic layout choreography',
  accentColor = '#8FD694',
  reducedMotion = false,
}: COMP_046_Props): React.ReactElement {
  const sectionRef = useRef<HTMLElement>(null);
  const fluidRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef({ x: -999, y: -999, active: false });
  const timeRef = useRef(0);
  const [selectedLayer, setSelectedLayer] = useState(0);
  const [flowPulse, setFlowPulse] = useState(1);
  const flowPulseRef = useRef(1);

  useEffect(() => {
    flowPulseRef.current = flowPulse;
  }, [flowPulse]);

  const prefersReducedMotion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMotionReduced = prefersReducedMotion || reducedMotion;

  // Canvas-2D verlet fluid mesh — anchored top canopy hanging gently across full stage
  useEffect(() => {
    const canvas = fluidRef.current;
    if (!canvas) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    let rafId = 0;

    const cols = 10;
    const rows = 5;
    let spacingX = 80;
    let spacingY = 58;

    interface Node {
      x: number;
      y: number;
      oldX: number;
      oldY: number;
      pinned: boolean;
      radius: number;
    }

    const nodes: Node[] = [];
    // <----INSERT YOUR NAV LINKS----->
    const links: Array<[number, number, number]> = [];

    const initMesh = (w: number, h: number) => {
      nodes.length = 0;
      links.length = 0;
      spacingX = Math.max(48, (w * 0.86) / (cols - 1));
      spacingY = Math.max(42, (h * 0.56) / (rows - 1));
      const startX = (w - spacingX * (cols - 1)) * 0.5;
      const startY = h * 0.14;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = startX + c * spacingX;
          const y = startY + r * spacingY;
          nodes.push({
            x,
            y,
            oldX: x,
            oldY: y,
            pinned: r === 0,
            radius: r === 0 ? 3.5 : 2.5 + ((r + c) % 3) * 1.4,
          });
        }
      }

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          if (c < cols - 1) links.push([idx, idx + 1, spacingX]);
          if (r < rows - 1) links.push([idx, idx + cols, spacingY]);
        }
      }
    };

    const resize = () => {
      if (disposed) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 1;
      const h = canvas.clientHeight || 1;
      canvas.width = Math.ceil(w * dpr);
      canvas.height = Math.ceil(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initMesh(w, h);
    };

    resize();
    window.addEventListener('resize', resize);

    const handlePointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseRef.current = {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
        active: true,
      };
    };

    const handlePointerLeave = () => {
      mouseRef.current.active = false;
    };

    const section = sectionRef.current;
    section?.addEventListener('pointermove', handlePointerMove);
    section?.addEventListener('pointerleave', handlePointerLeave);

    const stepSimulation = (w: number, h: number) => {
      const damping = 0.96;
      const t = timeRef.current;
      const swayAmp = 0.14 * flowPulseRef.current;

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (n.pinned) continue;
        const vx = (n.x - n.oldX) * damping;
        const vy = (n.y - n.oldY) * damping;
        n.oldX = n.x;
        n.oldY = n.y;
        const wind = Math.sin(t * 1.4 + i * 0.35) * swayAmp;
        n.x += vx + wind;
        n.y += vy + 0.16;

        if (mouseRef.current.active) {
          const dx = n.x - mouseRef.current.x;
          const dy = n.y - mouseRef.current.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 160 && dist > 0.001) {
            const push = ((160 - dist) / 160) * 4.5;
            n.x += (dx / dist) * push;
            n.y += (dy / dist) * push;
          }
        }
      }

      // Distance constraint solver (correct inward pull/push signs)
      for (let iter = 0; iter < 4; iter++) {
        for (let k = 0; k < links.length; k++) {
          const [i1, i2, rest] = links[k];
          const p1 = nodes[i1];
          const p2 = nodes[i2];
          const dx = p2.x - p1.x;
          const dy = p2.y - p1.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 0.0001) continue;
          const diff = (dist - rest) / dist;
          const offsetX = dx * diff * 0.5;
          const offsetY = dy * diff * 0.5;
          if (!p1.pinned) {
            p1.x += offsetX;
            p1.y += offsetY;
          }
          if (!p2.pinned) {
            p2.x -= offsetX;
            p2.y -= offsetY;
          }
        }
      }

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.x = Math.min(w - n.radius, Math.max(n.radius, n.x));
        n.y = Math.min(h - n.radius, Math.max(n.radius, n.y));
      }
    };

    const draw = () => {
      if (disposed) return;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w <= 0 || h <= 0) {
        if (!isMotionReduced) rafId = requestAnimationFrame(draw);
        return;
      }

      if (!isMotionReduced) {
        timeRef.current += 0.016;
        stepSimulation(w, h);
      }

      ctx.clearRect(0, 0, w, h);

      // Draw fluid organic spline connections
      ctx.strokeStyle = accentColor;
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let k = 0; k < links.length; k++) {
        const p1 = nodes[links[k][0]];
        const p2 = nodes[links[k][1]];
        const mx = (p1.x + p2.x) * 0.5 + Math.sin(timeRef.current + p1.y * 0.015) * 6;
        const my = (p1.y + p2.y) * 0.5 + Math.cos(timeRef.current + p1.x * 0.015) * 6;
        ctx.moveTo(p1.x, p1.y);
        ctx.quadraticCurveTo(mx, my, p2.x, p2.y);
      }
      ctx.stroke();

      // Draw botanical node droplets
      for (let i = 0; i < nodes.length; i++) {
        const p = nodes[i];
        ctx.globalAlpha = p.pinned ? 0.55 : 0.42;
        ctx.fillStyle = accentColor;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = 0.35;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(p.x - p.radius * 0.28, p.y - p.radius * 0.28, p.radius * 0.32, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (!isMotionReduced) {
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      section?.removeEventListener('pointermove', handlePointerMove);
      section?.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, [isMotionReduced, accentColor]);

  return (
    <section
      ref={sectionRef}
      className="relative w-full min-h-[700px] bg-[#0B1712] text-white overflow-hidden"
      role="region"
      aria-label="Organic fluid layout with Canvas-2D verlet mesh and SVG feTurbulence"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-[#0B1712] via-[#10221A] to-[#08120E] pointer-events-none" />

      {/* SVG feTurbulence organic ambient botanical aura */}
      <svg
        className="absolute inset-0 w-full h-full z-0 pointer-events-none opacity-40"
        viewBox="0 0 1200 700"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <filter id="turbulence-046" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence type="fractalNoise" baseFrequency="0.014" numOctaves="3" seed="7" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="34" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <radialGradient id="moss-glow-046" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#8FD694" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#0B1712" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="920" cy="220" rx="280" ry="200" fill="url(#moss-glow-046)" filter="url(#turbulence-046)" />
        <ellipse cx="260" cy="520" rx="240" ry="170" fill="url(#moss-glow-046)" filter="url(#turbulence-046)" />
      </svg>

      {/* Full-stage Canvas-2D Verlet lattice */}
      <canvas
        ref={fluidRef}
        className="absolute inset-0 w-full h-full z-0 block"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-6xl px-6 sm:px-10 py-12 sm:py-14 flex flex-col justify-between min-h-[700px] pointer-events-none">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <span className="inline-block px-5 py-2 rounded-full border border-[#8FD694]/35 text-[#8FD694] text-xs font-semibold tracking-widest uppercase backdrop-blur-sm bg-[#0B1712]/60">
              Organic Fluid Systems · 046
            </span>

            <div className="flex items-center gap-2 pointer-events-auto">
              {[0.6, 1, 1.8].map((speed, idx) => (
                <button
                  key={speed}
                  type="button"
                  onClick={() => setFlowPulse(speed)}
                  aria-pressed={flowPulse === speed}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-mono uppercase tracking-wider border transition-colors cursor-pointer ${
                    flowPulse === speed
                      ? 'bg-[#8FD694] text-[#0B1712] border-[#8FD694] font-bold'
                      : 'bg-[#0B1712]/70 text-[#CDEACF] border-[#8FD694]/30 hover:border-[#8FD694]'
                  }`}
                >
                  {['Calm', 'Breeze', 'Surge'][idx]}
                </button>
              ))}
            </div>
          </div>

          <h1
            className="text-[clamp(2.75rem,8vw,5.75rem)] font-serif font-bold leading-[0.98] text-white tracking-tight mb-4 pointer-events-auto"
            tabIndex={0}
          >
            {heading}
          </h1>

          <p className="text-base sm:text-xl text-[#CDEACF] leading-relaxed max-w-3xl font-light mb-6">
            {subheading}
          </p>
        </div>

        {/* Organic asymmetric botanical layer cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 pointer-events-auto">
          {FLUID_LAYERS.map((layer, idx) => {
            const isSelected = selectedLayer === idx;
            return (
              <button
                key={layer.id}
                type="button"
                onClick={() => setSelectedLayer(idx)}
                aria-pressed={isSelected}
                className={`text-left relative p-6 rounded-2xl border backdrop-blur-md transition-all duration-300 cursor-pointer ${
                  isSelected
                    ? 'border-[#8FD694] bg-[#152E22]/75 shadow-[0_8px_30px_rgba(143,214,148,0.16)] -translate-y-1'
                    : 'border-[#8FD694]/25 bg-[#0E1E17]/60 hover:bg-[#13291F]/75 hover:border-[#8FD694]/50'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-mono font-bold transition-colors ${
                      isSelected ? 'bg-[#8FD694] text-[#0B1712]' : 'bg-[#8FD694]/20 text-[#8FD694]'
                    }`}
                  >
                    0{idx + 1}
                  </div>
                  <span className="text-[11px] font-mono text-[#8FD694] tracking-wider uppercase">
                    {layer.metric}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white mb-1.5">{layer.title}</h3>
                <p className="text-sm text-[#CDEACF]/85 leading-relaxed">{layer.desc}</p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default COMP_046_OrganicFluidLayout;
