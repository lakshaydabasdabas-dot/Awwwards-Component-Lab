import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  BookOpen,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';

/**
 * COMP-012 — Interactive Storytelling
 *
 * A narrative-driven hero opening presenting an interactive chapter-based
 * story with playback controls, chapter navigation, progress tracking, and
 * literary nocturne copper/amber art direction. Keyboard accessible,
 * respects prefers-reduced-motion, idle/empty/error states.
 */

interface Chapter {
  id: string;
  title: string;
  body: string;
  mood: 'prologue' | 'conflict' | 'climax' | 'resolution';
}

interface Comp012Props {
  className?: string;
  headline?: string;
  subhead?: string;
  onChapterChange?: (chapterId: string) => void;
}

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

// <----INSERT YOUR CARD DESIGN----->
const CHAPTERS: Chapter[] = [
  {
    id: 'prologue',
    title: 'Prologue — The Signal',
    body: 'It began with a transmission from beyond the edge of the map. A single tone, repeating, carrying no payload but intent.',
    mood: 'prologue',
  },
  {
    id: 'conflict',
    title: 'Act I — Fracture',
    body: 'The interface splintered into competing layers. Each truth contradicted the last, and the user became the mediator.',
    mood: 'conflict',
  },
  {
    id: 'climax',
    title: 'Act II — Collision',
    body: 'Systems converged at the centre. The maximalist field met the retro terminal, and something new sparked between them.',
    mood: 'climax',
  },
  {
    id: 'resolution',
    title: 'Epilogue — Interface',
    body: 'What remains is not an answer, but an invitation: to build, to navigate, to tell the next story.',
    mood: 'resolution',
  },
];

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia(REDUCED_MOTION_QUERY);
    const handler = () => setReduced(mql.matches);
    handler();
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, []);
  return reduced;
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] text-center p-8">
      <BookOpen className="w-16 h-16 text-[#f59e0b]/40 mb-4" />
      <h3 className="text-[#f59e0b] font-mono font-bold mb-2">NO CHAPTERS</h3>
      <p className="text-[#94a3b8] font-mono text-xs max-w-xs">The story has not yet been written.</p>
    </div>
  );
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] text-center p-8">
      <div className="w-16 h-16 rounded-full bg-[#fb7185]/15 flex items-center justify-center mb-4">
        <AlertCircle className="w-8 h-8 text-[#fb7185]" />
      </div>
      <h3 className="text-[#fb7185] font-mono font-bold mb-2">STORY LOST</h3>
      <p className="text-[#94a3b8] font-mono text-xs max-w-xs mb-6">Narrative data failed to load. Restart the reading session.</p>
      <button
        type="button"
        onClick={onRetry}
        className="px-6 py-3 border border-[#f59e0b] text-[#f59e0b] font-mono font-bold rounded hover:bg-[#f59e0b] hover:text-[#0b0d14] transition-colors focus:outline-none focus:ring-2 focus:ring-[#f59e0b]"
      >
        RESTART STORY
      </button>
    </div>
  );
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP_012_InteractiveStorytelling({
  className = '',
  headline = 'INTERACTIVE STORYTELLING',
  subhead = 'A narrative you navigate',
  onChapterChange,
}: Comp012Props) {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const reducedMotion = usePrefersReducedMotion();
  const [status, setStatus] = useState<'idle' | 'empty' | 'error'>('idle');
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!isScrollMode) return;
    const idx = Math.min(CHAPTERS.length - 1, Math.floor(scrollProgress * CHAPTERS.length));
    setActiveIndex(idx);
  }, [isScrollMode, scrollProgress]);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.6);
  const bookRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef({ accent: '#f59e0b', activeIndex: 0, playing: false, volume: 0.6 });
  const pointerTargetRef = useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = useRef({ x: 0.5, y: 0.5 });

  const activeChapter = CHAPTERS[activeIndex];
  const progress = ((activeIndex + 1) / CHAPTERS.length) * 100;

  const goToChapter = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(CHAPTERS.length - 1, index));
      setActiveIndex(clamped);
      onChapterChange?.(CHAPTERS[clamped].id);
    },
    [onChapterChange]
  );

  const nextChapter = useCallback(() => goToChapter(activeIndex + 1), [activeIndex, goToChapter]);
  const prevChapter = useCallback(() => goToChapter(activeIndex - 1), [activeIndex, goToChapter]);
  const togglePlay = useCallback(() => setPlaying((p) => !p), []);

  const restartStory = useCallback(() => {
    setStatus('idle');
    setPlaying(false);
    goToChapter(0);
  }, [goToChapter]);

  // Auto-advance narration (respects reduced motion)
  useEffect(() => {
    if (!playing || reducedMotion) return;
    const id = setInterval(() => {
      setActiveIndex((i) => (i === CHAPTERS.length - 1 ? 0 : i + 1));
    }, 6000);
    return () => clearInterval(id);
  }, [playing, reducedMotion]);

  const moodColor = (mood: Chapter['mood']) => {
    switch (mood) {
      case 'prologue': return '#f59e0b';
      case 'conflict': return '#fb7185';
      case 'climax': return '#38bdf8';
      case 'resolution': return '#34d399';
    }
  };

  const accent = moodColor(activeChapter.mood);

  useEffect(() => {
    stateRef.current = { accent, activeIndex, playing, volume };
  }, [accent, activeIndex, playing, volume]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;
    let disposed = false;
    let rafId = 0;
    let phase = 0;
    let pointerStrength = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent || disposed) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, parent.clientWidth);
      const h = Math.max(1, parent.clientHeight);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    if (canvas.parentElement) ro?.observe(canvas.parentElement);

    const draw = () => {
      if (disposed) return;
      const w = canvas.clientWidth || 1;
      const h = canvas.clientHeight || 1;
      const st = stateRef.current;
      const target = pointerTargetRef.current;
      const smooth = smoothPointerRef.current;
      if (!reducedMotion) {
        const tx = target.active ? target.x : 0.5;
        const ty = target.active ? target.y : 0.5;
        smooth.x += (tx - smooth.x) * 0.08;
        smooth.y += (ty - smooth.y) * 0.08;
        pointerStrength += ((target.active ? 1 : 0) - pointerStrength) * 0.18;
      } else {
        smooth.x = 0.5;
        smooth.y = 0.5;
        pointerStrength = 0;
      }
      const px = smooth.x - 0.5;
      const py = smooth.y - 0.5;

      phase += reducedMotion ? 0 : st.playing ? 0.035 : 0.012;
      ctx.clearRect(0, 0, w, h);

      if (pointerStrength > 0.005) {
        const gx = smooth.x * w;
        const gy = smooth.y * h;
        const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, Math.max(w, h) * 0.32);
        grad.addColorStop(0, st.accent);
        grad.addColorStop(1, `${st.accent}00`);
        ctx.save();
        ctx.globalAlpha = 0.14 * pointerStrength;
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      // Narrative harmonic waves mapped to chapter + audio volume
      const amp = 14 + st.volume * 34;
      for (let band = 0; band < 4; band++) {
        ctx.beginPath();
        for (let x = 0; x <= w; x += 18) {
          const t = x / w;
          const dist = t - smooth.x;
          const ripple = Math.exp(-(dist * dist) / 0.03) * py * 44 * pointerStrength;
          const y =
            h * (0.28 + band * 0.16) +
            py * (24 + band * 8) +
            Math.sin(t * (4 + st.activeIndex) + phase + band * 1.1 + px * (1.8 + band * 0.35)) *
              amp *
              Math.cos(t * 2 + band) +
            ripple;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = st.accent;
        ctx.globalAlpha = 0.12 - band * 0.02;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      if (!reducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };
    draw();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, [reducedMotion]);

  const updatePointer = (clientX: number, clientY: number, el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current = {
      x: Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (clientY - rect.top) / rect.height)),
      active: true,
    };
  };

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative w-full min-h-[250vh] overflow-x-clip bg-[#0b0d14]' : 'relative w-full'}
    >
    <section
      onPointerMove={(e) => updatePointer(e.clientX, e.clientY, e.currentTarget)}
      onMouseMove={(e) => updatePointer(e.clientX, e.clientY, e.currentTarget)}
      onPointerLeave={() => { pointerTargetRef.current.active = false; }}
      onMouseLeave={() => { pointerTargetRef.current.active = false; }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          nextChapter();
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          prevChapter();
        }
      }}
      tabIndex={0}
      aria-label="Interactive storytelling session"
      className={[
        isScrollMode
          ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-hidden bg-[#0b0d14] text-[#f4efe6] antialiased focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]'
          : 'relative min-h-[700px] w-full overflow-hidden bg-[#0b0d14] text-[#f4efe6] antialiased focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]',
        className,
      ].join(' ')}
    >
      {/* Narrative atmosphere canvas & glow */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none z-0 block"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 overflow-hidden pointer-events-none z-0"
        aria-hidden="true"
        style={{
          background: `
            radial-gradient(circle at 25% 30%, ${accent}18 0%, transparent 52%),
            radial-gradient(circle at 75% 70%, ${accent}12 0%, transparent 52%)
          `,
          transition: reducedMotion ? 'none' : 'background 1.0s ease',
        }}
      />

      {status === 'empty' && <EmptyState />}
      {status === 'error' && <ErrorState onRetry={restartStory} />}

      {status === 'idle' && (
        <div className={`relative z-10 max-w-6xl mx-auto px-6 md:px-12 ${isScrollMode ? 'py-6 h-full flex flex-col justify-between' : 'py-10 md:py-14'}`}>
          {/* Header + chapter indicator */}
          <header className={`flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 ${isScrollMode ? 'mb-4' : 'mb-8'}`}>
            <div className="flex items-center gap-3 border-l-2 pl-3" style={{ borderColor: accent }}>
              <div className="flex items-center gap-1">
                <span className="w-1 h-4 bg-[#f4efe6] rounded" aria-hidden="true" />
                <span className="w-1 h-4 rounded" style={{ backgroundColor: accent }} aria-hidden="true" />
              </div>
              <span className="font-mono font-bold text-xs tracking-widest uppercase" style={{ color: accent }}>
                {isScrollMode
                  ? `SCROLL · ${String(Math.round(scrollProgress * 100)).padStart(2, '0')}% · ${activeChapter.mood.toUpperCase()}`
                  : 'NARRATIVE_SESSION'}
              </span>
            </div>
            <div className="flex items-center gap-4 text-[11px] font-mono border border-white/15 px-4 py-2 rounded bg-[#131622]/80">
              <div className="flex items-center gap-2">
                <span className="font-bold" style={{ color: accent }}>CHAPTER</span>
                <span className="text-[#cbd5e1]">{activeIndex + 1}</span>
                <span className="text-[#64748b]">/</span>
                <span className="font-bold" style={{ color: accent }}>{CHAPTERS.length}</span>
              </div>
              <div className="flex items-center gap-1.5 border-l border-white/15 pl-3">
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: accent, boxShadow: `0 0 8px ${accent}` }}
                  aria-hidden="true"
                />
                <span className="font-bold" style={{ color: accent }}>{activeChapter.mood.toUpperCase()}</span>
              </div>
            </div>
          </header>

          {/* Hero copy */}
          <div className="max-w-3xl mb-10">
            <p
              className="inline-flex items-center gap-2 px-3 py-1 rounded text-[10px] font-mono font-bold tracking-widest uppercase border"
              style={{
                backgroundColor: `${accent}18`,
                color: accent,
                borderColor: `${accent}40`,
              }}
            >
              <BookOpen className="w-3 h-3" aria-hidden="true" />
              Interactive Storytelling
            </p>
            <h1
              className="mt-5 text-4xl sm:text-5xl md:text-6xl font-black tracking-tighter leading-none text-[#f4efe6]"
              style={{ textTransform: 'uppercase' }}
            >
              {headline}
            </h1>
            <div className="mt-5 h-0.5 bg-white/10 relative overflow-hidden">
              <div
                className="absolute left-0 top-0 h-full transition-all duration-500"
                style={{ width: `${progress}%`, backgroundColor: accent }}
                aria-hidden="true"
              />
            </div>
            <p className="mt-4 text-lg md:text-xl leading-relaxed max-w-2xl" style={{ color: accent }}>
              {subhead}
            </p>
            <div className="mt-7 flex flex-wrap gap-4">
              <button
                type="button"
                onClick={restartStory}
                className="inline-flex items-center gap-2 px-7 py-3.5 border-2 font-mono text-xs font-bold tracking-widest uppercase bg-transparent transition-all duration-300 focus:outline-none focus:ring-2"
                style={{
                  borderColor: accent,
                  color: accent,
                }}
                aria-label="Restart story"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                RESTART STORY
              </button>
              <button
                type="button"
                onClick={togglePlay}
                className="inline-flex items-center gap-2 px-7 py-3.5 border-2 border-white/25 text-[#f4efe6] font-mono text-xs font-bold tracking-widest uppercase bg-transparent hover:border-[#f59e0b] hover:text-[#f59e0b] transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-[#f59e0b]"
                aria-label={playing ? 'Pause narration' : 'Play narration'}
              >
                {playing ? <Pause className="w-4 h-4" aria-hidden="true" /> : <Play className="w-4 h-4" aria-hidden="true" />}
                {playing ? 'PAUSE NARRATION' : 'PLAY NARRATION'}
              </button>
            </div>
          </div>

          {/* Chapter navigation dots */}
          <div className="flex justify-center gap-2.5 mb-7">
            {CHAPTERS.map((chapter, i) => (
              <button
                key={chapter.id}
                type="button"
                onClick={() => goToChapter(i)}
                className={`h-1.5 rounded-full transition-all focus:outline-none focus:ring-2 focus:ring-[#f59e0b] ${
                  i === activeIndex ? 'w-14' : 'w-8 bg-white/20 hover:bg-white/40'
                }`}
                style={i === activeIndex ? { backgroundColor: accent } : undefined}
                aria-label={`Go to chapter ${i + 1}: ${chapter.title}`}
                aria-current={i === activeIndex ? 'true' : undefined}
              />
            ))}
          </div>

          {/* Chapter content card */}
          <div
            ref={bookRef}
            className="max-w-2xl mx-auto bg-[#131622]/90 border border-white/15 rounded-2xl p-7 md:p-10 shadow-2xl relative overflow-hidden"
            role="region"
            aria-label={activeChapter.title}
          >
            <div
              className="absolute top-0 left-0 w-full h-1 transition-colors duration-300"
              style={{ backgroundColor: accent }}
              aria-hidden="true"
            />
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-5">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: accent,
                    color: '#0b0d14',
                    boxShadow: `0 0 18px ${accent}45`,
                  }}
                >
                  <BookOpen className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <span className="text-[10px] text-[#94a3b8] font-mono font-bold tracking-widest uppercase block">
                    {activeChapter.mood.toUpperCase()}
                  </span>
                  <h2 className="text-xl md:text-2xl font-black text-[#f4efe6] leading-tight">
                    {activeChapter.title}
                  </h2>
                </div>
              </div>
              <div className="flex items-center gap-2 text-[10px] font-mono border border-white/15 px-3 py-1.5 rounded bg-[#0b0d14]/60">
                <span className="font-bold" style={{ color: accent }}>PROGRESS</span>
                <span className="text-[#e2e8f0]">{Math.round(progress)}%</span>
              </div>
            </div>
            <p className="text-base md:text-lg text-[#cbd5e1] leading-relaxed">
              {activeChapter.body}
            </p>
            <div className="mt-8 pt-6 border-t border-white/10 flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={prevChapter}
                disabled={activeIndex === 0}
                className="inline-flex items-center gap-2 text-xs font-mono font-bold text-[#cbd5e1] hover:text-[#f59e0b] transition-colors disabled:opacity-35 disabled:pointer-events-none focus:outline-none focus:ring-2 focus:ring-[#f59e0b]"
                aria-label="Previous chapter"
              >
                <SkipBack className="w-3.5 h-3.5" aria-hidden="true" />
                <span>PREVIOUS</span>
              </button>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setVolume((v) => (v === 0 ? 0.6 : 0))}
                  className="p-1.5 hover:bg-white/10 rounded text-[#cbd5e1] transition-colors focus:outline-none focus:ring-2 focus:ring-[#f59e0b]"
                  aria-label={volume === 0 ? 'Unmute' : 'Mute'}
                >
                  {volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={volume}
                  onChange={(e) => setVolume(parseFloat(e.target.value))}
                  className="w-20 accent-[#f59e0b] h-1 bg-white/15 rounded-lg cursor-pointer"
                  aria-label="Narration volume"
                />
              </div>

              <button
                type="button"
                onClick={nextChapter}
                disabled={activeIndex === CHAPTERS.length - 1}
                className="inline-flex items-center gap-2 text-xs font-mono font-bold transition-colors disabled:opacity-35 disabled:pointer-events-none focus:outline-none focus:ring-2 focus:ring-[#f59e0b]"
                style={{ color: accent }}
                aria-label="Next chapter"
              >
                <span>NEXT</span>
                <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
    </div>
  );
}

COMP_012_InteractiveStorytelling.displayName = 'COMP_012_InteractiveStorytelling';
