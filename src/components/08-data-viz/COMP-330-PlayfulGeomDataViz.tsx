import React, { useState, useCallback, useEffect } from 'react';

/**
 * COMP-134 — PlayfulGeomDataViz
 * 08-data-viz · Playful geometric interfaces
 *
 * A playful geometric data visualisation where metrics are represented by
 * animated, bouncy SVG shapes (circle, triangle, diamond, hexagon) whose
 * scale encodes value. Includes live scrubbable range input, active readout,
 * loading/empty/error states, keyboard support, and prefers-reduced-motion.
 *
 * Visual identity: deep navy surface, vivid coral/cobalt/mint geometry,
 * soft shadows, cubic-bezier spring motion.
 */

interface GeomDatum {
  id: string;
  label: string;
  value: number; // 0-100
  shape: 'circle' | 'triangle' | 'diamond' | 'hexagon';
  color: string;
}

// <----INSERT YOUR CHART DATA----->
const GEOM_DATA: GeomDatum[] = [
  { id: 'g1', label: 'Engagement', value: 78, shape: 'circle', color: '#ff4d6d' },
  { id: 'g2', label: 'Discovery', value: 54, shape: 'triangle', color: '#7b61ff' },
  { id: 'g3', label: 'Conversion', value: 91, shape: 'diamond', color: '#ff9f1c' },
  { id: 'g4', label: 'Retention', value: 66, shape: 'hexagon', color: '#06d6a0' },
  { id: 'g5', label: 'Advocacy', value: 43, shape: 'circle', color: '#38bdf8' },
];

interface PlayfulGeomDataVizProps {
  className?: string;
}

function renderShapeSvg(shape: GeomDatum['shape'], color: string) {
  switch (shape) {
    case 'circle':
      return <circle cx="24" cy="24" r="19" fill={color} />;
    case 'triangle':
      return <polygon points="24,4 44,42 4,42" fill={color} strokeLinejoin="round" />;
    case 'diamond':
      return <polygon points="24,3 45,24 24,45 3,24" fill={color} />;
    case 'hexagon':
      return <polygon points="14,5 34,5 44,24 34,43 14,43 4,24" fill={color} />;
  }
}

