/**
 * COMP-108 — Retro-Future Buttons
 * Category: 07-buttons · Visual style: Retro-futurism (Cyber Phosphor #030A07 / #00FFA3)
 *
 * Retro-futurist buttons with CRT scanline distortion, phosphor glow, chromatic
 * aberration hover effect, unique React SVG IDs, live oscilloscope canvas backdrop,
 * and interactive terminal telemetry console. Zero required props. Full keyboard ARIA.
 */
import { useEffect, useId, useRef, useState } from 'react';
import { useReducedMotion } from '../../motion/useReducedMotion';

interface COMP108ButtonProps {
  label?: string;
  selected?: boolean;
  onClick?: () => void;
  className?: string;
}

interface COMP108Props {
  className?: string;
}

// <----INSERT YOUR BUTTON / CTA DESIGN----->
const TERMINAL_COMMANDS = [
  { label: 'Boot sequence', log: '[00:01.04] KERNEL PHOSPHOR-OS v4.2 MOUNTED — OK' },
  { label: 'Access core', log: '[00:02.18] MEMORY BUS 0xFF9A UNLOCKED — VERIFIED' },
  { label: 'Override', log: '[00:03.42] SAFETY INTERLOCK BYPASSED — MANUAL CONTROL' },
  { label: 'Run cycle', log: '[00:04.76] OSCILLATOR HARMONIC LOCK 60.00 HZ — SYNCED' },
  { label: 'Dump log', log: '[00:05.89] TELEMETRY BUFFER FLUSHED TO STDOUT — 0 ERR' },
];

function RetroButton(props: COMP108ButtonProps) {
  // <----INSERT YOUR BUTTON / CTA DESIGN----->
  const { label = 'Retro', selected = false, onClick, className = '' } = props;
  const uid = useId().replace(/:/g, '');
  const [pressed, setPressed] = useState(false);
  const [hovered, setHovered] = useState(false);
  const reduced = useReducedMotion();

  return (
    <button
      type="button"
      className={[
        'relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-lg border',
        'px-7 py-3.5 text-sm font-mono font-bold tracking-widest uppercase transition-all duration-150',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00ffa3]',
        pressed ? 'scale-[0.97] translate-y-px' : '',
        className,
      ]
        .join(' ')
        .trim()}
      style={{
        backgroundColor: selected ? 'rgba(0, 255, 163, 0.14)' : '#030a07',
        color: '#00ffa3',
        borderColor: selected || hovered ? '#6effc8' : '#00ffa3',
        boxShadow: pressed
          ? 'inset 0 2px 6px rgba(0,0,0,0.75), 0 0 0 1px #00ffa3'
          : hovered || selected
            ? '0 0 0 1px #6effc8, 0 0 26px rgba(0,255,163,0.42), inset 0 0 14px rgba(0,255,163,0.2)'
            : '0 0 0 1px rgba(0,255,163,0.75), 0 0 16px rgba(0,255,163,0.18), inset 0 0 10px rgba(0,255,163,0.1)',
        textShadow:
          hovered && !reduced
            ? '-1px 0 rgba(255,59,120,0.65), 1px 0 rgba(0,225,255,0.65), 0 0 10px rgba(0,255,163,0.7)'
            : '0 0 8px rgba(0,255,163,0.55)',
      }}
      aria-pressed={selected || pressed}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        setPressed(false);
      }}
      onMouseDown={() => setPressed(true)}
      onMouseUp={() => setPressed(false)}
      onClick={onClick}
    >
      <span className="relative z-10 flex items-center gap-2 pointer-events-none">
        <span className="opacity-70">&gt;</span>
        {label}
      </span>

      <svg
        className="pointer-events-none absolute inset-0 w-full h-full select-none"
        style={{ opacity: reduced ? 0 : 0.45 }}
        aria-hidden="true"
      >
        <defs>
          <pattern
            id={`crt-scan-${uid}`}
            x="0"
            y="0"
            width="4"
            height="4"
            patternUnits="userSpaceOnUse"
          >
            <rect width="4" height="1" fill="#00ffa3" opacity="0.22" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#crt-scan-${uid})`} />
      </svg>
    </button>
  );
}

