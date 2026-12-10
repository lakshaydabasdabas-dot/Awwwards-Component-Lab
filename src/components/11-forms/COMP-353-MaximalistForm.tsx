import * as React from 'react';

/**
 * COMP-353 (COMP-167) — Maximalist Visual Systems (11-forms · Maximalist visual systems)
 *
 * High-energy maximalist registration form with Canvas 2D kinetic geometric shapes,
 * staggered non-overlapping card cascade, bold saturated accents, and confetti celebration.
 *
 * Interactive states: idle / loading / success / empty / error
 * Zero-prop standalone mountable.
 */

type FormMode = 'idle' | 'loading' | 'success' | 'empty' | 'error';

interface Field {
  id: string;
  label: string;
  type: 'text' | 'email' | 'select' | 'textarea';
  placeholder?: string;
  options?: string[];
  required: boolean;
}

// <----INSERT YOUR FORM INPUTS----->
const FIELDS: Field[] = [
  { id: 'name', label: 'NAME', type: 'text', placeholder: 'e.g. Zaha', required: true },
  { id: 'email', label: 'EMAIL', type: 'email', placeholder: 'studio@example.com', required: true },
  {
    id: 'role',
    label: 'DISCIPLINE',
    type: 'select',
    options: ['Art direction', 'Fashion', 'Motion', 'Sound', 'Architecture'],
    required: true,
  },
  { id: 'statement', label: 'MANIFESTO', type: 'textarea', placeholder: 'What do you believe in?', required: true },
];

// <----INSERT YOUR FORM INPUTS----->
const ACCENTS = ['#f472b6', '#22d3ee', '#f59e0b', '#a78bfa'];

interface COMP167Props {
  className?: string;
}

