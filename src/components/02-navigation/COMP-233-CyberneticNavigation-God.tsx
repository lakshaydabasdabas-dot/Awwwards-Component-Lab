"use client";

/**
 * @file src/components/02-navigation/COMP-233-CyberneticNavigation-God.tsx
 * @module sub_2_w5 — Kinetic Menu Architect
 * @description COMP-233: Cybernetic Interfaces — Awwwards SOTY-caliber cybernetic HUD
 * navigation with Canvas 2D neural topology field, real-time rounded telemetry bars,
 * active/offline/warning status indicators, and node signal inspector. Zero-prop standalone mount.
 */

import {
  type MouseEvent as ReactMouseEvent,
  useEffect,
  useRef,
  useState,
  useTransition,
} from 'react';
import { prefersReducedMotion } from '../../motion/reduced-motion.ts';

type NavItem = {
  id: string;
  label: string;
  status: 'active' | 'offline' | 'warning';
  desc?: string;
  latencyMs?: number;
};

type COMP233Props = {
  items?: NavItem[];
  onItemSelect?: (item: NavItem) => void;
  isOpen?: boolean;
  onClose?: () => void;
};

// <----INSERT YOUR NAV LINKS----->
const DEFAULT_ITEMS: NavItem[] = [
  { id: 'neural', label: 'Neural Link', status: 'active', desc: 'Bandwidth: 94.2 Tbps', latencyMs: 2 },
  { id: 'cortex', label: 'Cortex Core', status: 'warning', desc: 'Buffer load: 78%', latencyMs: 14 },
  { id: 'synaptic', label: 'Synaptic Array', status: 'offline', desc: 'Node standby / awaiting handshake', latencyMs: 0 },
  { id: 'quantum', label: 'Quantum Bus', status: 'active', desc: 'Coherence: 128 Qubits', latencyMs: 1 },
  { id: 'daemon', label: 'Daemon Layer', status: 'warning', desc: 'Thermal throttle: 45%', latencyMs: 22 },
];

// <----INSERT YOUR NAV LINKS----->
const STATUS_COLORS: Record<NavItem['status'], string> = {
  active: '#00e5ff',
  offline: '#ff3366',
  warning: '#ffbe0b',
};

