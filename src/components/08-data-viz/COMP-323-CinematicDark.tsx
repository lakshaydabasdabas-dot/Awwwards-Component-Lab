/**
 * COMP-125 · 08-data-viz · Cinematic dark interfaces
 * Conversion Button & Telemetry Builder — sub_5_w3
 *
 * A cinematic dark telemetry board: deep void background, a live Three.js
 * particle field visibly layered behind the content, rim-lit accent edges,
 * crisp typography, and interactive metric inspection.
 * Real interactive / loading / empty / error states, keyboard navigable,
 * responsive, prefers-reduced-motion aware.
 */
import * as React from 'react';
import * as THREE from 'three';

export interface Comp125CinematicDarkProps {
  mode?: 'interactive' | 'loading' | 'empty' | 'error';
  className?: string;
}

function useReducedMotion(): boolean {
  const [rm, setRm] = React.useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  React.useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setRm(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return rm;
}

// <----INSERT YOUR CHART DATA----->
const BASE_ROWS = [
  { id: 'conv', label: 'Conversion', value: '4.2%', delta: '+0.3 pts', good: true, detail: 'Checkout funnel completion across desktop and mobile cohorts.' },
  { id: 'sess', label: 'Sessions', value: '12,840', delta: '+12%', good: true, detail: 'Active verified telemetry streams over the trailing 24h window.' },
  { id: 'ctr', label: 'CTR', value: '2.8%', delta: '–0.1 pts', good: false, detail: 'Primary editorial hero click-through ratio vs. 7-day baseline.' },
  { id: 'bounce', label: 'Bounce', value: '41%', delta: '–5 pts', good: true, detail: 'Single-page exit rate following shader pre-warm optimisation.' },
];

const PARTICLE_COUNT = 220;

interface PointerTarget {
  x: number;
  y: number;
  active: boolean;
}

// <----INSERT YOUR CHART DATA----->
function ParticleField({
  boost,
  pointerTargetRef,
}: {
  boost: number;
  pointerTargetRef: React.RefObject<PointerTarget>;
}) {
  const reduced = useReducedMotion();
  const hostRef = React.useRef<HTMLDivElement>(null);
  const boostRef = React.useRef(boost);
  boostRef.current = boost;
  const smoothPointerRef = React.useRef({ x: 0.5, y: 0.5 });

  React.useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    let disposed = false;
    let raf = 0;

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(58, w / h, 0.1, 200);
    camera.position.z = 42;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const colors = new Float32Array(PARTICLE_COUNT * 3);
    const amber = new THREE.Color(0xf59e0b);
    const slate = new THREE.Color(0x94a3b8);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 110;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 70;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 55;
      const c = i % 4 === 0 ? amber : slate;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    // <----3D-DESIGN OF YOUR CHOICE----->
    const material = new THREE.PointsMaterial({
      size: 1.4,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      sizeAttenuation: true,
      depthWrite: false,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const points = new THREE.Points(geometry, material);
    scene.add(points);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    let frame = 0;
    const tick = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      frame += 1;
      const speed = 1 + boostRef.current * 0.4;
      const pTarget = pointerTargetRef.current;
      const pSmooth = smoothPointerRef.current;
      const tx = !reduced && pTarget.active ? pTarget.x : 0.5;
      const ty = !reduced && pTarget.active ? pTarget.y : 0.5;
      pSmooth.x += (tx - pSmooth.x) * 0.07;
      pSmooth.y += (ty - pSmooth.y) * 0.07;
      const ox = reduced ? 0 : pSmooth.x - 0.5;
      const oy = reduced ? 0 : pSmooth.y - 0.5;

      if (!reduced) {
        points.rotation.y = frame * 0.0008 * speed + ox * 0.45;
        points.rotation.x = Math.sin(frame * 0.0005) * 0.12 + oy * 0.35;
        camera.position.x = ox * 6.5;
        camera.position.y = -oy * 4.2;
        camera.lookAt(0, 0, 0);
        material.opacity = 0.65 + Math.sin(frame * 0.012) * 0.12 + (pTarget.active ? 0.08 : 0);
      }
      renderer.render(scene, camera);
      if (!reduced) {
        raf = requestAnimationFrame(tick);
      }
    };
    tick();

    const onResize = () => {
      if (disposed) return;
      const cw = Math.max(1, container.clientWidth);
      const ch = Math.max(1, container.clientHeight);
      camera.aspect = cw / ch;
      camera.updateProjectionMatrix();
      renderer.setSize(cw, ch);
    };
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [reduced, pointerTargetRef]);

  return <div ref={hostRef} className="absolute inset-0 w-full h-full z-0 pointer-events-none" aria-hidden="true" />;
}

// <----INSERT YOUR CHART DATA----->
export function Comp125CinematicDark({ mode = 'interactive', className }: Comp125CinematicDarkProps) {
  const reduced = useReducedMotion();
  const [selectedId, setSelectedId] = React.useState<string>('conv');
  const [syncCount, setSyncCount] = React.useState(0);
  const pointerTargetRef = React.useRef<PointerTarget>({ x: 0.5, y: 0.5, active: false });

  const updatePointer = React.useCallback((clientX: number, clientY: number, el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current.x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    pointerTargetRef.current.y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    pointerTargetRef.current.active = true;
  }, []);

  const clearPointer = React.useCallback(() => {
    pointerTargetRef.current.active = false;
  }, []);

  const pointerHandlers = React.useMemo(
    () => ({
      onPointerMove: (e: React.PointerEvent<HTMLElement>) => updatePointer(e.clientX, e.clientY, e.currentTarget),
      onMouseMove: (e: React.MouseEvent<HTMLElement>) => updatePointer(e.clientX, e.clientY, e.currentTarget),
      onPointerLeave: clearPointer,
      onMouseLeave: clearPointer,
    }),
    [updatePointer, clearPointer],
  );

  const selectedRow = BASE_ROWS.find((r) => r.id === selectedId) ?? BASE_ROWS[0];

  if (mode === 'loading') {
    return (
      <section {...pointerHandlers} className={['relative w-full rounded-3xl border border-white/10 bg-[#05060a] p-10 md:p-16 overflow-hidden text-[#fafafa]', className].filter(Boolean).join(' ')}>
        <ParticleField boost={0} pointerTargetRef={pointerTargetRef} />
        <div className="relative z-10 flex flex-col gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="rounded-2xl border border-white/10 bg-white/5 h-24 md:h-28 animate-pulse" style={{ animationDelay: `${i * 100}ms` }} />
          ))}
        </div>
      </section>
    );
  }

  if (mode === 'empty') {
    return (
      <section {...pointerHandlers} className={['relative w-full min-h-[520px] flex items-center justify-center rounded-3xl border border-white/10 bg-[#05060a] p-10 md:p-16 overflow-hidden text-center text-[#fafafa]', className].filter(Boolean).join(' ')}>
        <ParticleField boost={0} pointerTargetRef={pointerTargetRef} />
        <div className="relative z-10 flex flex-col items-center gap-4">
          <p className="text-[10px] font-medium tracking-[0.4em] uppercase text-[#94a3b8] mb-2">No signal</p>
          <h2 className="text-3xl md:text-5xl font-light leading-none text-[#fafafa] mb-3">Void board</h2>
          <p className="text-[#94a3b8] text-sm max-w-xs leading-relaxed mb-6">
            The cinematic field runs, but no telemetry has been received.
          </p>
          <button
            type="button"
            onClick={() => setSyncCount((c) => c + 1)}
            className="inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-amber-400/10 px-5 py-2 text-[10px] md:text-xs font-medium tracking-wider text-amber-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 hover:bg-amber-400/20"
          >
            Establish link
          </button>
        </div>
      </section>
    );
  }

  if (mode === 'error') {
    return (
      <section {...pointerHandlers} className={['relative w-full min-h-[520px] flex items-center justify-center rounded-3xl border border-white/10 bg-[#05060a] p-10 md:p-16 overflow-hidden text-center text-[#fafafa]', className].filter(Boolean).join(' ')}>
        <ParticleField boost={0} pointerTargetRef={pointerTargetRef} />
        <div className="relative z-10 flex flex-col items-center gap-4">
          <p className="text-[10px] font-medium tracking-[0.4em] uppercase text-rose-400 mb-2">Error</p>
          <h2 className="text-3xl md:text-5xl font-light leading-none text-[#fafafa] mb-3">Link lost</h2>
          <p className="text-[#94a3b8] text-sm max-w-xs leading-relaxed mb-6">
            Could not synchronise the telemetry board.
          </p>
          <button
            type="button"
            onClick={() => setSyncCount((c) => c + 1)}
            className="inline-flex items-center gap-2 rounded-full border border-rose-400/40 bg-rose-400/10 px-5 py-2 text-[10px] md:text-xs font-medium tracking-wider text-rose-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 hover:bg-rose-400/20"
          >
            Re-establish
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      {...pointerHandlers}
      className={[
        'relative w-full rounded-3xl border border-white/12 bg-[#05060a] p-10 md:p-16 overflow-hidden text-[#fafafa]',
        className,
      ].filter(Boolean).join(' ')}
    >
      <ParticleField boost={syncCount} pointerTargetRef={pointerTargetRef} />
      <div
        className="absolute inset-0 z-0 pointer-events-none bg-[radial-gradient(60%_60%_at_50%_40%,rgba(245,158,11,0.08)_0%,transparent_70%)]"
        aria-hidden="true"
      />
      <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
        <div className="max-w-md">
          <div className="flex items-center gap-2 mb-3">
            <span className={`w-2 h-2 rounded-full bg-amber-400 ${reduced ? '' : 'animate-pulse'}`} />
            <p className="text-[10px] md:text-xs font-medium tracking-[0.4em] uppercase text-[#cbd5e1]">
              System status: nominal {syncCount > 0 ? `· sync #${syncCount}` : ''}
            </p>
          </div>
          <h2 className="text-3xl md:text-5xl font-light leading-none tracking-tighter text-[#fafafa]">
            Night telemetry
          </h2>
          <p className="mt-3 text-[#94a3b8] text-sm leading-relaxed max-w-md">
            A dark cinematic interface with a live Three.js particle field behind the
            data. Rim-lit edges, warm amber indicators, ambient motion.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSyncCount((c) => c + 1)}
          className="inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-amber-400/10 px-5 py-2 text-[10px] md:text-xs font-medium tracking-wider text-amber-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 hover:bg-amber-400/20"
        >
          Synchronise
        </button>
      </div>

      <div className="relative z-10 grid grid-cols-1 md:grid-cols-4 gap-6">
        {BASE_ROWS.map((r) => {
          const isSelected = r.id === selectedId;
          return (
            <article
              key={r.id}
              className={`relative rounded-2xl border p-6 md:p-8 overflow-hidden transition-colors backdrop-blur-sm ${
                isSelected
                  ? 'border-amber-400/60 bg-white/[0.08]'
                  : 'border-white/12 bg-white/[0.04] hover:border-white/25'
              }`}
            >
              <div className="flex items-baseline gap-1.5 mb-1">
                <span className="text-xl md:text-2xl font-light text-[#fafafa] leading-none">{r.value}</span>
                <span className={`text-[10px] font-medium leading-none tracking-wide ${r.good ? 'text-amber-300' : 'text-rose-300'}`}>
                  {r.delta}
                </span>
              </div>
              <p className="text-[10px] md:text-xs font-medium tracking-[0.3em] uppercase text-white/60 mb-1">
                {r.label}
              </p>
              <button
                type="button"
                onClick={() => setSelectedId(r.id)}
                className={`mt-4 flex items-center gap-1.5 rounded border px-3 py-1.5 text-[10px] font-medium tracking-wide transition-all focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-400 ${
                  isSelected
                    ? 'border-amber-400/50 bg-amber-400/15 text-amber-200'
                    : 'border-white/15 bg-white/5 text-white/75 hover:bg-white/10 hover:text-white'
                }`}
                aria-label={`Inspect ${r.label}`}
                aria-pressed={isSelected}
              >
                {isSelected ? 'Selected' : 'Inspect'} <span aria-hidden="true">›</span>
              </button>
            </article>
          );
        })}
      </div>

      <div className="mt-12 relative z-10 border-t border-white/12 pt-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-[10px] font-medium tracking-[0.4em] uppercase text-amber-300 mb-2">
            Scan log · {selectedRow.label}
          </p>
          <p className="text-[#cbd5e1] text-sm leading-relaxed max-w-xl">
            {selectedRow.detail}
          </p>
        </div>
        <p className="text-[#94a3b8] text-xs leading-relaxed">
          Motion respects{' '}
          <code className="text-[#fafafa]">prefers-reduced-motion</code>.
        </p>
      </div>
    </section>
  );
}

export default Comp125CinematicDark;