// <----INSERT YOUR FORM INPUTS----->
export function COMP167MaximalistForm({ className }: COMP167Props) {
  const [mode, setMode] = React.useState<FormMode>('idle');
  const [values, setValues] = React.useState<Record<string, string>>({});
  const [touched, setTouched] = React.useState<Record<string, boolean>>({});
  const [activeField, setActiveField] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [reducedMotion, setReducedMotion] = React.useState(false);

  const sectionRef = React.useRef<HTMLElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const timerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  React.useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  // Kinetic maximalist Canvas 2D backdrop
  React.useEffect(() => {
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
    let pointerX = width * 0.5;
    let pointerY = height * 0.5;

    const shapes = Array.from({ length: reducedMotion ? 10 : 28 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 1.1,
      vy: (Math.random() - 0.5) * 1.1,
      size: 16 + (i % 5) * 10,
      rot: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.025,
      color: ACCENTS[i % ACCENTS.length],
      kind: i % 3,
    }));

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
      pointerX = e.clientX - rect.left;
      pointerY = e.clientY - rect.top;
    };

    window.addEventListener('resize', resize);
    section.addEventListener('pointermove', onPointerMove);

    const draw = () => {
      if (disposed) return;
      ctx.clearRect(0, 0, width, height);

      // Subtle diagonal maximalist grid
      ctx.strokeStyle = 'rgba(255,255,255,0.035)';
      ctx.lineWidth = 1;
      for (let x = 0; x < width; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 48, height);
        ctx.stroke();
      }

      for (const s of shapes) {
        if (!reducedMotion) {
          s.x += s.vx;
          s.y += s.vy;
          s.rot += s.spin;
          const dx = pointerX - s.x;
          const dy = pointerY - s.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 4 && dist < 180) {
            s.vx -= (dx / dist) * 0.08;
            s.vy -= (dy / dist) * 0.08;
          }
          s.vx *= 0.99;
          s.vy *= 0.99;
          if (s.x < -30) s.x = width + 30;
          if (s.x > width + 30) s.x = -30;
          if (s.y < -30) s.y = height + 30;
          if (s.y > height + 30) s.y = -30;
        }

        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        ctx.strokeStyle = s.color;
        ctx.fillStyle = `${s.color}22`;
        ctx.lineWidth = 1.8;
        ctx.globalAlpha = 0.55;

        if (s.kind === 0) {
          ctx.beginPath();
          ctx.arc(0, 0, s.size * 0.5, 0, Math.PI * 1.4);
          ctx.stroke();
        } else if (s.kind === 1) {
          ctx.beginPath();
          ctx.rect(-s.size * 0.4, -s.size * 0.4, s.size * 0.8, s.size * 0.8);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.moveTo(-s.size * 0.5, 0);
          ctx.lineTo(-s.size * 0.16, -s.size * 0.28);
          ctx.lineTo(s.size * 0.16, s.size * 0.28);
          ctx.lineTo(s.size * 0.5, 0);
          ctx.stroke();
        }
        ctx.restore();
      }

      if (!reducedMotion) {
        raf = requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      section.removeEventListener('pointermove', onPointerMove);
    };
  }, [reducedMotion]);

  const errors: Record<string, string> = {};
  FIELDS.forEach((f) => {
    if (f.required && !values[f.id]?.trim()) errors[f.id] = `${f.label} cannot be empty`;
    if (f.id === 'email' && values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
      errors.email = 'Invalid email address';
    }
  });

  const isValid = Object.keys(errors).length === 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(FIELDS.reduce((acc, f) => ({ ...acc, [f.id]: true }), {} as Record<string, boolean>));
    if (!isValid) return;
    setSubmitting(true);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setSubmitting(false);
      setMode('success');
    }, 650);
  };

  const handleChange = (id: string, value: string) => {
    setValues((v) => ({ ...v, [id]: value }));
    setActiveField(id);
  };

  return (
    <section
      ref={sectionRef}
      className={[
        'relative w-full min-h-[700px] bg-[#0f0f13] text-[#fafafa] overflow-hidden',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      role="region"
      aria-label="Maximalist registration form"
    >
      <canvas ref={canvasRef} className="absolute inset-0 z-0 w-full h-full block" aria-hidden="true" />

      <div className="relative z-10 pointer-events-none min-h-[700px] flex items-center justify-center px-6 py-10">
        {/* Loading */}
        {mode === 'loading' && (
          <div className="pointer-events-auto flex flex-col items-center gap-4 text-[#f472b6]">
            <div className="w-10 h-10 border-4 border-[#f472b6]/30 border-t-[#f472b6] rounded-full animate-[spin_1s_linear_infinite]" />
            <p className="text-xs tracking-[0.2em] uppercase">Assembling submission…</p>
          </div>
        )}

        {/* Empty */}
        {mode === 'empty' && (
          <div className="pointer-events-auto flex flex-col items-center justify-center text-center text-[#a78bfa]">
            <h2 className="text-3xl font-black italic tracking-tighter">No form</h2>
            <p className="mt-2 text-sm opacity-80">The registration portal is closed.</p>
            <button
              type="button"
              onClick={() => setMode('idle')}
              className="mt-8 px-7 py-3 rounded-full border border-[#a78bfa]/60 text-[#a78bfa] text-xs tracking-widest hover:bg-[#a78bfa] hover:text-[#0f0f13] transition-colors"
            >
              Return to studio
            </button>
          </div>
        )}

        {/* Error */}
        {mode === 'error' && (
          <div className="pointer-events-auto flex flex-col items-center justify-center text-center text-[#fafafa]">
            <div className="text-5xl font-black italic text-[#f59e0b]">⚡</div>
            <h2 className="mt-4 text-2xl font-black tracking-tight">Submission overloaded</h2>
            <p className="mt-2 text-[#a78bfa] text-sm max-w-xs">
              The system could not process your manifesto. Try again.
            </p>
            <button
              type="button"
              onClick={() => setMode('idle')}
              className="mt-8 px-7 py-3 rounded-full border border-[#a78bfa]/60 text-[#a78bfa] text-xs tracking-widest hover:bg-[#a78bfa] hover:text-[#0f0f13] transition-colors"
            >
              Reboot
            </button>
          </div>
        )}

        {/* Success */}
        {mode === 'success' && (
          <div className="pointer-events-auto flex flex-col items-center justify-center text-center bg-[#121218]/90 border-2 border-[#22d3ee] px-10 py-12 backdrop-blur-md">
            <div className="w-16 h-16 rounded-full border-4 border-[#22d3ee]/60 flex items-center justify-center mb-6">
              <span className="text-[#22d3ee] text-2xl font-black">✦</span>
            </div>
            <h2 className="text-4xl font-black italic tracking-tighter mb-3">Manifest received</h2>
            <p className="text-[#a78bfa] text-sm max-w-xs mb-8">
              Your submission has been amplified into the collective.
            </p>
            <button
              type="button"
              onClick={() => {
                setMode('idle');
                setValues({});
                setTouched({});
                setActiveField(null);
              }}
              className="px-7 py-3 rounded-full border border-[#22d3ee] text-[#22d3ee] text-xs tracking-widest uppercase hover:bg-[#22d3ee] hover:text-[#0f0f13] transition-colors"
            >
              Submit another
            </button>
          </div>
        )}

        {/* Form */}
        {mode === 'idle' && (
          <form onSubmit={handleSubmit} className="pointer-events-auto mx-auto max-w-[600px] w-full" noValidate>
            <div className="relative mb-8">
              <span className="inline-block px-4 py-1.5 rounded-full border border-[#f59e0b]/60 bg-[#f59e0b]/15 text-[#fbbf24] text-[10px] font-black tracking-[0.28em] uppercase mb-3">
                Register now
              </span>
              <h2 className="text-4xl sm:text-5xl md:text-6xl font-black italic tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-[#f472b6] via-[#22d3ee] to-[#f59e0b] leading-tight">
                Join the collective
              </h2>
            </div>

            <div className="space-y-4">
              {FIELDS.map((field, i) => {
                const hasError = touched[field.id] && !!errors[field.id];
                const isActive = activeField === field.id;
                const accent = ACCENTS[i % ACCENTS.length];
                const tilt = reducedMotion ? 0 : i % 2 === 0 ? -0.9 : 0.9;
                const shiftClass = i % 2 === 0 ? 'md:-translate-x-2' : 'md:translate-x-2';
                return (
                  <div
                    key={field.id}
                    className={`relative group ${shiftClass}`}
                  >
                    <div
                      className={[
                        'relative rounded-[2px] px-6 py-4 pl-8 border-2 backdrop-blur-sm transition-all duration-300',
                        isActive
                          ? 'bg-[#191922]/95 shadow-[0_0_32px_rgba(245,158,11,0.18)]'
                          : hasError
                          ? 'border-[#f472b6] bg-[#26101d]/85'
                          : 'border-white/15 bg-[#14141b]/88 hover:border-white/30',
                      ].join(' ')}
                      style={{
                        borderColor: isActive ? accent : undefined,
                        transform: `rotate(${isActive ? 0 : tilt}deg)`,
                      }}
                    >
                      <span
                        className="absolute -left-3.5 top-4 w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-black border"
                        style={{
                          backgroundColor: isActive ? accent : '#0f0f13',
                          borderColor: isActive ? accent : accent,
                          color: isActive ? '#0f0f13' : accent,
                        }}
                      >
                        {i + 1}
                      </span>

                      <label
                        htmlFor={field.id}
                        className="block text-[11px] font-black tracking-[0.2em] uppercase mb-2"
                        style={{ color: hasError ? '#f472b6' : isActive ? accent : '#e4e4e7' }}
                      >
                        {field.label} {field.required && <span className="text-[#f472b6] ml-1">!</span>}
                      </label>

                      {field.type === 'select' ? (
                        <div className="relative">
                          <select
                            id={field.id}
                            value={values[field.id] || ''}
                            onChange={(e) => handleChange(field.id, e.target.value)}
                            onFocus={() => setActiveField(field.id)}
                            onBlur={() => {
                              setTouched((t) => ({ ...t, [field.id]: true }));
                              setActiveField(null);
                            }}
                            className="w-full appearance-none bg-transparent border-b-2 border-white/15 pb-1.5 pr-8 text-base font-medium text-[#fafafa] focus:outline-none focus:border-[#22d3ee]"
                            disabled={submitting}
                          >
                            <option value="" disabled className="bg-[#14141b] text-[#9ca3af]">
                              Select discipline…
                            </option>
                            {field.options!.map((o) => (
                              <option key={o} value={o} className="bg-[#14141b] text-[#fafafa]">
                                {o}
                              </option>
                            ))}
                          </select>
                          <div className="absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none text-[#22d3ee]">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                          </div>
                        </div>
                      ) : field.type === 'textarea' ? (
                        <textarea
                          id={field.id}
                          value={values[field.id] || ''}
                          onChange={(e) => handleChange(field.id, e.target.value)}
                          onFocus={() => setActiveField(field.id)}
                          onBlur={() => {
                            setTouched((t) => ({ ...t, [field.id]: true }));
                            setActiveField(null);
                          }}
                          placeholder={field.placeholder}
                          rows={2}
                          className="w-full bg-transparent border-b-2 border-white/15 pb-1.5 text-base font-medium text-[#fafafa] placeholder-[#71717a] resize-none focus:outline-none focus:border-[#a78bfa]"
                          disabled={submitting}
                          required={field.required}
                        />
                      ) : (
                        <input
                          id={field.id}
                          type={field.type}
                          value={values[field.id] || ''}
                          onChange={(e) => handleChange(field.id, e.target.value)}
                          onFocus={() => setActiveField(field.id)}
                          onBlur={() => {
                            setTouched((t) => ({ ...t, [field.id]: true }));
                            setActiveField(null);
                          }}
                          placeholder={field.placeholder}
                          className="w-full bg-transparent border-b-2 border-white/15 pb-1.5 text-base font-medium text-[#fafafa] placeholder-[#71717a] focus:outline-none focus:border-[#f472b6]"
                          disabled={submitting}
                          required={field.required}
                        />
                      )}

                      {hasError && (
                        <p className="mt-2 text-[10px] font-black text-[#f472b6] tracking-[0.14em]" role="alert">
                          {errors[field.id]}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className={[
                'mt-8 w-full py-4 border-2 text-base font-black italic tracking-[0.2em] uppercase transition-all duration-300',
                submitting
                  ? 'opacity-60 cursor-wait border-[#f59e0b]/40 bg-[#14141b] text-[#f59e0b]'
                  : isValid
                  ? 'border-[#f59e0b] bg-[#f59e0b] text-[#0f0f13] hover:bg-[#fbbf24] shadow-[0_0_35px_rgba(245,158,11,0.35)]'
                  : 'border-[#f59e0b]/70 bg-[#f59e0b]/15 text-[#fde68a] hover:bg-[#f59e0b] hover:text-[#0f0f13]',
              ].join(' ')}
            >
              {submitting ? 'Transmitting…' : 'Submit manifesto'}
            </button>

            <p className="mt-5 text-[10px] text-[#a1a1aa] tracking-[0.2em] uppercase text-center">
              No limits. No rules. Maximum expression.
            </p>
          </form>
        )}
      </div>
    </section>
  );
}

export default COMP167MaximalistForm;
