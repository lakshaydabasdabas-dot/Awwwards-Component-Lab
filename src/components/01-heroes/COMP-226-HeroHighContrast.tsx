import React, { useState, useCallback, useEffect } from 'react';

export interface HeroHighContrastProps {
  className?: string;
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const PAIRS = [
  {
    kicker: '01 · SCALE',
    head: 'Oversized.',
    sub: 'Typographic scale pushed to the edge of the frame.',
    metric: '128px / 0.85 LH',
    tracking: '-0.05em',
    weight: 900,
    italic: false,
  },
  {
    kicker: '02 · WEIGHT',
    head: 'Ultra-black.',
    sub: 'Maximum mass, minimum distraction.',
    metric: '900 WGT / TIGHT',
    tracking: '-0.06em',
    weight: 900,
    italic: false,
  },
  {
    kicker: '03 · INVERSION',
    head: 'Negative.',
    sub: 'Ink and paper flipped with Swiss precision.',
    metric: '100% INVERTED',
    tracking: '-0.03em',
    weight: 800,
    italic: true,
  },
  {
    kicker: '04 · TRACKING',
    head: 'Wide-set.',
    sub: 'Breathing room carved between every letterform.',
    metric: '+0.14EM / OPEN',
    tracking: '0.10em',
    weight: 700,
    italic: false,
  },
];

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export const HeroHighContrast: React.FC<HeroHighContrastProps> = ({ className = '' }) => {
  const [active, setActive] = useState<number>(0);
  const [inverted, setInverted] = useState<boolean>(false);
  const [specimenOpen, setSpecimenOpen] = useState<boolean>(false);
  const [trackingOffset, setTrackingOffset] = useState<number>(0);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const onKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        setActive((p) => (p + 1) % PAIRS.length);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setActive((p) => (p - 1 + PAIRS.length) % PAIRS.length);
      } else if (e.key === 'i' || e.key === 'I') {
        setInverted((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (specimenOpen) setSpecimenOpen(false);
        else {
          setActive(0);
          setInverted(false);
          setTrackingOffset(0);
        }
      }
    },
    [specimenOpen]
  );

  useEffect(() => {
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onKeyDown]);

  const current = PAIRS[active] ?? PAIRS[0];
  const isNegative = inverted || active === 2;

  const bgClass = isNegative ? 'bg-[#f4f1ea] text-[#050506]' : 'bg-[#050506] text-[#f4f1ea]';
  const borderHairline = isNegative ? 'border-[#050506]/15' : 'border-[#f4f1ea]/12';
  const mutedText = isNegative ? 'text-[#050506]/55' : 'text-[#f4f1ea]/55';
  const subtleSurface = isNegative ? 'bg-[#050506]/[0.04]' : 'bg-[#f4f1ea]/[0.04]';
  const btnHover = isNegative
    ? 'bg-[#050506] text-[#f4f1ea] hover:bg-[#e63946] hover:border-[#e63946]'
    : 'bg-[#f4f1ea] text-[#050506] hover:bg-[#e63946] hover:text-white hover:border-[#e63946]';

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
      className={`relative min-h-screen w-full overflow-hidden transition-colors ${
        reducedMotion ? 'duration-0' : 'duration-500'
      } ${bgClass} ${className}`}
      aria-label="High-contrast typography hero — kinetic editorial type pairings"
    >
      {/* Swiss architectural registration frame & coordinate grid SVG */}
      <div className={`absolute inset-3 border ${borderHairline} pointer-events-none`} aria-hidden="true" />
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none opacity-[0.14]"
        aria-hidden="true"
        preserveAspectRatio="none"
      >
        <defs>
          <pattern id="hc-grid" width="64" height="64" patternUnits="userSpaceOnUse">
            <path
              d="M 64 0 L 0 0 0 64"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.6"
              strokeOpacity="0.35"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#hc-grid)" />
        <line x1="33.33%" y1="0" x2="33.33%" y2="100%" stroke="#e63946" strokeWidth="0.75" strokeOpacity="0.4" />
        <line x1="0" y1="78%" x2="100%" y2="78%" stroke="currentColor" strokeWidth="0.6" strokeOpacity="0.25" />
      </svg>

