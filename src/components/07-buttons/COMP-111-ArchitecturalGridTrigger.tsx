import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

/**
 * COMP-111 — ArchitecturalGridTrigger
 * Category: 07-buttons · Architectural interfaces
 *
 * Mineral Stone art-directed world (#EAE8E3 / #C85A32).
 * A full-stage architectural tensegrity studio built on a reactive Canvas 2D
 * verlet particle mesh: structural nodes connected by load-bearing struts that
 * sag and spring under cursor pressure. Zero React setState inside RAF, full DPR
 * sizing, ResizeObserver, and zero canvas occlusion.
 */

interface COMP_111_Props {
  label?: string;
  onPress?: () => void;
  className?: string;
}

const ROWS = 7;
const COLS = 11;
const DAMPING = 0.88;

interface MeshNode {
  x: number;
  y: number;
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  pinned: boolean;
}

interface Strut {
  a: number;
  b: number;
  rest: number;
}

// <----INSERT YOUR BUTTON / CTA DESIGN----->
const RIG_PRESETS = [
  { id: 'rigid', label: 'Rigid Truss', stiffness: 0.86 },
  { id: 'elastic', label: 'Elastic Span', stiffness: 0.48 },
  { id: 'seismic', label: 'Seismic Flex', stiffness: 0.24 },
];

