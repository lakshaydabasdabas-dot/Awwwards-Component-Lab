/**
 * COMP-107 — Maximalist Buttons
 * Category: 07-buttons · Visual style: Maximalist visual systems (Bauhaus Cream #FFFDF7 / Cobalt #2563EB)
 *
 * Maximalist visual system buttons with kinetic 3D card tilt, unique SVG scanline
 * overlay, stage-wide burst particle explosions on press, high-contrast Bauhaus colors,
 * and live trigger telemetry. Zero required props. Full keyboard ARIA.
 */
import { useEffect, useId, useRef, useState } from 'react';
import { useReducedMotion } from '../../motion/useReducedMotion';

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
  rgb: string;
}

interface COMP107ButtonProps {
  label?: string;
  tone?: 'cobalt' | 'vermilion' | 'saffron';
  selected?: boolean;
  onBurst?: (rect: DOMRect, rgb: string) => void;
  onClick?: () => void;
  className?: string;
}

interface COMP107Props {
  className?: string;
}

const TONES: Record<
  'cobalt' | 'vermilion' | 'saffron',
  { main: string; dark: string; rgb: string; text: string }
> = {
  cobalt: { main: '#2563eb', dark: '#1d4ed8', rgb: '37,99,235', text: '#fffdf7' },
  vermilion: { main: '#ff3b00', dark: '#d93200', rgb: '255,59,0', text: '#fffdf7' },
  saffron: { main: '#f59e0b', dark: '#d97706', rgb: '245,158,11', text: '#241900' },
};

// <----INSERT YOUR BUTTON / CTA DESIGN----->
const MAXIMAL_ITEMS: Array<{ label: string; tone: 'cobalt' | 'vermilion' | 'saffron'; code: string }> = [
  { label: 'Deploy', tone: 'cobalt', code: 'ACT-01 // PUSH PROD' },
  { label: 'Override', tone: 'vermilion', code: 'ACT-02 // FORCE LOCK' },
  { label: 'Ignite', tone: 'saffron', code: 'ACT-03 // SPARK BUS' },
  { label: 'Transmit', tone: 'cobalt', code: 'ACT-04 // UPLINK' },
  { label: 'Fracture', tone: 'vermilion', code: 'ACT-05 // SHARD SPLIT' },
  { label: 'Ascend', tone: 'saffron', code: 'ACT-06 // ELEVATE' },
];

function MaximalistButton(props: COMP107ButtonProps) {
  // <----INSERT YOUR BUTTON / CTA DESIGN----->
  const { label = 'Maximal', tone = 'cobalt', selected = false, onBurst, onClick, className = '' } = props;
  const spec = TONES[tone] ?? TONES.cobalt;
  const uid = useId().replace(/:/g, '');
  const btnRef = useRef<HTMLButtonElement>(null);
  const targetRef = useRef({ x: 0, y: 0 });
  const pressedRef = useRef(false);
  const activeRef = useRef(false);

  const [pressed, setPressed] = useState(false);
  const reduced = useReducedMotion();

  // Stable 3D tilt spring driven by refs (never restarts on mouse move).
  useEffect(() => {
    const el = btnRef.current;
    if (!el || reduced) {
      if (el) el.style.transform = '';
      return;
    }
    let disposed = false;
    let tx = 0;
    let ty = 0;
    let rafId = 0;

    const spring = () => {
      if (disposed) return;
      tx += (targetRef.current.x - tx) * 0.2;
      ty += (targetRef.current.y - ty) * 0.2;
      const sc = pressedRef.current ? 0.95 : 1;
      if (Math.abs(tx) > 0.05 || Math.abs(ty) > 0.05 || activeRef.current || pressedRef.current) {
        el.style.transform = `perspective(600px) rotateX(${(-ty).toFixed(2)}deg) rotateY(${tx.toFixed(2)}deg) scale(${sc})`;
        rafId = requestAnimationFrame(spring);
      } else {
        el.style.transform = 'perspective(600px) rotateX(0deg) rotateY(0deg) scale(1)';
        rafId = 0;
      }
    };

    const wake = () => {
      if (!rafId && !disposed) rafId = requestAnimationFrame(spring);
    };

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      targetRef.current = {
        x: ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 22,
        y: ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 16,
      };
      activeRef.current = true;
      wake();
    };
    const onLeave = () => {
      activeRef.current = false;
      pressedRef.current = false;
      setPressed(false);
      targetRef.current = { x: 0, y: 0 };
      wake();
    };

    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
    };
  }, [reduced]);

  const fireBurst = () => {
    if (btnRef.current) {
      onBurst?.(btnRef.current.getBoundingClientRect(), spec.rgb);
    }
    onClick?.();
  };

  return (
    <button
      ref={btnRef}
      type="button"
      className={[
        'relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-2xl border-2',
        'px-8 py-4 text-base font-black tracking-wider uppercase transition-shadow duration-150',
        'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/40',
        className,
      ]
        .join(' ')
        .trim()}
      style={{
        backgroundColor: pressed ? spec.dark : spec.main,
        color: spec.text,
        borderColor: selected ? '#111827' : spec.dark,
        boxShadow: selected
          ? `6px 6px 0px #111827, 0 14px 30px rgba(${spec.rgb}, 0.35)`
          : `0 10px 26px rgba(${spec.rgb}, 0.25)`,
      }}
      aria-pressed={selected || pressed}
      onPointerDown={() => {
        pressedRef.current = true;
        setPressed(true);
      }}
      onPointerUp={() => {
        pressedRef.current = false;
        setPressed(false);
      }}
      onClick={fireBurst}
    >
      <span className="relative z-10 flex items-center gap-2.5 pointer-events-none">
        {label}
        <span
          className="w-3 h-3 rounded-full"
          style={{ backgroundColor: spec.text }}
          aria-hidden="true"
        />
      </span>
      <svg
        className="pointer-events-none absolute inset-0 w-full h-full"
        style={{ opacity: reduced ? 0 : 0.24 }}
        aria-hidden="true"
      >
        <defs>
          <pattern id={`scan-${uid}`} x="0" y="0" width="4" height="4" patternUnits="userSpaceOnUse">
            <rect width="4" height="1.5" fill="white" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#scan-${uid})`} />
      </svg>
    </button>
  );
}

