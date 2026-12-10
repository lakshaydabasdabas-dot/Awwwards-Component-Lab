"use client";

/**
 * @file src/components/02-navigation/COMP-232-RetroFuturismNavigation-God.tsx
 * @module sub_2_w5 — Kinetic Menu Architect
 * @description COMP-232: Retro-Futurism Navigation — Awwwards SOTY-caliber CRT
 * terminal navigation with Canvas 2D perspective vector grid + oscilloscope trace,
 * phosphor scanline overlay, glitch typography kinetics, CMD prompt aesthetic,
 * and command execution readout. Zero-prop standalone mount.
 */

import {
  useEffect,
  useRef,
  useState,
  useTransition,
} from 'react';
import { prefersReducedMotion } from '../../motion/reduced-motion.ts';

type NavItem = {
  id: string;
  label: string;
  href?: string;
  desc?: string;
  cmd?: string;
};

type COMP232Props = {
  items?: NavItem[];
  onItemSelect?: (item: NavItem) => void;
  isOpen?: boolean;
  onClose?: () => void;
};

// <----INSERT YOUR NAV LINKS----->
const DEFAULT_ITEMS: NavItem[] = [
  { id: 'boot', label: 'BOOT SEQUENCE', desc: 'Initialize primary vector bus', cmd: '> boot --init --bus=0' },
  { id: 'kernel', label: 'KERNEL', desc: 'Inspect ring-0 memory registers', cmd: '> kernel --dump-regs' },
  { id: 'shell', label: 'SHELL', desc: 'Interactive phosphor prompt', cmd: '> shell --tty=crt0' },
  { id: 'root', label: 'ROOT ACCESS', desc: 'Elevated telemetry privileges', cmd: '> sudo --grant-auth' },
  { id: 'shutdown', label: 'SHUTDOWN', desc: 'Park heads & power down display', cmd: '> halt --sync' },
];

