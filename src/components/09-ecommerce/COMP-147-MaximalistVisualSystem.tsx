import * as React from 'react';
import type { JSX } from 'react';

/* ------------------------------------------------------------------ */
/*  COMP-147 · Maximalist Visual System                               */
/*  Category: 09-ecommerce                                            */
/*  Palette: Warm Editorial Bone / Burgundy (#F6F1E7 / #8B2635)      */
/*  Tech: SVG feTurbulence distortion, layered density, clip-path,    */
/*         overlapping cards, dense typographic layering              */
/* ------------------------------------------------------------------ */

interface COMP147Props {
  className?: string;
  productName?: string;
  accentColor?: string;
  density?: number;
  disabled?: boolean;
}

const BONE = '#F6F1E7';
const BURGUNDY = '#8B2635';
const INK = '#1A1412';

// <----INSERT YOUR FORM INPUTS----->
const STAMP_LABELS = [
  'ARCHIVE FOLIO',
  'PRESS NO. 09',
  'MOLD RAG 310G',
  'EDITION LXXX',
  'VERDIGRIS INK',
  'COLD STAMPED',
  'ATELIER SEAL',
  'SERIF PLATE',
  'APOTHECARY',
  'FOLIO XII',
  'LINEN BINDING',
  'RAW PIGMENT',
];