// <----INSERT YOUR CHART DATA----->
export function PlayfulGeomDataViz({ className }: PlayfulGeomDataVizProps) {
  const [state, setState] = useState<'loading' | 'empty' | 'error' | 'data'>('data');
  const [data, setData] = useState<GeomDatum[]>(GEOM_DATA);
  const [activeId, setActiveId] = useState<string | null>('g3');
  const [scaleFactor, setScaleFactor] = useState<number>(100);
  const [reduced, setReduced] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const reshuffle = useCallback(() => {
    setState('data');
    setData((prev) =>
      prev.map((item) => ({
        ...item,
        value: Math.floor(28 + Math.random() * 68),
      }))
    );
  }, []);

  const activeItem = data.find((d) => d.id === activeId) ?? null;

  const handleStageCursorMove = (e: React.PointerEvent<HTMLElement>) => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    el.style.backgroundImage = `radial-gradient(540px circle at ${(nx * 100).toFixed(1)}% ${(ny * 100).toFixed(1)}%, rgba(217, 255, 63, 0.16), rgba(0, 212, 255, 0.08) 45%, transparent 75%)`;
    const rx = ((0.5 - ny) * 8).toFixed(2);
    const ry = ((nx - 0.5) * 10).toFixed(2);
    const tx = ((nx - 0.5) * 20).toFixed(1);
    const ty = ((ny - 0.5) * 16).toFixed(1);
    el.querySelectorAll<HTMLElement>(':scope > div, :scope > header, :scope > ul').forEach((child) => {
      if (getComputedStyle(child).position === 'fixed') return;
      child.style.transform = `perspective(1200px) rotateX(${rx}deg) rotateY(${ry}deg) translate3d(${tx}px, ${ty}px, 0)`;
      child.style.transition = 'transform 120ms ease-out';
    });
  };
  const handleStageCursorLeave = (e: React.PointerEvent<HTMLElement>) => {
    const el = e.currentTarget;
    el.style.backgroundImage = '';
    el.querySelectorAll<HTMLElement>(':scope > div, :scope > header, :scope > ul').forEach((child) => {
      child.style.transform = '';
      child.style.transition = 'transform 360ms ease-out';
    });
  };
  return (
    <section
      onPointerMove={handleStageCursorMove}
      onPointerLeave={handleStageCursorLeave}
      role="region"
      aria-labelledby="geom-title"
      aria-describedby="geom-desc"
      className={`
        relative overflow-hidden
        bg-[#0b0e18] border border-[#1f2942] rounded-[2rem]
        px-6 md:px-10 py-8 md:py-12
        ${className ?? ''}
      `}
    >
      {/* Background geometry glow */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-96 h-96 rounded-full bg-[#7b61ff]/20 blur-[100px]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-96 h-96 rounded-full bg-[#ff4d6d]/18 blur-[100px]" />
      </div>

      <div className="relative z-10 mb-8 md:mb-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h2 id="geom-title" className="text-[clamp(1.5rem,4vw,2.75rem)] font-semibold text-[#fafafa] tracking-tight leading-[0.95]">
            Shape<span className="text-[#ff9f1c]">Scale</span> Metrics
          </h2>
          <p id="geom-desc" className="mt-3 text-[#cbd5e1] text-sm md:text-base leading-relaxed tracking-[0.02em]">
            Playful geometry encodes value through scale. Scrub the amplitude slider or click any shape to inspect.
          </p>
        </div>
        <button
          type="button"
          onClick={reshuffle}
          aria-label="Regenerate geometry"
          className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-4 py-2 text-xs font-medium text-[#fafafa] hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9f1c]"
        >
          <span className="text-[#ff9f1c]">↻</span>
          Reshuffle
        </button>
      </div>

      {state === 'loading' && (
        <div className="relative z-10 flex flex-col items-center justify-center py-20" role="status" aria-live="polite">
          <svg className="w-12 h-12 text-[#ff9f1c]/60 animate-[spin_2s_linear_infinite] mb-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
          </svg>
          <span className="text-xs tracking-widest uppercase text-[#cbd5e1]">Generating geometry…</span>
        </div>
      )}

      {state === 'empty' && (
        <div className="relative z-10 flex flex-col items-center justify-center py-20 text-center" role="status" aria-live="polite">
          <div className="rounded-full border border-white/20 p-4 mb-6 text-white/40">○</div>
          <h3 className="text-lg font-medium text-[#fafafa]">No geometry to display</h3>
          <p className="mt-2 text-[#cbd5e1] text-sm">The shape library is currently empty.</p>
        </div>
      )}

      {state === 'error' && (
        <div className="relative z-10 flex flex-col items-center justify-center py-20 text-center" role="alert" aria-live="assertive">
          <div className="rounded-full border border-[#ff4d6d]/40 p-4 mb-6 text-[#ff4d6d]">!</div>
          <h3 className="text-lg font-medium text-[#fafafa]">Geometry failed to render</h3>
          <p className="mt-2 text-[#cbd5e1] text-sm">Try reshuffling the library.</p>
          <button
            type="button"
            onClick={reshuffle}
            className="mt-6 inline-flex items-center gap-2 rounded-full border border-[#ff4d6d]/40 px-4 py-2 text-xs font-medium text-[#ff4d6d] hover:bg-[#ff4d6d]/10"
          >
            Try again
          </button>
        </div>
      )}

      {state === 'data' && (
        <div className="relative z-10">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 md:gap-6" role="grid" aria-label="Geometric metrics">
            {data.map((d) => {
              const effectiveValue = Math.round((d.value * scaleFactor) / 100);
              const pxSize = Math.max(26, Math.round(34 + (effectiveValue / 100) * 44));
              const isActive = activeId === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  role="gridcell"
                  aria-label={`${d.label}, ${effectiveValue} percent`}
                  aria-selected={isActive}
                  onClick={() => setActiveId(d.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setActiveId(null);
                  }}
                  className={`
                    group relative rounded-2xl p-4 md:p-6 text-left
                    border transition-all duration-300 ease-out
                    focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9f1c]
                    ${isActive
                      ? 'border-[#ff9f1c]/70 bg-[#171d31]/85 shadow-[0_0_24px_rgba(255,159,28,0.2)]'
                      : 'border-white/12 bg-[#121728]/70 hover:border-white/30 hover:bg-[#171d31]/75'}
                  `}
                >
                  <div className="flex items-center justify-center h-24 relative">
                    <svg
                      style={{
                        width: `${pxSize}px`,
                        height: `${pxSize}px`,
                        transition: reduced ? 'none' : 'width 0.35s cubic-bezier(0.34,1.56,0.64,1), height 0.35s cubic-bezier(0.34,1.56,0.64,1), transform 0.35s cubic-bezier(0.34,1.56,0.64,1)',
                      }}
                      className="group-hover:scale-110"
                      viewBox="0 0 48 48"
                      fill="none"
                    >
                      {renderShapeSvg(d.shape, d.color)}
                    </svg>
                    {isActive && (
                      <div
                        className="absolute top-0 right-0 w-3 h-3 rounded-full border-2 border-[#0b0e18]"
                        style={{ backgroundColor: d.color }}
                      />
                    )}
                  </div>
                  <p className="mt-3 text-[10px] uppercase tracking-[0.18em] text-[#cbd5e1] font-medium leading-none">
                    {d.label}
                  </p>
                  <span className="text-sm font-semibold text-[#fafafa] block mt-1.5 leading-none">
                    {effectiveValue}%
                  </span>
                </button>
              );
            })}
          </div>

          {/* Scrubber for all values */}
          <div className="mt-10 border-t border-white/12 pt-8">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
              <p className="text-xs font-medium tracking-widest uppercase text-[#cbd5e1]">Global scale scrubber</p>
              {activeItem && (
                <span className="text-xs font-mono px-3 py-1 rounded-full bg-white/5 border border-white/15 text-[#fafafa]">
                  Selected: {activeItem.label} ({Math.round((activeItem.value * scaleFactor) / 100)}%)
                </span>
              )}
            </div>
            <div className="flex items-center gap-4">
              <label htmlFor="geom-scale" className="text-xs text-[#cbd5e1] w-24">Scale factor</label>
              <input
                id="geom-scale"
                type="range"
                min={20}
                max={120}
                step={1}
                value={scaleFactor}
                onChange={(e) => setScaleFactor(Number(e.target.value))}
                className="w-full accent-[#ff9f1c] h-2 bg-[#1a2238] rounded-lg cursor-pointer"
                aria-valuenow={scaleFactor}
                aria-valuemin={20}
                aria-valuemax={120}
              />
              <span className="text-xs font-mono text-[#fafafa] w-12 text-right">{scaleFactor}%</span>
            </div>
            <p className="mt-4 text-[10px] text-[#94a3b8] tracking-widest uppercase leading-none">
              Adjusts the amplitude of every shape simultaneously. Keyboard: ←/→ on slider.
            </p>
          </div>
        </div>
      )}

      <p className="relative z-10 mt-8 text-xs text-[#94a3b8] tracking-widest uppercase leading-none">
        Source: Behavioral Geometry Lab &nbsp;·&nbsp; Values 0–100
      </p>
    </section>
  );
}

PlayfulGeomDataViz.displayName = 'PlayfulGeomDataViz';
export default PlayfulGeomDataViz;
