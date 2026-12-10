import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

interface BrutalistBlock {
  id: string;
  label: string;
  title: string;
  value: string;
  metric: string;
  bg: string;
  text: string;
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const BLOCKS: BrutalistBlock[] = [
  {
    id: 'a',
    label: 'PRIMARY',
    title: 'Raw Grid Matrix',
    value: '01',
    metric: '12-COL HARD SNAP',
    bg: '#FFE135',
    text: '#111111',
  },
  {
    id: 'b',
    label: 'SECONDARY',
    title: 'Strike Surface',
    value: '02',
    metric: '4PX SOLID BORDER',
    bg: '#FF4D3D',
    text: '#FFFFFF',
  },
  {
    id: 'c',
    label: 'TERTIARY',
    title: 'Cobalt Monolith',
    value: '03',
    metric: 'ZERO BLUR SHADOW',
    bg: '#2563EB',
    text: '#FFFFFF',
  },
  {
    id: 'd',
    label: 'QUATERNARY',
    title: 'Signal Terminal',
    value: '04',
    metric: 'INSTANT RESPONSE',
    bg: '#10B981',
    text: '#111111',
  },
];

interface Comp202Props {
  className?: string;
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function Comp202NeoBrutalism({ className = '' }: Comp202Props = {}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);
  const containerRef = useRef<HTMLElement>(null);
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollProgress = useScrollProgress(containerRef, isScrollMode);

  useEffect(() => {
    if (!isScrollMode) return;
    setActiveIndex(Math.min(BLOCKS.length - 1, Math.floor(scrollProgress * (BLOCKS.length - 0.001))));
  }, [isScrollMode, scrollProgress]);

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
      setOffset({ x: nx * 12, y: ny * 12 });
    },
    [reducedMotion]
  );

  const handleKey = useCallback((e: KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % BLOCKS.length);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + BLOCKS.length) % BLOCKS.length);
    } else if (e.key === 'Escape') {
      setActiveIndex(0);
      setOffset({ x: 0, y: 0 });
    }
  }, []);

  useEffect(() => {
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [handleKey]);

  const activeBlock = BLOCKS[activeIndex];

  return (
    <section
      ref={containerRef}
      onMouseMove={isScrollMode ? undefined : handleMouseMove}
      onMouseLeave={isScrollMode ? undefined : () => setOffset({ x: 0, y: 0 })}
      className={`relative w-full bg-[#F4EFE6] text-[#111111] ${isScrollMode ? 'min-h-[250vh]' : 'min-h-[680px] overflow-hidden'} ${className}`}
      aria-label="Neo-brutalist interface composition"
    >
      <div className={`relative w-full flex flex-col justify-between px-6 py-8 md:px-10 md:py-10 ${isScrollMode ? 'sticky top-0 min-h-screen overflow-hidden' : 'min-h-[680px]'}`}>
      {/* Graphic halftone / crosshatch texture */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'radial-gradient(#111111 1.5px, transparent 1.5px)',
          backgroundSize: '20px 20px',
          backgroundPosition: isScrollMode ? `${Math.round(scrollProgress * 60)}px ${Math.round(scrollProgress * 40)}px` : undefined,
        }}
      />

      {/* Header */}
      <header className="relative z-10 mx-auto flex w-full max-w-5xl flex-wrap items-end justify-between gap-4 border-b-[3px] border-[#111111] pb-5">
        <div>
          <div className="inline-flex items-center gap-2 border-2 border-[#111111] bg-[#FFE135] px-3 py-1 text-[10px] font-black tracking-[0.35em] uppercase shadow-[3px_3px_0_#111111]">
            <span className="h-2 w-2 bg-[#111111]" />
            NEO-BRUTALISM · COMP-378
          </div>
          <h2 className="mt-3 text-4xl md:text-6xl font-black tracking-tighter text-[#111111] leading-none">
            Raw Interface
          </h2>
        </div>

        <div className="border-2 border-[#111111] bg-white px-4 py-2 text-xs font-black uppercase tracking-widest shadow-[4px_4px_0_#111111]">
          {isScrollMode
            ? `SCROLL · ${String(Math.round(scrollProgress * 100)).padStart(2, '0')}% · ${activeBlock.value} / ${activeBlock.label}`
            : `ACTIVE: ${activeBlock.value} / ${activeBlock.label}`}
        </div>
      </header>

      {/* 4 Neo-brutalist tactile modules */}
      <div
        className="relative z-10 mx-auto my-8 grid w-full max-w-5xl grid-cols-1 md:grid-cols-2 gap-6 transition-transform duration-150 ease-out"
        style={{
          transform: reducedMotion
            ? 'none'
            : isScrollMode
              ? `translate3d(0, ${(0.5 - scrollProgress) * 18}px, 0)`
              : `translate3d(${offset.x}px, ${offset.y}px, 0)`,
        }}
      >
        {BLOCKS.map((b, i) => {
          const isActive = i === activeIndex;
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => setActiveIndex(i)}
              aria-pressed={isActive}
              className={`relative text-left border-[3px] border-[#111111] p-6 md:p-7 transition-all duration-150 focus:outline-none focus:ring-4 focus:ring-[#111111] ${
                isActive
                  ? '-translate-x-1 -translate-y-1 shadow-[10px_10px_0_#111111]'
                  : 'bg-white shadow-[6px_6px_0_#111111] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[8px_8px_0_#111111]'
              }`}
              style={{
                backgroundColor: isActive ? b.bg : '#FFFFFF',
                color: isActive ? b.text : '#111111',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="inline-flex items-center gap-2 border-2 border-[#111111] px-2.5 py-0.5 text-[10px] font-black tracking-widest uppercase"
                  style={{
                    backgroundColor: isActive ? '#111111' : b.bg,
                    color: isActive ? '#FFFFFF' : b.text,
                  }}
                >
                  {b.label}
                </span>
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider opacity-80">
                  {b.metric}
                </span>
              </div>

              <div className="mt-5 flex items-baseline justify-between gap-4">
                <span className="text-6xl md:text-7xl font-black tracking-tighter leading-none">
                  {b.value}
                </span>
                <span className="text-lg md:text-xl font-black tracking-tight">
                  {b.title}
                </span>
              </div>

              <div className="mt-5 flex items-center justify-between border-t-2 border-current/25 pt-3 text-[11px] font-black uppercase tracking-widest">
                <span>MODULE {i + 1} OF {BLOCKS.length}</span>
                <span>{isActive ? 'SELECTED ■' : 'SELECT →'}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Footer control bar */}
      <footer className="relative z-10 mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-4 border-t-[3px] border-[#111111] pt-4 text-[11px] font-black uppercase tracking-[0.2em]">
        <span>{isScrollMode ? 'Scroll to lock modules · [Esc] Reset' : '← → Select block · [Esc] Reset'}</span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setActiveIndex((i) => (i - 1 + BLOCKS.length) % BLOCKS.length)}
            className="border-2 border-[#111111] bg-white px-3 py-1 shadow-[3px_3px_0_#111111] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
          >
            Prev
          </button>
          <button
            type="button"
            onClick={() => setActiveIndex((i) => (i + 1) % BLOCKS.length)}
            className="border-2 border-[#111111] bg-[#FFE135] px-3 py-1 shadow-[3px_3px_0_#111111] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
          >
            Next
          </button>
        </div>
      </footer>
      </div>
    </section>
  );
}

Comp202NeoBrutalism.displayName = 'Comp202NeoBrutalism';
