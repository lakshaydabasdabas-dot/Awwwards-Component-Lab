import React, { useCallback, useEffect, useRef, useState } from 'react';

interface InteractiveStorytellingCardProps {
  className?: string;
  title?: string;
  chapters?: string[];
  currentChapter?: number;
  onChapterChange?: (index: number) => void;
  variant?: 'default' | 'loading' | 'empty' | 'error';
  'aria-label'?: string;
}

// <----INSERT YOUR CARD DESIGN----->
const CHAPTER_EXCERPTS = [
  'Branch into the opening folio — editorial typography, suspended ink particles, and measured negative space set the pace before the curtain rises.',
  'Movement enters across the second folio as margins narrow and directional rules draw the eye from quiet periphery toward the central argument.',
  'Tension peaks where asymmetric columns collide, turning every page transition into a tactile shift in rhythm and optical contrast.',
  'The archive settles back into stillness: every mark accounted for, leaving only the clear residue of ink on archival cotton paper.',
];

/**
 * COMP-275 — Interactive Storytelling Card
 * Visual Style: Editorial Bone & Oxblood Burgundy Folio
 *
 * Features:
 *  - Reactive Canvas 2D ink-particle field responding to pointer displacement
 *  - Interactive chapter branching navigation with smooth progress bar & direct folio pills
 *  - Bespoke archival bone & oxblood burgundy palette with sharp contrast
 *  - Real loading / empty / error states, arrow-key navigation, reduced-motion support
 *  - Zero-prop standalone mountable
 */
