import React, { useCallback, useEffect, useRef, useState } from 'react';

/**
 * COMP-356 (COMP-172) · Interactive Storytelling Form
 *
 * A narrative multi-step form experience featuring:
 *  • Canvas 2D ambient gold constellation & pointer trail (zero occlusion, ref-driven RAF)
 *  • Asymmetric form layout with optical tracking reveals on step change
 *  • Step-based storytelling with validation and completion states
 *  • prefers-reduced-motion & keyboard navigation (Arrow keys, Tab, Escape)
 *  • Zero-prop standalone mounting
 */

// <----INSERT YOUR FORM INPUTS----->
const STEPS = [
  {
    id: 'callsign',
    title: 'ESTABLISH CALLSIGN',
    prompt: 'What identifier will you use in the field?',
    type: 'text',
  },
  {
    id: 'sector',
    title: 'ASSIGN SECTOR',
    prompt: 'Which operational zone are you deployed to?',
    type: 'select',
    options: ['SECTOR 01', 'SECTOR 02', 'SECTOR 03', 'SECTOR 04'],
  },
  {
    id: 'clearance',
    title: 'CLEARANCE LEVEL',
    prompt: 'What access tier do you hold?',
    type: 'select',
    options: ['GAMMA', 'BETA', 'ALPHA', 'OMEGA'],
  },
  {
    id: 'confirm',
    title: 'TRANSMISSION',
    prompt: 'Send the signal. The story begins now.',
    type: 'submit',
  },
] as const;

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const h = () => setReduced(mq.matches);
    h();
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);
  return reduced;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function COMP172StorytellingForm() {
  const reduced = usePrefersReducedMotion();

  const containerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const timerRef = useRef<number | null>(null);

  const pointerRef = useRef({ x: 0.5, y: 0.5 });
  const targetPointerRef = useRef({ x: 0.5, y: 0.5 });
  const crosshairRef = useRef({ x: 320, y: 240 });

  const [currentStep, setCurrentStep] = useState(0);
  const [callsign, setCallsign] = useState('');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [track, setTrack] = useState(0);

  const step = STEPS[currentStep];
  const isLast = currentStep === STEPS.length - 1;
  const selectedOption = answers[step.id] ?? null;

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLElement>) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / (rect.width || 1);
    const ry = (e.clientY - rect.top) / (rect.height || 1);
    targetPointerRef.current = { x: rx, y: ry };
    crosshairRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLElement>) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      if (e.key === 'ArrowRight') {
        if (!isLast) setCurrentStep((i) => i + 1);
      } else if (e.key === 'ArrowLeft') {
        setCurrentStep((i) => Math.max(0, i - 1));
      } else if (e.key === 'Escape') {
        setCurrentStep(0);
      }
    },
    [isLast]
  );

  // Canvas 2D ambient gold constellation & pointer trail
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    let width = container.clientWidth || 800;
    let height = container.clientHeight || 680;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const onResize = () => {
      if (!canvas || !container || disposed) return;
      width = container.clientWidth || 800;
      height = container.clientHeight || 680;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    onResize();
    window.addEventListener('resize', onResize);

    const stars = Array.from({ length: 34 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.28,
      vy: (Math.random() - 0.5) * 0.28,
      r: 1 + Math.random() * 1.8,
      phase: Math.random() * Math.PI * 2,
    }));

    const trail: Array<{ x: number; y: number; life: number }> = [];
    let last = performance.now();
    let t = 0;

    const draw = (now: number) => {
      if (disposed) return;
      const dt = Math.min(2.5, (now - last) / 16);
      last = now;
      t += 0.014;

      pointerRef.current.x = lerp(pointerRef.current.x, targetPointerRef.current.x, 0.12);
      pointerRef.current.y = lerp(pointerRef.current.y, targetPointerRef.current.y, 0.12);

      ctx.clearRect(0, 0, width, height);

      // Subtle golden orbital guide ring behind narrative stage
      const cx = width * 0.5;
      const cy = height * 0.5;
      ctx.save();
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.11)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(width, height) * 0.36, 0, Math.PI * 2);
      ctx.stroke();

      ctx.setLineDash([4, 8]);
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(width, height) * 0.44, t * 0.3, t * 0.3 + Math.PI * 1.6);
      ctx.stroke();
      ctx.restore();

      // Ambient drifting gold particles
      for (const s of stars) {
        if (!reduced) {
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          if (s.x < 0) s.x = width;
          if (s.x > width) s.x = 0;
          if (s.y < 0) s.y = height;
          if (s.y > height) s.y = 0;
        }
        const alpha = 0.22 + 0.2 * Math.sin(t * 2 + s.phase);
        ctx.fillStyle = `rgba(212, 175, 55, ${alpha})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reduced) {
        trail.push({
          x: pointerRef.current.x * width,
          y: pointerRef.current.y * height,
          life: 1.0,
        });
        if (trail.length > 36) trail.shift();

        for (let i = trail.length - 1; i >= 0; i--) {
          const p = trail[i];
          p.life -= dt * 0.045;
          if (p.life <= 0) {
            trail.splice(i, 1);
            continue;
          }
          ctx.fillStyle = `rgba(212, 175, 55, ${p.life * 0.42})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.life * 3.8, 0, Math.PI * 2);
          ctx.fill();
        }

        // Crosshair at pointer
        const ch = crosshairRef.current;
        ctx.strokeStyle = 'rgba(212, 175, 55, 0.42)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(ch.x - 10, ch.y);
        ctx.lineTo(ch.x + 10, ch.y);
        ctx.moveTo(ch.x, ch.y - 10);
        ctx.lineTo(ch.x, ch.y + 10);
        ctx.stroke();

        rafRef.current = requestAnimationFrame(draw);
      }
    };

    rafRef.current = requestAnimationFrame(draw);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', onResize);
    };
  }, [reduced]);

  const handleCallsignChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setCallsign(e.target.value);
  }, []);

  const handleOptionSelect = useCallback(
    (val: string) => {
      setAnswers((prev) => ({ ...prev, [step.id]: val }));
    },
    [step.id]
  );

  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setIsSubmitting(false);
      setSubmitted(true);
    }, 750);
  }, []);

  const handleReset = useCallback(() => {
    setSubmitted(false);
    setIsSubmitting(false);
    setCurrentStep(0);
    setCallsign('');
    setAnswers({});
  }, []);

  const hasChoice = selectedOption !== null;
  const canAdvance =
    step.type === 'text' ? callsign.trim().length > 0 : step.type === 'select' ? hasChoice : true;

  // Typography tracking reveal on step change
  useEffect(() => {
    if (reduced) return;
    setTrack(1);
    const t = window.setTimeout(() => setTrack(0), 380);
    return () => window.clearTimeout(t);
  }, [currentStep, reduced]);

  return (
    <section
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="region"
      aria-label="Interactive storytelling form"
      className="relative overflow-hidden bg-[#050507] text-white min-h-[700px] flex items-center justify-center focus:outline-none"
    >
      {/* Canvas 2D directly in section at z-0 */}
      <canvas ref={canvasRef} className="absolute inset-0 z-0 w-full h-full block" aria-hidden="true" />

      <div className="relative z-10 pointer-events-none w-full max-w-[780px] mx-auto px-6 py-12 md:px-14">
        <div className="pointer-events-auto relative bg-[#08080c]/72 border border-white/10 p-8 md:p-12 backdrop-blur-sm">
          {/* Asymmetric step indicator (left edge) */}
          <div className="hidden md:flex flex-col gap-1.5 absolute top-12 left-5" aria-hidden="true">
            {STEPS.map((s, i) => (
              <div
                key={s.id}
                className={`w-1 h-4 transition-colors ${i <= currentStep ? 'bg-[#d4af37]' : 'bg-white/15'}`}
              />
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-9 md:pl-4" noValidate>
            <div>
              <span
                className={
                  'inline-block mb-4 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.42em] ' +
                  'text-[#d4af37] border border-[#d4af37]/40 bg-[rgba(212,175,55,0.1)]'
                }
              >
                STORYTELLING FORM · STEP {currentStep + 1} OF {STEPS.length}
              </span>

              <h2
                className="block mt-2 mb-4 text-4xl sm:text-5xl md:text-6xl font-black leading-none text-white transition-[letter-spacing] duration-300"
                style={{ letterSpacing: reduced ? '-0.02em' : `${-0.03 + track * 0.08}em` }}
              >
                {step.title}
              </h2>

              <p className="text-base md:text-lg leading-relaxed text-white/75 max-w-[45ch]">{step.prompt}</p>
            </div>

            {step.type === 'text' && (
              <div>
                <label
                  htmlFor="story-callsign"
                  className="text-xs font-bold uppercase tracking-widest text-white/65 block mb-3"
                >
                  CALLSIGN
                </label>
                <input
                  id="story-callsign"
                  type="text"
                  value={callsign}
                  onChange={handleCallsignChange}
                  placeholder="e.g. GHOST-7"
                  className="w-full px-5 py-4 text-sm text-white placeholder-white/40 bg-[#050507]/70 border border-white/25 rounded-none focus:border-[#d4af37] focus:outline-none transition-colors"
                  disabled={isSubmitting || submitted}
                />
              </div>
            )}

            {step.type === 'select' && (
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-white/65 block mb-3">
                  SELECT OPTION
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {step.options.map((opt) => {
                    const active = selectedOption === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handleOptionSelect(opt)}
                        className={
                          'text-left px-5 py-4 text-sm border rounded-none transition-all duration-200 ' +
                          (active
                            ? 'bg-[#d4af37] text-[#050507] border-[#d4af37] font-bold'
                            : 'bg-[#050507]/60 text-white/85 border-white/20 hover:bg-white/10 hover:border-[#d4af37]/60')
                        }
                        disabled={isSubmitting || submitted}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step.type === 'submit' && (
              <div className="py-4 text-center border border-white/10 bg-[#050507]/60 px-6">
                <p className="text-white/75 leading-relaxed max-w-[42ch] mx-auto mb-6 text-sm">
                  Transmission ready. Callsign:{' '}
                  <span className="text-[#d4af37] font-bold">{callsign || 'GHOST-7'}</span> · Sector:{' '}
                  <span className="text-[#d4af37] font-bold">{answers.sector || 'SECTOR 01'}</span> · Clearance:{' '}
                  <span className="text-[#d4af37] font-bold">{answers.clearance || 'ALPHA'}</span>
                </p>
                <button
                  type="submit"
                  disabled={isSubmitting || submitted}
                  className="px-10 py-4 text-xs font-black uppercase tracking-[0.25em] bg-[#d4af37] text-[#050507] hover:bg-[#eab308] transition-colors disabled:opacity-60"
                >
                  {isSubmitting ? 'TRANSMITTING…' : submitted ? 'TRANSMITTED' : 'SEND SIGNAL'}
                </button>
              </div>
            )}

            {/* Footer nav */}
            <div className="flex justify-between items-center pt-6 border-t border-white/15">
              <button
                type="button"
                onClick={() => setCurrentStep((i) => Math.max(0, i - 1))}
                disabled={currentStep === 0 || isSubmitting}
                className={
                  'text-xs font-bold uppercase tracking-widest transition-colors ' +
                  (currentStep === 0
                    ? 'text-white/30 cursor-not-allowed'
                    : 'text-white/75 hover:text-[#d4af37]')
                }
              >
                ← PREVIOUS
              </button>
              {!isLast && (
                <button
                  type="button"
                  onClick={() => {
                    if (step.type === 'text' && !callsign.trim()) setCallsign('GHOST-7');
                    setCurrentStep((i) => i + 1);
                  }}
                  className={
                    'px-7 py-3.5 text-xs font-black uppercase tracking-[0.2em] rounded-none transition-colors ' +
                    (canAdvance
                      ? 'bg-[#d4af37] text-[#050507] hover:bg-[#eab308]'
                      : 'bg-white/15 text-white border border-white/30 hover:bg-[#d4af37] hover:text-[#050507] hover:border-[#d4af37]')
                  }
                >
                  NEXT →
                </button>
              )}
            </div>
          </form>

          {/* Success state */}
          {submitted && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#050507]/95 p-8 text-center">
              <div className="w-16 h-16 border-2 border-[#d4af37] rounded-full flex items-center justify-center mb-6">
                <span className="text-[#d4af37] font-black text-2xl">✓</span>
              </div>
              <h3 className="text-2xl font-black tracking-tight text-white">TRANSMISSION COMPLETE</h3>
              <p className="text-white/70 mt-3 max-w-[34ch] text-sm">
                Callsign {callsign || 'GHOST-7'} logged in {answers.sector || 'SECTOR 01'}.
              </p>
              <button
                type="button"
                onClick={handleReset}
                className="mt-7 px-6 py-3 border border-[#d4af37] text-[#d4af37] text-xs font-bold uppercase tracking-[0.2em] hover:bg-[#d4af37] hover:text-[#050507] transition-colors"
              >
                NEW TRANSMISSION
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default COMP172StorytellingForm;