// <----INSERT YOUR NAV LINKS----->
export default function COMP233CyberneticNavigation({
  items = DEFAULT_ITEMS,
  onItemSelect,
  isOpen: propIsOpen,
  onClose,
}: COMP233Props = {}) {
  const [isOpen, setIsOpen] = useState<boolean>(propIsOpen ?? true);
  const [hoveredIndex, setHoveredIndex] = useState<number>(0);
  const [selectedMsg, setSelectedMsg] = useState<string | null>(null);
  const [telemetry, setTelemetry] = useState({ cpu: 42, mem: 68, net: 91 });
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

  // ── Rounded telemetry updates ────────────────────────────────────────────
  useEffect(() => {
    if (isReduced || !isOpen) return;
    const id = setInterval(() => {
      setTelemetry({
        cpu: Math.round(32 + Math.random() * 48),
        mem: Math.round(52 + Math.random() * 34),
        net: Math.round(74 + Math.random() * 22),
      });
    }, 1100);
    return () => clearInterval(id);
  }, [isOpen, isReduced]);

  // ── Canvas 2D Cybernetic Neural Grid & Radar Ring ────────────────────────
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

    const nodes = Array.from({ length: 24 }, (_, i) => ({
      x: ((i * 73) % 100) / 100,
      y: ((i * 41 + 17) % 100) / 100,
      vx: ((i % 2 === 0 ? 1 : -1) * (0.00018 + (i % 4) * 0.00005)),
      vy: ((i % 3 === 0 ? -1 : 1) * (0.00015 + (i % 3) * 0.00005)),
    }));

    const drawFrame = (now: number) => {
      if (disposed) return;
      const t = now * 0.001;

      const pTarget = pointerTargetRef.current;
      const pSmooth = smoothPointerRef.current;
      const tx = pTarget.active ? pTarget.x : 0.5;
      const ty = pTarget.active ? pTarget.y : 0.5;
      const lerp = isReduced ? 1 : 0.1;
      pSmooth.x += (tx - pSmooth.x) * lerp;
      pSmooth.y += (ty - pSmooth.y) * lerp;
      const offsetX = isReduced ? 0 : pSmooth.x - 0.5;
      const offsetY = isReduced ? 0 : pSmooth.y - 0.5;

      ctx.fillStyle = '#04080e';
      ctx.fillRect(0, 0, width, height);

      if (pTarget.active && !isReduced) {
        const ptrX = pSmooth.x * width;
        const ptrY = pSmooth.y * height;
        const glow = ctx.createRadialGradient(ptrX, ptrY, 0, ptrX, ptrY, 180);
        glow.addColorStop(0, 'rgba(0, 229, 255, 0.14)');
        glow.addColorStop(1, 'rgba(0, 229, 255, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, width, height);
      }

      // Subtle tactical grid
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.05)';
      ctx.lineWidth = 1;
      for (let x = 0; x < width; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += 64) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Neural topology constellation
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (!isReduced) {
          n.x += n.vx;
          n.y += n.vy;
          if (pTarget.active) {
            const dx = pSmooth.x - n.x;
            const dy = pSmooth.y - n.y;
            const distNorm = Math.hypot(dx, dy);
            if (distNorm > 0.001 && distNorm < 0.35) {
              const force = distNorm < 0.08 ? -0.00045 : 0.00035 * (1 - distNorm / 0.35);
              n.x += (dx / distNorm) * force;
              n.y += (dy / distNorm) * force;
            }
          }
          if (n.x < 0.05 || n.x > 0.95) {
            n.vx *= -1;
            n.x = Math.min(0.95, Math.max(0.05, n.x));
          }
          if (n.y < 0.05 || n.y > 0.95) {
            n.vy *= -1;
            n.y = Math.min(0.95, Math.max(0.05, n.y));
          }
        }
        const px = n.x * width;
        const py = n.y * height;

        for (let j = i + 1; j < nodes.length; j++) {
          const m = nodes[j];
          const dx = px - m.x * width;
          const dy = py - m.y * height;
          const dist = Math.hypot(dx, dy);
          if (dist < 175) {
            ctx.strokeStyle = `rgba(0, 229, 255, ${0.18 * (1 - dist / 175)})`;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(m.x * width, m.y * height);
            ctx.stroke();
          }
        }

        if (pTarget.active && !isReduced) {
          const ptrX = pSmooth.x * width;
          const ptrY = pSmooth.y * height;
          const pDist = Math.hypot(px - ptrX, py - ptrY);
          if (pDist < 155) {
            ctx.strokeStyle = `rgba(0, 229, 255, ${0.28 * (1 - pDist / 155)})`;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(ptrX, ptrY);
            ctx.stroke();
          }
        }

        ctx.fillStyle = i % 5 === activeIdxRef.current ? '#ffbe0b' : 'rgba(0, 229, 255, 0.55)';
        ctx.beginPath();
        ctx.arc(px, py, i % 5 === activeIdxRef.current ? 3 : 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Rotating HUD reticle ring on right half
      const rx = width * 0.75 + offsetX * 32;
      const ry = height * 0.5 + offsetY * 24;
      const rr = Math.min(width, height) * 0.24;
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(isReduced ? 0 : t * 0.25);
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.16)';
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, rr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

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
        if (item) {
          onItemSelect?.(item);
          setSelectedMsg(`LINKED // ${item.label.toUpperCase()}`);
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, items, hoveredIndex, onItemSelect, onClose]);

  const activeItem = items[hoveredIndex] ?? items[0];
  const activeColor = STATUS_COLORS[activeItem?.status ?? 'active'];

  const handlePointerMove = (e: ReactMouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current.x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    pointerTargetRef.current.y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    pointerTargetRef.current.active = true;
  };

  const handlePointerLeave = () => {
    pointerTargetRef.current.active = false;
  };

  return (
    <section
      ref={containerRef}
      className="relative min-h-screen w-full overflow-hidden bg-[#04080e] text-[#e6f6ff] font-mono flex flex-col justify-between"
      aria-label="Cybernetic HUD navigation"
      onPointerMove={handlePointerMove}
      onMouseMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onMouseLeave={handlePointerLeave}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full z-0 pointer-events-none"
        aria-hidden="true"
      />

      {/* Corner HUD brackets */}
      <div className="absolute top-3 left-3 w-7 h-7 border-t-2 border-l-2 border-[#00e5ff]/45 z-10 pointer-events-none" aria-hidden="true" />
      <div className="absolute top-3 right-3 w-7 h-7 border-t-2 border-r-2 border-[#00e5ff]/45 z-10 pointer-events-none" aria-hidden="true" />
      <div className="absolute bottom-3 left-3 w-7 h-7 border-b-2 border-l-2 border-[#00e5ff]/45 z-10 pointer-events-none" aria-hidden="true" />
      <div className="absolute bottom-3 right-3 w-7 h-7 border-b-2 border-r-2 border-[#00e5ff]/45 z-10 pointer-events-none" aria-hidden="true" />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between px-6 sm:px-10 py-5 border-b border-[#00e5ff]/20 bg-[#04080e]/55 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <span
            className="w-2.5 h-2.5 rounded-full"
            style={{ backgroundColor: '#00e5ff', boxShadow: '0 0 10px #00e5ff' }}
            aria-hidden="true"
          />
          <h1 className="text-xs sm:text-sm font-bold tracking-[0.22em] text-[#00e5ff] uppercase">
            HUD<span className="text-[#e6f6ff]">_NAV</span> v3.1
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
          className="px-4 py-1.5 border border-[#00e5ff]/50 text-[#00e5ff] hover:bg-[#00e5ff] hover:text-[#04080e] text-xs font-bold uppercase tracking-[0.2em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00e5ff]"
        >
          {isOpen ? 'DISENGAGE' : 'ENGAGE HUD'}
        </button>
      </header>

      {isOpen ? (
        <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-6 sm:px-10 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left: Telemetry & HUD Menu */}
          <div className="lg:col-span-7">
            {/* Live Telemetry Strip */}
            <div className="mb-6 grid grid-cols-3 gap-4 border border-[#00e5ff]/20 bg-[#07111e]/75 p-4">
              {(['cpu', 'mem', 'net'] as const).map((key) => (
                <div key={key}>
                  <div className="flex justify-between text-[10px] tracking-[0.2em] text-[#00e5ff]/80 mb-1.5">
                    <span>{key.toUpperCase()}</span>
                    <span>{telemetry[key]}%</span>
                  </div>
                  <div className="h-1.5 bg-[#00e5ff]/15 overflow-hidden">
                    <div
                      className="h-full bg-[#00e5ff] transition-all duration-700"
                      style={{ width: `${telemetry[key]}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mb-5 flex items-baseline justify-between">
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight italic">
                CYBER<span className="text-[#00e5ff]">NETIC</span>
              </h2>
              <span className="text-[10px] tracking-[0.24em] text-[#00e5ff]/70 uppercase">
                NODES ONLINE: {items.filter((i) => i.status === 'active').length}/{items.length}
              </span>
            </div>

            <div className="space-y-2.5" role="menu">
              {items.map((item, idx) => {
                const color = STATUS_COLORS[item.status] ?? '#00e5ff';
                const isActive = hoveredIndex === idx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitem"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => {
                      setHoveredIndex(idx);
                      onItemSelect?.(item);
                      setSelectedMsg(`LINKED // ${item.label.toUpperCase()}`);
                    }}
                    onMouseEnter={() => setHoveredIndex(idx)}
                    onFocus={() => setHoveredIndex(idx)}
                    style={{
                      borderColor: isActive ? color : 'rgba(0, 229, 255, 0.16)',
                      boxShadow: isActive ? `0 0 24px -8px ${color}66` : 'none',
                    }}
                    className={`w-full text-left px-5 py-4 border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00e5ff] ${
                      isActive ? 'bg-[#0b1b2b]/85' : 'bg-[#04080e]/60 hover:bg-[#081523]/75'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: color, boxShadow: `0 0 10px ${color}` }}
                          aria-hidden="true"
                        />
                        <span
                          className="text-base sm:text-lg font-bold tracking-tight"
                          style={{ color: isActive ? color : '#e6f6ff' }}
                        >
                          {item.label}
                        </span>
                      </div>
                      <span
                        className="text-[10px] font-bold uppercase tracking-[0.2em] px-2 py-0.5 border"
                        style={{ color, borderColor: `${color}55` }}
                      >
                        {item.status}
                      </span>
                    </div>
                    {item.desc && (
                      <span className="block text-xs text-[#e6f6ff]/65 mt-1.5 pl-5">
                        {item.desc}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Node Diagnostic Reticle */}
          <aside className="lg:col-span-5 border border-[#00e5ff]/25 bg-[#06101c]/80 backdrop-blur-md p-6">
            <div className="flex items-center justify-between text-[10px] tracking-[0.24em] uppercase text-[#00e5ff]/75 mb-4">
              <span>SIGNAL DIAGNOSTIC</span>
              <span style={{ color: activeColor }}>{activeItem?.status.toUpperCase()}</span>
            </div>

            <svg viewBox="0 0 260 150" className="w-full h-36 border border-[#00e5ff]/15 bg-[#04080e]/80 mb-5" aria-hidden="true">
              <circle cx="130" cy="75" r="52" fill="none" stroke={activeColor} strokeOpacity="0.25" strokeDasharray="4 4" />
              <circle cx="130" cy="75" r="30" fill="none" stroke={activeColor} strokeOpacity="0.55" />
              <line x1="20" y1="75" x2="240" y2="75" stroke="#00e5ff" strokeOpacity="0.2" />
              <line x1="130" y1="12" x2="130" y2="138" stroke="#00e5ff" strokeOpacity="0.2" />
              <polyline
                fill="none"
                stroke={activeColor}
                strokeWidth="2"
                points={`20,75 65,${60 - hoveredIndex * 4} 105,${92 - hoveredIndex * 3} 145,${52 + hoveredIndex * 3} 195,${84 - hoveredIndex * 5} 240,75`}
              />
            </svg>

            <h3 className="text-2xl font-bold text-[#e6f6ff]">{activeItem?.label}</h3>
            <p className="text-xs text-[#e6f6ff]/70 mt-2">{activeItem?.desc}</p>
            <div className="mt-4 pt-3 border-t border-[#00e5ff]/15 flex items-center justify-between text-[11px] text-[#00e5ff]/80">
              <span>LATENCY: {activeItem?.latencyMs ?? 4}ms</span>
              <span>PORT: 0x0{hoveredIndex + 1}</span>
            </div>
            {selectedMsg && (
              <p className="mt-3 text-xs font-bold tracking-[0.18em]" style={{ color: activeColor }}>
                {selectedMsg}
              </p>
            )}
          </aside>
        </main>
      ) : (
        <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 text-center">
          <p className="text-[11px] tracking-[0.34em] text-[#00e5ff] uppercase mb-3">
            HUD STANDBY // PASSIVE SCAN
          </p>
          <h2 className="text-4xl sm:text-5xl font-bold text-[#e6f6ff] mb-6">
            CYBERNETIC LINK
          </h2>
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="px-7 py-3.5 border border-[#00e5ff] bg-[#00e5ff]/15 text-[#00e5ff] hover:bg-[#00e5ff] hover:text-[#04080e] text-xs font-bold uppercase tracking-[0.22em] transition-colors"
          >
            [ENGAGE HUD MATRIX]
          </button>
        </main>
      )}

      <footer className="relative z-10 px-6 sm:px-10 py-4 border-t border-[#00e5ff]/20 bg-[#04080e]/60 flex flex-wrap items-center justify-between gap-3 text-[10px] text-[#00e5ff]/70 tracking-[0.22em] uppercase">
        <span>SYS_NOMINAL // {activeItem?.id.toUpperCase()}</span>
        <span>↑↓ Cycle · Enter Link · Esc Toggle</span>
      </footer>
    </section>
  );
}