// <----INSERT YOUR BUTTON / CTA DESIGN----->
export function COMP_111_ArchitecturalGridTrigger({
  label = 'LOAD STRUCTURE',
  onPress,
  className = '',
}: COMP_111_Props = {}) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onPressRef = useRef(onPress);
  const mouseRef = useRef({ x: -9999, y: -9999 });
  const impulseRef = useRef(0);
  const stiffnessRef = useRef(RIG_PRESETS[0].stiffness);
  const reducedRef = useRef(false);

  const [isPressed, setIsPressed] = useState(false);
  const [presetIdx, setPresetIdx] = useState(0);
  const [loadCycles, setLoadCycles] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    onPressRef.current = onPress;
  }, [onPress]);

  useEffect(() => {
    stiffnessRef.current = RIG_PRESETS[presetIdx].stiffness;
  }, [presetIdx]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      reducedRef.current = mq.matches;
      setPrefersReducedMotion(mq.matches);
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Verlet tensegrity lattice across the full studio stage — initialized once per mount.
  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    let rafId = 0;
    let width = Math.max(360, section.clientWidth);
    let height = Math.max(480, section.clientHeight);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const nodes: MeshNode[] = [];
    const struts: Strut[] = [];

    const buildMesh = (w: number, h: number) => {
      nodes.length = 0;
      struts.length = 0;
      const padX = w * 0.1;
      const padY = h * 0.16;
      const spanW = w * 0.8;
      const spanH = h * 0.68;

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const x = padX + (c / (COLS - 1)) * spanW;
          const y = padY + (r / (ROWS - 1)) * spanH;
          nodes.push({
            x,
            y,
            ox: x,
            oy: y,
            vx: 0,
            vy: 0,
            pinned: r === 0 || r === ROWS - 1 || c === 0 || c === COLS - 1,
          });
        }
      }

      const idx = (r: number, c: number) => r * COLS + c;
      const dxStep = spanW / (COLS - 1);
      const dyStep = spanH / (ROWS - 1);
      const diagStep = Math.hypot(dxStep, dyStep);

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (c < COLS - 1) struts.push({ a: idx(r, c), b: idx(r, c + 1), rest: dxStep });
          if (r < ROWS - 1) struts.push({ a: idx(r, c), b: idx(r + 1, c), rest: dyStep });
          if (r < ROWS - 1 && c < COLS - 1) {
            struts.push({ a: idx(r, c), b: idx(r + 1, c + 1), rest: diagStep });
          }
        }
      }
    };

    const resize = () => {
      if (!section || !canvas) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(360, section.clientWidth);
      height = Math.max(480, section.clientHeight);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildMesh(width, height);
    };
    resize();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(section);
    window.addEventListener('resize', resize);

    const animate = () => {
      if (disposed) return;

      const cx = width * 0.5;
      const cy = height * 0.5;
      const stiffness = stiffnessRef.current;

      if (!reducedRef.current) {
        for (const n of nodes) {
          if (n.pinned) continue;
          // Home spring
          n.vx += (n.ox - n.x) * 0.045;
          n.vy += (n.oy - n.y) * 0.045;

          // Cursor pressure deflection
          const mdx = n.x - mouseRef.current.x;
          const mdy = n.y - mouseRef.current.y;
          const mDist = Math.hypot(mdx, mdy);
          if (mDist < 150 && mDist > 0.5) {
            const force = ((150 - mDist) / 150) * 1.9;
            n.vx += (mdx / mDist) * force;
            n.vy += (mdy / mDist) * force;
          }

          // Radial structural shockwave when CTA pressed
          if (impulseRef.current > 0.02) {
            const idxX = n.x - cx;
            const idxY = n.y - cy;
            const iDist = Math.max(12, Math.hypot(idxX, idxY));
            n.vx += (idxX / iDist) * impulseRef.current * 4.5;
            n.vy += (idxY / iDist) * impulseRef.current * 4.5;
          }

          n.vx *= DAMPING;
          n.vy *= DAMPING;
          n.x += n.vx;
          n.y += n.vy;
        }
        impulseRef.current *= 0.86;

        for (let iter = 0; iter < 4; iter++) {
          for (const s of struts) {
            const na = nodes[s.a];
            const nb = nodes[s.b];
            const dx = nb.x - na.x;
            const dy = nb.y - na.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 0.001) continue;
            const diff = ((dist - s.rest) / dist) * 0.5 * stiffness;
            const ox = dx * diff;
            const oy = dy * diff;
            if (!na.pinned) {
              na.x += ox;
              na.y += oy;
            }
            if (!nb.pinned) {
              nb.x -= ox;
              nb.y -= oy;
            }
          }
        }
      }

      ctx.clearRect(0, 0, width, height);

      // Blueprint outer datum frame
      ctx.strokeStyle = 'rgba(75, 85, 99, 0.35)';
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 6]);
      ctx.strokeRect(width * 0.08, height * 0.13, width * 0.84, height * 0.74);
      ctx.setLineDash([]);

      // Tension-colored architectural struts
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      for (const s of struts) {
        const na = nodes[s.a];
        const nb = nodes[s.b];
        const dist = Math.hypot(nb.x - na.x, nb.y - na.y);
        const strain = Math.min(1, Math.abs(dist - s.rest) / Math.max(1, s.rest * 0.25));
        ctx.strokeStyle =
          strain > 0.15
            ? `rgba(200, 90, 50, ${(0.35 + strain * 0.55).toFixed(2)})`
            : 'rgba(61, 53, 47, 0.24)';
        ctx.beginPath();
        ctx.moveTo(na.x, na.y);
        ctx.lineTo(nb.x, nb.y);
        ctx.stroke();
      }

      // Structural vertex pins
      for (const n of nodes) {
        ctx.fillStyle = n.pinned ? '#3D352F' : '#C85A32';
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.pinned ? 3.2 : 2.6, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reducedRef.current) {
        rafId = requestAnimationFrame(animate);
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, [prefersReducedMotion]);

  const fireStructure = useCallback(() => {
    impulseRef.current = 1.4;
    setIsPressed(true);
    setLoadCycles((c) => c + 1);
    onPressRef.current?.();
  }, []);

  const releaseStructure = useCallback(() => {
    setIsPressed(false);
  }, []);

  return (
    <section
      ref={sectionRef}
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        mouseRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      }}
      onPointerLeave={() => {
        mouseRef.current = { x: -9999, y: -9999 };
      }}
      className={[
        'relative w-full min-h-[680px] rounded-[2rem] overflow-hidden border border-[#C9BEAB] bg-[#EAE8E3] text-[#2D2520] px-8 py-10 md:px-14 md:py-12 flex flex-col justify-between',
        className,
      ]
        .join(' ')
        .trim()}
      data-component="COMP-111"
      role="region"
      aria-label="Architectural verlet tensegrity trigger studio"
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 block" />

      <header className="relative z-10 pointer-events-none flex flex-wrap items-center justify-between gap-4 border-b border-[#2D2520]/15 pb-5">
        <div className="flex items-center gap-3">
          <span className="h-3 w-3 bg-[#C85A32]" aria-hidden="true" />
          <span className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#8F3D1E]">
            COMP-111 · ARCHITECTURAL TENSEGRITY
          </span>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          {RIG_PRESETS.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPresetIdx(idx)}
              aria-pressed={presetIdx === idx}
              className="px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C85A32]"
              style={{
                borderColor: presetIdx === idx ? '#C85A32' : 'rgba(45,37,32,0.28)',
                backgroundColor: presetIdx === idx ? '#C85A32' : 'rgba(245,243,238,0.85)',
                color: presetIdx === idx ? '#FFFDF7' : '#2D2520',
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
      </header>

      <div className="relative z-10 pointer-events-none my-auto flex items-center justify-center py-8">
        <div
          data-preview-ready="true"
          data-reduced-motion={prefersReducedMotion ? 'true' : 'false'}
          role="button"
          tabIndex={0}
          aria-label={label}
          aria-pressed={isPressed}
          onPointerDown={fireStructure}
          onPointerUp={releaseStructure}
          onPointerLeave={releaseStructure}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fireStructure();
            }
          }}
          onKeyUp={releaseStructure}
          className="pointer-events-auto relative inline-flex items-center justify-center gap-3 border-2 border-[#2D2520] bg-[#F5F3EE]/95 backdrop-blur-sm px-10 py-5 cursor-pointer select-none shadow-[8px_8px_0px_#C85A32] transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C85A32]"
          style={{
            transform: isPressed ? 'translate(3px, 3px) scale(0.98)' : 'scale(1)',
          }}
        >
          <span className="h-2.5 w-2.5 border border-[#2D2520] bg-[#C85A32]" aria-hidden="true" />
          <span className="font-mono text-sm font-bold tracking-[0.18em] uppercase text-[#2D2520]">
            {label}
          </span>
        </div>
      </div>

      <footer className="relative z-10 pointer-events-none border-t border-[#2D2520]/15 pt-5 flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-[#52463E]">
        <span>7×11 cross-braced verlet truss · move pointer to deflect load</span>
        <span className="tabular-nums font-bold text-[#8F3D1E]">
          IMPULSE CYCLES: {String(loadCycles).padStart(2, '0')}
        </span>
      </footer>
    </section>
  );
}

export default COMP_111_ArchitecturalGridTrigger;
