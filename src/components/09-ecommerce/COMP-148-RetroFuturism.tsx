import * as React from 'react';
import type { JSX } from 'react';

/* ------------------------------------------------------------------ */
/*  COMP-148 · Retro-Futurism                                         */
/*  Category: 09-ecommerce                                            */
/*  Palette: Obsidian Indigo / Mercury (#06070A / #6366F1)           */
/*  Tech: CRT scanlines, chromatic glitch, neon glow, Canvas 2D grid, */
/*         terminal HUD chrome, perspective flip card                 */
/* ------------------------------------------------------------------ */

interface COMP148Props {
  className?: string;
  productName?: string;
  accentColor?: string;
  glitchIntensity?: number;
  disabled?: boolean;
}

const INDIGO = '#06070A';
const MERCURY = '#6366F1';
const PANEL = '#0A0B16';

interface GridPoint {
  x: number;
  y: number;
  ox: number;
  oy: number;
}

// <----INSERT YOUR FORM INPUTS----->
function COMP148Inner({
  className = '',
  productName = 'Neon Terminal',
  accentColor = MERCURY,
  glitchIntensity = 1,
  disabled = false,
}: COMP148Props): JSX.Element {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const [glitch, setGlitch] = React.useState<number>(glitchIntensity);
  const [flipped, setFlipped] = React.useState<boolean>(false);
  const [powerOn, setPowerOn] = React.useState<boolean>(true);
  const [cardHover, setCardHover] = React.useState<boolean>(false);
  const glitchRef = React.useRef<number>(glitch);
  const powerRef = React.useRef<boolean>(powerOn);
  const accentRef = React.useRef<string>(accentColor);

  React.useEffect(() => {
    glitchRef.current = glitch;
  }, [glitch]);
  React.useEffect(() => {
    powerRef.current = powerOn;
  }, [powerOn]);
  React.useEffect(() => {
    accentRef.current = accentColor;
  }, [accentColor]);

  const [reducedMotion, setReducedMotion] = React.useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  React.useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  React.useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas || disabled) return undefined;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let disposed = false;
    let rafId = 0;
    let width = 0;
    let height = 0;
    let time = 0;
    let vignetteGrad: CanvasGradient | null = null;
    const cols = 30;
    const rows = 18;
    const grid: GridPoint[] = [];

    function rebuildGrid() {
      grid.length = 0;
      const spacingX = width / (cols - 1);
      const spacingY = height / (rows - 1);
      for (let r = 0; r < rows; r++) {
        for (let col = 0; col < cols; col++) {
          const x = col * spacingX;
          const y = r * spacingY;
          grid.push({ x, y, ox: x, oy: y });
        }
      }
    }

    function resize() {
      if (disposed || !container || !canvas) return;
      const r = container.getBoundingClientRect();
      width = Math.max(1, r.width);
      height = Math.max(1, r.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      vignetteGrad = ctx!.createRadialGradient(
        width / 2,
        height / 2,
        Math.min(width, height) * 0.18,
        width / 2,
        height / 2,
        Math.max(width, height) * 0.72
      );
      vignetteGrad.addColorStop(0, 'transparent');
      vignetteGrad.addColorStop(1, 'rgba(0, 0, 0, 0.78)');
      rebuildGrid();
    }
    resize();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(container);
    window.addEventListener('resize', resize);

    const host = container.parentElement ?? container;
    const onPointerMove = (e: PointerEvent) => {
      const r = container.getBoundingClientRect();
      const mx = e.clientX - r.left;
      const my = e.clientY - r.top;
      for (const p of grid) {
        const dx = mx - p.ox;
        const dy = my - p.oy;
        const dist = Math.hypot(dx, dy);
        const influence = Math.max(0, 1 - dist / 420);
        p.x = p.ox + dx * influence * 0.22;
        p.y = p.oy + dy * influence * 0.22;
      }
    };
    host.addEventListener('pointermove', onPointerMove as EventListener);

    function drawCRTGrid() {
      ctx!.clearRect(0, 0, width, height);
      ctx!.fillStyle = INDIGO;
      ctx!.fillRect(0, 0, width, height);

      const gVal = powerRef.current ? glitchRef.current : 0.15;
      const strokeAlpha = powerRef.current ? 0.52 : 0.2;

      ctx!.lineWidth = 1.2;
      ctx!.strokeStyle = accentRef.current;
      ctx!.globalAlpha = strokeAlpha;

      for (let r = 0; r < rows; r++) {
        ctx!.beginPath();
        for (let col = 0; col < cols; col++) {
          const p = grid[r * cols + col];
          if (!p) continue;
          const wave = Math.sin(time * 0.05 + p.x * 0.01) * 5 * gVal;
          if (col === 0) ctx!.moveTo(p.x + wave, p.y);
          else ctx!.lineTo(p.x + wave, p.y);
        }
        ctx!.stroke();
      }

      for (let col = 0; col < cols; col++) {
        ctx!.beginPath();
        for (let r = 0; r < rows; r++) {
          const p = grid[r * cols + col];
          if (!p) continue;
          const wave = Math.cos(time * 0.04 + p.y * 0.01) * 4 * gVal;
          if (r === 0) ctx!.moveTo(p.x, p.y + wave);
          else ctx!.lineTo(p.x, p.y + wave);
        }
        ctx!.stroke();
      }
      ctx!.globalAlpha = 1;

      if (powerRef.current) {
        const scanY = ((time * 2.2) % (height + 80)) - 40;
        const beam = ctx!.createLinearGradient(0, scanY - 30, 0, scanY + 30);
        beam.addColorStop(0, 'rgba(99, 102, 241, 0)');
        beam.addColorStop(0.5, 'rgba(99, 102, 241, 0.24)');
        beam.addColorStop(1, 'rgba(99, 102, 241, 0)');
        ctx!.fillStyle = beam;
        ctx!.fillRect(0, scanY - 30, width, 60);
      }

      if (vignetteGrad) {
        ctx!.fillStyle = vignetteGrad;
        ctx!.fillRect(0, 0, width, height);
      }
    }

    function loop() {
      if (disposed) return;
      time += 1;
      drawCRTGrid();
      if (!reducedMotion) {
        rafId = requestAnimationFrame(loop);
      }
    }
    loop();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      host.removeEventListener('pointermove', onPointerMove as EventListener);
      window.removeEventListener('resize', resize);
    };
  }, [disabled, reducedMotion]);

  return (
    <section
      className={`relative w-full h-[75vh] min-h-[600px] text-white overflow-hidden rounded-[2rem] border border-white/10 shadow-2xl ${className}`}
      style={{ backgroundColor: INDIGO }}
      role="region"
      aria-label="Retro-futurist product configurator"
      aria-roledescription="retro-futurism"
    >
      <div ref={containerRef} className="absolute inset-0 z-0" aria-hidden="true">
        <canvas ref={canvasRef} className="w-full h-full block" />
      </div>

      {/* Subtle CRT scanline texture overlay */}
      <div
        className="absolute inset-0 z-[1] pointer-events-none opacity-25"
        style={{
          backgroundImage: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 1px, transparent 1px, transparent 4px)',
        }}
        aria-hidden="true"
      />

      {/* Perspective flip card */}
      <div className="relative z-10 h-full flex flex-col justify-between p-6 sm:p-10 pointer-events-none">
        <div className="flex flex-col gap-2 max-w-md rounded-2xl bg-[#06070A]/70 backdrop-blur-sm px-5 py-4 border border-indigo-400/15">
          <span className="text-xs font-mono tracking-widest uppercase" style={{ color: '#A5B4FC' }}>
            09 · E-Commerce · Retro-Futurism
          </span>
          <h2 className={`text-4xl sm:text-5xl font-bold tracking-tight leading-tight text-white ${reducedMotion ? 'not-italic' : 'italic'}`}>
            {productName}
          </h2>
          <p className="text-slate-300 text-sm leading-relaxed">
            Perspective canvas grid with CRT scanlines, phosphor overdrive, and 3D flip card.
          </p>
        </div>

        {/* Center 3D flip card — flat at rest for crisp text rendering, tilts smoothly on hover/flip */}
        <div className="my-auto flex items-center justify-center pointer-events-auto" style={{ perspective: '1100px' }}>
          <div
            onMouseEnter={() => setCardHover(true)}
            onMouseLeave={() => setCardHover(false)}
            className="relative w-[300px] sm:w-[340px] h-[330px] transition-transform duration-700"
            style={{
              transformStyle: 'preserve-3d',
              transform: flipped
                ? 'rotateY(180deg)'
                : cardHover && !reducedMotion
                ? 'rotateX(4deg) rotateY(-4deg) translateY(-4px)'
                : 'rotateY(0deg)',
            }}
          >
            {/* Front face */}
            <div
              className="absolute inset-0 rounded-2xl border border-indigo-400/40 shadow-2xl p-6 flex flex-col justify-between"
              style={{
                backgroundColor: PANEL,
                backfaceVisibility: 'hidden',
                boxShadow: powerOn ? '0 0 40px rgba(99, 102, 241, 0.25)' : 'none',
              }}
            >
              <div className="flex items-center justify-between text-[11px] font-mono tracking-widest uppercase text-indigo-200">
                <span>CRT · UNIT 09</span>
                <span>{powerOn ? 'PHOSPHOR ON' : 'STANDBY'}</span>
              </div>
              <button
                type="button"
                onClick={() => setFlipped(true)}
                aria-label="Inspect technical specifications"
                className="text-center my-auto bg-transparent border-0 p-2 rounded-xl cursor-pointer hover:bg-white/5 transition-colors focus-visible:outline-2 focus-visible:outline-indigo-400"
              >
                <h3 className="m-0 text-2xl sm:text-3xl font-bold tracking-tight text-white">{productName}</h3>
                <p className="text-slate-200 mt-3 text-xs sm:text-sm leading-relaxed">
                  CRT grid · chromatic glitch · inspect technical specs →
                </p>
              </button>
              <div className="flex items-center justify-between pt-3 border-t border-white/15">
                <button
                  type="button"
                  role="switch"
                  aria-checked={powerOn}
                  aria-label="Toggle phosphor power"
                  onClick={() => setPowerOn((p) => !p)}
                  className="w-11 h-6 rounded-full border border-white/30 p-0.5 transition-colors flex items-center cursor-pointer"
                  style={{ backgroundColor: powerOn ? accentColor : 'rgba(255,255,255,0.12)' }}
                >
                  <span
                    className="block w-4 h-4 rounded-full bg-white transition-transform"
                    style={{ transform: powerOn ? 'translateX(20px)' : 'translateX(0px)' }}
                  />
                </button>
                <span className="text-[11px] font-mono text-indigo-200 tracking-widest">POWER</span>
              </div>
            </div>

            {/* Back face */}
            <div
              className="absolute inset-0 rounded-2xl border border-indigo-400/55 shadow-2xl p-6 flex flex-col justify-between"
              style={{
                backgroundColor: '#0E1024',
                backfaceVisibility: 'hidden',
                transform: 'rotateY(180deg)',
              }}
            >
              <div className="flex items-center justify-between text-[11px] font-mono tracking-widest uppercase text-indigo-200">
                <span>SPEC TELEMETRY</span>
                <span>REV 2.4</span>
              </div>
              <div className="space-y-2.5 text-xs font-mono text-slate-200 my-auto">
                <div className="flex justify-between border-b border-white/10 pb-1.5">
                  <span className="text-slate-400">CHASSIS</span>
                  <span>ANODIZED ALU</span>
                </div>
                <div className="flex justify-between border-b border-white/10 pb-1.5">
                  <span className="text-slate-400">REFRESH</span>
                  <span>120 HZ PHOSPHOR</span>
                </div>
                <div className="flex justify-between border-b border-white/10 pb-1.5">
                  <span className="text-slate-400">GLITCH GAIN</span>
                  <span>{glitch.toFixed(1)}×</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">EDITION</span>
                  <span className="text-indigo-200 font-bold">€1,290</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFlipped(false)}
                className="w-full py-2 rounded-lg border border-indigo-400/40 bg-indigo-500/15 text-center text-[11px] font-mono text-indigo-200 uppercase tracking-widest hover:bg-indigo-500/25 cursor-pointer"
              >
                ← Return to front
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Glitch control */}
        <div className="flex flex-wrap items-center justify-between gap-4 pointer-events-auto bg-[#0A0B16]/85 border border-white/15 rounded-2xl px-4 py-3 max-w-lg backdrop-blur-md">
          <div className="flex items-center gap-3">
            <label htmlFor="comp148-glitch" className="text-xs font-mono uppercase tracking-wider text-slate-300">
              Glitch
            </label>
            <input
              id="comp148-glitch"
              type="range"
              min="0"
              max="3"
              step="0.1"
              value={glitch}
              onChange={(e) => setGlitch(parseFloat(e.target.value))}
              className="w-28 cursor-pointer"
              style={{ accentColor }}
              aria-label="Glitch intensity"
            />
            <span className="text-xs font-mono text-indigo-300">{glitch.toFixed(1)}</span>
          </div>
          <p className="text-[10px] font-mono text-slate-400 tracking-widest uppercase m-0">
            Canvas 2D · CRT scanlines · terminal HUD
          </p>
        </div>
      </div>
    </section>
  );
}

export function COMP148RetroFuturism(props: COMP148Props): JSX.Element {
  return <COMP148Inner {...props} />;
}

export default COMP148Inner;