export function COMP_107_MaximalistButtons(props: COMP107Props = {}) {
  // <----INSERT YOUR BUTTON / CTA DESIGN----->
  const { className = '' } = props;
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<BurstParticle[]>([]);
  const [selectedItem, setSelectedItem] = useState(MAXIMAL_ITEMS[0]);
  const [burstCount, setBurstCount] = useState(0);
  const reduced = useReducedMotion();

  // Stage-wide Canvas 2D burst particle renderer (unoccluded z-0 backdrop).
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

    const draw = () => {
      if (disposed) return;
      ctx.clearRect(0, 0, width, height);

      // Subtle Bauhaus geometric construction grid
      ctx.strokeStyle = 'rgba(61, 43, 0, 0.06)';
      ctx.lineWidth = 1;
      for (let x = 48; x < width; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(width * 0.84, height * 0.25, 110, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(37, 99, 235, 0.12)';
      ctx.lineWidth = 2;
      ctx.stroke();

      const list = particlesRef.current;
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.24;
        p.life -= 0.022;
        if (p.life <= 0) {
          list.splice(i, 1);
          continue;
        }
        ctx.fillStyle = `rgba(${p.rgb}, ${p.life.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reduced) {
        rafId = requestAnimationFrame(draw);
      }
    };
    rafId = requestAnimationFrame(draw);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, [reduced]);

  const spawnBurst = (btnRect: DOMRect, rgb: string) => {
    setBurstCount((c) => c + 1);
    if (reduced || !sectionRef.current) return;
    const secRect = sectionRef.current.getBoundingClientRect();
    const cx = btnRect.left - secRect.left + btnRect.width / 2;
    const cy = btnRect.top - secRect.top + btnRect.height / 2;
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2 + Math.random() * 0.25;
      const spd = 3 + Math.random() * 7;
      particlesRef.current.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 2,
        life: 1,
        size: 3 + Math.random() * 4,
        rgb,
      });
    }
  };

  return (
    <section
      ref={sectionRef}
      className={[
        'relative w-full min-h-[680px] rounded-[2.5rem] overflow-hidden border-2 border-[#e5d9b6] bg-[#fffdf7] text-[#2c2006] px-8 py-10 md:px-14 md:py-14 flex flex-col justify-between',
        className,
      ]
        .join(' ')
        .trim()}
      data-preview-ready="true"
      data-component="COMP-107"
      role="region"
      aria-label="Maximalist visual system button collection"
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 block" />

      <header className="relative z-10 pointer-events-none flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#2c2006]/15 pb-5">
        <div>
          <p className="text-xs font-mono font-black tracking-[0.22em] text-[#b45309] uppercase">
            Maximalist interface system · Bauhaus Cream
          </p>
          <h2 className="mt-1.5 text-2xl md:text-3xl font-black tracking-tight uppercase">
            Kinetic Impact Triggers
          </h2>
        </div>
        <div className="rounded-lg border-2 border-[#2c2006] bg-white px-3.5 py-1.5 font-mono text-xs font-bold">
          BURSTS: {String(burstCount).padStart(2, '0')}
        </div>
      </header>

      <div className="relative z-10 pointer-events-none my-auto py-10">
        <div className="pointer-events-auto grid grid-cols-1 gap-6 sm:grid-cols-3 lg:gap-8 max-w-4xl mx-auto">
          {MAXIMAL_ITEMS.map((item) => (
            <MaximalistButton
              key={item.label}
              label={item.label}
              tone={item.tone}
              selected={selectedItem.label === item.label}
              onBurst={spawnBurst}
              onClick={() => setSelectedItem(item)}
              className="w-full"
            />
          ))}
        </div>
      </div>

      <footer className="relative z-10 pointer-events-none border-t-2 border-[#2c2006]/15 pt-5 flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-[#5c4618]">
        <span className="font-bold text-[#2c2006]">DISPATCH: {selectedItem.code}</span>
        <span>Kinetic 3D tilt · burst particles · scanlines · reduced-motion aware</span>
      </footer>
    </section>
  );
}

export default COMP_107_MaximalistButtons;
