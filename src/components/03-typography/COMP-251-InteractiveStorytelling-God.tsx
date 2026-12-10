import React, { useCallback, useEffect, useRef, useState } from 'react';

/* -------------------------------------------------------------
   COMP-251 — InteractiveStorytellingTypography
   Clip-path narrative choreography + kinetic word emphasis +
   magnetic pointer particle ribbon + interactive scrub/replay.
   Zero props required; mounts standalone for live showcase.
   ------------------------------------------------------------- */

type StoryProps = {
  story?: string[];
  onReady?: () => void;
  className?: string;
};

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export default function COMP052InteractiveStorytellingGod({
  story = ['ONCE', 'UPON', 'A', 'LUMINOUS', 'GRID', 'THE', 'TYPE', 'MOVED', 'ALONE'],
  onReady,
  className = '',
}: StoryProps) {
  const containerRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const targetRef = useRef({ x: -9999, y: -9999 });

  // Mount visibly at full story progression; users can scrub or replay choreography
  const [focusCount, setFocusCount] = useState<number>(story.length);
  const [phase, setPhase] = useState<'idle' | 'loading' | 'error' | 'empty'>('idle');
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    onReady?.();
  }, [onReady]);

  // Ambient + pointer-reactive Canvas 2D narrative ribbon trail
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container || phase !== 'idle') return undefined;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let disposed = false;
    let raf = 0;
    let width = Math.max(container.clientWidth, 1);
    let height = Math.max(container.clientHeight, 1);

    const resize = () => {
      width = Math.max(container.clientWidth, 1);
      height = Math.max(container.clientHeight, 1);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(container);
    window.addEventListener('resize', resize);

    const seeds = Array.from({ length: 34 }, (_, idx) => ({
      x: (idx / 34) * width,
      y: height * 0.5 + Math.sin(idx * 0.45) * 90,
      vx: (Math.random() - 0.5) * 0.5,
      vy: (Math.random() - 0.5) * 0.5,
      r: 1.5 + (idx % 3),
    }));

    const trails: Array<{ x: number; y: number; vx: number; vy: number; life: number }> = [];
    let time = 0;

    const animate = () => {
      if (disposed) return;
      time += 0.018;
      ctx.clearRect(0, 0, width, height);

      // Flowing narrative baseline wave
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.22)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let x = 0; x <= width; x += 18) {
        const y =
          height * 0.52 +
          Math.sin(x * 0.008 + time) * 44 +
          Math.cos(x * 0.015 - time * 0.6) * 20;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Ambient drifting story particles
      for (let i = 0; i < seeds.length; i++) {
        const s = seeds[i];
        if (!reducedMotion) {
          s.x += s.vx + Math.cos(time + i) * 0.25;
          s.y += s.vy + Math.sin(time * 0.8 + i) * 0.25;
          if (s.x < 0) s.x = width;
          if (s.x > width) s.x = 0;
          if (s.y < 0) s.y = height;
          if (s.y > height) s.y = 0;
        }
        ctx.fillStyle = i % 2 === 0 ? 'rgba(245, 158, 11, 0.45)' : 'rgba(251, 113, 133, 0.45)';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Pointer ribbon bursts
      const mx = targetRef.current.x;
      const my = targetRef.current.y;
      if (mx > -100 && !reducedMotion) {
        trails.push({
          x: mx,
          y: my,
          vx: (Math.random() - 0.5) * 1.8,
          vy: (Math.random() - 0.5) * 1.8,
          life: 0,
        });
      }

      for (let i = trails.length - 1; i >= 0; i--) {
        const t = trails[i];
        t.x += t.vx;
        t.y += t.vy;
        t.life += 1;
        if (t.life > 38) {
          trails.splice(i, 1);
          continue;
        }
        const alpha = 1 - t.life / 38;
        ctx.strokeStyle = `rgba(251, 113, 133, ${alpha * 0.7})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(t.x, t.y);
        ctx.lineTo(t.x + t.vx * 5, t.y + t.vy * 5);
        ctx.stroke();
      }

      if (!reducedMotion && !disposed) {
        raf = requestAnimationFrame(animate);
      }
    };

    animate();

    return () => {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, [phase, reducedMotion]);

  const replaySequence = useCallback(() => {
    if (reducedMotion) {
      setFocusCount(story.length);
      return;
    }
    setFocusCount(1);
  }, [reducedMotion, story.length]);

  useEffect(() => {
    if (reducedMotion || focusCount >= story.length) return undefined;
    const timer = window.setTimeout(() => {
      setFocusCount((c) => Math.min(c + 1, story.length));
    }, 180);
    return () => window.clearTimeout(timer);
  }, [focusCount, story.length, reducedMotion]);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    targetRef.current.x = e.clientX - rect.left;
    targetRef.current.y = e.clientY - rect.top;
  }, []);

  const handlePointerLeave = useCallback(() => {
    targetRef.current.x = -9999;
    targetRef.current.y = -9999;
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLElement>) => {
      if (e.key === '1') setPhase('idle');
      if (e.key === '2') setPhase('loading');
      if (e.key === '3') setPhase('empty');
      if (e.key === '4') setPhase('error');
      if (e.key === 'ArrowRight') setFocusCount((c) => Math.min(c + 1, story.length));
      if (e.key === 'ArrowLeft') setFocusCount((c) => Math.max(c - 1, 1));
    },
    [story.length]
  );

  if (phase === 'error') {
    return (
      <section
        ref={containerRef}
        onKeyDown={handleKeyDown}
        className={`relative w-full min-h-[680px] flex items-center justify-center p-6 bg-[#110c18] text-[#fb7185] border border-[#fb7185]/30 ${className}`}
        role="region"
        aria-label="Storytelling typography error"
        tabIndex={0}
      >
        <div className="text-center font-mono text-sm">
          <p>NARRATIVE INTERRUPTED</p>
          <button
            type="button"
            onClick={() => setPhase('idle')}
            className="mt-4 inline-block px-5 py-2.5 bg-[#f59e0b] text-[#110c18] font-bold rounded hover:scale-105 transition-transform"
          >
            RESTART STORY
          </button>
        </div>
      </section>
    );
  }

  if (phase === 'empty') {
    return (
      <section
        ref={containerRef}
        onKeyDown={handleKeyDown}
        className={`relative w-full min-h-[680px] flex flex-col items-center justify-center p-6 bg-[#110c18] text-[#d6c9b8] border border-white/10 ${className}`}
        role="region"
        aria-label="Storytelling typography empty"
        tabIndex={0}
      >
        <div className="text-center font-mono text-sm">NO STORY — AWAITING INPUT</div>
        <button
          type="button"
          onClick={() => setPhase('idle')}
          className="mt-4 px-4 py-2 border border-[#f59e0b]/40 text-[#f59e0b] font-mono text-xs uppercase tracking-widest"
        >
          Restore Narrative
        </button>
      </section>
    );
  }

  return (
    <section
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onKeyDown={handleKeyDown}
      className={`relative w-full min-h-[680px] bg-[#110c18] text-[#f6efe4] overflow-hidden flex flex-col justify-between border border-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b] ${className}`}
      role="region"
      aria-label="Interactive storytelling typography — clip-path choreography"
      tabIndex={0}
    >
      {/* Full-stage Canvas 2D kinetic narrative field */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 block" aria-hidden="true" />

      {/* Top narrative header */}
      <header className="relative z-10 pointer-events-none flex items-center justify-between px-6 md:px-12 pt-7 pb-4 border-b border-[#f6efe4]/10 font-mono text-[11px] tracking-[0.25em] uppercase">
        <span className="text-[#f59e0b]">CLIP-PATH CHOREOGRAPHY &bull; KINETIC VERSE</span>
        <button
          type="button"
          onClick={replaySequence}
          className="pointer-events-auto px-3 py-1 rounded-full border border-[#f59e0b]/50 text-[#f59e0b] text-[10px] tracking-widest uppercase hover:bg-[#f59e0b]/15 transition-colors cursor-pointer"
        >
          Replay Sequence
        </button>
      </header>

      {/* Main kinetic story grid */}
      <div className="relative z-10 pointer-events-none flex-1 flex flex-col items-center justify-center px-6 md:px-14 py-12">
        <div className="w-full max-w-4xl flex flex-wrap items-baseline gap-x-6 gap-y-5">
          {story.map((word, i) => {
            const isRevealed = i < focusCount;
            const isEmphasis = i === 3 || i === 8;
            return (
              <button
                key={`${word}-${i}`}
                type="button"
                onClick={() => setFocusCount(i + 1)}
                className="pointer-events-auto inline-block text-left transition-all duration-500 cursor-pointer bg-transparent border-none p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]"
                style={{
                  clipPath: isRevealed ? 'inset(0 0% 0 0)' : 'inset(0 0 100% 0)',
                  opacity: isRevealed ? 1 : 0.22,
                  transform: isRevealed ? 'translateY(0)' : 'translateY(14px)',
                  letterSpacing: isRevealed ? '-0.02em' : '0.1em',
                }}
              >
                <span
                  className={`text-4xl sm:text-5xl md:text-6xl font-black uppercase leading-none ${
                    isEmphasis
                      ? 'text-[#f59e0b] drop-shadow-[0_0_24px_rgba(245,158,11,0.35)]'
                      : i === 6
                        ? 'text-[#fb7185]'
                        : 'text-[#f6efe4]'
                  }`}
                >
                  {word}
                </span>
              </button>
            );
          })}
        </div>

        {/* Interactive chapter scrub bar */}
        <div className="pointer-events-auto mt-12 w-full max-w-4xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[#f6efe4]/15 pt-6">
          <span className="font-mono text-xs text-[#f59e0b] tracking-[0.2em] uppercase">
            WORD {focusCount} OF {story.length}
          </span>
          <label className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-widest text-[#d6c9b8]">
            <span>Scrub</span>
            <input
              type="range"
              min={1}
              max={story.length}
              value={focusCount}
              onChange={(e) => setFocusCount(Number(e.target.value))}
              aria-label="Scrub narrative words"
              className="accent-[#f59e0b] cursor-pointer"
            />
          </label>
        </div>

        {phase === 'loading' && (
          <div className="mt-6 px-4 py-2 border border-[#f59e0b]/40 font-mono text-xs tracking-widest uppercase text-[#f59e0b]">
            COMPOSING STAGGERED STANZA…
          </div>
        )}
      </div>

      {/* Footer status */}
      <footer className="relative z-10 pointer-events-none flex flex-wrap items-center justify-between gap-4 px-6 md:px-12 py-4 border-t border-[#f6efe4]/10 font-mono text-[10px] tracking-[0.22em] uppercase text-[#d6c9b8]/70">
        <span>MAGNETIC RIBBON &middot; CLICK ANY WORD TO FOCUS</span>
        <div className="pointer-events-auto flex items-center gap-2">
          {(['idle', 'loading', 'empty', 'error'] as const).map((st, idx) => (
            <button
              key={st}
              type="button"
              onClick={() => setPhase(st)}
              className={`px-2 py-0.5 border text-[10px] uppercase transition-colors cursor-pointer ${
                phase === st ? 'border-[#f59e0b] text-[#f59e0b]' : 'border-[#f6efe4]/15 hover:text-white'
              }`}
            >
              {idx + 1}&middot;{st}
            </button>
          ))}
        </div>
      </footer>
    </section>
  );
}

COMP052InteractiveStorytellingGod.displayName = 'COMP052InteractiveStorytellingGod';
