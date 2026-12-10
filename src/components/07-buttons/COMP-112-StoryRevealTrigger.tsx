import React, {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';

/**
 * COMP-112 — StoryRevealTrigger
 * Category: 07-buttons · Interactive storytelling
 *
 * Swiss Ivory / Vermilion art-directed world (#F5F3EE / #FF3B00).
 * A full-stage interactive storytelling studio: pressing reveals editorial
 * narrative fragments via typewriter cadence while an unoccluded Canvas 2D
 * vermilion ember field and SVG contour lines frame the trigger cleanly.
 */

interface COMP_112_Props {
  label?: string;
  story?: string;
  onPress?: () => void;
  className?: string;
}

const DEFAULT_STORY =
  'The archive opens. A single thread pulls — and the whole pattern unravels into light.';

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const EXTRA_STORIES = [
  DEFAULT_STORY,
  'Ink remembers the pressure of the press long after the colophon dries on ivory cotton.',
  'Between two vermilion hairlines, a quiet cadence turns static type into memory.',
];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

// <----INSERT YOUR BUTTON / CTA DESIGN----->
export function COMP_112_StoryRevealTrigger({
  label = 'READ THE STORY',
  story = DEFAULT_STORY,
  onPress,
  className = '',
}: COMP_112_Props = {}) {
  const uid = useId().replace(/:/g, '');
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onPressRef = useRef(onPress);
  const isPressedRef = useRef(false);
  const burstQueueRef = useRef(0);
  const reducedRef = useRef(false);
  const pointerTargetRef = useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = useRef({ x: 0.5, y: 0.5 });

  const [isPressed, setIsPressed] = useState(false);
  const [revealed, setRevealed] = useState(true);
  const [storyIdx, setStoryIdx] = useState(0);
  const [revealRun, setRevealRun] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const activeStory = storyIdx === 0 ? story : EXTRA_STORIES[storyIdx % EXTRA_STORIES.length];
  const [revealedText, setRevealedText] = useState(activeStory);

  useEffect(() => {
    onPressRef.current = onPress;
  }, [onPress]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      reducedRef.current = mq.matches;
      setPrefersReducedMotion(mq.matches);
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Show full passage cleanly on mount; animate typewriter cadence on subsequent clicks.
  useEffect(() => {
    if (!revealed) {
      setRevealedText('');
      return;
    }
    if (revealRun === 0 || prefersReducedMotion) {
      setRevealedText(activeStory);
      return;
    }
    let i = 0;
    const timer = window.setInterval(() => {
      i += 1;
      setRevealedText(activeStory.slice(0, i));
      if (i >= activeStory.length) window.clearInterval(timer);
    }, 22);
    return () => window.clearInterval(timer);
  }, [revealed, activeStory, revealRun, prefersReducedMotion]);

  // Unoccluded Canvas 2D vermilion particle afterglow (zero setState inside RAF).
  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    let rafId = 0;
    let width = Math.max(320, section.clientWidth);
    let height = Math.max(480, section.clientHeight);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      if (!section || !canvas) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(320, section.clientWidth);
      height = Math.max(480, section.clientHeight);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(section);
    window.addEventListener('resize', resize);

    const particles: Particle[] = Array.from({ length: 28 }, (_, i) => ({
      x: (i / 28) * width,
      y: height * (0.25 + ((i * 37) % 50) / 100),
      vx: (Math.random() - 0.5) * 0.4,
      vy: -0.25 - Math.random() * 0.35,
      life: Math.random() * 60,
      maxLife: 110 + Math.random() * 60,
    }));

    const spawnBurst = (count: number) => {
      const cx = width / 2;
      const cy = height * 0.42;
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 1.2 + Math.random() * 3.8;
        particles.push({
          x: cx + (Math.random() - 0.5) * 90,
          y: cy + (Math.random() - 0.5) * 30,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0,
          maxLife: 45 + Math.random() * 40,
        });
      }
    };

    const animate = () => {
      if (disposed) return;
      ctx.clearRect(0, 0, width, height);

      const pt = pointerTargetRef.current;
      const sp = smoothPointerRef.current;
      const tx = pt.active ? pt.x : 0.5;
      const ty = pt.active ? pt.y : 0.5;
      sp.x += (tx - sp.x) * 0.1;
      sp.y += (ty - sp.y) * 0.1;
      const px = sp.x * width;
      const py = sp.y * height;

      if (pt.active && !reducedRef.current) {
        const aura = ctx.createRadialGradient(px, py, 0, px, py, 180);
        aura.addColorStop(0, 'rgba(255, 59, 0, 0.10)');
        aura.addColorStop(1, 'rgba(255, 59, 0, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(px, py, 180, 0, Math.PI * 2);
        ctx.fill();
      }

      if ((isPressedRef.current || burstQueueRef.current > 0) && !reducedRef.current && particles.length < 180) {
        spawnBurst(burstQueueRef.current > 0 ? 18 : 6);
        burstQueueRef.current = Math.max(0, burstQueueRef.current - 1);
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        if (pt.active && !reducedRef.current) {
          const dx = px - p.x;
          const dy = py - p.y;
          const distSq = dx * dx + dy * dy;
          if (distSq > 16 && distSq < 220 * 220) {
            const dist = Math.sqrt(distSq);
            const pull = (1 - dist / 220) * 0.14;
            p.vx += (dx / dist) * pull - (dy / dist) * pull * 0.35;
            p.vy += (dy / dist) * pull + (dx / dist) * pull * 0.35;
          }
        }
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.98;
        p.vy *= 0.98;
        p.life += 1;
        if (p.life >= p.maxLife) {
          if (particles.length < 30) {
            p.x = Math.random() * width;
            p.y = height * 0.72;
            p.vx = (Math.random() - 0.5) * 0.4;
            p.vy = -0.25 - Math.random() * 0.35;
            p.life = 0;
          } else {
            particles.splice(i, 1);
            continue;
          }
        }
        const progress = p.life / p.maxLife;
        const alpha = Math.sin(progress * Math.PI) * 0.65;
        ctx.fillStyle = `rgba(255, 59, 0, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reducedRef.current) {
        rafId = requestAnimationFrame(animate);
      }
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, [prefersReducedMotion]);

  const handlePress = useCallback(() => {
    isPressedRef.current = true;
    burstQueueRef.current = 2;
    setIsPressed(true);
    setRevealed(true);
    setRevealRun((r) => r + 1);
    setStoryIdx((idx) => (idx + 1) % EXTRA_STORIES.length);
    onPressRef.current?.();
  }, []);

  const handleRelease = useCallback(() => {
    isPressedRef.current = false;
    setIsPressed(false);
  }, []);

  const updatePointer = useCallback((el: HTMLElement, clientX: number, clientY: number) => {
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current.x = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    pointerTargetRef.current.y = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
    pointerTargetRef.current.active = true;
  }, []);

  const resetPointer = useCallback(() => {
    pointerTargetRef.current.active = false;
  }, []);

  return (
    <section
      ref={sectionRef}
      onPointerMove={(e) => updatePointer(e.currentTarget, e.clientX, e.clientY)}
      onMouseMove={(e) => updatePointer(e.currentTarget, e.clientX, e.clientY)}
      onPointerLeave={resetPointer}
      onMouseLeave={resetPointer}
      className={[
        'relative w-full min-h-[680px] rounded-[2rem] overflow-hidden border border-[#E5DEC9] bg-[#F5F3EE] text-[#1A1816] px-8 py-10 md:px-14 md:py-14 flex flex-col justify-between',
        className,
      ]
        .join(' ')
        .trim()}
      data-component="COMP-112"
      role="region"
      aria-label="Interactive story reveal trigger stage"
    >
      {/* Unoccluded Canvas 2D vermilion particle field */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 block" />

      {/* Transparent SVG contour rings (fill="none" so canvas shows cleanly behind) */}
      <svg
        className="pointer-events-none absolute inset-0 z-[1] w-full h-full"
        viewBox="0 0 800 680"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <filter id={`storyDistort-${uid}`} x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence type="turbulence" baseFrequency="0.014" numOctaves="2" result="noise" />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale={isPressed ? 12 : 4}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
        <ellipse
          cx="400"
          cy="280"
          rx="270"
          ry="135"
          fill="none"
          stroke="#FF3B00"
          strokeOpacity="0.34"
          strokeWidth="1.6"
          filter={`url(#storyDistort-${uid})`}
        />
        <ellipse
          cx="400"
          cy="280"
          rx="315"
          ry="168"
          fill="none"
          stroke="#7F1D1D"
          strokeOpacity="0.18"
          strokeWidth="1"
          strokeDasharray="4 8"
        />
      </svg>

      <header className="relative z-10 pointer-events-none flex flex-wrap items-center justify-between gap-4 border-b border-[#1A1816]/15 pb-5">
        <div className="flex items-center gap-3">
          <span className="h-2.5 w-2.5 rounded-full bg-[#FF3B00]" aria-hidden="true" />
          <span className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-[#B91C1C]">
            COMP-112 · SWISS IVORY NARRATIVE
          </span>
        </div>
        <span className="font-mono text-xs text-[#57534E]">
          PASSAGE 0{(storyIdx % EXTRA_STORIES.length) + 1} / 0{EXTRA_STORIES.length}
        </span>
      </header>

      {/* Center Story CTA + Editorial Manuscript Card */}
      <div className="relative z-10 pointer-events-none my-auto flex flex-col items-center gap-8 py-8">
        <div
          data-preview-ready="true"
          data-reduced-motion={prefersReducedMotion ? 'true' : 'false'}
          role="button"
          tabIndex={0}
          aria-label={label}
          aria-pressed={isPressed}
          aria-expanded={revealed}
          onPointerDown={handlePress}
          onPointerUp={handleRelease}
          onPointerLeave={handleRelease}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handlePress();
            }
          }}
          onKeyUp={handleRelease}
          className="pointer-events-auto relative inline-flex items-center justify-center rounded-full border-2 border-[#7F1D1D] bg-[#FFFDF9] px-10 py-4 cursor-pointer select-none shadow-[0_14px_34px_rgba(255,59,0,0.16)] transition-all duration-150 hover:border-[#FF3B00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B00]"
          style={{
            transform: isPressed ? 'scale(0.96)' : 'scale(1)',
          }}
        >
          <span
            className="font-serif text-base font-semibold tracking-wide"
            style={{ color: isPressed ? '#FF3B00' : '#7F1D1D' }}
          >
            {label}
          </span>
        </div>

        <article
          className="pointer-events-auto max-w-xl w-full rounded-2xl border border-[#D6CFC0] bg-[#FFFDF9]/92 px-8 py-6 text-center shadow-sm"
          aria-live="polite"
        >
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#B91C1C] mb-3">
            Manuscript Fragment
          </p>
          <p
            className="font-serif text-[#1A1816] leading-relaxed"
            style={{ fontSize: 'clamp(1.05rem, 1.1vw + 0.65rem, 1.4rem)' }}
          >
            “{revealedText}”
          </p>
        </article>
      </div>

      <footer className="relative z-10 pointer-events-none border-t border-[#1A1816]/15 pt-5 flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-[#57534E]">
        <span>SVG feTurbulence aura · vermilion ember trail</span>
        <span>Click button to cycle passages</span>
      </footer>
    </section>
  );
}

export default COMP_112_StoryRevealTrigger;
