import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-221 — God-Level Architectural Interface: "BlueprintAxis"
 *
 * Architectural interface with:
 *   • Three.js wireframe building blocks + spire with orthographic projection
 *   • Canvas 2D blueprint grid + vector field particles
 *   • Asymmetric Swiss architectural typography
 *   • Real idle / loading / empty / error states + keyboard navigation
 *   • Zero-prop standalone mounting
 */

interface COMP221Props {
  className?: string;
  status?: 'idle' | 'loading' | 'empty' | 'error';
  onAction?: (detail: Record<string, unknown>) => void;
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const STRUCTURES = [
  { id: 'str1', label: 'AXIS ONE', role: 'LOAD-BEARING FRAME', hue: '#e2e8f0', dist: 1.8 },
  { id: 'str2', label: 'AXIS TWO', role: 'CANTILEVER BEAM', hue: '#38bdf8', dist: 2.6 },
  { id: 'str3', label: 'AXIS THREE', role: 'TENSION CABLE', hue: '#94a3b8', dist: 3.4 },
  { id: 'str4', label: 'AXIS FOUR', role: 'FOUNDATION SLAB', hue: '#cbd5e1', dist: 4.2 },
];

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(mq.matches);
    setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export default function COMP221GodLevelArchitectural({
  className,
  status = 'idle',
  onAction,
}: COMP221Props) {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const reduced = useReducedMotion();
  const [cursor, setCursor] = useState({ x: 0.5, y: 0.5 });
  const [focused, setFocused] = useState<string | null>('str1');

  const cursorRef = useRef({ x: 0.5, y: 0.5 });
  const isScrollRef = useRef(isScrollMode);
  const scrollProgressRef = useRef(0);
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;
  isScrollRef.current = isScrollMode;
  scrollProgressRef.current = scrollProgress;
  const focusedRef = useRef<string | null>(focused);
  focusedRef.current = focused;

  useEffect(() => {
    if (!isScrollMode) return;
    const idx = Math.min(STRUCTURES.length - 1, Math.floor(scrollProgress * STRUCTURES.length));
    setFocused(STRUCTURES[idx].id);
    cursorRef.current = { x: 0.2 + scrollProgress * 0.6, y: 0.5 + Math.sin(scrollProgress * Math.PI * 2) * 0.22 };
  }, [isScrollMode, scrollProgress]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const threeRef = useRef<HTMLDivElement>(null);

  // Three.js orthographic wireframe architecture — initialized once
  useEffect(() => {
    const container = threeRef.current;
    if (!container) return;

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    const aspect = w / h;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-aspect * 4, aspect * 4, 4, -4, 0.1, 100);
    camera.position.set(6, 5.5, 8);
    camera.lookAt(0, 0.4, 0);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.inset = '0';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const grid = new THREE.GridHelper(22, 36, 0x38bdf8, 0x1e293b);
    grid.material.transparent = true;
    grid.material.opacity = 0.32;
    grid.position.y = -1.2;
    scene.add(grid);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const blockGeo = new THREE.BoxGeometry(1.15, 1.4, 1.15);
    const blockMeshes: { mesh: THREE.Mesh; id: string; baseY: number; floatSpeed: number; offset: number }[] = [];
    STRUCTURES.forEach((s, i) => {
      // <----INSERT YOUR CARD DESIGN----->
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(s.hue),
        wireframe: true,
        transparent: true,
        opacity: 0.55,
      });
      // <----3D-DESIGN OF YOUR CHOICE----->
      const m = new THREE.Mesh(blockGeo, mat);
      m.position.set((i - 1.5) * 2.1, 0, (i % 2 === 0 ? -0.4 : 0.4));
      scene.add(m);
      blockMeshes.push({ mesh: m, id: s.id, baseY: 0, floatSpeed: 0.0012 + i * 0.0003, offset: i * 1.4 });
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const spireGeo = new THREE.ConeGeometry(0.65, 3.4, 4);
    const spireMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      wireframe: true,
      transparent: true,
      opacity: 0.65,
    });
    const spire = new THREE.Mesh(spireGeo, spireMat);
    spire.position.set(0, 1.2, 0);
    scene.add(spire);

    const onResize = () => {
      const rw = Math.max(1, container.clientWidth);
      const rh = Math.max(1, container.clientHeight);
      const a = rw / rh;
      camera.left = -a * 4;
      camera.right = a * 4;
      camera.top = 4;
      camera.bottom = -4;
      camera.updateProjectionMatrix();
      renderer.setSize(rw, rh);
    };
    window.addEventListener('resize', onResize);

    let disposed = false;
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const dt = Math.min((now - last) / 16, 2);
      last = now;
      if (!reducedRef.current) {
        spire.rotation.y += 0.003 * dt;
        spire.position.y = 1.2 + Math.sin(now * 0.0018) * 0.25;
        blockMeshes.forEach(({ mesh, id, baseY, floatSpeed, offset }) => {
          const isSel = focusedRef.current === id;
          mesh.position.y = baseY + Math.sin(now * floatSpeed + offset) * 0.35;
          mesh.rotation.y += 0.002 * dt;
          mesh.scale.setScalar(isSel ? 1.28 : 1.0);
        });
        camera.position.x = 6 + (cursorRef.current.x - 0.5) * 2.2 + Math.sin(now * 0.0008) * 0.7;
        camera.position.y = 5.5 + (0.5 - cursorRef.current.y) * 1.4;
        camera.lookAt(0, 0.4, 0);
      }
      renderer.render(scene, camera);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      grid.geometry.dispose();
      grid.material.dispose();
      blockGeo.dispose();
      blockMeshes.forEach(({ mesh }) => (mesh.material as THREE.Material).dispose());
      spireGeo.dispose();
      spireMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Canvas 2D blueprint vector field (transparent clearRect so Three.js remains visible!)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 1;
    let h = 1;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, canvas.clientWidth);
      h = Math.max(1, canvas.clientHeight);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const particles = Array.from({ length: 48 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.00035,
      vy: (Math.random() - 0.5) * 0.00035,
      life: Math.random(),
      hue: 190 + Math.random() * 40,
    }));

    let disposed = false;
    let raf = 0;
    let last = performance.now();
    const step = 48;

    const loop = (now: number) => {
      if (disposed) return;
      const dt = Math.min((now - last) / 16, 2);
      last = now;
      ctx.clearRect(0, 0, w, h);

      // Subtle architectural blueprint grid
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.07)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      const cx = cursorRef.current.x;
      const cy = cursorRef.current.y;

      for (const p of particles) {
        if (!reducedRef.current) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.x < 0 || p.x > 1) p.vx *= -1;
          if (p.y < 0 || p.y > 1) p.vy *= -1;
          p.life = (p.life + 0.0015 * dt) % 1;
          const dx = cx - p.x;
          const dy = cy - p.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 0.001;
          if (dist < 0.14) {
            const force = (0.14 - dist) / 0.14;
            p.x -= (dx / dist) * force * 0.0012 * dt;
            p.y -= (dy / dist) * force * 0.0012 * dt;
          }
        }
        ctx.strokeStyle = `hsla(${p.hue}, 75%, 68%, ${0.4 + 0.3 * Math.sin(p.life * 4)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(p.x * w, p.y * h);
        ctx.lineTo(p.x * w + p.vx * 18000, p.y * h + p.vy * 18000);
        ctx.stroke();
      }
      if (!reducedRef.current) {
        raf = requestAnimationFrame(loop);
      }
    };
    raf = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const next = {
      x: (e.clientX - rect.left) / (rect.width || 1),
      y: (e.clientY - rect.top) / (rect.height || 1),
    };
    cursorRef.current = next;
    setCursor(next);
  }, []);

  const handleKey = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFocused(null);
        return;
      }
      const ids = STRUCTURES.map((s) => s.id);
      const idx = focused ? ids.indexOf(focused) : -1;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        setFocused(ids[(idx + 1) % ids.length]);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setFocused(ids[(idx - 1 + ids.length) % ids.length]);
      }
    },
    [focused]
  );

  const stateContent = useMemo(() => {
    if (status === 'loading') {
      return (
        <div className="relative z-20 flex flex-col items-center justify-center flex-1 text-center text-slate-300 p-8">
          <div className="w-24 h-1 mb-6 bg-slate-500/25 overflow-hidden">
            <div className="w-1/2 h-full bg-sky-300 animate-pulse" />
          </div>
          <h3 className="text-2xl font-bold tracking-tight text-slate-100 mb-2">BLUEPRINT LOADING</h3>
          <p className="text-slate-300 text-xs tracking-widest">Compiling wireframe geometry & axis vectors…</p>
        </div>
      );
    }
    if (status === 'empty') {
      return (
        <div className="relative z-20 flex flex-col items-center justify-center flex-1 text-center text-slate-300 p-8">
          <h3 className="text-2xl font-bold tracking-tight text-slate-100 mb-2">AXIS VOID</h3>
          <p className="text-slate-300 text-xs tracking-widest">No structural axes detected. Awaiting blueprint upload.</p>
          <button
            type="button"
            onClick={() => onAction?.({ action: 'reset' })}
            className="mt-6 px-6 py-2 border border-slate-400/40 hover:bg-slate-400/15 text-slate-200 text-xs tracking-widest transition-all"
          >
            UPLOAD BLUEPRINT
          </button>
        </div>
      );
    }
    if (status === 'error') {
      return (
        <div className="relative z-20 flex flex-col items-center justify-center flex-1 text-center text-red-400 p-8">
          <div className="w-14 h-14 rounded-full border-2 border-red-400 flex items-center justify-center mb-4 text-red-400 font-bold text-xl">!</div>
          <h3 className="text-2xl font-bold tracking-tight text-red-200 mb-2">ARCHITECTURAL BREACH</h3>
          <p className="text-red-300/75 text-xs tracking-widest">Structural integrity compromised. Frame collapsed.</p>
          <button
            type="button"
            onClick={() => onAction?.({ action: 'retry' })}
            className="mt-6 px-6 py-2 border border-red-400/50 hover:bg-red-500/15 text-red-200 text-xs tracking-widest transition-all"
          >
            REBUILD FRAME
          </button>
        </div>
      );
    }
    return null;
  }, [status, onAction]);

  const activeStructure = STRUCTURES.find((s) => s.id === focused);

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative w-full min-h-[250vh] overflow-x-clip bg-[#04070e]' : 'relative w-full'}
    >
    <section
      className={[
        isScrollMode
          ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-hidden bg-[#04070e] text-slate-100 selection:bg-[#38bdf8]/30 flex flex-col'
          : 'relative overflow-hidden w-full min-h-[700px] bg-[#04070e] text-slate-100 selection:bg-[#38bdf8]/30 flex flex-col',
        className,
      ].join(' ')}
      onPointerMove={handlePointerMove}
      onKeyDown={handleKey}
      tabIndex={0}
      role="region"
      aria-label="God-level architectural blueprint interface"
    >
      <svg className="absolute w-0 h-0 pointer-events-none" aria-hidden="true">
        <defs>
          <filter id="blueprintDistort" x="-30%" y="-30%" width="160%" height="160%">
            <feTurbulence type="turbulence" baseFrequency="0.01" numOctaves="3" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="6" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>

      {/* z-0 WebGL wireframe architecture + Canvas 2D vector grid */}
      <div ref={threeRef} className="absolute inset-0 w-full h-full z-0 pointer-events-none" aria-hidden="true" />
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 pointer-events-none" aria-hidden="true" />

      {stateContent ? (
        stateContent
      ) : (
        <div className="relative z-10 flex-1 w-full p-6 md:p-12 flex flex-col justify-between gap-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-4xl md:text-6xl font-black tracking-tighter text-white leading-none">
                BLUEPRINT<span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-300 via-slate-200 to-white">AXIS</span>
              </h1>
              <p className="mt-2 text-sky-300/85 text-xs tracking-[0.28em] uppercase font-mono">
                {isScrollMode
                  ? `SCROLL · ${String(Math.round(scrollProgress * 100)).padStart(2, '0')}% · ${activeStructure?.label ?? 'AXIS'}`
                  : 'ARCHITECTURAL INTERFACE · ORTHOGRAPHIC PROJECTION v2.9 · GRID Ω'}
              </p>
            </div>
            <div className="px-3.5 py-1.5 rounded border border-sky-400/35 bg-[#060c18]/80 text-xs font-mono text-sky-200">
              {activeStructure ? `${activeStructure.label} · ${activeStructure.dist.toFixed(1)}m` : 'ORTHO FREE'}
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-5 max-w-6xl w-full mx-auto">
            {STRUCTURES.map((structure) => {
              const isFocused = focused === structure.id;
              return (
                <button
                  key={structure.id}
                  type="button"
                  onMouseEnter={() => setFocused(structure.id)}
                  onClick={() => {
                    const next = focused === structure.id ? null : structure.id;
                    setFocused(next);
                    onAction?.({ action: 'select', axis: next });
                  }}
                  aria-pressed={isFocused}
                  aria-label={`Architectural axis ${structure.label}: ${structure.role}`}
                  className={[
                    'relative text-left overflow-hidden group cursor-pointer select-none',
                    'border rounded-[24px] p-6 bg-[#070c16]/65 backdrop-blur-md transition-all duration-300',
                    isFocused
                      ? 'border-sky-300/75 shadow-[0_0_32px_rgba(56,189,248,0.22)] bg-[#0c1626]/80'
                      : 'border-white/15 hover:border-white/35 hover:bg-[#0a1220]/75',
                  ].join(' ')}
                  style={{
                    transform: reduced ? 'none' : `scale(${isFocused ? 1.05 : 1}) rotate(${isFocused ? -1 : 0}deg)`,
                  }}
                >
                  <div
                    className="w-4 h-4 rounded-sm mb-4 border border-white/50"
                    style={{ background: structure.hue }}
                  />
                  <h3 className="text-lg font-bold tracking-tight text-white">{structure.label}</h3>
                  <p className="mt-1 text-[11px] text-sky-200/80 tracking-widest uppercase font-mono">
                    {structure.role}
                  </p>
                  <div className="mt-4 h-[1px] w-16 bg-white/25" />
                  <p className="mt-2 text-xs text-slate-300 leading-snug">
                    Structural axis {structure.dist.toFixed(1)} · load vector nominal
                  </p>
                </button>
              );
            })}
          </div>

          <div className="pt-4 border-t border-white/15 flex flex-wrap justify-between items-center gap-4">
            <div className="text-xs text-slate-300 tracking-widest uppercase font-mono">
              FRAME STATUS: {status.toUpperCase()} · ← → SELECT AXIS
            </div>
            <div className="flex gap-2">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className={`w-1.5 h-3.5 bg-sky-300/80 rounded-full ${reduced ? '' : 'animate-pulse'}`}
                  style={{ animationDelay: `${i * 0.15}s` }}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {!reduced && !isScrollMode && (
        <div
          className="absolute pointer-events-none z-30 w-3 h-3 rounded-full bg-sky-200/90 shadow-[0_0_15px_rgba(56,189,248,0.65)]"
          style={{
            left: `${cursor.x * 100}%`,
            top: `${cursor.y * 100}%`,
            transform: 'translate(-50%, -50%)',
          }}
          aria-hidden="true"
        />
      )}
    </section>
    </div>
  );
}
