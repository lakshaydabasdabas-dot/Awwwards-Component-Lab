import React, { useCallback, useState } from 'react';

/**
 * COMP-172 — Interactive Storytelling Form
 * World: Editorial Bone / Burgundy — bg #f6f1e7, ink #1a1715, accent #8b2635
 *
 * A narrative form that unfolds like a storybook folio: subtle SVG paper-grain
 * watermark, procedural inkblot emblem, clickable chapter tabs, progressive
 * manuscript preview, and a tactile Burgundy wax-seal submit confirmation.
 * Mounts at frame 0 with no external assets.
 */

interface COMP172Props {
  className?: string;
  onSubmit?: (data: Record<string, string>) => void;
}

const BONE_ACCENT = '#8b2635';

// <----INSERT YOUR CARD DESIGN----->
const CHAPTERS = [
  { key: 'incipit', numeral: 'I', short: 'Incipit', label: 'Opening line', prompt: 'How does your story begin?' },
  { key: 'protagonist', numeral: 'II', short: 'Persona', label: 'The protagonist', prompt: 'Who carries the tale?' },
  { key: 'destination', numeral: 'III', short: 'Terminus', label: 'Final destination', prompt: 'Where does the road end?' },
] as const;

// <----INSERT YOUR FORM INPUTS----->
export function COMP_172_StorytellingFormInterface({ className, onSubmit }: COMP172Props = {}) {
  const [step, setStep] = useState<number>(0);
  const [values, setValues] = useState<Record<string, string>>({
    incipit: '',
    protagonist: '',
    destination: '',
  });
  const [sealed, setSealed] = useState(false);

  const handleChange = useCallback((key: string, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setSealed(false);
  }, []);

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      setSealed(true);
      onSubmit?.(values);
    },
    [values, onSubmit]
  );

  const current = CHAPTERS[step];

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
      className={`
        relative w-full min-h-screen flex items-center justify-center px-4 sm:px-6 py-12
        bg-[#f6f1e7] text-[#1a1715] overflow-hidden ${className ?? ''}
      `}
      aria-label="Interactive storytelling manuscript form"
    >
      {/* Subtle warm editorial paper grain */}
      <div className="absolute inset-0 z-0 pointer-events-none opacity-25" aria-hidden="true">
        <svg width="100%" height="100%" preserveAspectRatio="none">
          <defs>
            <filter id="comp172-parchment" x="0" y="0" width="100%" height="100%">
              <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="3" result="noise" />
              <feColorMatrix
                type="matrix"
                values="0 0 0 0 0.72  0 0 0 0 0.65  0 0 0 0 0.56  0 0 0 0.16 0"
              />
            </filter>
          </defs>
          <rect width="100%" height="100%" filter="url(#comp172-parchment)" />
        </svg>
      </div>

      {/* Procedural Burgundy ink-blot crest behind folio */}
      <div className="absolute top-6 right-8 sm:right-20 z-0 pointer-events-none opacity-30" aria-hidden="true">
        <svg width="240" height="240" viewBox="0 0 260 260">
          <defs>
            <filter id="comp172-inkblot">
              <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" result="noise" />
              <feDisplacementMap in="SourceGraphic" in2="noise" scale="26" />
            </filter>
          </defs>
          <circle cx="130" cy="130" r="95" fill={BONE_ACCENT} filter="url(#comp172-inkblot)" opacity="0.45" />
          <circle cx="130" cy="130" r="56" fill={BONE_ACCENT} filter="url(#comp172-inkblot)" opacity="0.28" />
        </svg>
      </div>

      <form
        onSubmit={handleSubmit}
        className="relative z-10 w-full max-w-[540px] p-8 sm:p-10 bg-[#f6f1e7]/95 backdrop-blur-sm border border-[#8b2635]/30 rounded-2xl shadow-[0_24px_60px_-18px_rgba(139,38,53,0.18)]"
      >
        {/* Interactive chapter navigation */}
        <div className="mb-7">
          <div className="flex flex-wrap items-center gap-2 mb-6" role="tablist" aria-label="Story chapters">
            {CHAPTERS.map((chap, idx) => {
              const active = step === idx;
              const filled = values[chap.key].trim().length > 0;
              return (
                <button
                  key={chap.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStep(idx)}
                  className={[
                    'inline-flex items-center gap-1.5 px-3 py-1 rounded text-[10px] font-bold tracking-wider uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b2635]',
                    active
                      ? 'bg-[#8b2635] text-[#f6f1e7]'
                      : filled
                        ? 'bg-[#efe5d1] text-[#8b2635] border border-[#8b2635]/40'
                        : 'bg-[#efe5d1]/70 text-[#1a1715]/70 hover:text-[#8b2635]',
                  ].join(' ')}
                >
                  <span>{chap.numeral}.</span>
                  <span>{chap.short}</span>
                </button>
              );
            })}
          </div>

          <h2
            className="text-[2.25rem] sm:text-[2.75rem] font-black tracking-tighter text-[#1a1715] leading-tight"
            style={{ fontVariationSettings: '"wght" 900' }}
          >
            {current.label}
          </h2>
          <p className="mt-2.5 text-base text-[#1a1715]/75 tracking-wide font-serif italic">
            {current.prompt}
          </p>
        </div>

        <div className="space-y-6">
          <div className="group relative">
            <label
              className="block text-[11px] font-semibold uppercase tracking-widest text-[#8b2635] mb-2.5"
              htmlFor={`story-${current.key}`}
            >
              {current.label.toUpperCase()}
            </label>
            <textarea
              id={`story-${current.key}`}
              value={values[current.key]}
              onChange={(e) => handleChange(current.key, e.target.value)}
              rows={3}
              className="w-full px-4 py-3.5 bg-[#efe5d1]/45 text-[#1a1715] font-serif text-lg leading-relaxed outline-none border-b-2 border-[#8b2635]/40 focus:border-[#8b2635] rounded-t-lg transition-colors placeholder-[#1a1715]/40"
              placeholder="Write your passage…"
              autoComplete="off"
            />
          </div>

          {/* Live manuscript preview of completed chapters */}
          {(values.incipit || values.protagonist || values.destination) && (
            <div className="p-4 rounded-xl bg-[#efe5d1]/60 border border-[#8b2635]/20 text-xs font-serif text-[#1a1715]/85 space-y-1">
              <div className="font-sans text-[10px] font-bold uppercase tracking-widest text-[#8b2635] mb-1">
                Manuscript Draft
              </div>
              {CHAPTERS.map((chap) =>
                values[chap.key].trim() ? (
                  <p key={chap.key} className="truncate">
                    <span className="font-sans font-bold text-[10px] uppercase text-[#8b2635] mr-2">
                      {chap.numeral}:
                    </span>
                    {values[chap.key]}
                  </p>
                ) : null
              )}
            </div>
          )}

          {/* Controls */}
          <div className="flex items-center justify-between gap-4 pt-1">
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              disabled={step === 0}
              className="text-xs font-bold uppercase tracking-widest text-[#1a1715]/70 hover:text-[#8b2635] disabled:opacity-45 transition-opacity"
            >
              ← Previous
            </button>

            {step < CHAPTERS.length - 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(CHAPTERS.length - 1, s + 1))}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#8b2635] text-[#f6f1e7] text-xs font-bold uppercase tracking-widest hover:bg-[#1a1715] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b2635]"
              >
                Turn the page
                <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M9 5l7 7-7 7" />
                </svg>
              </button>
            ) : (
              <button
                type="submit"
                className="inline-flex items-center justify-center px-7 py-3.5 rounded-full bg-[#8b2635] text-[#f6f1e7] font-black text-xs uppercase tracking-widest shadow-[0_10px_28px_rgba(139,38,53,0.38)] hover:bg-[#1a1715] active:scale-[0.97] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b2635]"
              >
                {sealed ? 'Story Sealed ✓' : 'Seal the Story'}
              </button>
            )}
          </div>
        </div>

        {sealed ? (
          <div className="mt-6 p-3.5 rounded-xl bg-[#8b2635] text-[#f6f1e7] flex items-center justify-between gap-3 text-xs font-serif">
            <span>Wax seal impressed · Manuscript bound to Bone stock.</span>
            <button
              type="button"
              onClick={() => {
                setValues({ incipit: '', protagonist: '', destination: '' });
                setStep(0);
                setSealed(false);
              }}
              className="font-sans font-bold uppercase text-[10px] underline shrink-0"
            >
              New Folio
            </button>
          </div>
        ) : (
          <p className="mt-7 text-[10px] text-[#1a1715]/60 tracking-widest text-center uppercase border-t border-[#8b2635]/20 pt-5">
            Press-printed narrative • Editorial Bone stock
          </p>
        )}
      </form>
    </section>
  );
}

export default COMP_172_StorytellingFormInterface;
