import * as React from 'react';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-346 (COMP-153) — High-Fashion Editorial
 * "Maison Portfolio"
 *
 * Minimal luxury editorial: generous whitespace, Didot-esque typographic
 * hierarchy, bespoke architectural garment plates, crossfade transitions,
 * and an accessible lookbook dossier drawer triggered by click or keyboard.
 *
 * States: idle / loading / empty / error.
 */
interface COMP153Props {
  mode?: 'idle' | 'loading' | 'empty' | 'error';
  onModeChange?: (mode: string) => void;
}

interface EditorialPiece {
  id: string;
  code: string;
  title: string;
  house: string;
  price: string;
  fabric: string;
  detail: string;
  accent: string;
  silhouette: 'trench' | 'blazer' | 'coat';
}

// <----INSERT YOUR GALLERY ITEMS----->
const EDITORIAL_PIECES: EditorialPiece[] = [
  {
    id: 'e-01',
    code: 'LOOK 01',
    title: 'Noir Trench',
    house: 'Maison Atelier',
    price: '£1,850',
    fabric: 'Barathea Wool · 420 gsm',
    detail: 'Double-breasted storm silhouette with sculpted shoulder line, horn buckle belt, and floating yoke.',
    accent: '#d4b483',
    silhouette: 'trench',
  },
  {
    id: 'e-02',
    code: 'LOOK 02',
    title: 'Chalk Blazer',
    house: 'Atelier Row',
    price: '£1,200',
    fabric: 'Brushed Silk Linen · 310 gsm',
    detail: 'Elongated peak lapel, double-vent architectural back, and hand-stitched ivory horn closures.',
    accent: '#e4ddd2',
    silhouette: 'blazer',
  },
  {
    id: 'e-03',
    code: 'LOOK 03',
    title: 'Slate Coat',
    house: 'Studio Section',
    price: '£2,400',
    fabric: 'Double-Faced Cashmere · 540 gsm',
    detail: 'Asymmetrical wrap closure with raw-bound seams and draped column proportions.',
    accent: '#9db4c0',
    silhouette: 'coat',
  },
];