// <----INSERT YOUR CARD DESIGN----->
export function InteractiveStorytellingCard({
  className = '',
  title = 'The Silent Archive',
  chapters = ['Prologue', 'Act I', 'Act II', 'Epilogue'],
  currentChapter = 0,
  onChapterChange,
  variant = 'default',
  'aria-label': ariaLabel,
}: InteractiveStorytellingCardProps) {
  const cardRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const safeLen = Math.max(1, chapters.length);
  const [active, setActive] = useState(Math.max(0, Math.min(currentChapter, safeLen - 1)));
  const [isPressed, setIsPressed] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);

  const pointerRef = useRef({ x: 0.72, y: 0.42 });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    setActive(Math.max(0, Math.min(currentChapter, Math.max(0, chapters.length - 1))));
  }, [currentChapter, chapters.length]);

  const selectChapter = useCallback(
    (nextIndex: number) => {
      const clamped = Math.max(0, Math.min(nextIndex, Math.max(0, chapters.length - 1)));
      setActive(clamped);
      onChapterChange?.(clamped);
    },
    [chapters.length, onChapterChange]
  );

  // Reactive Canvas 2D ink-particle field
  useEffect(() => {
    const canvas = canvasRef.current;
    const card = cardRef.current;
    if (!canvas || !card) return;
    // <----INSERT YOUR CARD DESIGN----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    let rafId = 0;

    const particles = Array.from({ length: 34 }, (_, i) => ({
      x: ((i * 29 + 11) % 100) / 100,
      y: ((i * 47 + 7) % 100) / 100,
      vx: ((i % 5) - 2) * 0.00025 || 0.0002,
      vy: (((i + 2) % 5) - 2) * 0.00025 || -0.0002,
      r: 1.2 + (i % 4) * 0.65,
      burgundy: i % 5 === 0,
    }));

    const syncSize = () => {
      if (disposed) return;
      const w = card.clientWidth || 720;
      const h = card.clientHeight || 440;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(card);

    const drawFrame = () => {
      if (disposed) return;
      const w = card.clientWidth || 720;
      const h = card.clientHeight || 440;

      // Opaque archival bone parchment background
      ctx.fillStyle = '#FAF6EF';
      ctx.fillRect(0, 0, w, h);

      // Subtle ruled ledger hairlines
      ctx.strokeStyle = 'rgba(136, 19, 55, 0.07)';
      ctx.lineWidth = 1;
      for (let i = 1; i <= 5; i++) {
        const y = (i / 6) * h;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      for (const p of particles) {
        if (!reducedMotion) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < 0.02 || p.x > 0.98) p.vx *= -1;
          if (p.y < 0.02 || p.y > 0.98) p.vy *= -1;

          const dx = pointerRef.current.x - p.x;
          const dy = pointerRef.current.y - p.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 0.035 && d2 > 0.0001) {
            const f = (0.035 - d2) / 0.035;
            p.x -= dx * f * 0.025;
            p.y -= dy * f * 0.025;
          }
        }

        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.burgundy ? 'rgba(136, 19, 55, 0.45)' : 'rgba(28, 25, 23, 0.25)';
        ctx.fill();
      }
    };

    const animate = () => {
      if (disposed) return;
      drawFrame();
      if (!reducedMotion) {
        rafId = requestAnimationFrame(animate);
      }
    };
    animate();

    return () => {
      disposed = true;
      ro.disconnect();
      cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (!cardRef.current) return;
      const rect = cardRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = (e.clientY - rect.top) / rect.height;
      pointerRef.current = { x: nx, y: ny };
      if (!reducedMotion) {
        setTilt({ x: (nx - 0.5) * 5, y: (ny - 0.5) * 5 });
      }
    },
    [reducedMotion]
  );

  const handlePointerLeave = useCallback(() => {
    pointerRef.current = { x: 0.72, y: 0.42 };
    setTilt({ x: 0, y: 0 });
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLElement>) => {
      if (variant !== 'default') return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        selectChapter(active + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        selectChapter(active - 1);
      } else if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) {
        e.preventDefault();
        setIsPressed(true);
        onChapterChange?.(active);
      }
    },
    [active, variant, selectChapter, onChapterChange]
  );

  const progress = chapters.length > 1 ? (active / (chapters.length - 1)) * 100 : 100;
  const activeName = chapters[active] || 'Prologue';
  const excerpt = CHAPTER_EXCERPTS[active % CHAPTER_EXCERPTS.length];

  const renderContent = () => {
    if (variant === 'loading') {
      return (
        <div className="flex flex-col gap-4 py-4">
          <div className="h-3 w-1/3 bg-[#1C1917]/20 animate-pulse" />
          <div className="h-7 w-2/3 bg-[#1C1917]/15 animate-pulse" />
          <div className="h-3 w-full bg-[#1C1917]/10 animate-pulse" />
          <div className="h-px w-full bg-[#D6CEC2] mt-2" />
        </div>
      );
    }
    if (variant === 'empty') {
      return (
        <div className="flex flex-col items-center justify-center gap-3 text-center py-12">
          <span className="text-[#57534E] text-xs tracking-[0.3em] uppercase font-semibold">No Chapters</span>
          <div className="w-10 h-px bg-[#D6CEC2]" />
        </div>
      );
    }
    if (variant === 'error') {
      return (
        <div className="flex flex-col gap-4 border-l-2 border-[#881337] pl-5 py-2 pointer-events-auto">
          <span className="text-[#881337] text-xs tracking-[0.2em] uppercase font-bold">Archive Error</span>
          <span className="text-[#292524] text-sm leading-relaxed">Narrative folio unavailable — restart sequence.</span>
          <div>
            <button
              type="button"
              onClick={() => selectChapter(0)}
              className="inline-flex items-center px-4 py-2 bg-[#881337] text-[#FAF6EF] text-xs tracking-[0.15em] uppercase font-bold hover:bg-[#6B0F2B] transition-colors"
            >
              Restart
            </button>
          </div>
        </div>
      );
    }

    return (
      <>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-[#881337]" aria-hidden="true" />
            <span className="text-[#881337] text-[11px] tracking-[0.36em] uppercase font-bold leading-none">
              {title} · CHAPTER {active + 1}
            </span>
          </div>
          <span className="text-[#57534E] text-[10px] font-mono tracking-[0.22em] uppercase">
            FOLIO 0{active + 1} / 0{chapters.length}
          </span>
        </div>

        <div className="my-6 max-w-[52ch]">
          <h3 className="text-2xl sm:text-3xl md:text-4xl font-serif font-bold tracking-tight leading-tight text-[#1C1917]">
            {activeName}
          </h3>
          <div className="mt-4">
            <span className="text-[#57534E] text-[10px] tracking-[0.3em] uppercase font-semibold block mb-2">
              Narrative Description
            </span>
            <p className="text-[#292524] text-sm sm:text-base leading-relaxed">
              <span className="float-left mr-2.5 font-serif text-3xl leading-[0.88] font-bold text-[#881337]">
                {activeName.charAt(0)}
              </span>
              {excerpt}
            </p>
          </div>
        </div>

        {/* Chapter switcher pills + progress */}
        <div className="space-y-4 pointer-events-auto">
          <div className="flex items-center gap-3">
            <div className="flex-1 h-[2px] bg-[#D6CEC2] relative overflow-hidden">
              <div
                className="h-full bg-[#881337] transition-all duration-500 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="text-[#57534E] text-[10px] font-mono tracking-[0.2em] uppercase min-w-[4ch] text-right">
              {Math.round(progress)}%
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Chapter index">
              {chapters.map((ch, idx) => {
                const isCur = idx === active;
                return (
                  <button
                    key={ch}
                    type="button"
                    aria-pressed={isCur}
                    onClick={(e) => {
                      e.stopPropagation();
                      selectChapter(idx);
                    }}
                    className={`px-2.5 py-1 text-[10px] tracking-[0.14em] uppercase font-bold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#881337] ${
                      isCur
                        ? 'bg-[#881337] text-[#FAF6EF] border-[#881337]'
                        : 'bg-[#FAF6EF] text-[#44403C] border-[#D6CEC2] hover:border-[#881337] hover:text-[#881337]'
                    }`}
                  >
                    {ch}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  selectChapter(active - 1);
                }}
                disabled={active <= 0}
                aria-label="Previous chapter"
                className={`flex items-center gap-1.5 px-3 py-1.5 text-[10px] tracking-[0.15em] uppercase font-bold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#881337] ${
                  active <= 0
                    ? 'opacity-40 cursor-not-allowed text-[#78716C] border-[#D6CEC2] bg-[#FAF6EF]'
                    : 'text-[#1C1917] border-[#A8A29E] bg-[#FAF6EF] hover:border-[#881337] hover:text-[#881337]'
                }`}
              >
                <span aria-hidden="true">←</span>
                <span>Previous</span>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  selectChapter(active + 1);
                }}
                disabled={active >= chapters.length - 1}
                aria-label="Next chapter"
                className={`flex items-center gap-1.5 px-3 py-1.5 text-[10px] tracking-[0.15em] uppercase font-bold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#881337] ${
                  active >= chapters.length - 1
                    ? 'opacity-40 cursor-not-allowed text-[#78716C] border-[#D6CEC2] bg-[#FAF6EF]'
                    : 'text-[#FAF6EF] border-[#1C1917] bg-[#1C1917] hover:bg-[#881337] hover:border-[#881337]'
                }`}
              >
                <span>Next</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>
        </div>
      </>
    );
  };

  return (
    <div className="relative min-h-[680px] md:min-h-screen w-full flex items-center justify-center bg-[#EFE9DF] p-4 sm:p-8 md:p-12 overflow-hidden">
      <article
        ref={cardRef}
        role="region"
        tabIndex={0}
        aria-label={ariaLabel || `${title} storytelling card`}
        aria-busy={variant === 'loading'}
        aria-disabled={variant === 'loading' || variant === 'error'}
        onKeyDown={handleKeyDown}
        onKeyUp={() => setIsPressed(false)}
        onFocus={() => setHasFocus(true)}
        onBlur={() => setHasFocus(false)}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className={`
          relative isolate w-full max-w-[780px] min-h-[430px] flex flex-col justify-between overflow-hidden rounded-none border border-[#B8AFA3] bg-transparent
          transition-all duration-200 ease-out
          ${isPressed ? 'scale-[0.985]' : ''}
          ${hasFocus ? 'ring-2 ring-[#881337] ring-offset-4 ring-offset-[#EFE9DF]' : ''}
          ${variant === 'loading' ? 'opacity-65' : ''}
          ${variant === 'error' ? 'border-[#881337]' : ''}
          ${className}
        `}
        style={
          reducedMotion
            ? { transition: 'none' }
            : {
                transform: `translate3d(${tilt.x}px, ${tilt.y}px, 0) rotate(${tilt.y * 0.14}deg)`,
                boxShadow: '0 26px 75px -26px rgba(28, 25, 23, 0.24)',
              }
        }
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 z-0 block w-full h-full"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-1 flex-col justify-between p-6 sm:p-9 md:p-10 pointer-events-none">
          {renderContent()}
        </div>
      </article>
    </div>
  );
}

InteractiveStorytellingCard.displayName = 'InteractiveStorytellingCard';

export default InteractiveStorytellingCard;
