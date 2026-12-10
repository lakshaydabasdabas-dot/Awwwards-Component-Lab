import React, { useState, useEffect, useCallback } from 'react';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

export interface HeroHighFashionEditorialProps {
  className?: string;
}

// <----INSERT YOUR GALLERY ITEMS----->
const COLLECTIONS = [
  {
    id: 'aw25',
    index: '01',
    title: 'Autumn / Winter 25',
    subtitle: 'The Archive Reimagined',
    note: 'Sculpted wool tailoring, architectural bias cuts, and obsidian velvet.',
    city: 'PARIS · PALAIS DE TOKYO',
    accent: '#d4a373',
    gradient: 'from-[#281f1a] via-[#131012] to-[#080709]',
  },
  {
    id: 'ss26',
    index: '02',
    title: 'Spring / Summer 26',
    subtitle: 'Light as a Gesture',
    note: 'Translucent silk organza suspended in motion under glass.',
    city: 'MILAN · FONDAZIONE',
    accent: '#c98a8b',
    gradient: 'from-[#25171c] via-[#140e12] to-[#080709]',
  },
  {
    id: 'resort',
    index: '03',
    title: 'Resort Capsule',
    subtitle: 'Coastal Atelier',
    note: 'Sun-bleached linen columns and raw travertine silhouettes.',
    city: 'CAPRI · VILLA MALAPARTE',
    accent: '#b7c2b0',
    gradient: 'from-[#1a221d] via-[#101412] to-[#080709]',
  },
];

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export const HeroHighFashionEditorial: React.FC<HeroHighFashionEditorialProps> = ({
  className = '',
}) => {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollWrapRef = React.useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const [active, setActive] = useState<number>(0);
  const [previewOpen, setPreviewOpen] = useState<boolean>(false);

  useEffect(() => {
    if (!isScrollMode) return;
    const idx = Math.min(COLLECTIONS.length - 1, Math.floor(scrollProgress * COLLECTIONS.length));
    setActive(idx);
  }, [isScrollMode, scrollProgress]);
  const [reduced, setReduced] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPreviewOpen(false);
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        setActive((p) => (p + 1) % COLLECTIONS.length);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setActive((p) => (p - 1 + COLLECTIONS.length) % COLLECTIONS.length);
      } else if (e.key === 'Enter' && document.activeElement === document.body) {
        e.preventDefault();
        setPreviewOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const onSelect = useCallback((i: number) => setActive(i), []);
  const current = COLLECTIONS[active] ?? COLLECTIONS[0];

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
    <div
      onPointerMove={handleStageCursorMove}
      onPointerLeave={handleStageCursorLeave}
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative w-full min-h-[250vh] overflow-x-clip bg-[#0a090c]' : 'relative w-full'}
    >
    <section
      className={`${
        isScrollMode
          ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-hidden bg-[#0a090c] text-[#f5efe6]'
          : 'relative min-h-screen w-full overflow-hidden bg-[#0a090c] text-[#f5efe6]'
      } ${className}`}
      aria-label="High-fashion editorial hero — seasonal collections lookbook"
    >
      {/* Couture double hairline frame */}
      <div className="absolute inset-0 border border-[#f5efe6]/10 pointer-events-none" aria-hidden="true" />
      <div className="absolute inset-3 border border-[#d4a373]/15 pointer-events-none" aria-hidden="true" />

      <div className={`relative z-10 mx-auto max-w-[1440px] w-full flex flex-col justify-between px-6 sm:px-10 lg:px-14 ${isScrollMode ? 'h-full py-6 lg:py-8' : 'min-h-screen py-8 lg:py-12'}`}>
        <header className="flex flex-wrap items-center justify-between gap-4 pb-8 border-b border-[#f5efe6]/10">
          <div className="flex items-center gap-4">
            <div className="flex -space-x-1.5" role="group" aria-label="Collection selector">
              {COLLECTIONS.map((c, i) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelect(i)}
                  aria-pressed={active === i}
                  aria-label={`Select ${c.title}`}
                  className={`relative w-7 h-7 rounded-full border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a373] ${
                    active === i
                      ? 'bg-[#d4a373]/30 border-[#d4a373] scale-110 z-10'
                      : 'border-[#f5efe6]/20 bg-[#f5efe6]/5 hover:bg-[#f5efe6]/15'
                  } ${reduced ? 'transition-none' : ''}`}
                >
                  <span className="sr-only">{c.title}</span>
                </button>
              ))}
            </div>
            <span className="font-mono text-[10px] tracking-[0.42em] uppercase text-[#d4a373]">
              {isScrollMode
                ? `SCROLL · ${String(Math.round(scrollProgress * 100)).padStart(2, '0')}% · LOOK ${current.index}`
                : `MAISON NO. ${current.index}`}
            </span>
          </div>

          <nav className="flex items-center gap-6 text-[10px] tracking-[0.45em] uppercase text-[#f5efe6]/55">
            {['Atelier', 'Journal', 'Contact'].map((label) => (
              <a
                key={label}
                href={`#${label.toLowerCase()}`}
                onClick={(e) => {
                  e.preventDefault();
                  setPreviewOpen(true);
                }}
                className="hover:text-[#d4a373] transition-colors focus-visible:underline focus-visible:text-[#d4a373]"
              >
                {label}
              </a>
            ))}
          </nav>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center my-auto py-8">
          {/* Editorial copy column */}
          <div className="lg:col-span-5 flex flex-col justify-center">
            <p className="tracking-[0.42em] uppercase text-[10px] font-medium text-[#d4a373] mb-4">
              {current.city} · ONLINE PREVIEW
            </p>
            <h1
              className={`font-serif text-5xl sm:text-6xl xl:text-[5.25rem] font-extrabold leading-[0.9] tracking-tighter italic mb-5 text-[#f5efe6] ${
                reduced ? '' : 'transition-all duration-500'
              }`}
            >
              {current.title}
            </h1>
            <p className="text-xl lg:text-2xl leading-relaxed text-[#f5efe6]/80 max-w-[38ch] mb-3 font-serif italic">
              {current.subtitle}
            </p>
            <p className="text-sm leading-relaxed text-[#f5efe6]/55 max-w-[44ch] mb-8">
              {current.note}
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => setPreviewOpen((v) => !v)}
                aria-expanded={previewOpen}
                className="inline-flex items-center gap-3 rounded-sm border border-[#d4a373]/50 bg-[#d4a373]/15 px-7 py-4 text-[10px] tracking-[0.38em] uppercase font-semibold text-[#f5efe6] hover:bg-[#d4a373] hover:text-[#0a090c] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a373]"
              >
                {previewOpen ? 'Close Lookbook' : 'Enter Lookbook'}
                <span aria-hidden="true">{previewOpen ? '×' : '→'}</span>
              </button>
              <span className="font-mono text-[10px] tracking-[0.35em] uppercase text-[#f5efe6]/35">
                {active + 1} / {COLLECTIONS.length}
              </span>
            </div>

            {previewOpen && (
              <div className="mt-6 p-5 border border-[#d4a373]/30 bg-[#141115]/90 backdrop-blur-md">
                <p className="font-mono text-[10px] tracking-[0.35em] uppercase text-[#d4a373] mb-2">
                  RUNWAY DOSSIER · {current.id.toUpperCase()}
                </p>
                <p className="text-sm text-[#f5efe6]/80 leading-relaxed">
                  36 silhouettes · Hand-finished in Milan &amp; Paris. Use arrow keys or select any vertical plate to inspect seasonal textiles.
                </p>
              </div>
            )}
          </div>

          {/* Visual column — flexible expanding runway lookbook plates */}
          <div className="lg:col-span-7 flex flex-col sm:flex-row gap-4 h-auto sm:h-[460px] lg:h-[540px]">
            {COLLECTIONS.map((c, i) => {
              const isActive = active === i;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelect(i)}
                  onMouseEnter={() => onSelect(i)}
                  onFocus={() => onSelect(i)}
                  aria-pressed={isActive}
                  aria-label={`${c.title} — ${c.subtitle}`}
                  className={`group relative text-left overflow-hidden border rounded-sm min-h-[160px] sm:min-h-0 flex flex-col justify-between p-5 sm:p-6 transition-all ${
                    reduced ? 'duration-0' : 'duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]'
                  } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a373] ${
                    isActive
                      ? 'sm:flex-[2.2] border-[#d4a373]/60'
                      : 'sm:flex-1 border-[#f5efe6]/12 opacity-75 hover:opacity-100'
                  }`}
                >
                  {/* Layered textile gradient */}
                  <div className={`absolute inset-0 bg-gradient-to-br ${c.gradient} pointer-events-none`} />

                  {/* Couture SVG architectural drape lines & spotlight halo */}
                  <svg
                    className="absolute inset-0 w-full h-full pointer-events-none opacity-45 group-hover:opacity-75 transition-opacity duration-700"
                    viewBox="0 0 320 520"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <defs>
                      <radialGradient id={`glow-${c.id}`} cx="50%" cy="35%" r="55%">
                        <stop offset="0%" stopColor={c.accent} stopOpacity="0.34" />
                        <stop offset="100%" stopColor={c.accent} stopOpacity="0" />
                      </radialGradient>
                    </defs>
                    <rect width="320" height="520" fill={`url(#glow-${c.id})`} />
                    <path
                      d="M 40 0 C 120 160, 200 280, 280 520 M 110 0 C 145 180, 175 310, 220 520 M 220 0 C 165 200, 130 340, 80 520"
                      fill="none"
                      stroke={c.accent}
                      strokeWidth="0.9"
                      strokeOpacity="0.4"
                    />
                    <ellipse
                      cx="160"
                      cy="210"
                      rx={isActive ? 92 : 64}
                      ry="140"
                      fill="none"
                      stroke="#f5efe6"
                      strokeOpacity="0.14"
                      strokeWidth="0.8"
                    />
                  </svg>

                  {/* Top index */}
                  <div className="relative z-10 flex items-center justify-between w-full">
                    <span className="font-mono text-[10px] tracking-[0.45em] uppercase text-[#f5efe6]/60">
                      {c.index} · {c.id.toUpperCase()}
                    </span>
                    <span
                      className={`w-2 h-2 rounded-full transition-transform ${
                        isActive ? 'scale-125' : 'scale-75 opacity-40'
                      }`}
                      style={{ backgroundColor: c.accent }}
                    />
                  </div>

                  {/* Bottom editorial caption */}
                  <div className="relative z-10 mt-auto">
                    <p
                      className="font-mono text-[9px] tracking-[0.38em] uppercase mb-2"
                      style={{ color: c.accent }}
                    >
                      {c.city}
                    </p>
                    <p className="font-serif italic text-xl sm:text-2xl font-semibold text-[#f5efe6] leading-tight">
                      {c.title}
                    </p>
                    <p
                      className={`text-[10px] tracking-[0.3em] uppercase text-[#f5efe6]/60 mt-2 transition-opacity ${
                        isActive ? 'opacity-100' : 'opacity-70 sm:opacity-0 sm:group-hover:opacity-90'
                      }`}
                    >
                      {c.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <footer className="pt-5 border-t border-[#f5efe6]/10 flex flex-wrap items-center justify-between gap-4 font-mono text-[10px] tracking-[0.4em] uppercase text-[#f5efe6]/40">
          <span>Best viewed at 1440px · Atelier Archive</span>
          <span>←/→ Switch Look · Esc Close</span>
        </footer>
      </div>
    </section>
    </div>
  );
};

export default HeroHighFashionEditorial;