// <----INSERT YOUR TYPOGRAPHY / COPY----->
function EditorialPlateSvg({ piece }: { piece: EditorialPiece }) {
  return (
    <svg
      viewBox="0 0 360 440"
      className="w-full h-full"
      role="img"
      aria-label={`${piece.title} architectural tailoring silhouette`}
    >
      <defs>
        <radialGradient id={`plate-glow-${piece.id}`} cx="50%" cy="40%" r="55%">
          <stop offset="0%" stopColor={piece.accent} stopOpacity="0.22" />
          <stop offset="65%" stopColor={piece.accent} stopOpacity="0.05" />
          <stop offset="100%" stopColor="#0b0a09" stopOpacity="0" />
        </radialGradient>
        <pattern id={`grid-${piece.id}`} width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(246,241,234,0.045)" strokeWidth="0.75" />
        </pattern>
      </defs>

      <rect width="360" height="440" fill={`url(#grid-${piece.id})`} />
      <rect width="360" height="440" fill={`url(#plate-glow-${piece.id})`} />

      {/* Atelier framing lines */}
      <line x1="180" y1="24" x2="180" y2="416" stroke={piece.accent} strokeOpacity="0.2" strokeDasharray="3 5" />
      <line x1="36" y1="128" x2="324" y2="128" stroke="rgba(246,241,234,0.1)" />
      <circle cx="180" cy="184" r="112" fill="none" stroke={piece.accent} strokeOpacity="0.18" strokeWidth="0.9" />
      <circle cx="180" cy="184" r="144" fill="none" stroke="rgba(246,241,234,0.08)" strokeDasharray="2 6" />

      {piece.silhouette === 'trench' && (
        <g stroke={piece.accent} fill="rgba(212,180,131,0.08)" strokeWidth="1.4" strokeLinejoin="round">
          <path d="M 142 74 L 180 96 L 218 74 L 246 92 L 266 218 L 244 224 L 232 146 L 242 356 L 118 356 L 128 146 L 116 224 L 94 218 L 114 92 Z" />
          <path d="M 142 74 L 166 132 L 180 96 L 194 132 L 218 74" fill="none" />
          <line x1="130" y1="196" x2="230" y2="196" strokeWidth="2.4" />
          <rect x="171" y="190" width="18" height="12" fill="#0b0a09" stroke={piece.accent} strokeWidth="1.2" />
          <circle cx="160" cy="146" r="2.5" fill={piece.accent} />
          <circle cx="200" cy="146" r="2.5" fill={piece.accent} />
          <circle cx="160" cy="172" r="2.5" fill={piece.accent} />
          <circle cx="200" cy="172" r="2.5" fill={piece.accent} />
        </g>
      )}

      {piece.silhouette === 'blazer' && (
        <g stroke={piece.accent} fill="rgba(228,221,210,0.08)" strokeWidth="1.4" strokeLinejoin="round">
          <path d="M 144 78 L 180 104 L 216 78 L 252 98 L 266 226 L 240 230 L 228 144 L 232 294 L 180 282 L 128 294 L 132 144 L 120 230 L 94 226 L 108 98 Z" />
          <path d="M 144 78 L 162 154 L 180 184 L 198 154 L 216 78" fill="none" />
          <line x1="180" y1="184" x2="180" y2="282" />
          <circle cx="180" cy="204" r="3" fill={piece.accent} />
          <circle cx="180" cy="236" r="3" fill={piece.accent} />
        </g>
      )}

      {piece.silhouette === 'coat' && (
        <g stroke={piece.accent} fill="rgba(157,180,192,0.09)" strokeWidth="1.4" strokeLinejoin="round">
          <path d="M 138 70 L 180 92 L 222 70 L 258 96 L 274 236 L 246 242 L 234 150 L 252 374 L 108 374 L 126 150 L 114 242 L 86 236 L 102 96 Z" />
          <path d="M 138 70 L 204 202 L 204 374" fill="none" />
          <path d="M 222 70 L 178 134" fill="none" />
          <line x1="120" y1="214" x2="240" y2="214" strokeDasharray="5 3" />
        </g>
      )}

      {/* Corner registration marks */}
      <g stroke="rgba(246,241,234,0.35)" strokeWidth="1" fill="none">
        <path d="M 22 36 L 22 22 L 36 22" />
        <path d="M 324 22 L 338 22 L 338 36" />
        <path d="M 22 404 L 22 418 L 36 418" />
        <path d="M 324 418 L 338 418 L 338 404" />
      </g>

      <text x="34" y="48" fill="rgba(246,241,234,0.55)" fontSize="9" fontFamily="monospace" letterSpacing="3">
        {piece.code}
      </text>
      <text x="326" y="48" textAnchor="end" fill={piece.accent} fontSize="9" fontFamily="monospace" letterSpacing="2">
        ATELIER ARCHIVE
      </text>
    </svg>
  );
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export default function COMP153HighFashionEditorial({
  mode: modeProp = 'idle',
  onModeChange,
}: COMP153Props) {
  const sectionRef = React.useRef<HTMLElement>(null);
  const isScrollMode = useInteractionMode() === 'scroll';
  const scrollProgress = useScrollProgress(sectionRef, isScrollMode);

  const [mode, setMode] = React.useState<'idle' | 'loading' | 'empty' | 'error'>(modeProp);
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(0);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const closeBtnRef = React.useRef<HTMLButtonElement>(null);
  const reducedMotion = React.useMemo(
    () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  );

  React.useEffect(() => {
    setMode(modeProp);
  }, [modeProp]);

  React.useEffect(() => {
    if (!isScrollMode || mode !== 'idle' || drawerOpen) return;
    const idx = Math.min(EDITORIAL_PIECES.length - 1, Math.floor(scrollProgress * EDITORIAL_PIECES.length));
    setActiveIndex(idx);
  }, [isScrollMode, scrollProgress, mode, drawerOpen]);

  React.useEffect(() => {
    if (drawerOpen) {
      closeBtnRef.current?.focus();
    }
  }, [drawerOpen]);

  const closeDrawer = React.useCallback(() => {
    setDrawerOpen(false);
    triggerRef.current?.focus();
  }, []);

  const handleKeydown = (e: React.KeyboardEvent) => {
    if (mode !== 'idle') return;
    if (drawerOpen) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeDrawer();
      }
      return;
    }
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % EDITORIAL_PIECES.length);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + EDITORIAL_PIECES.length) % EDITORIAL_PIECES.length);
    } else if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'BUTTON') {
      e.preventDefault();
      setDrawerOpen(true);
    }
  };

  const piece = EDITORIAL_PIECES[activeIndex];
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
      className={`relative w-full ${isScrollMode ? 'min-h-[250vh] overflow-x-clip' : 'min-h-[680px] overflow-hidden'} bg-[#0b0a09] text-[#f6f1ea]`}
      role="region"
      aria-label="High-fashion editorial lookbook"
      onKeyDown={handleKeydown}
      tabIndex={-1}
    >
      {/* Subtle warm editorial backdrop glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 70% 50% at 30% 45%, rgba(212,180,131,0.09), transparent 70%), radial-gradient(ellipse 60% 45% at 85% 20%, rgba(157,180,192,0.05), transparent 70%)',
        }}
        aria-hidden="true"
      />

      {/* Loading */}
      {mode === 'loading' && (
        <div className="inset-0 absolute flex flex-col items-center justify-center z-20">
          <div className="w-full max-w-2xl h-[420px] bg-[#141210] border border-[#292521] animate-pulse" />
          <p className="mt-6 text-xs tracking-[0.2em] uppercase text-[#a39b8e]">Composing editorial layout…</p>
        </div>
      )}

      {/* Empty */}
      {mode === 'empty' && (
        <div className="inset-0 absolute flex flex-col items-center justify-center text-center px-6 z-20">
          <div className="w-24 h-[1px] bg-[#292521] mb-8" />
          <h3 className="text-2xl font-light tracking-widest text-[#a39b8e] uppercase">No editorials</h3>
          <p className="mt-2 text-sm text-[#787166]">The portfolio contains no published pieces.</p>
          <button
            type="button"
            onClick={() => {
              setMode('idle');
              onModeChange?.('idle');
            }}
            className="mt-8 inline-flex items-center gap-2 text-xs border border-[#292521] px-6 py-3 text-[#f6f1ea] hover:bg-[#141210] transition-colors"
          >
            Initialize portfolio
          </button>
        </div>
      )}

      {/* Error */}
      {mode === 'error' && (
        <div className="inset-0 absolute flex flex-col items-center justify-center text-center px-6 z-20">
          <div className="w-24 h-[1px] bg-[#ef6461] mb-8" />
          <h3 className="text-2xl font-light tracking-widest text-[#ef6461] uppercase">Editorial fault</h3>
          <p className="mt-2 text-sm text-[#a39b8e]">Unable to render the lookbook. Retry to reload.</p>
          <button
            type="button"
            onClick={() => {
              setMode('idle');
              onModeChange?.('idle');
            }}
            className="mt-8 inline-flex items-center gap-2 text-xs border border-[#292521] px-6 py-3 text-[#f6f1ea] hover:bg-[#141210] transition-colors"
          >
            Retry editorial
          </button>
        </div>
      )}

      {/* Idle */}
      {mode === 'idle' && (
        <div className={isScrollMode ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip flex items-center' : 'w-full'}>
        <div className="relative z-10 w-full max-w-[1200px] mx-auto px-6 py-8 md:px-14 md:py-10 flex flex-col justify-between min-h-[640px]">
          {isScrollMode && (
            <div className="mb-4 flex items-center gap-3">
              <div className="h-[1px] flex-1 bg-[#292521] overflow-hidden">
                <div className="h-full bg-[#d4b483]" style={{ width: `${scrollPct}%` }} />
              </div>
              <span className="text-[10px] font-mono tracking-[0.24em] uppercase text-[#d4b483]">
                RUNWAY LOOKBOOK · {String(scrollPct).padStart(2, '0')}%
              </span>
            </div>
          )}
          <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#292521] pb-6 mb-8">
            <div>
              <p className="text-[10px] tracking-[0.38em] uppercase text-[#d4b483] mb-2">
                Maison Portfolio · Spring / Summer
              </p>
              <h1 className="text-5xl md:text-6xl font-light leading-none tracking-tight italic text-[#f6f1ea]">
                The Atelier
              </h1>
            </div>
            <div className="flex items-center gap-2" role="tablist" aria-label="Select editorial look">
              {EDITORIAL_PIECES.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === activeIndex}
                  onClick={() => setActiveIndex(idx)}
                  className={`px-3 py-1.5 text-[10px] font-mono tracking-[0.2em] uppercase border transition-colors ${
                    idx === activeIndex
                      ? 'border-[#d4b483] bg-[#d4b483] text-[#0b0a09] font-semibold'
                      : 'border-[#292521] text-[#a39b8e] hover:border-[#d4b483]/50 hover:text-[#f6f1ea]'
                  }`}
                >
                  0{idx + 1}
                </button>
              ))}
            </div>
          </header>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 md:gap-12 items-center flex-1">
            {/* Editorial visual plate */}
            <div className="lg:col-span-6">
              <div className="relative w-full max-w-[440px] mx-auto aspect-[4/5] bg-[#141210] border border-[#292521] overflow-hidden shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
                <div
                  className={`absolute inset-0 ${
                    reducedMotion ? '' : 'transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
                  }`}
                  style={isScrollMode && !reducedMotion ? { transform: `scale(${1 + scrollProgress * 0.1}) translateY(${(0.5 - scrollProgress) * 18}px)` } : undefined}
                >
                  <EditorialPlateSvg piece={piece} />
                </div>
                <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-[#0b0a09]/95 via-[#0b0a09]/60 to-transparent flex items-center justify-between">
                  <span className="text-[10px] font-mono tracking-[0.22em] uppercase text-[#d4b483]">
                    Look {activeIndex + 1} of {EDITORIAL_PIECES.length}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveIndex((i) => (i - 1 + EDITORIAL_PIECES.length) % EDITORIAL_PIECES.length)
                      }
                      aria-label="Previous look"
                      className="w-8 h-8 rounded-full bg-[#141210] border border-[#292521] flex items-center justify-center text-[#f6f1ea] hover:border-[#d4b483] transition-colors"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 19l-7-7 7-7" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveIndex((i) => (i + 1) % EDITORIAL_PIECES.length)}
                      aria-label="Next look"
                      className="w-8 h-8 rounded-full bg-[#141210] border border-[#292521] flex items-center justify-center text-[#f6f1ea] hover:border-[#d4b483] transition-colors"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Editorial typography & specification */}
            <div className="lg:col-span-6 space-y-6">
              <div>
                <p className="text-[10px] tracking-[0.26em] uppercase text-[#d4b483] mb-2">
                  {piece.house} · Editorial · Lookbook
                </p>
                <h2 className="text-4xl md:text-5xl font-light leading-none tracking-tight italic text-[#f6f1ea] mb-4">
                  {piece.title}
                </h2>
                <p className="text-sm text-[#bfb6a8] leading-relaxed max-w-md">{piece.detail}</p>
              </div>

              <div className="grid grid-cols-2 gap-6 py-5 border-y border-[#292521]">
                <div>
                  <p className="text-[10px] tracking-[0.24em] uppercase text-[#a39b8e] mb-1">Material</p>
                  <p className="text-xs font-mono text-[#f6f1ea]">{piece.fabric}</p>
                </div>
                <div>
                  <p className="text-[10px] tracking-[0.24em] uppercase text-[#a39b8e] mb-1">Atelier Price</p>
                  <p className="text-2xl font-mono text-[#d4b483]">{piece.price}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  ref={triggerRef}
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  className="px-6 py-3 text-xs tracking-[0.22em] uppercase bg-[#d4b483] text-[#0b0a09] font-semibold hover:bg-[#e5cba0] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4b483]"
                >
                  Open Look Dossier
                </button>
                <span className="text-[10px] tracking-[0.2em] uppercase text-[#a39b8e]">
                  ← / → Navigate · Enter Details
                </span>
              </div>
            </div>
          </div>
        </div>
        </div>
      )}

      {/* Look drawer (focus-managed) */}
      {drawerOpen && mode === 'idle' && (
        <div
          className="fixed inset-0 z-50 bg-[#0b0a09]/92 backdrop-blur-sm flex items-center justify-center p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Look details"
          onClick={closeDrawer}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault();
              closeDrawer();
            }
          }}
        >
          <div
            className="relative w-full max-w-3xl bg-[#141210] border border-[#292521] p-6 md:p-12 shadow-2xl overflow-y-auto max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              ref={closeBtnRef}
              type="button"
              onClick={closeDrawer}
              className="absolute top-4 right-4 w-9 h-9 rounded-full border border-[#292521] flex items-center justify-center text-[#f6f1ea] hover:border-[#d4b483] transition-colors"
              aria-label="Close look details"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              <div className="aspect-[4/5] bg-[#0b0a09] border border-[#292521] relative overflow-hidden">
                <EditorialPlateSvg piece={piece} />
              </div>
              <div className="space-y-5">
                <p className="text-[10px] tracking-[0.24em] uppercase text-[#d4b483]">{piece.code}</p>
                <h2 className="text-4xl font-light leading-none tracking-tight italic text-[#f6f1ea]">
                  {piece.title}
                </h2>
                <p className="text-xs tracking-widest uppercase text-[#a39b8e]">{piece.house}</p>
                <p className="text-sm text-[#bfb6a8] leading-relaxed">{piece.detail}</p>
                <div className="pt-4 border-t border-[#292521]">
                  <p className="text-[10px] tracking-[0.24em] uppercase text-[#a39b8e] mb-1">Material</p>
                  <p className="text-xs font-mono text-[#f6f1ea] mb-4">{piece.fabric}</p>
                  <p className="text-[10px] tracking-[0.24em] uppercase text-[#a39b8e] mb-1">Price</p>
                  <p className="text-2xl font-mono text-[#d4b483]">{piece.price}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
