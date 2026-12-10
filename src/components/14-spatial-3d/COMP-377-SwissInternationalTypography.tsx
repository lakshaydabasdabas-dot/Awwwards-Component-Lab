import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

interface TypographyBlock {
  id: string;
  text: string;
  role: string;
  colClass: string;
  sizeClass: string;
  accent?: boolean;
  depth: number;
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const SWISS_BLOCKS: TypographyBlock[] = [
  {
    id: 'helvetica',
    text: 'HELVETICA',
    role: '01 · DISPLAY GROTESK',
    colClass: 'col-span-12 md:col-span-8',
    sizeClass: 'text-5xl sm:text-7xl md:text-8xl font-black tracking-[-0.05em] leading-[0.88]',
    depth: 1.0,
  },
  {
    id: 'order',
    text: 'ORDER',
    role: '02 · RATIONAL AXIS',
    colClass: 'col-span-6 md:col-span-4 md:text-right',
    sizeClass: 'text-4xl sm:text-5xl md:text-6xl font-black tracking-[-0.04em] leading-none',
    accent: true,
    depth: 1.6,
  },
  {
    id: 'international',
    text: 'INTERNATIONAL',
    role: '03 · ZÜRICH SCHOOL 1957',
    colClass: 'col-span-12 md:col-span-7',
    sizeClass: 'text-2xl sm:text-4xl md:text-5xl font-bold tracking-[0.14em] leading-tight',
    accent: true,
    depth: 0.7,
  },
  {
    id: 'clarity',
    text: 'CLARITY',
    role: '04 · OBJECTIVE HIERARCHY',
    colClass: 'col-span-6 md:col-span-5 md:text-right',
    sizeClass: 'text-3xl sm:text-5xl md:text-6xl font-black tracking-[-0.03em] leading-none',
    depth: 1.3,
  },
  {
    id: 'typography',
    text: 'TYPOGRAPHY',
    role: '05 · ASYMMETRIC BALANCE',
    colClass: 'col-span-12 md:col-span-6',
    sizeClass: 'text-3xl sm:text-5xl md:text-6xl font-black tracking-[-0.04em] leading-none',
    depth: 0.9,
  },
  {
    id: 'swiss',
    text: 'SWISS',
    role: '06 · MODULAR SYSTEM',
    colClass: 'col-span-6 md:col-span-3',
    sizeClass: 'text-4xl sm:text-5xl font-black tracking-[-0.04em] leading-none',
    depth: 1.4,
  },
  {
    id: 'grid',
    text: 'GRID',
    role: '07 · MATHEMATICAL RATIO',
    colClass: 'col-span-6 md:col-span-3 md:text-right',
    sizeClass: 'text-4xl sm:text-5xl font-black tracking-[0.06em] leading-none',
    accent: true,
    depth: 1.8,
  },
];

interface Comp201Props {
  className?: string;
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function Comp201SwissInternationalTypography({ className = '' }: Comp201Props = {}) {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const [showGrid, setShowGrid] = useState(true);
  const [activeId, setActiveId] = useState<string>('helvetica');
  const [alignment, setAlignment] = useState<'modular' | 'diagonal'>('modular');
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);
  const containerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!isScrollMode) return;
    const idx = Math.min(SWISS_BLOCKS.length - 1, Math.floor(scrollProgress * SWISS_BLOCKS.length));
    setActiveId(SWISS_BLOCKS[idx].id);
    if (!reducedMotion) {
      setParallax({ x: (scrollProgress - 0.5) * 18, y: Math.sin(scrollProgress * Math.PI * 2) * 8 });
    }
  }, [isScrollMode, scrollProgress, reducedMotion]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLElement>) => {
      if (reducedMotion || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      setParallax({ x: nx * 16, y: ny * 12 });
    },
    [reducedMotion]
  );

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key.toLowerCase() === 'g') setShowGrid((prev) => !prev);
    else if (e.key.toLowerCase() === 'd') setAlignment((a) => (a === 'modular' ? 'diagonal' : 'modular'));
    else if (e.key === 'Escape') {
      setParallax({ x: 0, y: 0 });
      setActiveId('helvetica');
    }
  }, []);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const activeBlock = SWISS_BLOCKS.find((b) => b.id === activeId) ?? SWISS_BLOCKS[0];

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative w-full min-h-[250vh] overflow-x-clip bg-[#F3EFE6]' : 'relative w-full'}
    >
    <section
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setParallax({ x: 0, y: 0 })}
      className={`${
        isScrollMode
          ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full flex flex-col justify-between overflow-hidden bg-[#F3EFE6] text-[#111111] px-6 py-6 md:px-12 md:py-7'
          : 'relative w-full min-h-[680px] flex flex-col justify-between overflow-hidden bg-[#F3EFE6] text-[#111111] px-6 py-8 md:px-12 md:py-10'
      } ${className}`}
      aria-label="Swiss international typography composition"
    >
      {/* Mathematical 12-column Swiss poster grid overlay */}
      {showGrid && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 mx-auto max-w-6xl px-6 md:px-12 grid grid-cols-12 gap-4 opacity-35"
        >
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="h-full border-x border-[#111111]/15" />
          ))}
        </div>
      )}

      {/* Top archival masthead */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 border-b-2 border-[#111111] pb-4">
        <div className="flex items-center gap-3">
          <span className="inline-block h-3 w-3 bg-[#E1251B]" />
          <span className="text-[11px] font-bold uppercase tracking-[0.35em]">
            {isScrollMode
              ? `SCROLL · ${String(Math.round(scrollProgress * 100)).padStart(2, '0')}% · ${activeBlock.role}`
              : 'SWISS INTERNATIONAL STYLE · ARCHIV 04'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowGrid((prev) => !prev)}
            aria-pressed={showGrid}
            className={`border border-[#111111] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] transition-colors ${
              showGrid ? 'bg-[#111111] text-[#F3EFE6]' : 'bg-transparent text-[#111111] hover:bg-[#111111]/10'
            }`}
          >
            [G] Grid {showGrid ? 'On' : 'Off'}
          </button>
          <button
            type="button"
            onClick={() => setAlignment((a) => (a === 'modular' ? 'diagonal' : 'modular'))}
            aria-pressed={alignment === 'diagonal'}
            className={`border border-[#111111] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] transition-colors ${
              alignment === 'diagonal'
                ? 'bg-[#E1251B] border-[#E1251B] text-white'
                : 'bg-transparent text-[#111111] hover:bg-[#111111]/10'
            }`}
          >
            [D] {alignment === 'diagonal' ? 'Diagonal' : 'Modular'}
          </button>
        </div>
      </header>

      {/* Main asymmetric typographic poster */}
      <div
        className="relative z-10 mx-auto my-8 w-full max-w-6xl grid grid-cols-12 gap-y-6 gap-x-4 items-baseline transition-transform duration-300 ease-out"
        style={{
          transform: alignment === 'diagonal' && !reducedMotion ? 'rotate(-2.5deg)' : 'rotate(0deg)',
        }}
      >
        {SWISS_BLOCKS.map((block) => {
          const isSelected = block.id === activeId;
          const shiftX = reducedMotion ? 0 : parallax.x * block.depth * 0.45;
          const shiftY = reducedMotion ? 0 : parallax.y * block.depth * 0.45;

          return (
            <button
              key={block.id}
              type="button"
              onClick={() => setActiveId(block.id)}
              onMouseEnter={() => setActiveId(block.id)}
              className={`${block.colClass} group text-left transition-transform duration-200 ease-out focus:outline-none`}
              style={{
                transform: `translate3d(${shiftX}px, ${shiftY}px, 0)`,
              }}
            >
              <span
                className={`mb-1.5 block font-mono text-[10px] tracking-[0.25em] uppercase ${
                  isSelected ? 'text-[#E1251B] font-bold' : 'text-[#57534E]'
                }`}
              >
                {block.role}
              </span>
              <span
                className={`block ${block.sizeClass} transition-colors duration-200 ${
                  block.accent || isSelected
                    ? isSelected
                      ? 'text-[#E1251B]'
                      : 'text-[#111111] group-hover:text-[#E1251B]'
                    : 'text-[#111111] group-hover:text-[#E1251B]'
                }`}
              >
                {block.text}
              </span>
              <span
                className={`mt-2 block h-[2px] transition-all duration-300 ${
                  isSelected ? 'w-full bg-[#E1251B]' : 'w-12 bg-[#111111]/20 group-hover:w-24'
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Colophon / structural readout footer */}
      <footer className="relative z-10 mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 border-t-2 border-[#111111] pt-4 text-[11px] font-mono uppercase tracking-[0.2em]">
        <div className="flex items-center gap-4">
          <span className="bg-[#E1251B] px-2 py-0.5 font-bold text-white">ACTIVE</span>
          <span className="font-bold text-[#111111]">
            {activeBlock.text} — {activeBlock.role}
          </span>
        </div>
        <div className="flex gap-5 text-[#57534E]">
          <span>Move · Parallax</span>
          <span>[G] Grid</span>
          <span>[D] Axis</span>
          <span>[Esc] Reset</span>
        </div>
      </footer>
    </section>
    </div>
  );
}

Comp201SwissInternationalTypography.displayName = 'Comp201SwissInternationalTypography';
