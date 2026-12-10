import * as React from 'react';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-151 — Architectural Interfaces
 * "Blueprint Atelier"
 *
 * A high-fashion lookbook built on a rigorous architectural grid: strong
 * vertical/horizontal hairlines, tabular columnar layout, folio numbering,
 * and precise modular alignment. Navigation between looks via arrow keys;
 * Enter opens a focused detail view.
 *
 * States: idle / loading / empty / error. Responsive, prefers-reduced-motion.
 */
interface COMP151Props {
  mode?: 'idle' | 'loading' | 'empty' | 'error';
  onModeChange?: (mode: string) => void;
}

// <----INSERT YOUR GALLERY ITEMS----->
const LOOKS = [
  {
    id: 'a-01',
    folio: '01',
    title: 'Silk Trench',
    designer: 'Atelier Row',
    season: 'Autumn / Winter 25',
    fabric: 'Japanese silk gabardine',
    color: 'Obsidian',
  },
  {
    id: 'a-02',
    folio: '02',
    title: 'Constructed Blazer',
    designer: 'Maison Atelier',
    season: 'Spring / Summer 25',
    fabric: 'Italian wool crepe',
    color: 'Chalk',
  },
  {
    id: 'a-03',
    folio: '03',
    title: 'Asym Drape Coat',
    designer: 'Studio Section',
    season: 'Autumn / Winter 24',
    fabric: 'Double-faced cashmere',
    color: 'Slate',
  },
];

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export default function COMP151ArchitecturalLookbook({
  mode: modeProp = 'idle',
  onModeChange,
}: COMP151Props) {
  const sectionRef = React.useRef<HTMLElement>(null);
  const isScrollMode = useInteractionMode() === 'scroll';
  const scrollProgress = useScrollProgress(sectionRef, isScrollMode);

  const [mode, setMode] = React.useState<'idle' | 'loading' | 'empty' | 'error'>(modeProp);
  const [selected, setSelected] = React.useState<string | null>(LOOKS[0].id);
  const [exported, setExported] = React.useState(false);

  React.useEffect(() => {
    setMode(modeProp);
  }, [modeProp]);

  React.useEffect(() => {
    if (!isScrollMode || mode !== 'idle') return;
    const idx = Math.min(LOOKS.length - 1, Math.floor(scrollProgress * LOOKS.length));
    setSelected(LOOKS[idx].id);
  }, [isScrollMode, scrollProgress, mode]);

  const handleKeydown = (e: React.KeyboardEvent) => {
    if (mode !== 'idle') return;
    const idx = LOOKS.findIndex((l) => l.id === selected);
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      setSelected(LOOKS[(idx + 1) % LOOKS.length]?.id ?? LOOKS[0].id);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      setSelected(LOOKS[(idx - 1 + LOOKS.length) % LOOKS.length]?.id ?? LOOKS[0].id);
    } else if (e.key === 'Enter' && selected) {
      e.preventDefault();
      onModeChange?.('detail');
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setSelected(LOOKS[0].id);
    }
  };

  const activeLook = LOOKS.find((l) => l.id === selected) ?? LOOKS[0];
  const scrollPct = Math.round(scrollProgress * 100);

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
      ref={sectionRef}
      className={`relative w-full ${isScrollMode ? 'min-h-[250vh] overflow-x-clip' : 'min-h-[70vh]'} bg-[#0d0f12] text-[#f2ede4] focus:outline-none`}
      role="region"
      aria-label="Architectural lookbook grid"
      onKeyDown={handleKeydown}
      tabIndex={0}
    >
      {/* Loading state */}
      {mode === 'loading' && (
        <div className="inset-0 absolute flex flex-col items-center justify-center bg-[#0d0f12]">
          <div className="w-full max-w-4xl grid grid-cols-3 gap-6 p-8">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="col-span-3 md:col-span-1 h-72 bg-[#15181e] border border-[#252a34] animate-pulse rounded-none" />
            ))}
          </div>
          <p className="mt-8 text-xs tracking-[0.2em] uppercase text-[#9ca3af]">Rendering architectural grid…</p>
        </div>
      )}

      {/* Empty state */}
      {mode === 'empty' && (
        <div className="inset-0 absolute flex flex-col items-center justify-center text-center px-6 bg-[#0d0f12]">
          <div className="w-24 h-[1px] bg-[#252a34] mb-8" />
          <h3 className="text-2xl font-light tracking-widest text-[#9ca3af] uppercase">
            No looks on file
          </h3>
          <p className="mt-2 text-sm text-[#9ca3af]">
            The architectural archive is currently empty. Add a look to populate the grid.
          </p>
          <button
            onClick={() => {
              setMode('idle');
              onModeChange?.('idle');
            }}
            className="mt-10 inline-flex items-center gap-2 text-xs border border-[#252a34] px-6 py-3 text-[#f2ede4] hover:bg-[#15181e] transition-colors"
          >
            Initialize archive
          </button>
        </div>
      )}

      {/* Error state */}
      {mode === 'error' && (
        <div className="inset-0 absolute flex flex-col items-center justify-center text-center px-6 bg-[#0d0f12]">
          <div className="w-24 h-[1px] bg-[#ff5f5f] mb-8" />
          <h3 className="text-2xl font-light tracking-widest text-[#ff5f5f] uppercase">Grid fault</h3>
          <p className="mt-2 text-sm text-[#9ca3af]">
            Unable to render the architectural layout. Check your connection and retry.
          </p>
          <button
            onClick={() => {
              setMode('idle');
              onModeChange?.('idle');
            }}
            className="mt-10 inline-flex items-center gap-2 text-xs border border-[#252a34] px-6 py-3 text-[#f2ede4] hover:bg-[#15181e] transition-colors"
          >
            Retry layout
          </button>
        </div>
      )}

      {/* Idle / detail view */}
      {mode === 'idle' && (
        <div className={isScrollMode ? 'sticky top-0 min-h-[640px] h-[calc(100vh-5.5rem)] w-full overflow-x-clip flex items-center' : 'w-full'}>
        <div className="relative h-full w-full max-w-[1500px] mx-auto p-8 md:p-16">
          {/* Column rules */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute left-[33.333%] top-0 bottom-0 w-[1px] bg-[#252a34]/70" />
            <div className="absolute left-[66.666%] top-0 bottom-0 w-[1px] bg-[#252a34]/70" />
            <div
              className="absolute left-0 right-0 h-[1px] bg-[#252a34]/70 transition-all duration-150"
              style={{ top: isScrollMode ? `${26 + scrollProgress * 18}%` : '30%' }}
            />
          </div>

          {isScrollMode && (
            <div className="relative z-10 mb-5 flex items-center gap-3">
              <div className="h-[1px] flex-1 bg-[#252a34] overflow-hidden">
                <div className="h-full bg-[#d97757]" style={{ width: `${scrollPct}%` }} />
              </div>
              <span className="text-[10px] font-mono tracking-[0.24em] uppercase text-[#d97757]">
                FOLIO GRID · {String(scrollPct).padStart(2, '0')}%
              </span>
            </div>
          )}

          <header className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12 md:mb-16">
            <div>
              <p className="text-[10px] tracking-[0.3em] uppercase text-[#d97757]">Lookbook · Grid A</p>
              <h2 className="text-4xl md:text-6xl font-light leading-none tracking-tighter italic text-[#f2ede4]">
                Architectural interfaces
              </h2>
              <p className="mt-2 text-sm text-[#9ca3af]">Folio structure · Columnar composition</p>
            </div>
            <div className="flex items-end gap-6">
              <div className="text-right">
                <p className="text-[10px] tracking-[0.2em] uppercase text-[#9ca3af]">Folio</p>
                <p className="text-3xl font-mono text-[#d97757]">{activeLook.folio}</p>
              </div>
              <div className="hidden md:block">
                <p className="text-[10px] tracking-[0.2em] uppercase text-[#9ca3af]">Nav</p>
                <p className="text-xs font-mono text-[#9ca3af]">← ↑ → ↓ select · Enter detail</p>
              </div>
            </div>
          </header>

          <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-8">
            {/* Column 1: folio + navigation */}
            <div className="md:col-span-3 space-y-6">
              <div>
                <p className="text-[10px] tracking-[0.24em] uppercase text-[#9ca3af] mb-3">Archive</p>
                <ul className="space-y-2">
                  {LOOKS.map((look) => (
                    <li key={look.id}>
                      <button
                        onClick={() => { setSelected(look.id); setExported(false); }}
                        aria-pressed={selected === look.id}
                        className={`w-full text-left px-3 py-2 text-sm font-light border-l-2 transition-colors ${
                          selected === look.id
                            ? 'border-[#d97757] bg-[#15181e] text-[#d97757] font-medium'
                            : 'border-transparent text-[#9ca3af] hover:text-[#f2ede4] hover:border-[#252a34]'
                        }`}
                      >
                        {look.folio} · {look.title}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="border-t border-[#252a34] pt-6">
                <p className="text-[10px] tracking-[0.24em] uppercase text-[#9ca3af] mb-2">Season index</p>
                <p className="text-xs text-[#9ca3af] leading-relaxed">
                  A/W 25 · S/S 25 · A/W 24
                </p>
              </div>
            </div>

            {/* Column 2: look detail */}
            <div className="md:col-span-6">
              <div className="space-y-6">
                <div className="relative aspect-[4/3] bg-[#15181e] border border-[#252a34] overflow-hidden group">
                  <div className="absolute inset-0 bg-gradient-to-b from-[#0d0f12]/0 to-[#0d0f12]/90" />
                  <svg
                    className="w-full h-full text-[#d97757] transition-transform duration-150"
                    viewBox="0 0 400 300"
                    preserveAspectRatio="xMidYMid slice"
                    style={isScrollMode ? { transform: `scale(${1 + scrollProgress * 0.14}) rotate(${(scrollProgress - 0.5) * 14}deg)` } : undefined}
                  >
                    <line x1="0" y1="150" x2="400" y2="150" stroke="currentColor" strokeOpacity="0.2" strokeDasharray="4 4" />
                    <line x1="200" y1="0" x2="200" y2="300" stroke="currentColor" strokeOpacity="0.2" strokeDasharray="4 4" />
                    <rect x="90" y="45" width="220" height="210" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1" />
                    <polygon points="140,255 200,55 260,255" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeOpacity="0.65" strokeWidth="1.5" />
                    <circle cx="200" cy="145" r="54" fill="none" stroke="#f2ede4" strokeOpacity="0.25" strokeWidth="1" />
                  </svg>
                  <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-[10px] font-mono tracking-[0.2em] uppercase text-[#f2ede4]/80">
                    <span>PLATE {activeLook.folio} // {activeLook.designer}</span>
                    <span className="text-[#d97757]">{activeLook.color}</span>
                  </div>
                </div>
                <div>
                  <h3 className="text-2xl md:text-3xl font-light leading-none tracking-tight text-[#f2ede4]">
                    {activeLook.title}
                  </h3>
                  <p className="mt-2 text-xs text-[#d97757] tracking-widest uppercase">
                    {activeLook.designer}
                  </p>
                </div>
                <dl className="grid grid-cols-3 gap-4 text-sm text-[#cbd5e1] border-t border-[#252a34] pt-4">
                  <div>
                    <dt className="text-[10px] tracking-[0.24em] uppercase text-[#9ca3af] mb-1">Season</dt>
                    <dd>{activeLook.season}</dd>
                  </div>
                  <div>
                    <dt className="text-[10px] tracking-[0.24em] uppercase text-[#9ca3af] mb-1">Fabric</dt>
                    <dd>{activeLook.fabric}</dd>
                  </div>
                  <div>
                    <dt className="text-[10px] tracking-[0.24em] uppercase text-[#9ca3af] mb-1">Color</dt>
                    <dd>{activeLook.color}</dd>
                  </div>
                </dl>
              </div>
            </div>

            {/* Column 3: specs & actions */}
            <div className="md:col-span-3 space-y-6">
              <div className="space-y-4 border border-[#252a34] bg-[#15181e]/60 p-5">
                <p className="text-[10px] tracking-[0.24em] uppercase text-[#d97757]">Construction</p>
                <ul className="space-y-2 text-xs text-[#cbd5e1] leading-relaxed">
                  <li>Bias-cut panel alignment</li>
                  <li>French-seam finishing</li>
                  <li>Hand-felled hem</li>
                </ul>
                <p className="text-[10px] tracking-[0.24em] uppercase text-[#d97757] pt-3 border-t border-[#252a34]">Material provenance</p>
                <ul className="space-y-2 text-xs text-[#cbd5e1] leading-relaxed">
                  <li>Biella, Italy — wool</li>
                  <li>Kyoto, Japan — silk</li>
                  <li>Inner Mongolia — cashmere</li>
                </ul>
              </div>
              <button
                onClick={() => setExported(true)}
                className="w-full flex items-center justify-center gap-2 text-[10px] tracking-[0.2em] uppercase border border-[#d97757]/50 bg-[#d97757]/10 px-6 py-3 text-[#f2ede4] hover:bg-[#d97757]/25 transition-colors"
              >
                <span>{exported ? `Grid ${activeLook.folio} exported ✓` : 'Export grid'}</span>
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
              </button>
            </div>
          </div>
        </div>
        </div>
      )}
    </section>
  );
}