// <----INSERT YOUR NAV LINKS----->
export default function COMP232RetroFuturismNavigation({
  items = DEFAULT_ITEMS,
  onItemSelect,
  isOpen: propIsOpen,
  onClose,
}: COMP232Props = {}) {
  const [isOpen, setIsOpen] = useState<boolean>(propIsOpen ?? true);
  const [hoveredIndex, setHoveredIndex] = useState<number>(0);
  const [execLog, setExecLog] = useState<string[]>([
    'BIOS REV 2.4 OK · 640K VECTOR RAM',
    'CRT PHOSPHOR LOCKED AT 60.0HZ',
    'AWAITING OPERATOR COMMAND_',
  ]);
  const [isReduced, setIsReduced] = useState<boolean>(() => prefersReducedMotion());

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeIdxRef = useRef<number>(0);
  const pointerTargetRef = useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = useRef({ x: 0.5, y: 0.5 });
  const [, startTransition] = useTransition();

  useEffect(() => {
    activeIdxRef.current = hoveredIndex;
  }, [hoveredIndex]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setIsReduced(mq.matches);
    const handler = () => setIsReduced(mq.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    if (propIsOpen === undefined) return;
    startTransition(() => setIsOpen(propIsOpen));
  }, [propIsOpen]);

  // ── Canvas 2D CRT Horizon Grid & Oscilloscope Vector Trace ───────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    const host = containerRef.current;
    if (!canvas || !host) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    let rafId = 0;
    let width = Math.max(1, host.clientWidth || 800);
    let height = Math.max(1, host.clientHeight || 600);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, host.clientWidth || 800);
      height = Math.max(1, host.clientHeight || 600);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const drawFrame = (now: number) => {
      if (disposed) return;
      const t = now * 0.001;

      const pt = pointerTargetRef.current;
      const sp = smoothPointerRef.current;
      const tx = pt.active ? pt.x : 0.5;
      const ty = pt.active ? pt.y : 0.5;
      sp.x += (tx - sp.x) * 0.08;
      sp.y += (ty - sp.y) * 0.08;
      const dx = isReduced ? 0 : sp.x - 0.5;
      const dy = isReduced ? 0 : sp.y - 0.5;

      ctx.fillStyle = '#060a07';
      ctx.fillRect(0, 0, width, height);

      if (pt.active && !isReduced) {
        const gx = sp.x * width;
        const gy = sp.y * height;
        const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, 180);
        glow.addColorStop(0, 'rgba(57, 255, 106, 0.10)');
        glow.addColorStop(1, 'rgba(57, 255, 106, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(gx, gy, 180, 0, Math.PI * 2);
        ctx.fill();
      }

      // Perspective synth-retro horizon grid at lower third
      const vanishX = width * 0.5 + dx * width * 0.16;
      const horizonY = height * (0.62 + dy * 0.06);
      ctx.strokeStyle = 'rgba(57, 255, 106, 0.14)';
      ctx.lineWidth = 1;

      const cols = 14;
      for (let i = -cols; i <= cols; i++) {
        ctx.beginPath();
        ctx.moveTo(vanishX + i * 24, horizonY);
        ctx.lineTo(width * 0.5 + i * 145 - dx * 40, height);
        ctx.stroke();
      }

      const rows = 9;
      const scrollOffset = isReduced ? 0 : (t * 0.6) % 1;
      for (let r = 0; r < rows; r++) {
        const p = (r + scrollOffset) / rows;
        const y = horizonY + Math.pow(p, 2.1) * (height - horizonY);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Live phosphor waveform trace behind header/center
      const freq = 0.015 + activeIdxRef.current * 0.006;
      ctx.strokeStyle = 'rgba(255, 176, 0, 0.22)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let x = 0; x <= width; x += 10) {
        const bump =
          pt.active && !isReduced
            ? Math.exp(-Math.pow((x / width - sp.x) * 5, 2)) * 16 * (1 + Math.abs(dy) * 1.5)
            : 0;
        const y =
          horizonY -
          42 +
          Math.sin(x * freq + (isReduced ? 0 : t * 2.4)) * 18 +
          Math.cos(x * 0.035 - (isReduced ? 0 : t * 1.3)) * 7 +
          Math.sin(x * 0.05 - (isReduced ? 0 : t * 3.2)) * bump;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      if (!isReduced) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    drawFrame(performance.now());

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [isReduced]);

  const executeItem = (item: NavItem, idx: number) => {
    setHoveredIndex(idx);
    onItemSelect?.(item);
    setExecLog((prev) => [
      ...prev.slice(-4),
      `EXEC ${item.cmd ?? item.label}`,
      `STATUS: ${item.label} -> [OK 0x0${idx + 1}]`,
    ]);
  };

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen((o) => {
          const next = !o;
          if (!next) onClose?.();
          return next;
        });
        return;
      }
      if (!isOpen) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHoveredIndex((i) => (i + 1) % items.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHoveredIndex((i) => (i - 1 + items.length) % items.length);
      } else if (e.key === 'Enter') {
        const item = items[hoveredIndex];
        if (item) executeItem(item, hoveredIndex);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, items, hoveredIndex]);

  const activeItem = items[hoveredIndex] ?? items[0];

  const updatePointer = (el: HTMLElement, clientX: number, clientY: number) => {
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current.x = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    pointerTargetRef.current.y = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
    pointerTargetRef.current.active = true;
  };
  const resetPointer = () => {
    pointerTargetRef.current.active = false;
  };

  return (
    <section
      ref={containerRef}
      onPointerMove={(e) => updatePointer(e.currentTarget, e.clientX, e.clientY)}
      onMouseMove={(e) => updatePointer(e.currentTarget, e.clientX, e.clientY)}
      onPointerLeave={resetPointer}
      onMouseLeave={resetPointer}
      className="relative min-h-screen w-full overflow-hidden bg-[#060a07] text-[#39ff6a] font-mono flex flex-col justify-between"
      aria-label="Retro-futurism terminal navigation"
    >
      {/* Canvas 2D CRT vector horizon */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full z-0 pointer-events-none"
        aria-hidden="true"
      />

      {/* CRT scanline & RGB subpixel grille */}
      <div
        className="absolute inset-0 z-0 pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(rgba(0,0,0,0.28) 50%, transparent 50%), linear-gradient(90deg, rgba(255,0,0,0.03), rgba(0,255,0,0.02), rgba(0,128,255,0.03))',
          backgroundSize: '100% 4px, 3px 100%',
        }}
        aria-hidden="true"
      />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between px-6 sm:px-10 py-5 border-b border-[#39ff6a]/25 bg-[#060a07]/55 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="w-2.5 h-2.5 rounded-full bg-[#ff3b6b]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#ffb000]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#39ff6a]" />
          </div>
          <h1 className="ml-2 text-xs sm:text-sm font-bold tracking-[0.22em] text-[#39ff6a] uppercase">
            TERMINAL<span className="text-[#ffb000]">OS</span> // v2.4
          </h1>
        </div>

        <button
          type="button"
          onClick={() => {
            const next = !isOpen;
            setIsOpen(next);
            if (!next) onClose?.();
          }}
          aria-expanded={isOpen}
          className="px-4 py-1.5 border border-[#39ff6a] text-[#39ff6a] hover:bg-[#39ff6a] hover:text-[#060a07] transition-colors text-xs font-bold uppercase tracking-[0.18em] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb000]"
        >
          {isOpen ? '[EXIT_TTY]' : '[BOOT_TTY]'}
        </button>
      </header>

      {isOpen ? (
        <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-6 sm:px-10 py-8 lg:py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left: Command Directory */}
          <div className="lg:col-span-7">
            <div className="mb-6 flex items-baseline justify-between">
              <h2
                className="text-4xl sm:text-5xl font-bold leading-none text-[#39ff6a] tracking-tighter select-none"
                style={{
                  textShadow: isReduced ? 'none' : '2px 0 rgba(255,59,107,0.7), -2px 0 rgba(0,229,255,0.65)',
                }}
              >
                CMD_NAV
              </h2>
              <span className="text-[11px] text-[#ffb000] tracking-[0.2em]">
                SECTOR 0{hoveredIndex + 1}/0{items.length}
              </span>
            </div>

            <div className="space-y-2.5" role="menu">
              {items.map((item, idx) => {
                const isActive = hoveredIndex === idx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitem"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => executeItem(item, idx)}
                    onMouseEnter={() => setHoveredIndex(idx)}
                    onFocus={() => setHoveredIndex(idx)}
                    className={`group relative w-full text-left px-5 py-4 border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb000] ${
                      isActive
                        ? 'bg-[#39ff6a]/15 border-[#39ff6a] text-[#eaffef]'
                        : 'bg-[#060a07]/60 border-[#39ff6a]/20 text-[#39ff6a]/80 hover:border-[#39ff6a]/60 hover:bg-[#39ff6a]/8'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <span className="text-[#ffb000] select-none shrink-0 font-bold">
                          {isActive ? 'C:\\>' : `${String(idx + 1).padStart(2, '0')}>`}
                        </span>
                        <div>
                          <span className="block text-base sm:text-lg font-bold tracking-tight">
                            {item.label}
                          </span>
                          {item.desc && (
                            <span className="block text-xs text-[#39ff6a]/65 mt-0.5">
                              {item.desc}
                            </span>
                          )}
                        </div>
                      </div>
                      {item.cmd && (
                        <span className="hidden sm:inline-block text-[11px] text-[#ffb000]/85 font-semibold shrink-0">
                          {item.cmd}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: CRT Telemetry & Command Log */}
          <aside className="lg:col-span-5 border border-[#39ff6a]/35 bg-[#060a07]/80 backdrop-blur-sm p-6">
            <div className="flex items-center justify-between border-b border-[#39ff6a]/20 pb-3 mb-4 text-[11px] tracking-[0.2em]">
              <span className="text-[#ffb000]">TELEMETRY // CRT-01</span>
              <span>BAUD 9600</span>
            </div>

            <div className="mb-5 p-4 border border-[#39ff6a]/20 bg-[#0b150d]">
              <p className="text-[10px] tracking-[0.22em] text-[#39ff6a]/60 uppercase mb-1">
                SELECTED MODULE
              </p>
              <p className="text-2xl font-bold text-[#39ff6a]">{activeItem?.label}</p>
              <p className="text-xs text-[#ffb000] mt-1">{activeItem?.cmd}</p>
            </div>

            <div className="space-y-1.5 text-xs min-h-[120px] border-t border-[#39ff6a]/20 pt-4">
              <p className="text-[10px] tracking-[0.22em] text-[#39ff6a]/55 mb-2">TTY OUTPUT LOG</p>
              {execLog.map((line, i) => (
                <p key={i} className="text-[#39ff6a]/90 truncate">
                  <span className="text-[#ffb000] mr-2">$</span>
                  {line}
                </p>
              ))}
            </div>
          </aside>
        </main>
      ) : (
        <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 text-center">
          <p className="text-xs tracking-[0.3em] text-[#ffb000] uppercase mb-3">
            DISPLAY PARKED // STANDBY
          </p>
          <h2 className="text-4xl sm:text-5xl font-bold text-[#39ff6a] mb-6">
            TERMINAL_OS READY
          </h2>
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="px-7 py-3.5 border-2 border-[#39ff6a] bg-[#39ff6a]/15 text-[#39ff6a] hover:bg-[#39ff6a] hover:text-[#060a07] font-bold text-xs uppercase tracking-[0.22em] transition-colors"
          >
            &gt; MOUNT TERMINAL MENU
          </button>
        </main>
      )}

      <footer className="relative z-10 px-6 sm:px-10 py-4 border-t border-[#39ff6a]/20 bg-[#060a07]/60 flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#39ff6a]/65 tracking-[0.2em] uppercase">
        <span>SYSTEM_READY // {activeItem?.id.toUpperCase()}</span>
        <span>↑↓ Select · Enter Execute · Esc Toggle</span>
      </footer>
    </section>
  );
}
