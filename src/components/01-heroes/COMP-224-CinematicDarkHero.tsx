import { useEffect, useRef, useState } from 'react';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * CinematicDarkHero — Original Awwwards-inspired hero section.
 *
 * Visual concept: cinematic charcoal nocturne interface with Champagne Gold
 * (#E5A93C) kinetic typography, a generative particle constellation field,
 * and interactive headline choreography visible immediately on mount.
 *
 * @param className optional Tailwind classes merged onto the root
 */

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const HEADLINES = [
  'Shape the unseen.',
  'Motion with intent.',
  'Beyond the frame.',
  'Light in darkness.',
];

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export default function CinematicDarkHero({
  className = '',
}: {
  className?: string;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const pointerRef = useRef({ x: 0.5, y: 0.5 });

  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const [headlineIndex, setHeadlineIndex] = useState(0);
  const [engaged, setEngaged] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!isScrollMode) return;
    const nextIdx = Math.min(
      HEADLINES.length - 1,
      Math.floor(scrollProgress * HEADLINES.length)
    );
    setHeadlineIndex(nextIdx);
    const angle = scrollProgress * Math.PI * 2;
    pointerRef.current = {
      x: 0.5 + Math.cos(angle) * 0.34,
      y: 0.5 + Math.sin(angle * 0.75) * 0.28,
    };
  }, [isScrollMode, scrollProgress]);

  useEffect(() => {
    if (reducedMotion || isScrollMode) return;
    const t = setInterval(() => {
      setHeadlineIndex((i) => (i + 1) % HEADLINES.length);
    }, 3600);
    return () => clearInterval(t);
  }, [reducedMotion, isScrollMode]);

  // Generative particle constellation (Canvas2D) with proper cleanup & DPI scaling
  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      if (disposed || !section || !canvas) return;
      const w = section.clientWidth || 800;
      const h = section.clientHeight || 700;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(section);

    const particles = Array.from({ length: 52 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.0009,
      vy: (Math.random() - 0.5) * 0.0009,
      radius: 1.0 + Math.random() * 1.6,
      alpha: 0.25 + Math.random() * 0.45,
    }));

    const loop = () => {
      if (disposed) return;
      const w = section.clientWidth || 800;
      const h = section.clientHeight || 700;
      ctx.clearRect(0, 0, w, h);

      // Warm champagne spotlight subtly following pointer
      const px = pointerRef.current.x * w;
      const py = pointerRef.current.y * h;
      const glow = ctx.createRadialGradient(px, py, 10, px, py, Math.max(w, h) * 0.45);
      glow.addColorStop(0, 'rgba(229, 169, 60, 0.14)');
      glow.addColorStop(1, 'rgba(10, 11, 15, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!reducedMotion) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < 0 || p.x > 1) p.vx *= -1;
          if (p.y < 0 || p.y > 1) p.vy *= -1;
        }

        const x1 = p.x * w;
        const y1 = p.y * h;

        ctx.beginPath();
        ctx.arc(x1, y1, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(229, 169, 60, ${p.alpha})`;
        ctx.fill();

        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const x2 = q.x * w;
          const y2 = q.y * h;
          const dist = Math.hypot(x1 - x2, y1 - y2);
          if (dist < 140) {
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.strokeStyle = `rgba(229, 169, 60, ${0.14 * (1 - dist / 140)})`;
            ctx.lineWidth = 0.75;
            ctx.stroke();
          }
        }
      }

      if (!reducedMotion) {
        rafRef.current = requestAnimationFrame(loop);
      }
    };
    loop();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', resize);
      ro?.disconnect();
    };
  }, [reducedMotion]);

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative min-h-[250vh] w-full overflow-x-clip bg-[#0a0b0f]' : 'relative w-full'}
    >
      <section
        ref={sectionRef}
        onPointerMove={(e) => {
          const rect = sectionRef.current?.getBoundingClientRect();
          if (!rect || !rect.width || !rect.height) return;
          pointerRef.current = {
            x: (e.clientX - rect.left) / rect.width,
            y: (e.clientY - rect.top) / rect.height,
          };
        }}
        aria-label="Cinematic dark hero"
        className={[
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-hidden bg-[#0a0b0f] text-[#f5f0e6] flex items-center py-10'
            : 'relative min-h-[700px] w-full overflow-hidden bg-[#0a0b0f] text-[#f5f0e6] flex items-center py-20',
          className,
        ].join(' ')}
      >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto w-full max-w-6xl px-6 md:px-12">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <p className="text-[13px] md:text-[14px] tracking-[0.28em] uppercase text-[#e5a93c] font-mono font-medium">
            Awwwards Component Laboratory · Hero Study
          </p>
          <div className="flex items-center gap-2" role="tablist" aria-label="Headline sequence">
            {HEADLINES.map((text, idx) => (
              <button
                key={text}
                type="button"
                role="tab"
                aria-selected={idx === headlineIndex}
                aria-label={`Headline ${idx + 1}: ${text}`}
                onClick={() => setHeadlineIndex(idx)}
                className={`h-1.5 rounded-full transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-[#e5a93c] ${
                  idx === headlineIndex ? 'w-8 bg-[#e5a93c]' : 'w-2 bg-white/25 hover:bg-white/50'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Kinetic headline — visible immediately at frame 0 */}
        <h1 className="mb-8 block text-5xl sm:text-7xl md:text-8xl lg:text-9xl font-semibold tracking-tight leading-[1.02] text-[#f5f0e6] transition-opacity duration-500">
          {HEADLINES[headlineIndex]}
        </h1>

        <p className="mb-10 max-w-[60ch] text-base md:text-xl text-[#cbd5e1] leading-relaxed font-light">
          A cinematic dark hero with generative constellation physics and kinetic
          typography. Original composition — champagne gold luminescence over charcoal nocturne.
        </p>

        {/* CTA group */}
        <div className="flex flex-col sm:flex-row gap-4">
          <button
            type="button"
            onClick={() => setEngaged((v) => !v)}
            className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-[#e5a93c] text-[#0a0b0f] font-semibold text-sm tracking-wider hover:bg-[#f0bd5e] transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-[#e5a93c] focus:ring-offset-2 focus:ring-offset-[#0a0b0f]"
          >
            {engaged ? 'Experience initialized' : 'Begin the experience'}
          </button>
          <button
            type="button"
            onClick={() => setHeadlineIndex((i) => (i + 1) % HEADLINES.length)}
            className="group inline-flex items-center justify-center gap-2 px-8 py-4 border border-[#f5f0e6]/25 bg-transparent text-[#f5f0e6] font-semibold text-sm tracking-wider hover:border-[#e5a93c] hover:text-[#e5a93c] transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-[#e5a93c]"
          >
            <span>Next motif</span>
            <svg
              className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </button>
        </div>

        {/* Clean footer indicator */}
        <div className="mt-14 flex items-center gap-4 text-xs font-mono tracking-[0.25em] uppercase text-[#94a3b8]">
          <span className="h-px w-20 bg-[#e5a93c]/40" aria-hidden="true" />
          <span>0{headlineIndex + 1} / 0{HEADLINES.length} · Scroll &amp; pointer responsive</span>
        </div>
      </div>
      </section>
    </div>
  );
}
