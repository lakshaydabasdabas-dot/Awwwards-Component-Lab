/**
 * COMP-052 — StorytellingTypography
 * Tier-2 Creative Technologist & Senior UI Engineer `sub_3_w3` (Expressive Type & Grid Architect)
 *
 * Interactive storytelling — Editorial Bone `#F6F1E7` / Burgundy `#8B2635`.
 * Canvas 2D fluid particle field + inline SVG `<feTurbulence>` ink aura,
 * interactive narrative chapters that ripple under pointer influence.
 * Zero-prop standalone mount. Full ARIA. prefers-reduced-motion aware.
 */
import {
  useRef,
  useEffect,
  useState,
  type ReactElement,
} from "react";
import { useInteractionMode, useScrollProgress } from "../../lib/interaction/modeContext";

type Props = {
  className?: string;
  text?: string;
  chapter?: string;
};

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ox: number;
  oy: number;
  size: number;
  phase: number;
};

// <----INSERT YOUR CARD DESIGN----->
const CHAPTERS = [
  {
    id: 0,
    numeral: "I",
    title: "THE STORY UNFOLDS",
    chapter: "Chapter I — The Fluid Narrative",
    excerpt:
      "Every letter carries hydrodynamic tension, drifting across warm bone paper until the reader's gaze aligns the current.",
  },
  {
    id: 1,
    numeral: "II",
    title: "INK IN MOTION",
    chapter: "Chapter II — Currents of Memory",
    excerpt:
      "Connected filaments trace quiet constellations between phrases, swelling organically wherever attention pauses.",
  },
  {
    id: 2,
    numeral: "III",
    title: "FINAL CADENCE",
    chapter: "Chapter III — Stillness & Echo",
    excerpt:
      "At the end of the page, turbulence settles back into disciplined serif margins and lasting resonance.",
  },
] as const;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP_052_StorytellingTypography({
  className = "",
  text,
  chapter,
}: Props): ReactElement {
  const sectionRef = useRef<HTMLElement>(null);
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [activeChapter, setActiveChapter] = useState(0);
  const chapterRef = useRef(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === "scroll";
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);
  const isScrollModeRef = useRef(isScrollMode);
  const scrollMouseRef = useRef({ x: 0.5, y: 0.5 });

  useEffect(() => {
    chapterRef.current = activeChapter;
  }, [activeChapter]);

  useEffect(() => {
    isScrollModeRef.current = isScrollMode;
    if (!isScrollMode) return;
    const nextIdx = Math.min(CHAPTERS.length - 1, Math.floor(scrollProgress * CHAPTERS.length));
    setActiveChapter(nextIdx);
    const angle = scrollProgress * Math.PI * 2;
    scrollMouseRef.current = {
      x: 0.5 + Math.cos(angle) * 0.34,
      y: 0.5 + Math.sin(angle * 0.85) * 0.28,
    };
  }, [isScrollMode, scrollProgress]);

  useEffect(() => {
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mql.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  // --- Canvas 2D fluid particle system ---
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let disposed = false;
    let rafId = 0;
    let width = 1;
    let height = 1;

    const resize = () => {
      if (disposed) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      width = rect.width || 1;
      height = rect.height || 1;
      canvas.width = Math.ceil(width * dpr);
      canvas.height = Math.ceil(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const particleCount = reducedMotion ? 36 : 90;
    const particles: Particle[] = Array.from({ length: particleCount }, (_, i) => {
      const ox = ((i * 29) % 100) / 100;
      const oy = ((i * 61) % 100) / 100;
      return {
        x: ox,
        y: oy,
        vx: 0,
        vy: 0,
        ox,
        oy,
        size: 1.0 + (i % 3) * 0.7,
        phase: (i * 0.65) % (Math.PI * 2),
      };
    });

    const mouse = { x: 0.5, y: 0.5, active: false };
    const onPointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = (event.clientX - rect.left) / (rect.width || 1);
      mouse.y = (event.clientY - rect.top) / (rect.height || 1);
      mouse.active = true;
    };
    const onPointerLeave = () => {
      mouse.active = false;
    };

    const section = sectionRef.current;
    section?.addEventListener("pointermove", onPointerMove, { passive: true });
    section?.addEventListener("pointerleave", onPointerLeave);

    let start = performance.now();
    const animate = (time: number) => {
      if (disposed) return;
      const t = (time - start) / 1000;
      const swirlScale = 1 + chapterRef.current * 0.4;

      ctx.clearRect(0, 0, width, height);

      if (!reducedMotion) {
        if (isScrollModeRef.current) {
          mouse.x = scrollMouseRef.current.x;
          mouse.y = scrollMouseRef.current.y;
          mouse.active = true;
        }
        for (const p of particles) {
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const dist = Math.hypot(dx, dy);
          const force = mouse.active ? Math.exp(-dist * 3.2) * 0.014 : 0;
          const angle = Math.atan2(dy, dx) + Math.PI / 2;

          const curlX = Math.sin(p.y * 4.5 + t * 0.8 + p.phase) * 0.0018 * swirlScale;
          const curlY = Math.cos(p.x * 4.5 + t * 0.6 + p.phase) * 0.0018 * swirlScale;

          p.vx += curlX + force * Math.cos(angle) * 0.55;
          p.vy += curlY + force * Math.sin(angle) * 0.55;
          p.vx += (p.ox - p.x) * 0.022;
          p.vy += (p.oy - p.y) * 0.022;
          p.vx *= 0.92;
          p.vy *= 0.92;
          p.x += p.vx;
          p.y += p.vy;
        }
      }

      // Connective burgundy filament tissue
      ctx.strokeStyle = "rgba(139, 38, 53, 0.22)";
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        const ax = a.x * width;
        const ay = a.y * height;
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          const bx = b.x * width;
          const by = b.y * height;
          if (Math.hypot(ax - bx, ay - by) < 125) {
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
          }
        }
      }
      ctx.stroke();

      // Particle nodes + soft ink halos
      for (const p of particles) {
        const alpha = 0.45 + Math.sin(t * 1.4 + p.phase) * 0.22;
        const px = p.x * width;
        const py = p.y * height;
        ctx.fillStyle = "rgba(139, 38, 53, 0.14)";
        ctx.beginPath();
        ctx.arc(px, py, p.size * 2.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(139, 38, 53, ${Math.max(0.2, Math.min(0.88, alpha))})`;
        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(animate);
      }
    };

    animate(performance.now());

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      section?.removeEventListener("pointermove", onPointerMove);
      section?.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("resize", resize);
    };
  }, [reducedMotion]);

  const current = CHAPTERS[activeChapter];
  const resolvedTitle = activeChapter === 0 && text ? text : current.title;
  const resolvedChapter = activeChapter === 0 && chapter ? chapter : current.chapter;

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? "relative min-h-[250vh] w-full overflow-x-clip bg-[#f6f1e7]" : "relative w-full"}
    >
      <section
        ref={sectionRef}
        className={[
          isScrollMode
            ? "sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px]"
            : "relative min-h-[680px]",
          "w-full flex flex-col justify-between overflow-hidden bg-[#f6f1e7] text-[#8b2635]",
          className,
        ]
          .join(" ")
          .trim()}
        role="region"
        aria-label="Interactive storytelling typography — fluid particle field with narrative chapters"
        tabIndex={0}
      >
      {/* Organic SVG feTurbulence ink wash emblem behind narrative */}
      <svg
        className="absolute inset-0 w-full h-full z-0 pointer-events-none opacity-45"
        preserveAspectRatio="xMidYMid slice"
        viewBox="0 0 1440 680"
        aria-hidden="true"
      >
        <defs>
          <filter id="fluidDistort-052" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="3" seed="11" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="32" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <radialGradient id="burgundyWash-052" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#8b2635" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#f6f1e7" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="720" cy="340" r="310" fill="url(#burgundyWash-052)" filter="url(#fluidDistort-052)" />
      </svg>

      {/* Canvas fluid particle lattice */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full z-0 block"
        aria-hidden="true"
      />

      {/* Top chapter selector bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 px-6 sm:px-12 pt-8 pointer-events-none">
        <span className="text-xs font-mono uppercase tracking-[0.26em] text-[#8b2635]">
          FOLIO 052 // EDITORIAL PROSE
        </span>

        <div className="flex items-center gap-2 pointer-events-auto">
          {CHAPTERS.map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => setActiveChapter(ch.id)}
              aria-pressed={activeChapter === ch.id}
              className={`px-3.5 py-1.5 rounded-full text-xs font-serif font-bold tracking-wider border transition-colors cursor-pointer ${
                activeChapter === ch.id
                  ? "bg-[#8b2635] text-[#f6f1e7] border-[#8b2635]"
                  : "bg-[#f6f1e7]/80 text-[#8b2635] border-[#8b2635]/35 hover:border-[#8b2635]"
              }`}
            >
              Ch. {ch.numeral}
            </button>
          ))}
        </div>
      </div>

      {/* Centered narrative display */}
      <div className="relative z-10 mx-auto max-w-5xl px-6 text-center my-auto py-12 pointer-events-none">
        <p className="text-sm sm:text-base font-serif italic tracking-[0.16em] text-[#8b2635]/85 mb-5">
          {resolvedChapter}
        </p>

        <h1
          className="font-serif text-[clamp(2.5rem,7.5vw,6.25rem)] font-black tracking-[0.02em] leading-[0.95] text-[#8b2635] mb-6"
          aria-live="polite"
        >
          {resolvedTitle}
        </h1>

        <p className="mx-auto max-w-xl font-serif text-base sm:text-lg leading-relaxed text-[#4f262d]">
          {current.excerpt}
        </p>
      </div>

      {/* Bottom colophon */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 px-6 sm:px-12 pb-8 border-t border-[#8b2635]/15 pt-4 text-[11px] font-mono text-[#8b2635]/75 tracking-widest uppercase pointer-events-none">
        <span>Canvas 2D Fluid · feTurbulence Ink Wash · Narrative Type</span>
        <span>Move pointer to stir fluid current</span>
      </div>
      </section>
    </div>
  );
}

export default COMP_052_StorytellingTypography;
