// GOD-LEVEL COMPONENT - COMP-350 (COMP-156) Asymmetric Compositions
// Zero-prop standalone mount. CSS clip-path choreography, asymmetric magazine collage,
// interactive Canvas 2D architectural drafting field, keyboard selection, prefers-reduced-motion.

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

interface AsymmetricCompositionsProps {
  className?: string;
}

interface CompositionBlock {
  id: string;
  title: string;
  subtitle: string;
  ratio: string;
  text: string;
  clipPath: string;
  rotate: number;
  offsetClass: string;
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const BLOCKS: CompositionBlock[] = [
  {
    id: 'a',
    title: 'VOLUME',
    subtitle: '01',
    ratio: '1 : 1.414',
    text: 'Asymmetric mass defines the editorial frame.',
    clipPath: 'polygon(0 0, 100% 0, 100% 88%, 0 100%)',
    rotate: -2.2,
    offsetClass: 'md:col-span-4 md:translate-y-0',
  },
  {
    id: 'b',
    title: 'VOID',
    subtitle: '02',
    ratio: '1 : 1.618',
    text: 'Negative space breathes between structural forms.',
    clipPath: 'polygon(0 10%, 100% 0, 100% 100%, 0 100%)',
    rotate: 1.8,
    offsetClass: 'md:col-span-4 md:translate-y-8',
  },
  {
    id: 'c',
    title: 'FORM',
    subtitle: '03',
    ratio: '3 : 4',
    text: 'Geometric tension balanced across oblique axes.',
    clipPath: 'polygon(0 0, 94% 0, 100% 100%, 6% 100%)',
    rotate: -1.4,
    offsetClass: 'md:col-span-4 md:-translate-y-2',
  },
  {
    id: 'd',
    title: 'LINE',
    subtitle: '04',
    ratio: '16 : 9',
    text: 'Drafting grids cut cleanly at diagonal angles.',
    clipPath: 'polygon(4% 0, 100% 0, 96% 100%, 0 100%)',
    rotate: 1.2,
    offsetClass: 'md:col-span-6 md:translate-y-2',
  },
  {
    id: 'e',
    title: 'LIGHT',
    subtitle: '05',
    ratio: '2 : 3',
    text: 'Specular edges carve depth out of dark planes.',
    clipPath: 'polygon(0 0, 100% 6%, 100% 100%, 0 94%)',
    rotate: -1.5,
    offsetClass: 'md:col-span-6 md:-translate-y-3',
  },
];

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const COMP156AsymmetricCompositionsGod = ({ className }: AsymmetricCompositionsProps) => {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef({ x: 0.5, y: 0.5 });
  const [activeIdx, setActiveIdx] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (!isScrollMode) return;
    const idx = Math.min(BLOCKS.length - 1, Math.floor(scrollProgress * BLOCKS.length));
    setActiveIdx(idx);
    pointerRef.current = { x: 0.2 + scrollProgress * 0.6, y: 0.5 + Math.sin(scrollProgress * Math.PI * 2) * 0.25 };
  }, [isScrollMode, scrollProgress]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Architectural drafting canvas backdrop
  useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    let raf = 0;
    let width = canvas.clientWidth || 800;
    let height = canvas.clientHeight || 680;
    let t = 0;

    const resize = () => {
      if (!canvas || disposed) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth || 800;
      height = canvas.clientHeight || 680;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const onPointerMove = (e: PointerEvent) => {
      const rect = section.getBoundingClientRect();
      pointerRef.current.x = (e.clientX - rect.left) / (rect.width || 1);
      pointerRef.current.y = (e.clientY - rect.top) / (rect.height || 1);
    };

    window.addEventListener('resize', resize);
    section.addEventListener('pointermove', onPointerMove);

    const render = () => {
      if (disposed) return;
      t += 0.008;
      ctx.clearRect(0, 0, width, height);

      const px = pointerRef.current.x * width;
      const py = pointerRef.current.y * height;

      // Diagonal drafting hairlines
      ctx.strokeStyle = 'rgba(243, 239, 230, 0.06)';
      ctx.lineWidth = 1;
      for (let i = -height; i < width + height; i += 140) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i - height * 0.4, height);
        ctx.stroke();
      }

