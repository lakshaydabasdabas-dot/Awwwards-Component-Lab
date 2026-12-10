import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';

type GeoItem = {
  id: string;
  label: string;
  shape: 'circle' | 'triangle' | 'square' | 'diamond' | 'hex';
  color: string;
  principle: string;
};

// <----INSERT YOUR NAV LINKS----->
const GEO_ITEMS: GeoItem[] = [
  { id: 'point', label: 'Point', shape: 'circle', color: '#2563eb', principle: 'Zero-dimensional anchor of balance' },
  { id: 'line', label: 'Line', shape: 'triangle', color: '#ef4444', principle: 'Directional tension across space' },
  { id: 'plane', label: 'Plane', shape: 'square', color: '#f59e0b', principle: 'Bounded surface & rhythm' },
  { id: 'volume', label: 'Volume', shape: 'diamond', color: '#10b981', principle: 'Mass projected into depth' },
  { id: 'field', label: 'Field', shape: 'hex', color: '#7c3aed', principle: 'Magnetic harmonic attraction' },
];

// ── Canvas 2D Bauhaus Playful Geometric Playground ──────────────────────
// <----INSERT YOUR NAV LINKS----->
function GeometricField({
  activeColor,
  reduced,
}: {
  activeColor: string;
  reduced: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef<{ x: number; y: number; active: boolean }>({ x: 0, y: 0, active: false });
  const burstRef = useRef<number>(0);
  const activeColorRef = useRef<string>(activeColor);

  useEffect(() => {
    activeColorRef.current = activeColor;
  }, [activeColor]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    let raf = 0;
    let width = 640;
    let height = 320;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      width = Math.max(1, r.width || 640);
      height = Math.max(1, r.height || 320);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    type Shape = {
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
      color: string;
      sides: number;
      phase: number;
    };
    type Spark = {
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
      life: number;
      color: string;
    };

    const colors = ['#2563eb', '#ef4444', '#f59e0b', '#10b981', '#7c3aed', '#141414'];
    const shapes: Shape[] = Array.from({ length: 20 }, (_, i) => ({
      x: ((i + 0.5) / 20) * width,
      y: height * (0.2 + ((i * 37) % 60) / 100),
      vx: (i % 2 === 0 ? 1 : -1) * (0.7 + (i % 4) * 0.35),
      vy: (i % 3 === 0 ? -1 : 1) * (0.6 + (i % 3) * 0.3),
      r: 14 + (i % 4) * 7,
      color: colors[i % colors.length],
      sides: i % 5 === 0 ? 16 : 3 + (i % 4),
      phase: i * 0.7,
    }));
    const sparks: Spark[] = [];

    const onMove = (e: MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      mouseRef.current = { x: e.clientX - r.left, y: e.clientY - r.top, active: true };
    };
    const onLeave = () => {
      mouseRef.current.active = false;
    };
    const onDown = (e: MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      mouseRef.current = { x: e.clientX - r.left, y: e.clientY - r.top, active: true };
      burstRef.current = 12;
    };

    canvas.addEventListener('mousemove', onMove);
    canvas.addEventListener('mouseleave', onLeave);
    canvas.addEventListener('mousedown', onDown);

    const start = performance.now();
    const draw = (now: number) => {
      if (disposed) return;
      const t = reduced ? 0.5 : (now - start) * 0.001;

      ctx.globalAlpha = 1;
      ctx.fillStyle = reduced ? '#f4efe4' : 'rgba(244, 239, 228, 0.35)';
      ctx.fillRect(0, 0, width, height);

      // Subtle Bauhaus drafting dot matrix
      ctx.fillStyle = 'rgba(20, 20, 20, 0.12)';
      for (let gx = 24; gx < width; gx += 40) {
        for (let gy = 24; gy < height; gy += 40) {
          ctx.fillRect(gx, gy, 1.5, 1.5);
        }
      }

      for (const s of shapes) {
        if (!reduced) {
          s.x += s.vx;
          s.y += s.vy;
          if (mouseRef.current.active) {
            const dx = mouseRef.current.x - s.x;
            const dy = mouseRef.current.y - s.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 180 && dist > 1) {
              s.x += dx * 0.025;
              s.y += dy * 0.025;
            }
          }
          if (s.x < s.r || s.x > width - s.r) s.vx *= -1;
          if (s.y < s.r || s.y > height - s.r) s.vy *= -1;
          s.x = Math.min(width - s.r, Math.max(s.r, s.x));
          s.y = Math.min(height - s.r, Math.max(s.r, s.y));
        }

        const pulse = reduced ? 1 : 0.88 + Math.sin(t * 2.5 + s.phase) * 0.12;
        const rr = s.r * pulse;

        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(reduced ? s.phase : t * 0.4 + s.phase);
        ctx.fillStyle = s.color;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        for (let k = 0; k <= s.sides; k++) {
          const ang = (k / s.sides) * Math.PI * 2 - Math.PI / 2;
          const px = Math.cos(ang) * rr;
          const py = Math.sin(ang) * rr;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#141414';
        ctx.globalAlpha = 0.25;
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.restore();
      }

      if (burstRef.current > 0 && !reduced) {
        for (let i = 0; i < burstRef.current; i++) {
          if (sparks.length > 60) sparks.shift();
          const ang = (i / burstRef.current) * Math.PI * 2;
          const spd = 2.5 + Math.random() * 3.5;
          sparks.push({
            x: mouseRef.current.x,
            y: mouseRef.current.y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            r: 5 + Math.random() * 5,
            life: 1,
            color: i % 2 === 0 ? activeColorRef.current : '#141414',
          });
        }
        burstRef.current = 0;
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.vx *= 0.94;
        sp.vy *= 0.94;
        sp.life -= 0.03;
        if (sp.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = sp.life;
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r * sp.life, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reduced) {
        raf = requestAnimationFrame(draw);
      }
    };

    draw(start);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('mousemove', onMove);
      canvas.removeEventListener('mouseleave', onLeave);
      canvas.removeEventListener('mousedown', onDown);
    };
  }, [reduced]);

  return (
    <canvas
      ref={ref}
      className="w-full h-full block bg-[#f4efe4] cursor-crosshair"
    />
  );
}

