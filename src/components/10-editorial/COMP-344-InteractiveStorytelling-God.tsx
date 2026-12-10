// GOD-LEVEL COMPONENT - COMP-152 Interactive Storytelling (High-Fashion Editorial)
// Zero-prop standalone mount. Canvas 2D reactive particle field, scroll choreography,
// magnetic cursor, kinetic typography chapters, prefers-reduced-motion support.

import { useRef, useEffect, useState, useCallback } from 'react';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

interface InteractiveStorytellingProps {
  className?: string;
}

// <----INSERT YOUR CARD DESIGN----->
const chapters = [
  {
    id: 'prologue',
    title: 'THE ARRIVAL',
    body: 'A single thread pulls the fabric taut. Light fractures across the seam.',
    x: 12,
    y: 180,
    rotate: -2,
  },
  {
    id: 'chapter-one',
    title: 'FOLDING SPACE',
    body: 'Geometry bends where the body moves. Asymmetry becomes intention.',
    x: 58,
    y: 320,
    rotate: 3,
  },
  {
    id: 'chapter-two',
    title: 'SILHOUETTE',
    body: 'The outline speaks before the garment. Negative space defines form.',
    x: 8,
    y: 480,
    rotate: -1,
  },
  {
    id: 'chapter-three',
    title: 'MATERIAL MEMORY',
    body: 'Fabric remembers every fold, every touch, every glance.',
    x: 62,
    y: 620,
    rotate: 2,
  },
  {
    id: 'epilogue',
    title: 'THE STILLNESS',
    body: 'When motion ceases, the lookbook remains. Architecture in cloth.',
    x: 15,
    y: 760,
    rotate: -3,
  },
];

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const COMP152InteractiveStorytellingGod = ({ className }: InteractiveStorytellingProps) => {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<'ready' | 'error'>('ready');
  const [activeChapter, setActiveChapter] = useState<number>(0);
  const reducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (!isScrollMode) return;
    const idx = Math.min(chapters.length - 1, Math.floor(scrollProgress * chapters.length));
    setActiveChapter(idx);
  }, [isScrollMode, scrollProgress]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      setActiveChapter((c) => (c + 1) % chapters.length);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      setActiveChapter((c) => (c - 1 + chapters.length) % chapters.length);
    }
  }, []);

  useEffect(() => {
    if (state !== 'ready') return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    let raf = 0;
    let disposed = false;
    let ctx: CanvasRenderingContext2D | null = null;
    let width = 0;
    let height = 0;
    let mouseX = 240;
    let mouseY = 240;
    let targetMouseX = 240;
    let targetMouseY = 240;

    const particles: Array<{ x: number; y: number; vx: number; vy: number; life: number; maxLife: number; char: string }> = [];
    const particleCount = reducedMotion ? 24 : 96;

    const resetParticle = (p: { x: number; y: number; vx: number; vy: number; life: number; maxLife: number; char: string }, initial = false) => {
      p.x = Math.random() * Math.max(width, 400);
      p.y = initial ? Math.random() * Math.max(height, 400) : -30;
      p.vx = (Math.random() - 0.5) * (reducedMotion ? 0.3 : 1.4);
      p.vy = (reducedMotion ? 0.2 : 0.7) + Math.random() * (reducedMotion ? 0.3 : 1.3);
      p.life = Math.random() * 40;
      p.maxLife = 90 + Math.random() * 140;
      p.char = String.fromCharCode(65 + Math.floor(Math.random() * 26));
    };

    const resize = () => {
      if (!canvas || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth || 900;
      height = canvas.clientHeight || 720;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      targetMouseX = e.clientX - rect.left;
      targetMouseY = e.clientY - rect.top;
    };

    const onTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!canvas || !t) return;
      const rect = canvas.getBoundingClientRect();
      targetMouseX = t.clientX - rect.left;
      targetMouseY = t.clientY - rect.top;
    };

    try {
      ctx = canvas.getContext('2d', { alpha: true });
      if (!ctx) return;
      resize();
      window.addEventListener('resize', resize);
      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('touchmove', onTouchMove, { passive: true });

      for (let i = 0; i < particleCount; i++) {
        const p = { x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0, char: '' };
        resetParticle(p, true);
        particles.push(p);
      }

      const updateParticles = () => {
        mouseX += (targetMouseX - mouseX) * 0.14;
        mouseY += (targetMouseY - mouseY) * 0.14;

        for (const p of particles) {
          p.x += p.vx;
          p.y += p.vy;
          p.life += 1;

          if (!reducedMotion) {
            const dx = mouseX - p.x;
            const dy = mouseY - p.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 160 && dist > 1) {
              const force = (160 - dist) / 160;
              p.vx += (dx / dist) * force * 0.45;
              p.vy += (dy / dist) * force * 0.45;
            }
          }

          p.vx *= 0.96;
          p.vy *= 0.96;

          if (p.y > height + 40 || p.life > p.maxLife) {
            resetParticle(p);
          }
          if (p.x < -40) p.x = width + 40;
          if (p.x > width + 40) p.x = -40;
        }
      };

      const drawParticles = () => {
        if (!ctx) return;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const p of particles) {
          const alpha = Math.max(0.15, 1 - p.life / p.maxLife);
          const size = 2.5 + Math.sin(p.life * 0.08) * 1.5;
          ctx.fillStyle = `rgba(229, 200, 168, ${alpha * 0.5})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
          ctx.fill();

          if (!reducedMotion && alpha > 0.35) {
            ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.35})`;
            ctx.font = `600 11px Georgia, serif`;
            ctx.fillText(p.char, p.x - 5, p.y + 4);
          }
        }
        ctx.restore();
      };

      const loop = () => {
        if (disposed || !ctx) return;
        if (!reducedMotion) updateParticles();
        ctx.clearRect(0, 0, width, height);
        drawParticles();
        if (!reducedMotion) raf = requestAnimationFrame(loop);
      };

      loop();
    } catch (err) {
      console.error(err);
      setState('error');
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('touchmove', onTouchMove);
    };
  }, [state, reducedMotion]);

  if (state === 'error') {
    return (
      <section className="relative w-full min-h-[500px] bg-[#0b0a0d] flex items-center justify-center text-white p-6">
        <div className="text-center">
          <h2 className="text-2xl font-bold tracking-tighter mb-2">Narrative Unavailable</h2>
          <p className="text-white/60 tracking-wide">Canvas could not be initialized.</p>
          <button
            onClick={() => setState('ready')}
            className="mt-4 inline-block px-6 py-2 bg-[#e5c8a8] text-[#0b0a0d] text-sm font-bold uppercase tracking-widest hover:bg-white transition-colors"
          >
            Restart Story
          </button>
        </div>
      </section>
    );
  }

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative w-full min-h-[250vh] overflow-x-clip bg-[#0b0a0d]' : 'relative w-full'}
    >
    <section
      className={`${
        isScrollMode
          ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full bg-[#0b0a0d] text-[#f8f5f0] overflow-hidden py-6 focus:outline-none'
          : 'relative w-full min-h-[700px] bg-[#0b0a0d] text-[#f8f5f0] overflow-x-hidden py-12 focus:outline-none'
      } ${className || ''}`}
      role="region"
      aria-label="Interactive storytelling lookbook"
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      {/* Canvas background layer */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" aria-hidden="true" />
      </div>

      {/* Story content - asymmetric magazine layout */}
      <div className={`relative z-10 w-full max-w-4xl mx-auto px-6 md:px-12 ${isScrollMode ? 'h-full flex flex-col justify-between' : 'pb-16'}`}>
        {/* Header - asymmetric */}
        <div className={`flex flex-col md:flex-row md:items-end justify-between border-b border-white/10 ${isScrollMode ? 'mb-4 pb-4' : 'mb-14 pb-8'}`}>
          <div className="md:w-2/3">
            <div className="w-24 h-[2px] bg-[#e5c8a8]/60 mb-3" />
            <h1 className="text-4xl md:text-5xl font-black text-white tracking-tighter leading-[0.88] italic">
              INTERACTIVE<br />
              STORYTELLING
            </h1>
          </div>
          <div className="md:w-1/3 md:text-right mt-4 md:mt-0">
            <p className="text-xs font-mono text-[#e5c8a8] tracking-[0.28em] uppercase font-medium">
              {isScrollMode
                ? `SCROLL · ${String(Math.round(scrollProgress * 100)).padStart(2, '0')}% · CH 0${activeChapter + 1}/05`
                : `LOOKBOOK COMMERCE · 0${activeChapter + 1} / 05`}
            </p>
          </div>
        </div>

        {/* Chapters */}
        <div className={isScrollMode ? 'space-y-3' : 'space-y-12'}>
          {chapters.map((chapter, idx) => (
            <div
              key={chapter.id}
              className={`relative group cursor-pointer transition-opacity duration-300 ${idx === activeChapter ? 'opacity-100' : 'opacity-65 hover:opacity-90'}`}
              onClick={() => setActiveChapter(idx)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setActiveChapter(idx); } }}
              role="button"
              tabIndex={0}
              aria-pressed={idx === activeChapter}
              aria-label={`Chapter ${idx + 1}: ${chapter.title}`}
            >
              <div
                className={`absolute top-0 ${idx % 2 === 0 ? 'left-0' : 'right-0'} w-40 h-40 rounded-full bg-[#e5c8a8]/5 border border-[#e5c8a8]/15 transition-all duration-500 pointer-events-none`}
                style={{
                  transform: `rotate(${chapter.rotate}deg) scale(${idx === activeChapter ? 1.15 : 0.95})`,
                }}
              />

              <div className={`relative ${isScrollMode ? 'py-1.5' : 'py-4'} ${idx % 2 === 0 ? 'md:pr-24' : 'md:pl-24 md:text-right'}`}>
                <span className="inline-block mb-1 text-xs font-mono font-bold text-[#e5c8a8] tracking-widest uppercase">
                  CHAPTER 0{idx + 1}
                </span>

                <h2 className={`${isScrollMode ? 'text-xl md:text-2xl mb-1' : 'text-2xl md:text-4xl mb-3'} font-bold text-white tracking-tighter italic ${idx % 2 === 0 ? 'border-l-4 border-[#e5c8a8] pl-4' : 'border-r-4 border-[#e5c8a8] pr-4'}`}>
                  {chapter.title}
                </h2>

                <p className={`text-sm md:text-base text-white/75 tracking-wide leading-relaxed max-w-md ${idx % 2 === 0 ? '' : 'md:ml-auto'}`}>
                  {chapter.body}
                </p>

                {!reducedMotion && (
                  <div className="mt-5 h-[1px] bg-gradient-to-r from-transparent via-white/25 to-transparent" />
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className={`${isScrollMode ? 'mt-4 pt-4' : 'mt-14 pt-8'} border-t border-white/10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6`}>
          <div className="text-xs font-mono text-white/60 tracking-widest uppercase">
            NAVIGATE WITH ARROWS · MOVE CURSOR TO ATTRACT PARTICLES
          </div>
          <div className="flex gap-3">
            {chapters.map((ch, i) => (
              <button
                key={ch.id}
                onClick={() => setActiveChapter(i)}
                aria-label={`Select chapter ${i + 1}`}
                className={`w-2.5 h-2.5 rounded-full transition-colors duration-300 ${i === activeChapter ? 'bg-[#e5c8a8]' : 'bg-white/25 hover:bg-white/50'}`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
    </div>
  );
};

export default COMP152InteractiveStorytellingGod;
