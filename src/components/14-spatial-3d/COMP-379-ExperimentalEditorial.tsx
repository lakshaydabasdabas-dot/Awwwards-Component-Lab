import type React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

interface Article {
  id: string;
  title: string;
  author: string;
  date: string;
  category: string;
  excerpt: string;
  note: string;
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const ARTICLES: Article[] = [
  {
    id: 'a',
    title: 'The Grid Beneath the Page',
    author: 'M. Visser',
    date: '14 Oct 2024',
    category: 'Editorial',
    excerpt:
      'An inquiry into the invisible structures that govern editorial rhythm and reader attention across digital surfaces.',
    note: 'Modular ratios establish pacing before a single word is read, anchoring headlines against calm negative margins.',
  },
  {
    id: 'b',
    title: 'Type as Architecture',
    author: 'E. Laroche',
    date: '03 Sep 2024',
    category: 'Typography',
    excerpt:
      'Treating letterforms as volumetric elements within a spatial composition, beyond the constraints of the baseline.',
    note: 'Weight contrast between display headlines and fine metadata creates physical depth on flat glass displays.',
  },
  {
    id: 'c',
    title: 'Margins & Meaning',
    author: 'S. Okafor',
    date: '22 Jul 2024',
    category: 'Design Theory',
    excerpt:
      'The politics of whitespace: how negative space shapes narrative authority and visual hierarchy.',
    note: 'Generous vertical cadence slows eye travel, turning dense essays into deliberate gallery spreads.',
  },
  {
    id: 'd',
    title: 'Ink on Glass',
    author: 'T. Renner',
    date: '11 Jun 2024',
    category: 'Digital Editorial',
    excerpt:
      'Bridging print sensibility with screen-native interaction through layered typography and motion.',
    note: 'Tactile borders and crisp warm-stone paper tones preserve print gravity without sacrificing responsiveness.',
  },
];

interface Comp203Props {
  className?: string;
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function Comp203ExperimentalEditorial({ className = '' }: Comp203Props = {}) {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const [activeIndex, setActiveIndex] = useState(0);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const containerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!isScrollMode) return;
    const idx = Math.min(ARTICLES.length - 1, Math.floor(scrollProgress * ARTICLES.length));
    setActiveIndex(idx);
  }, [isScrollMode, scrollProgress]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const handleKey = useCallback((e: KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % ARTICLES.length);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + ARTICLES.length) % ARTICLES.length);
    } else if (e.key === 'Escape') {
      setExpandedId(null);
    }
  }, []);

  useEffect(() => {
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [handleKey]);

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
      className={isScrollMode ? 'relative w-full min-h-[250vh] overflow-x-clip bg-[#13100E]' : 'relative w-full'}
    >
    <section
      ref={containerRef}
      className={`${
        isScrollMode
          ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full flex flex-col justify-between overflow-hidden bg-[#13100E] text-[#F5EFE6] px-6 py-6 md:px-12'
          : 'relative w-full min-h-[680px] flex flex-col justify-between overflow-hidden bg-[#13100E] text-[#F5EFE6] px-6 py-10 md:px-12'
      } ${className}`}
      aria-label="Experimental editorial magazine layout"
    >
      {/* Top editorial colophon rule */}
      <div className="mx-auto w-full max-w-4xl border-b border-[#E4572E]/40 pb-6 text-center">
        <div className="inline-flex items-center gap-2 text-[10px] font-bold tracking-[0.55em] uppercase text-[#E4572E] mb-3">
          {isScrollMode ? `SCROLL · ${String(Math.round(scrollProgress * 100)).padStart(2, '0')}% · ESSAY 0${activeIndex + 1}/0${ARTICLES.length}` : ''}
          <span className="h-1.5 w-1.5 bg-[#E4572E]" />
          EXPERIMENTAL EDITORIAL · VOL. IV
        </div>
        <h1 className="text-5xl md:text-7xl font-black tracking-tighter text-[#F5EFE6] leading-none">
          Quarterly Review
        </h1>
        <p className="mt-3 text-[#A89F91] text-xs font-mono tracking-[0.3em] uppercase">
          Feature {activeIndex + 1} of {ARTICLES.length} · Click any folio to read colophon
        </p>
      </div>

      {/* Feature spread list */}
      <div className="mx-auto my-8 w-full max-w-4xl space-y-6">
        {ARTICLES.map((art, i) => {
          const isActive = i === activeIndex;
          const isExpanded = expandedId === art.id;
          return (
            <article
              key={art.id}
              onClick={() => setActiveIndex(i)}
              className={`relative border px-7 py-7 md:px-9 md:py-8 cursor-pointer ${
                reducedMotion ? '' : 'transition-all duration-200 ease-out'
              } ${
                isActive
                  ? 'border-[#E4572E] bg-[#1E1714] shadow-[0_14px_38px_rgba(228,87,46,0.12)]'
                  : 'border-[#F5EFE6]/12 bg-[#171311] hover:border-[#F5EFE6]/30'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="inline-flex items-center gap-2 rounded-sm border border-[#F5EFE6]/15 bg-[#F5EFE6]/5 px-2.5 py-1 text-[10px] font-bold tracking-widest uppercase text-[#D8CBB8]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#E4572E]" />
                  {art.category}
                </div>
                <div className="flex gap-3 text-[10px] font-mono tracking-widest uppercase text-[#A89F91]">
                  <span>By {art.author}</span>
                  <span>·</span>
                  <span>{art.date}</span>
                </div>
              </div>

              <h2
                className={`text-3xl md:text-5xl font-black tracking-tighter leading-tight mb-3 ${
                  isActive ? 'text-[#F5EFE6]' : 'text-[#E7DFD3]'
                }`}
              >
                {art.title}
              </h2>

              <p className="text-[#D8CBB8]/85 text-base md:text-lg leading-relaxed max-w-2xl mb-5">
                {art.excerpt}
              </p>

              {isExpanded && (
                <div className="mb-5 border-l-2 border-[#E4572E] bg-[#13100E]/70 px-4 py-3 text-sm text-[#F5EFE6]/85 italic">
                  {art.note}
                </div>
              )}

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveIndex(i);
                  setExpandedId((prev) => (prev === art.id ? null : art.id));
                }}
                aria-expanded={isExpanded}
                className="inline-flex items-center gap-2 border border-[#E4572E]/60 px-3.5 py-1.5 text-xs font-bold tracking-widest uppercase text-[#E4572E] hover:bg-[#E4572E] hover:text-[#13100E] transition-colors focus:outline-none focus:ring-2 focus:ring-[#E4572E]"
              >
                {isExpanded ? 'Close note' : 'Read feature'}
                <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </button>
            </article>
          );
        })}
      </div>

      {/* Navigation bar */}
      <footer className="mx-auto flex w-full max-w-4xl items-center justify-between border-t border-[#F5EFE6]/12 pt-5">
        <button
          type="button"
          onClick={() => setActiveIndex((i) => (i - 1 + ARTICLES.length) % ARTICLES.length)}
          className="border border-[#F5EFE6]/30 bg-transparent px-5 py-2.5 text-xs font-bold uppercase tracking-widest text-[#F5EFE6] hover:bg-[#F5EFE6] hover:text-[#13100E] transition-colors focus:outline-none focus:ring-2 focus:ring-[#E4572E]"
        >
          ← Previous
        </button>
        <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#A89F91]">
          [← →] Navigate · [Esc] Close Note
        </span>
        <button
          type="button"
          onClick={() => setActiveIndex((i) => (i + 1) % ARTICLES.length)}
          className="border border-[#E4572E] bg-[#E4572E] px-5 py-2.5 text-xs font-bold uppercase tracking-widest text-[#13100E] hover:bg-[#f16d47] transition-colors focus:outline-none focus:ring-2 focus:ring-[#E4572E]"
        >
          Next →
        </button>
      </footer>
    </section>
    </div>
  );
}

Comp203ExperimentalEditorial.displayName = 'Comp203ExperimentalEditorial';