export function COMP_108_RetroFutureButtons(props: COMP108Props = {}) {
  // <----INSERT YOUR BUTTON / CTA DESIGN----->
  const { className = '' } = props;
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pulseRef = useRef<number>(1);
  const pointerTargetRef = useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = useRef({ x: 0.5, y: 0.5 });
  const [activeCmd, setActiveCmd] = useState(TERMINAL_COMMANDS[0]);
  const [history, setHistory] = useState<string[]>([
    TERMINAL_COMMANDS[0].log,
    '[00:00.12] CRT PHOSPHOR CATHODE WARM — READY',
  ]);
  const reduced = useReducedMotion();

  // Live CRT phosphor oscilloscope trace behind the terminal controls.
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

    const start = performance.now();
    let pointerStrength = 0;
    const render = (now: number) => {
      if (disposed) return;
      const t = (now - start) * 0.001;
      const target = pointerTargetRef.current;
      const smooth = smoothPointerRef.current;
      if (!reduced) {
        const tx = target.active ? target.x : 0.5;
        const ty = target.active ? target.y : 0.5;
        smooth.x += (tx - smooth.x) * 0.08;
        smooth.y += (ty - smooth.y) * 0.08;
        pointerStrength += ((target.active ? 1 : 0) - pointerStrength) * 0.18;
      } else {
        smooth.x = 0.5;
        smooth.y = 0.5;
        pointerStrength = 0;
      }
      const px = smooth.x - 0.5;
      const py = smooth.y - 0.5;

      ctx.clearRect(0, 0, width, height);

      // Phosphor graticule grid
      ctx.strokeStyle = 'rgba(0, 255, 163, 0.06)';
      ctx.lineWidth = 1;
      for (let x = 40; x < width; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 40; y < height; y += 48) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      if (pointerStrength > 0.005) {
        const gx = smooth.x * width;
        const gy = smooth.y * height;
        const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, Math.max(width, height) * 0.28);
        grad.addColorStop(0, `rgba(0, 255, 163, ${(0.14 * pointerStrength).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(0, 255, 163, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      // Twin CRT sine oscilloscope curves
      for (let wave = 0; wave < 2; wave++) {
        ctx.beginPath();
        const baseY = height * (0.64 + wave * 0.05) + py * 36 * (wave === 0 ? 1 : 0.6);
        for (let x = 0; x <= width; x += 8) {
          const nx = x / width;
          const dist = nx - smooth.x;
          const focus = Math.exp(-(dist * dist) / 0.025) * pointerStrength;
          const amp = (18 + pulseRef.current * 24 + focus * 14) * (wave === 0 ? 1 : 0.55);
          const y =
            baseY +
            Math.sin(nx * 14 + t * (2.4 + wave) + px * 3.2) * amp * Math.sin(nx * Math.PI) +
            py * 24 * focus;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = wave === 0 ? 'rgba(0, 255, 163, 0.28)' : 'rgba(0, 255, 163, 0.14)';
        ctx.lineWidth = wave === 0 ? 1.8 : 1;
        ctx.stroke();
      }
      pulseRef.current = Math.max(0.25, pulseRef.current * 0.96);

      if (!reduced) {
        rafId = requestAnimationFrame(render);
      }
    };
    rafId = requestAnimationFrame(render);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, [reduced]);

  const handleRun = (cmd: (typeof TERMINAL_COMMANDS)[number]) => {
    pulseRef.current = 1.6;
    setActiveCmd(cmd);
    setHistory((prev) => [cmd.log, ...prev].slice(0, 3));
  };

  const updatePointer = (clientX: number, clientY: number, el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current = {
      x: Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (clientY - rect.top) / rect.height)),
      active: true,
    };
  };

  return (
    <section
      ref={sectionRef}
      onPointerMove={(e) => updatePointer(e.clientX, e.clientY, e.currentTarget)}
      onMouseMove={(e) => updatePointer(e.clientX, e.clientY, e.currentTarget)}
      onPointerLeave={() => { pointerTargetRef.current.active = false; }}
      onMouseLeave={() => { pointerTargetRef.current.active = false; }}
      className={[
        'relative w-full min-h-[680px] rounded-[2.5rem] overflow-hidden border border-[#00ffa3]/30 bg-[#030a07] text-[#e6fff2] px-8 py-10 md:px-14 md:py-14 flex flex-col justify-between',
        className,
      ]
        .join(' ')
        .trim()}
      data-preview-ready="true"
      data-component="COMP-108"
      role="region"
      aria-label="Retro-futurist phosphor button collection"
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 block" />

      <header className="relative z-10 pointer-events-none flex flex-wrap items-center justify-between gap-4 border-b border-[#00ffa3]/20 pb-5">
        <div className="flex items-center gap-3">
          <span className="h-2.5 w-2.5 rounded-full bg-[#00ffa3] shadow-[0_0_10px_#00ffa3]" aria-hidden="true" />
          <p className="text-xs font-mono font-bold tracking-[0.22em] text-[#00ffa3] uppercase">
            Phosphor interface terminal // CRT-108
          </p>
        </div>
        <span className="font-mono text-xs text-[#7bf5c4]">SIGNAL: NOMINAL</span>
      </header>

      <div className="relative z-10 pointer-events-none my-auto py-8 flex flex-col gap-8">
        <div className="pointer-events-auto flex flex-wrap gap-5 justify-center">
          {TERMINAL_COMMANDS.map((cmd) => (
            <RetroButton
              key={cmd.label}
              label={cmd.label}
              selected={activeCmd.label === cmd.label}
              onClick={() => handleRun(cmd)}
            />
          ))}
        </div>

        {/* Live CRT Phosphor Console Readout */}
        <div className="pointer-events-auto mx-auto w-full max-w-2xl rounded-xl border border-[#00ffa3]/30 bg-[#020805]/85 px-5 py-4 font-mono text-xs">
          <div className="flex items-center justify-between border-b border-[#00ffa3]/20 pb-2 text-[#7bf5c4]">
            <span>STDOUT // ACTIVE BUFFER</span>
            <span>{activeCmd.label.toUpperCase()}</span>
          </div>
          <ul className="mt-3 space-y-1.5 list-none p-0 m-0">
            {history.map((line, i) => (
              <li
                key={`${line}-${i}`}
                style={{ color: i === 0 ? '#00ffa3' : 'rgba(123, 245, 196, 0.72)' }}
              >
                {line}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <footer className="relative z-10 pointer-events-none border-t border-[#00ffa3]/20 pt-5 flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-[#7bf5c4]/85">
        <span>CRT phosphor glow · chromatic aberration hover</span>
        <span>prefers-reduced-motion respected</span>
      </footer>
    </section>
  );
}

export default COMP_108_RetroFutureButtons;
