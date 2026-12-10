import React, { useCallback, useEffect, useRef, useState } from 'react';

/**
 * COMP-072 — Experimental Navigation (CTA)
 * "Magnetic Orbit CTA" — GOD-LEVEL
 *
 * - Magnetic cursor physics: button pulls toward pointer with spring easing
 * - Rotating orbital ring of satellite particles around the CTA
 * - Live Canvas 2D orbital field with pointer attraction & burst wave
 * - Interactive waypoint selector + loading / empty / error states
 * - Keyboard accessible, prefers-reduced-motion safe
 * - Zero props required — standalone mountable
 */

interface ExperimentalNavigationCTAProps {
  className?: string;
  label?: string;
  onClick?: () => void;
  state?: 'idle' | 'loading' | 'empty' | 'error';
}

const DEFAULT_LABEL = 'LAUNCH EXPERIENCE';

// <----INSERT YOUR NAV LINKS----->
const WAYPOINTS = [
  { id: '01', name: 'ORBITAL CORE', coords: '51.50°N · 0.12°W' },
  { id: '02', name: 'VECTOR FIELD', coords: '35.67°N · 139.65°E' },
  { id: '03', name: 'APOGEE LAB', coords: '40.71°N · 74.00°W' },
];

// <----INSERT YOUR BUTTON / CTA DESIGN----->
export default function ExperimentalNavigationCTA({
  className = '',
  label: labelProp,
  onClick,
  state: stateProp = 'idle',
}: ExperimentalNavigationCTAProps) {
  const label = labelProp ?? DEFAULT_LABEL;
  const stageRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  const [state, setState] = useState<'idle' | 'loading' | 'empty' | 'error'>(stateProp);
  const [activeWp, setActiveWp] = useState(0);
  const [launchCount, setLaunchCount] = useState(0);

  const pointerRef = useRef({ x: 0, y: 0, stageX: 0.5, stageY: 0.5, active: false });
  const posRef = useRef({ x: 0, y: 0, scale: 1 });
  const burstRef = useRef(0);
  const timeoutRef = useRef<number | null>(null);

  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    setState(stateProp);
  }, [stateProp]);

  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
    };
  }, []);

  // Track pointer relative to button & stage without triggering React re-renders
  useEffect(() => {
    const handleMove = (e: MouseEvent) => {
      const rect = btnRef.current?.getBoundingClientRect();
      if (rect) {
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        pointerRef.current.x = Math.max(-180, Math.min(180, e.clientX - cx));
        pointerRef.current.y = Math.max(-120, Math.min(120, e.clientY - cy));
      }
      const sRect = stageRef.current?.getBoundingClientRect();
      if (sRect && sRect.width > 0 && sRect.height > 0) {
        pointerRef.current.stageX = (e.clientX - sRect.left) / sRect.width;
        pointerRef.current.stageY = (e.clientY - sRect.top) / sRect.height;
        pointerRef.current.active = true;
      }
    };
    window.addEventListener('mousemove', handleMove);
    return () => window.removeEventListener('mousemove', handleMove);
  }, []);

  // Spring magnetic physics on DOM refs (single RAF loop, zero render storm)
  useEffect(() => {
    if (reducedMotion || state !== 'idle') return;
    let disposed = false;
    let frame = 0;

    const spring = () => {
      if (disposed) return;
      const dx = pointerRef.current.x - posRef.current.x;
      const dy = pointerRef.current.y - posRef.current.y;
      posRef.current.x += dx * 0.12;
      posRef.current.y += dy * 0.12;
      const dist = Math.hypot(pointerRef.current.x, pointerRef.current.y);
      const targetScale = pointerRef.current.active ? 1 + Math.max(0, 0.08 * Math.exp(-dist / 140)) : 1;
      posRef.current.scale += (targetScale - posRef.current.scale) * 0.15;

      if (btnRef.current) {
        btnRef.current.style.transform = `translate3d(${posRef.current.x * 0.16}px, ${posRef.current.y * 0.16}px, 0) scale(${posRef.current.scale})`;
      }
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${posRef.current.x * 0.08}px, ${posRef.current.y * 0.08}px, 0)`;
      }
      frame = requestAnimationFrame(spring);
    };
    frame = requestAnimationFrame(spring);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
    };
  }, [reducedMotion, state]);

  // Ambient orbital Canvas 2D star & vector ring field
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    let raf = 0;
    const particles = Array.from({ length: 64 }, (_, i) => ({
      angle: (i / 64) * Math.PI * 2,
      radius: 130 + (i % 5) * 44,
      speed: (0.0018 + (i % 7) * 0.00045) * (i % 2 === 0 ? 1 : -0.7),
      size: 1 + (i % 3) * 0.7,
      alpha: 0.25 + (i % 4) * 0.15,
    }));

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    };
    resize();
    window.addEventListener('resize', resize);

    let t = 0;
    const draw = () => {
      if (disposed) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const cx = w * 0.5 + (pointerRef.current.stageX - 0.5) * 28;
      const cy = h * 0.5 + (pointerRef.current.stageY - 0.5) * 28;

      if (burstRef.current > 0.01) {
        burstRef.current *= 0.94;
        const r = (1 - burstRef.current) * 280 + 80;
        ctx.strokeStyle = `rgba(255, 115, 76, ${burstRef.current * 0.75})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Concentric dashed guide arcs
      ctx.strokeStyle = 'rgba(244, 238, 228, 0.07)';
      ctx.lineWidth = 1;
      for (let ring = 1; ring <= 3; ring++) {
        ctx.beginPath();
        ctx.arc(cx, cy, 110 + ring * 55, 0, Math.PI * 2);
        ctx.stroke();
      }

      for (const p of particles) {
        if (!reducedMotion) p.angle += p.speed;
        const px = cx + Math.cos(p.angle + t * 0.02) * p.radius;
        const py = cy + Math.sin(p.angle + t * 0.02) * p.radius;
        ctx.fillStyle = p.size > 1.8 ? `rgba(255, 122, 89, ${p.alpha})` : `rgba(245, 239, 230, ${p.alpha * 0.7})`;
        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reducedMotion) {
        t += 0.016;
        raf = requestAnimationFrame(draw);
      }
    };
    draw();
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [reducedMotion]);

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      if (state !== 'idle') return;
      burstRef.current = 1;
      setLaunchCount((c) => c + 1);
      setActiveWp((w) => (w + 1) % WAYPOINTS.length);
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
      timeoutRef.current = window.setTimeout(() => {
        onClick?.();
      }, reducedMotion ? 80 : 280);
    },
    [state, onClick, reducedMotion]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleClick(e as unknown as React.MouseEvent);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setActiveWp((w) => (w + 1) % WAYPOINTS.length);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setActiveWp((w) => (w - 1 + WAYPOINTS.length) % WAYPOINTS.length);
      }
    },
    [handleClick]
  );

  const wp = WAYPOINTS[activeWp];

  return (
    <section
      ref={stageRef}
      className={`relative w-full min-h-[680px] flex flex-col justify-between overflow-hidden bg-[#07080d] text-[#f5efe6] p-8 md:p-12 ${className}`}
      role="region"
      aria-label="Magnetic orbit call-to-action"
      onKeyDown={handleKeyDown}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full z-0 pointer-events-none"
        aria-hidden="true"
      />

      {/* Top HUD */}
      <div className="relative z-10 flex items-center justify-between text-[11px] font-mono tracking-[0.25em] uppercase text-[#f5efe6]/60">
        <div className="flex items-center gap-2.5">
          <span className="w-2 h-2 rounded-full bg-[#ff7a59]" />
          <span>MAGNETIC ORBIT · {wp.id}</span>
        </div>
        <span>{wp.coords}</span>
      </div>

      {/* Center Stage CTA + Circular Orbit */}
      <div className="relative z-10 flex-1 flex items-center justify-center my-8">
        {state === 'loading' ? (
          <button
            type="button"
            disabled
            ref={btnRef}
            className="inline-flex items-center justify-center gap-3 px-10 py-5 border border-[#f5efe6]/20 bg-[#11131d] text-[#f5efe6]/60 font-bold tracking-[0.25em] uppercase text-xs"
            aria-label="Launch experience — loading"
          >
            <span className="w-4 h-4 rounded-full border-2 border-[#ff7a59] border-t-transparent animate-[spin_1s_linear_infinite]" />
            <span>Booting…</span>
          </button>
        ) : state === 'empty' ? (
          <button
            type="button"
            disabled
            ref={btnRef}
            className="inline-flex items-center justify-center gap-3 px-10 py-5 border border-[#f5efe6]/15 bg-[#0d0f18] text-[#f5efe6]/45 font-bold tracking-[0.25em] uppercase text-xs"
            aria-label="Launch experience — no signal"
          >
            <span>∅</span>
            <span>No signal</span>
          </button>
        ) : state === 'error' ? (
          <button
            type="button"
            onClick={() => setState('idle')}
            ref={btnRef}
            className="inline-flex items-center justify-center gap-3 px-10 py-5 border border-[#ff4d6d] bg-[#160b12] text-[#ff4d6d] font-bold tracking-[0.25em] uppercase text-xs shadow-[0_0_28px_rgba(255,77,109,0.28)]"
            aria-label="Launch experience — fault, retry"
          >
            <span>System fault — retry</span>
          </button>
        ) : (
          <div className="relative flex items-center justify-center w-[320px] h-[320px]">
            {/* True circular orbital ring centered on CTA */}
            <div
              ref={ringRef}
              className="absolute inset-0 rounded-full border border-[#ff7a59]/25 pointer-events-none"
            >
              <div
                className="absolute inset-0 rounded-full border border-transparent border-t-[#ff7a59] border-r-[#ff7a59]/40"
                style={{ animation: reducedMotion ? 'none' : 'spin 6s linear infinite' }}
              />
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="absolute w-2.5 h-2.5 rounded-full bg-[#ff7a59] shadow-[0_0_12px_rgba(255,122,89,0.85)]"
                  style={{
                    left: '50%',
                    top: '50%',
                    transform: `translate(-50%, -50%) rotate(${i * 60}deg) translateX(160px)`,
                  }}
                  aria-hidden="true"
                />
              ))}
            </div>

            <button
              type="button"
              onClick={handleClick}
              ref={btnRef}
              className="relative z-10 inline-flex items-center justify-center gap-3 px-9 py-5 border border-[#ff7a59] bg-[#0b0d14]/90 text-[#f5efe6] font-bold tracking-[0.22em] uppercase text-xs shadow-[0_0_36px_rgba(255,122,89,0.25)] hover:bg-[#ff7a59] hover:text-[#07080d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff7a59] focus-visible:ring-offset-2 focus-visible:ring-offset-[#07080d] transition-colors duration-200"
              aria-label={label}
            >
              <span>{label}</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        )}
      </div>

      {/* Bottom Waypoint Selector & Telemetry */}
      <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-[#f5efe6]/10 pt-5">
        <div className="flex items-center gap-2">
          {WAYPOINTS.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveWp(idx)}
              className={`px-3 py-1.5 text-[10px] font-mono tracking-widest uppercase border transition-colors ${
                idx === activeWp
                  ? 'border-[#ff7a59] bg-[#ff7a59]/15 text-[#ff7a59]'
                  : 'border-[#f5efe6]/15 text-[#f5efe6]/55 hover:text-[#f5efe6]'
              }`}
            >
              {item.id} · {item.name}
            </button>
          ))}
        </div>
        <p className="text-[10px] font-mono tracking-[0.2em] uppercase text-[#f5efe6]/50">
          {launchCount > 0 ? `Sequence armed (${launchCount})` : 'Arrow keys switch waypoint · Enter launches'}
        </p>
      </div>

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </section>
  );
}