function useReducedMotion(): boolean {
  const [v, set] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const h = () => set(mq.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);
  return v;
}

// <----INSERT YOUR NAV LINKS----->
function ShapeGlyph({ shape, color }: { shape: GeoItem['shape']; color: string }) {
  return (
    <svg viewBox="0 0 32 32" className="w-7 h-7" aria-hidden="true">
      {shape === 'circle' && <circle cx="16" cy="16" r="10" fill={color} />}
      {shape === 'triangle' && <polygon points="16,5 28,26 4,26" fill={color} />}
      {shape === 'square' && <rect x="6" y="6" width="20" height="20" fill={color} />}
      {shape === 'diamond' && <polygon points="16,4 28,16 16,28 4,16" fill={color} />}
      {shape === 'hex' && <polygon points="16,4 27,10 27,22 16,28 5,22 5,10" fill={color} />}
    </svg>
  );
}

export default function PlayfulGeometricNav() {
  const [active, setActive] = useState<string>('point');
  const [state, setState] = useState<'idle' | 'loading' | 'empty' | 'error'>('idle');
  const [focusIdx, setFocusIdx] = useState<number>(0);
  const reduced = useReducedMotion();

  const currentGeo = GEO_ITEMS.find((g) => g.id === active) ?? GEO_ITEMS[0];

  const handleKey = useCallback(
    (e: KeyboardEvent<HTMLElement>) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        const next = (focusIdx + 1) % GEO_ITEMS.length;
        setFocusIdx(next);
        setActive(GEO_ITEMS[next].id);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const prev = (focusIdx - 1 + GEO_ITEMS.length) % GEO_ITEMS.length;
        setFocusIdx(prev);
        setActive(GEO_ITEMS[prev].id);
      } else if (e.key === 'Enter' || e.key === ' ') {
        if ((e.target as HTMLElement)?.tagName !== 'BUTTON') {
          e.preventDefault();
          setActive(GEO_ITEMS[focusIdx].id);
        }
      } else if (e.key === 'Escape') {
        setActive('point');
        setFocusIdx(0);
        setState('idle');
      }
    },
    [focusIdx]
  );

  const stateLabel = {
    idle: 'IDLE — forms at rest',
    loading: 'LOADING — assembling geometry',
    empty: 'EMPTY — clear stage',
    error: 'ERROR — symmetry broken',
  }[state];

  return (
    <nav
      aria-label="Playful geometric navigation"
      onKeyDown={handleKey}
      className="relative min-h-screen w-full bg-[#fbf8f1] text-[#141414] px-6 sm:px-10 py-8"
    >
      <a
        href="#geo-detail"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#2563eb] focus:text-white focus:rounded"
      >
        Skip to geometry detail
      </a>

      <div className="max-w-6xl mx-auto space-y-6">
        {/* Interactive Geometric Playground Canvas */}
        <div className="relative w-full h-[290px] sm:h-[340px] rounded-2xl border-2 border-[#141414] overflow-hidden shadow-[6px_6px_0_#141414]">
          <GeometricField activeColor={currentGeo.color} reduced={reduced} />
          <div className="absolute top-4 left-5 right-5 pointer-events-none flex items-center justify-between font-mono text-[10px] tracking-[0.24em] uppercase">
            <span className="px-3 py-1 bg-[#fbf8f1]/90 border border-[#141414]/20 rounded-full font-semibold">
              BAUHAUS PLAYGROUND · CLICK TO BURST
            </span>
            <span
              className="px-3 py-1 rounded-full text-white font-bold"
              style={{ backgroundColor: currentGeo.color }}
            >
              {currentGeo.label.toUpperCase()}
            </span>
          </div>
        </div>

        {/* Balanced 5-Card Geometric Selector Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3" role="menu">
          {GEO_ITEMS.map((g, i) => {
            const isActive = g.id === active;
            return (
              <button
                key={g.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  setActive(g.id);
                  setFocusIdx(i);
                }}
                onMouseEnter={() => {
                  setActive(g.id);
                  setFocusIdx(i);
                }}
                onFocus={() => setFocusIdx(i)}
                aria-pressed={isActive}
                style={{
                  boxShadow: isActive ? `4px 4px 0 ${g.color}` : 'none',
                  borderColor: isActive ? '#141414' : 'rgba(20,20,20,0.16)',
                }}
                className={`group cursor-pointer flex items-center gap-3.5 px-4 py-4 rounded-xl border-2 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] ${
                  isActive ? 'bg-white -translate-y-0.5' : 'bg-[#f4efe4]/80 hover:bg-white'
                }`}
              >
                <span className="w-10 h-10 rounded-lg border border-[#141414]/15 bg-[#fbf8f1] flex items-center justify-center shrink-0 group-hover:rotate-6 transition-transform">
                  <ShapeGlyph shape={g.shape} color={g.color} />
                </span>
                <div className="min-w-0">
                  <div className="font-bold tracking-tight text-base text-[#141414] truncate">
                    {g.label}
                  </div>
                  <div className="text-[10px] text-[#5c5952] font-mono tracking-wider uppercase">
                    {g.shape}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Principle Detail + State Bar */}
        <main
          id="geo-detail"
          className="rounded-2xl border-2 border-[#141414] bg-white p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
        >
          <div>
            <p className="font-mono text-[10px] tracking-[0.26em] uppercase mb-1" style={{ color: currentGeo.color }}>
              ACTIVE FORM · {currentGeo.shape.toUpperCase()}
            </p>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-[#141414]">
              {currentGeo.label}
            </h2>
            <p className="text-sm sm:text-base text-[#4b4842] mt-1.5">
              {currentGeo.principle}. Move pointer to magnetize forms or click canvas for bursts.
            </p>
          </div>

          <div className="flex flex-col items-start lg:items-end gap-2.5 shrink-0">
            <div className="flex flex-wrap gap-2 text-[10px] font-mono tracking-wider">
              {(['idle', 'loading', 'empty', 'error'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setState(s)}
                  aria-pressed={state === s}
                  className={`px-3 py-1.5 rounded border-2 font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] ${
                    state === s
                      ? 'bg-[#141414] border-[#141414] text-[#fbf8f1]'
                      : 'border-[#141414]/20 text-[#5c5952] hover:border-[#141414] hover:text-[#141414]'
                  }`}
                >
                  {s.toUpperCase()}
                </button>
              ))}
            </div>
            <span className="text-[10px] font-mono text-[#5c5952] uppercase tracking-wider">
              {stateLabel} · ↑↓ Navigate · Esc Reset
            </span>
          </div>
        </main>
      </div>
    </nav>
  );
}