      // Pointer architectural sightline + vermilion reticle
      ctx.strokeStyle = 'rgba(255, 77, 46, 0.25)';
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, height);
      ctx.moveTo(0, py);
      ctx.lineTo(width, py);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(px, py, 64 + Math.sin(t * 2) * 8, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 77, 46, 0.32)';
      ctx.stroke();

      if (!reducedMotion) {
        raf = requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      section.removeEventListener('pointermove', onPointerMove);
    };
  }, [reducedMotion]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => (i + 1) % BLOCKS.length);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => (i - 1 + BLOCKS.length) % BLOCKS.length);
    }
  }, []);

  const activeBlock = BLOCKS[activeIdx];

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative w-full min-h-[250vh] overflow-x-clip bg-[#0c0c10]' : 'relative w-full'}
    >
    <section
      ref={sectionRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className={`${
        isScrollMode
          ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full bg-[#0c0c10] text-[#f3efe6] overflow-hidden focus:outline-none'
          : 'relative w-full min-h-[700px] bg-[#0c0c10] text-[#f3efe6] overflow-hidden focus:outline-none'
      } ${className || ''}`}
      role="region"
      aria-label="Asymmetric compositions lookbook"
    >
      <canvas ref={canvasRef} className="absolute inset-0 z-0 w-full h-full block" aria-hidden="true" />

      <div className={`relative z-10 w-full max-w-[1200px] mx-auto px-6 md:px-12 flex flex-col justify-between pointer-events-none ${isScrollMode ? 'h-full py-6 md:py-8' : 'py-10 md:py-12 min-h-[700px]'}`}>
        {/* Header */}
        <header className="flex flex-wrap justify-between items-end gap-4 pb-6 border-b border-white/15">
          <div>
            <p className="text-[10px] font-mono tracking-[0.35em] uppercase text-[#ff4d2e] mb-2">
              {isScrollMode
                ? `SCROLL · ${String(Math.round(scrollProgress * 100)).padStart(2, '0')}% · ${activeBlock.subtitle} ${activeBlock.title}`
                : 'Swiss Editorial Grid · Lookbook 05'}
            </p>
            <h1 className="text-4xl md:text-5xl font-black tracking-tighter italic">
              ASYMMETRIC COMPOSITIONS
            </h1>
          </div>
          <div className="flex items-center gap-2 pointer-events-auto">
            {BLOCKS.map((b, i) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setActiveIdx(i)}
                className={`w-8 h-8 text-[10px] font-mono font-bold border transition-colors ${
                  i === activeIdx
                    ? 'border-[#ff4d2e] bg-[#ff4d2e] text-[#0c0c10]'
                    : 'border-white/20 bg-[#16161d]/80 text-[#f3efe6]/70 hover:border-white/50'
                }`}
              >
                {b.subtitle}
              </button>
            ))}
          </div>
        </header>

        {/* Asymmetric composition grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 my-8 pointer-events-auto">
          {BLOCKS.map((block, idx) => {
            const active = idx === activeIdx;
            return (
              <button
                key={block.id}
                type="button"
                onClick={() => setActiveIdx(idx)}
                aria-pressed={active}
                className={`${block.offsetClass} text-left group relative focus:outline-none`}
                style={{
                  transform: reducedMotion ? 'none' : `rotate(${active ? 0 : block.rotate}deg)`,
                  transition: 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                <div
                  className={`relative p-6 min-h-[168px] flex flex-col justify-between border transition-colors ${
                    active
                      ? 'border-[#ff4d2e] bg-[#1a161c]/95 shadow-[0_18px_45px_rgba(255,77,46,0.16)]'
                      : 'border-white/20 bg-[#16161d]/88 hover:border-white/45'
                  }`}
                  style={{ clipPath: block.clipPath }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono tracking-[0.35em] font-bold text-[#ff4d2e]">
                      {block.subtitle}
                    </span>
                    <span className="text-[10px] font-mono text-[#f3efe6]/55">{block.ratio}</span>
                  </div>
                  <div className="my-3">
                    <h2
                      className={`text-2xl md:text-3xl font-black tracking-tighter italic text-[#f3efe6] ${
                        idx % 2 === 0 ? 'border-l-4 border-[#ff4d2e] pl-3' : 'border-r-4 border-[#f3efe6] pr-3 text-right'
                      }`}
                    >
                      {block.title}
                    </h2>
                  </div>
                  <p className="text-xs text-[#d6d0c4] leading-relaxed">{block.text}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Editorial footer */}
        <footer className="flex flex-wrap justify-between items-center gap-4 pt-5 border-t border-white/15">
          <div>
            <p className="text-[10px] font-mono tracking-[0.25em] uppercase text-[#9ca3af]">
              Active Study · {activeBlock.subtitle} {activeBlock.title} ({activeBlock.ratio})
            </p>
            <p className="text-xs text-[#f3efe6]/85 mt-1">{activeBlock.text}</p>
          </div>
          <p className="text-[10px] font-mono text-[#9ca3af] uppercase tracking-[0.22em]">
            Click plate or use Arrow keys
          </p>
        </footer>
      </div>
    </section>
    </div>
  );
};

export default COMP156AsymmetricCompositionsGod;
