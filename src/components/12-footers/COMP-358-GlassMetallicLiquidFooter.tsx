import React, { useState, useCallback, useRef, useEffect } from 'react';

/**
 * COMP-358 (COMP-180) — Glass, metallic and liquid material treatments (12-footers)
 *
 * Showcases three surface material families: frosted glass, brushed liquid titanium,
 * and dynamic caustic waves driven by a live Canvas 2D pointer-physics field.
 * Zero horizontal clipping, bespoke titanium/ice-cyan palette, clean disposal.
 */

export interface GlassMetallicLiquidFooterProps {
  brand?: { name: string; url?: string };
  columns?: Array<{ heading: string; items: Array<{ label: string; href: string }> }>;
  newsletter?: { label: string; placeholder: string };
  socials?: Array<{ label: string; url: string }>;
  copyright?: string;
  status?: 'idle' | 'loading' | 'empty' | 'error';
  className?: string;
}

function useReducedMotion(): boolean {
  const [rm, set] = useState<boolean>(() =>
    typeof window === 'undefined' ? false : window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const h = () => set(mq.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);
  return rm;
}

// <----INSERT YOUR FOOTER CONTENT----->
const DEFAULT_COLUMNS = [
  {
    heading: 'Studio',
    items: [
      { label: 'About', href: '#about' },
      { label: 'Practice', href: '#practice' },
      { label: 'Contact', href: '#contact' },
    ],
  },
  {
    heading: 'Platform',
    items: [
      { label: 'Work', href: '#work' },
      { label: 'Journal', href: '#journal' },
      { label: 'Archive', href: '#archive' },
    ],
  },
];

export default function GlassMetallicLiquidFooter(props: GlassMetallicLiquidFooterProps) {
  const {
    brand = { name: 'MATERIAL', url: '#' },
    columns = DEFAULT_COLUMNS,
    newsletter = { label: 'Transmission', placeholder: 'email@example.test' },
    socials = [
      { label: 'X', url: '#x' },
      { label: 'Instagram', url: '#ig' },
      { label: 'GitHub', url: '#gh' },
    ],
    copyright = '© 2025 Material Studio. Glass · Metal · Liquid.',
    status = 'idle',
    className,
  } = props;

  const reduced = useReducedMotion();
  const [email, setEmail] = useState('');
  const [newsletterState, setNewsletterState] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const footerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const metalRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  // Live Canvas 2D liquid-metal caustic wave & pointer physics engine
  useEffect(() => {
    const canvas = canvasRef.current;
    const footer = footerRef.current;
    if (!canvas || !footer) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    let raf = 0;
    let width = canvas.clientWidth || 800;
    let height = canvas.clientHeight || 480;
    let pointerX = width * 0.5;
    let pointerY = height * 0.4;
    let targetX = pointerX;
    let targetY = pointerY;
    let t = 0;

    const resize = () => {
      if (!canvas || disposed) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth || 800;
      height = canvas.clientHeight || 480;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const onPointerMove = (e: PointerEvent) => {
      const rect = footer.getBoundingClientRect();
      targetX = e.clientX - rect.left;
      targetY = e.clientY - rect.top;

      if (metalRef.current && !reduced) {
        const mRect = metalRef.current.getBoundingClientRect();
        const mx = Math.max(0, Math.min(100, ((e.clientX - mRect.left) / (mRect.width || 1)) * 100));
        const my = Math.max(0, Math.min(100, ((e.clientY - mRect.top) / (mRect.height || 1)) * 100));
        metalRef.current.style.setProperty('--mx', `${mx}%`);
        metalRef.current.style.setProperty('--my', `${my}%`);
      }
    };

    window.addEventListener('resize', resize);
    footer.addEventListener('pointermove', onPointerMove);

    const draw = () => {
      if (disposed) return;
      t += 0.015;
      pointerX += (targetX - pointerX) * 0.19;
      pointerY += (targetY - pointerY) * 0.19;

      ctx.clearRect(0, 0, width, height);

      // Liquid titanium caustic ribbons
      for (let band = 0; band < 4; band++) {
        ctx.beginPath();
        const baseY = height * (0.22 + band * 0.19);
        for (let x = 0; x <= width; x += 24) {
          const dist = Math.abs(x - pointerX);
          const pull = Math.exp(-(dist * dist) / 28000) * (pointerY - baseY) * 0.28;
          const y =
            baseY +
            Math.sin(x * 0.008 + t + band * 1.3) * 18 +
            Math.cos(x * 0.015 - t * 0.7) * 10 +
            pull;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle =
          band % 2 === 0 ? 'rgba(56, 189, 248, 0.22)' : 'rgba(226, 232, 240, 0.16)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      // Pointer mercury highlight node
      ctx.beginPath();
      ctx.arc(pointerX, pointerY, 56, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.07)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.22)';
      ctx.lineWidth = 1;
      ctx.stroke();

      if (!reduced) {
        raf = requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      footer.removeEventListener('pointermove', onPointerMove);
    };
  }, [reduced]);

  const handleNewsletter = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!email.trim()) return;
      setNewsletterState('sending');
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        setNewsletterState('success');
      }, 650);
    },
    [email]
  );

  const loading = status === 'loading';
  const empty = status === 'empty';
  const error = status === 'error';

  return (
    <footer
      ref={footerRef}
      className={`relative min-h-[480px] overflow-hidden bg-[#07080d] text-[#e2e8f0] flex items-center ${className ?? ''}`}
      aria-label="Site footer"
    >
      {/* Liquid wave & physics canvas at z-0 */}
      <canvas ref={canvasRef} className="absolute inset-0 z-0 w-full h-full block" aria-hidden="true" />

      <div className="relative z-10 pointer-events-none mx-auto max-w-6xl w-full px-6 py-12 md:px-10">
        {error ? (
          <div className="pointer-events-auto text-center py-10">
            <div className="inline-block rounded-lg border border-[#fb7185]/40 bg-[#1a0b12] px-6 py-4 text-[#fecdd3] text-sm font-mono">
              Material treatments unavailable — composition engine failed to initialize.
            </div>
          </div>
        ) : empty ? (
          <div className="pointer-events-auto text-center py-10 text-[#94a3b8] text-sm font-mono">
            No material cards configured.
          </div>
        ) : (
          <div className="pointer-events-auto space-y-10">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
              {/* Metallic brand column (4 cols on lg, 6 on md) */}
              <div
                ref={metalRef}
                className="md:col-span-6 lg:col-span-4 relative rounded-2xl border border-white/15 p-6 overflow-hidden flex flex-col justify-between"
                style={
                  {
                    '--mx': '35%',
                    '--my': '30%',
                    background:
                      'radial-gradient(circle at var(--mx) var(--my), rgba(226,232,240,0.16), rgba(15,20,32,0.85) 60%), linear-gradient(135deg, #161a26 0%, #0b0e16 100%)',
                  } as React.CSSProperties
                }
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <a
                      href={brand.url ?? '#'}
                      className="text-xl font-black tracking-tight text-[#38bdf8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8] rounded"
                      aria-label={brand.name}
                    >
                      {brand.name}
                    </a>
                    <span className="text-[9px] font-mono uppercase tracking-[0.2em] px-2 py-0.5 border border-white/15 text-[#cbd5e1]">
                      Brushed Alloy
                    </span>
                  </div>
                  <div className="h-px w-16 bg-[#38bdf8]/40 my-3" />
                  <p className="text-xs text-[#94a3b8] leading-relaxed">
                    Anisotropic metallic sheen and live liquid wave physics rendered in real time.
                  </p>
                </div>
                <div className="flex items-center gap-2.5 mt-5">
                  {socials.map((s, i) => (
                    <a
                      key={i}
                      href={s.url}
                      className="w-8 h-8 rounded-lg border border-white/15 bg-[#0a0d14] flex items-center justify-center text-[#cbd5e1] text-[10px] font-mono transition-colors hover:border-[#38bdf8] hover:text-[#38bdf8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8]"
                      aria-label={s.label}
                    >
                      {s.label.slice(0, 2).toUpperCase()}
                    </a>
                  ))}
                </div>
              </div>

              {/* Glass link columns (2 cols each on lg, 6 on md -> 4+2+2+4 = 12) */}
              {columns.slice(0, 2).map((col, ci) => (
                <div
                  key={ci}
                  className="md:col-span-6 lg:col-span-2 rounded-2xl border border-white/12 bg-[#0d121e]/60 backdrop-blur-md p-6 shadow-xl flex flex-col justify-between"
                  aria-label={col.heading}
                >
                  <h3 className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#38bdf8] font-semibold mb-4">
                    {col.heading}
                  </h3>
                  <ul className="space-y-2.5">
                    {col.items.map((item, ii) => (
                      <li key={ii}>
                        <a
                          href={item.href}
                          className="block text-sm text-[#cbd5e1] transition-all hover:text-[#38bdf8] hover:translate-x-0.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#38bdf8] rounded px-1 py-0.5"
                        >
                          {item.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}

              {/* Liquid newsletter panel (4 cols on lg, 6 on md -> no clipping!) */}
              <div
                className="md:col-span-6 lg:col-span-4 relative rounded-2xl border border-[#38bdf8]/25 p-6 shadow-xl overflow-hidden flex flex-col justify-between"
                style={{
                  background:
                    'radial-gradient(circle at 20% 20%, rgba(56,189,248,0.16), transparent 55%), linear-gradient(160deg, #101726 0%, #090d16 100%)',
                }}
              >
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#38bdf8] font-semibold">
                    {newsletter.label}
                  </h3>
                  <span className="text-[9px] font-mono uppercase tracking-[0.2em] text-[#94a3b8]">
                    Liquid Glass
                  </span>
                </div>
                <form onSubmit={handleNewsletter} className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (newsletterState !== 'idle') setNewsletterState('idle');
                    }}
                    placeholder={newsletter.placeholder}
                    className="flex-1 min-w-0 px-3.5 py-2.5 rounded-lg border border-white/15 bg-[#07080d]/80 text-sm text-[#f1f5f9] placeholder-[#64748b] focus:outline-none focus:border-[#38bdf8] transition-colors disabled:opacity-50"
                    disabled={loading || newsletterState === 'sending'}
                    aria-label="Email"
                  />
                  <button
                    type="submit"
                    disabled={loading || newsletterState === 'sending'}
                    className="shrink-0 px-4 py-2.5 rounded-lg bg-[#38bdf8] text-[#07080d] text-xs font-bold uppercase tracking-[0.12em] hover:bg-[#7dd3fc] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8] disabled:cursor-not-allowed"
                  >
                    {newsletterState === 'sending' ? 'Sending…' : newsletterState === 'success' ? 'Sent ✓' : 'Subscribe'}
                  </button>
                </form>
                <p className="mt-3 text-[11px] text-[#94a3b8]">
                  {newsletterState === 'success'
                    ? 'Transmission received.'
                    : 'Zero noise · Quarterly material essays.'}
                </p>
              </div>
            </div>

            <div className="border-t border-white/10 pt-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <p className="text-xs text-[#94a3b8]">{copyright}</p>
              <div className="flex items-center gap-5 text-xs text-[#94a3b8]">
                <a href="#sitemap" className="hover:text-[#38bdf8] transition-colors">
                  Sitemap
                </a>
                <a href="#colophon" className="hover:text-[#38bdf8] transition-colors">
                  Colophon
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </footer>
  );
}