      <div className="relative z-10 mx-auto max-w-[1440px] w-full min-h-screen flex flex-col justify-between px-6 sm:px-10 lg:px-14 py-8 lg:py-12">
        <header className={`flex flex-wrap items-center justify-between gap-4 pb-6 border-b ${borderHairline}`}>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5" role="group" aria-label="Type pairing quick jump">
              {PAIRS.map((p, i) => (
                <button
                  key={p.kicker}
                  type="button"
                  onClick={() => setActive(i)}
                  aria-pressed={active === i}
                  aria-label={`Select ${p.head}`}
                  className={`h-2.5 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e63946] ${
                    active === i
                      ? 'w-7 bg-[#e63946]'
                      : `w-2.5 ${isNegative ? 'bg-[#050506]/25 hover:bg-[#050506]/50' : 'bg-[#f4f1ea]/25 hover:bg-[#f4f1ea]/50'}`
                  }`}
                />
              ))}
            </div>
            <span className={`font-mono text-[10px] tracking-[0.35em] uppercase ${mutedText}`}>
              SPECIMEN NO. 0{active + 1}
            </span>
          </div>

          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setInverted((v) => !v)}
              aria-pressed={isNegative}
              className={`px-3 py-1.5 rounded-full border ${borderHairline} font-mono text-[10px] tracking-[0.28em] uppercase transition-colors hover:border-[#e63946] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e63946]`}
            >
              {isNegative ? 'Polarity: Paper' : 'Polarity: Ink'}
            </button>
            <nav className={`hidden sm:flex items-center gap-5 text-[10px] tracking-[0.35em] uppercase ${mutedText}`}>
              {['Foundry', 'Journal', 'About'].map((n) => (
                <a
                  key={n}
                  href={`#${n.toLowerCase()}`}
                  onClick={(e) => {
                    e.preventDefault();
                    setSpecimenOpen((o) => !o);
                  }}
                  className="hover:text-[#e63946] transition-colors focus-visible:underline"
                >
                  {n}
                </a>
              ))}
            </nav>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center my-auto py-8">
          {/* Left column: aligned kinetic type selector */}
          <div className="lg:col-span-5 flex flex-col justify-center">
            <p className={`font-mono tracking-[0.35em] uppercase text-[10px] font-medium ${mutedText} mb-5`}>
              Type pairings · Arrow keys to cycle
            </p>
            <div className="space-y-3" role="radiogroup" aria-label="Type pairings">
              {PAIRS.map((p, i) => {
                const isActive = active === i;
                return (
                  <button
                    key={p.kicker}
                    type="button"
                    onClick={() => setActive(i)}
                    onMouseEnter={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    role="radio"
                    aria-checked={isActive}
                    className={`group relative w-full text-left px-5 py-4 border transition-all ${
                      reducedMotion ? 'duration-0' : 'duration-300'
                    } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e63946] ${
                      isActive
                        ? `${subtleSurface} border-[#e63946] opacity-100`
                        : `${borderHairline} opacity-55 hover:opacity-90`
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className={`font-mono text-[10px] tracking-[0.38em] uppercase ${mutedText}`}>
                        {p.kicker}
                      </span>
                      <span className="font-mono text-[10px] tracking-[0.2em] text-[#e63946]">
                        {p.metric}
                      </span>
                    </div>
                    <span
                      className={`block text-3xl sm:text-4xl font-black leading-none tracking-tighter ${
                        p.italic ? 'italic' : ''
                      }`}
                    >
                      {p.head}
                    </span>
                    <span className={`block text-xs mt-1.5 leading-relaxed ${mutedText}`}>
                      {p.sub}
                    </span>
                    <span
                      className={`absolute left-0 top-0 bottom-0 w-1 transition-opacity ${
                        isActive ? 'bg-[#e63946] opacity-100' : 'opacity-0'
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right column: oversized kinetic stage */}
          <div className="lg:col-span-7 relative min-h-[360px] lg:min-h-[480px] flex items-center overflow-hidden p-4 sm:p-8">
            {/* Oversized background echo */}
            <div
              className={`absolute inset-0 flex items-center justify-end pr-4 select-none pointer-events-none overflow-hidden ${
                reducedMotion ? '' : 'transition-all duration-700'
              }`}
              aria-hidden="true"
            >
              <span className="text-[clamp(5.5rem,15vw,13rem)] font-black leading-none tracking-tighter opacity-[0.06] whitespace-nowrap">
                {current.head}
              </span>
            </div>

            <div className="relative z-10 w-full">
              <div className="flex items-center gap-3 mb-4">
                <span className="w-6 h-px bg-[#e63946]" aria-hidden="true" />
                <p className={`font-mono tracking-[0.4em] uppercase text-[10px] font-medium ${mutedText}`}>
                  {current.kicker.split(' · ')[1]} · SWISS DISPLAY
                </p>
              </div>

              <h1
                className={`text-5xl sm:text-7xl xl:text-[7.25rem] leading-[0.88] mb-6 ${
                  current.italic ? 'italic' : ''
                } ${reducedMotion ? '' : 'transition-all duration-500'}`}
                style={{
                  fontWeight: current.weight,
                  letterSpacing: trackingOffset !== 0 ? `${trackingOffset}em` : current.tracking,
                }}
              >
                {current.head}
              </h1>

              <p className={`text-base sm:text-xl leading-relaxed mb-8 max-w-[44ch] ${mutedText}`}>
                {current.sub}
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => setSpecimenOpen((o) => !o)}
                  aria-expanded={specimenOpen}
                  className={`inline-flex items-center gap-3 border ${borderHairline} px-7 py-4 text-[11px] font-mono tracking-[0.32em] uppercase font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e63946] ${btnHover}`}
                >
                  {specimenOpen ? 'Hide Specimen' : 'Inspect Specimen'}
                  <span aria-hidden="true">{specimenOpen ? '↑' : '→'}</span>
                </button>

                <div className={`px-4 py-3 border ${borderHairline} font-mono text-[10px] tracking-[0.24em] uppercase ${mutedText}`}>
                  Aa Bb Cc · 0123456789
                </div>
              </div>

              {specimenOpen && (
                <div className={`mt-6 p-5 border ${borderHairline} ${subtleSurface} space-y-4`}>
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <label className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em]">
                      <span>Tracking</span>
                      <input
                        type="range"
                        min={-0.08}
                        max={0.18}
                        step={0.01}
                        value={trackingOffset}
                        onChange={(e) => setTrackingOffset(parseFloat(e.target.value))}
                        className="accent-[#e63946]"
                      />
                      <span className="text-[#e63946] w-14 text-right">
                        {trackingOffset === 0 ? 'AUTO' : `${trackingOffset.toFixed(2)}em`}
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setTrackingOffset(0)}
                      className="font-mono text-[10px] uppercase tracking-[0.25em] underline underline-offset-4 hover:text-[#e63946]"
                    >
                      Reset Axis
                    </button>
                  </div>
                  <p className="text-2xl sm:text-3xl font-bold tracking-tight overflow-hidden text-ellipsis whitespace-nowrap">
                    HAMBURGEFONTSIV · 2026
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        <footer className={`pt-5 border-t ${borderHairline} flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 font-mono text-[10px] tracking-[0.35em] uppercase ${mutedText}`}>
          <p>High-contrast typography · Press I to invert polarity</p>
          <button
            type="button"
            onClick={() => {
              setActive(0);
              setInverted(false);
              setTrackingOffset(0);
              setSpecimenOpen(false);
            }}
            className="underline underline-offset-4 hover:text-[#e63946] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e63946]"
          >
            Reset Specimen
          </button>
        </footer>
      </div>
    </section>
  );
};

export default HeroHighContrast;