// <----INSERT YOUR FORM INPUTS----->
function COMP147Inner({
  className = '',
  productName = 'Apothecary Press',
  accentColor = BURGUNDY,
  density = 2,
  disabled = false,
}: COMP147Props): JSX.Element {
  const [layerDensity, setLayerDensity] = React.useState<number>(Math.max(1, Math.min(4, Math.round(density))));
  const [warpEnabled, setWarpEnabled] = React.useState<boolean>(true);
  const [activeLayer, setActiveLayer] = React.useState<number>(0);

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

  const layerItems = React.useMemo(() => {
    const count = Math.min(12, Math.max(3, layerDensity * 3));
    const palette = [accentColor, '#B88146', '#6B2178'];
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      label: STAMP_LABELS[i % STAMP_LABELS.length],
      rot: ((i % 5) - 2) * 1.8,
      hue: palette[i % palette.length],
    }));
  }, [layerDensity, accentColor]);

  const applyFilter = warpEnabled && !reducedMotion && !disabled;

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
      className={`relative w-full min-h-[680px] overflow-hidden rounded-[2rem] border border-black/15 shadow-2xl ${className}`}
      style={{ backgroundColor: BONE, color: INK }}
      role="region"
      aria-label="Maximalist visual product system"
      aria-roledescription="maximalist visual system"
    >
      {/* Real JSX SVG filter definitions */}
      <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
        <defs>
          <filter id="turbulence-147" x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence type="turbulence" baseFrequency="0.018" numOctaves="3" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="7" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <clipPath id="clip-147-card" clipPathUnits="objectBoundingBox">
            <polygon points="0 0, 1 0, 1 0.92, 0.9 1, 0 1" />
          </clipPath>
        </defs>
      </svg>

      {/* Ambient Editorial Bone & Burgundy washes + SVG turbulence organic graphic */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        <div
          className="absolute -top-20 -left-20 w-[420px] h-[420px] rounded-full blur-[120px] opacity-15"
          style={{ backgroundColor: accentColor }}
        />
        <div
          className="absolute -bottom-20 -right-16 w-[380px] h-[380px] rounded-full blur-[110px] opacity-15"
          style={{ backgroundColor: '#7E2F8E' }}
        />
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: 'radial-gradient(rgba(139,38,53,0.22) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
        <svg className="absolute right-0 top-0 w-[460px] h-[460px] opacity-25" viewBox="0 0 400 400">
          <g filter={applyFilter ? 'url(#turbulence-147)' : undefined}>
            <circle cx="240" cy="180" r="135" fill="none" stroke={accentColor} strokeWidth="2.5" strokeDasharray="8 6" />
            <circle cx="240" cy="180" r="95" fill="none" stroke="#B88146" strokeWidth="1.5" />
          </g>
        </svg>
      </div>

      {/* Foreground composition: clean 2-column maximalist layout without text collision */}
      <div className="relative z-10 mx-auto max-w-[1200px] min-h-[680px] p-6 sm:p-10 md:p-14 flex flex-col justify-between gap-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center my-auto">
          <div className="lg:col-span-7 flex flex-col gap-4">
            <span className="text-xs font-mono font-bold tracking-[0.28em] uppercase" style={{ color: accentColor }}>
              09 · E-Commerce · Maximalist
            </span>
            <h1
              className="m-0 font-serif font-black tracking-tighter leading-[0.94] italic"
              style={{
                fontSize: 'clamp(2.75rem, 6.5vw, 5.25rem)',
                color: INK,
              }}
            >
              {productName}
            </h1>
            <p className="m-0 max-w-lg text-base sm:text-lg leading-relaxed" style={{ color: 'rgba(26,20,18,0.8)' }}>
              Layered maximalist density, SVG <code className="font-mono text-sm">feTurbulence</code> organic contours,
              clip-path folio geometry, and tactile print stamps.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setActiveLayer((prev) => (prev + 1) % layerItems.length)}
                className="px-5 py-2.5 text-xs font-mono font-bold uppercase tracking-[0.2em] text-[#F6F1E7] transition-colors cursor-pointer"
                style={{ backgroundColor: accentColor }}
              >
                Shift Specimen ({activeLayer + 1}/{layerItems.length})
              </button>
              <button
                type="button"
                onClick={() => setWarpEnabled((v) => !v)}
                aria-pressed={warpEnabled}
                className="px-4 py-2.5 text-xs font-mono font-bold uppercase tracking-[0.18em] border border-black/25 bg-white/85 hover:border-[#8B2635] cursor-pointer"
              >
                {warpEnabled ? 'SVG Turbulence: On' : 'SVG Turbulence: Off'}
              </button>
            </div>

            {/* Tactile interactive archival stamp collage — crisp legible typography without overlapping hero text */}
            <div className="flex flex-wrap gap-2.5 pt-2" role="group" aria-label="Archival print stamps">
              {layerItems.map((item) => {
                const isActive = activeLayer === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveLayer(item.id)}
                    aria-pressed={isActive}
                    className="relative rounded-lg border px-3 py-2 text-left shadow-sm transition-all duration-300 cursor-pointer"
                    style={{
                      transform: `rotate(${isActive ? 0 : item.rot}deg) scale(${isActive ? 1.04 : 1})`,
                      backgroundColor: isActive ? item.hue : 'rgba(255,255,255,0.88)',
                      borderColor: isActive ? item.hue : 'rgba(26,20,18,0.18)',
                      color: isActive ? BONE : INK,
                    }}
                  >
                    <span className="block text-[9px] font-mono uppercase tracking-[0.18em] opacity-75">
                      Layer {String(item.id + 1).padStart(2, '0')}
                    </span>
                    <span className="block text-xs font-black tracking-tight uppercase">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <div className="relative w-full max-w-[340px]">
              {/* Warped decorative paper backing card behind clipped folio plate */}
              <div
                aria-hidden="true"
                className="absolute -inset-3 rounded-xl border border-[#8B2635]/30 bg-[#E6DDD0]/80"
                style={{
                  transform: 'rotate(-2.5deg)',
                  filter: applyFilter ? 'url(#turbulence-147)' : 'none',
                }}
              />
              <div
                className="relative w-full min-h-[380px] border border-black/20 shadow-2xl p-8 flex flex-col justify-between text-[#F6F1E7]"
                style={{
                  background: `linear-gradient(155deg, ${accentColor} 0%, #591621 100%)`,
                  clipPath: 'url(#clip-147-card)',
                }}
              >
                <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.25em] text-[#F6F1E7]/85">
                  <span>FOLIO EDITION</span>
                  <span>€290</span>
                </div>
                <div className="my-auto py-6">
                  <h2 className="m-0 font-serif italic text-3xl sm:text-4xl font-black tracking-tight leading-tight text-white">
                    {productName}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-[#F6F1E7]/90">
                    Active plate: {layerItems[activeLayer]?.label ?? 'ARCHIVE FOLIO'}. Pressed on heavyweight archival paper.
                  </p>
                </div>
                <div className="border-t border-white/25 pt-3 flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-[#F6F1E7]/85">
                  <span>DENSITY {layerDensity}×</span>
                  <span>{warpEnabled ? 'WARP ACTIVE' : 'CRISP'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom interactive controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-black/15 pt-5">
          <div className="flex items-center gap-3">
            <label htmlFor="comp147-density" className="text-xs font-mono font-bold uppercase tracking-wider" style={{ color: accentColor }}>
              Density
            </label>
            <input
              id="comp147-density"
              type="range"
              min="1"
              max="4"
              step="1"
              value={layerDensity}
              onChange={(e) => {
                const next = parseInt(e.target.value, 10);
                setLayerDensity(next);
                setActiveLayer(0);
              }}
              className="w-36 cursor-pointer"
              style={{ accentColor }}
              aria-label="Visual density"
            />
            <span className="text-xs font-mono font-bold">{layerItems.length} layers</span>
          </div>
          <p className="text-[11px] font-mono tracking-widest uppercase m-0" style={{ color: 'rgba(26,20,18,0.65)' }}>
            SVG feTurbulence · layered density · editorial typography
          </p>
        </div>
      </div>
    </section>
  );
}

export function COMP147MaximalistVisualSystem(props: COMP147Props): JSX.Element {
  return <COMP147Inner {...props} />;
}

export default COMP147Inner;
