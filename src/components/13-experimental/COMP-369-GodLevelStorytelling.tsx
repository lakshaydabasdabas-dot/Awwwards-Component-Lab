import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-222 — God-Level Interactive Storytelling: "StoryThread"
 *
 * Interactive narrative interface with:
 *   • Three.js 3D story-thread CatmullRom curve + pulsing chapter nodes
 *   • Canvas 2D narrative particle field with pointer attraction
 *   • Asymmetric Swiss typography kinetics & clip-path active chapter band
 *   • Real idle / loading / empty / error states + keyboard navigation
 *   • Zero-prop standalone mounting
 */

interface COMP222Props {
  className?: string;
  status?: 'idle' | 'loading' | 'empty' | 'error';
  onAction?: (detail: Record<string, unknown>) => void;
}

// <----INSERT YOUR CARD DESIGN----->
const CHAPTERS = [
  { id: 'c1', num: '01', title: 'PROLOGUE', body: 'The signal emerged from the static.', hue: '#ff006e' },
  { id: 'c2', num: '02', title: 'ASCENT', body: 'We climbed the neon spire together.', hue: '#8338ec' },
  { id: 'c3', num: '03', title: 'CONVERGENCE', body: 'All threads met at the void.', hue: '#3a86ff' },
  { id: 'c4', num: '04', title: 'FRAGMENT', body: 'Memory is a broken mirror.', hue: '#06d6a0' },
  { id: 'c5', num: '05', title: 'RESOLUTION', body: 'The thread pulls taut at last.', hue: '#ffbe0b' },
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
export default function COMP222GodLevelStorytelling({
  className,
  status = 'idle',
  onAction,
}: COMP222Props) {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const reduced = useReducedMotion();
  const [cursor, setCursor] = useState({ x: 0.5, y: 0.5 });
  const [activeChapter, setActiveChapter] = useState<string | null>('c1');

  const cursorRef = useRef({ x: 0.5, y: 0.5 });
  const isScrollRef = useRef(isScrollMode);
  const scrollProgressRef = useRef(0);
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;
  isScrollRef.current = isScrollMode;
  scrollProgressRef.current = scrollProgress;
  const activeRef = useRef<string | null>(activeChapter);
  activeRef.current = activeChapter;

  useEffect(() => {
    if (!isScrollMode) return;
    const idx = Math.min(CHAPTERS.length - 1, Math.floor(scrollProgress * CHAPTERS.length));
    setActiveChapter(CHAPTERS[idx].id);
    cursorRef.current = { x: 0.2 + scrollProgress * 0.6, y: 0.5 + Math.sin(scrollProgress * Math.PI * 2) * 0.22 };
  }, [isScrollMode, scrollProgress]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const threeRef = useRef<HTMLDivElement>(null);

  // Three.js CatmullRom story thread — initialized once
  useEffect(() => {
    const container = threeRef.current;
    if (!container) return;

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(55, w / h, 0.1, 100);
    camera.position.set(0, 0, 7.2);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.inset = '0';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const curvePoints: THREE.Vector3[] = [];
    const segmentCount = 72;
    for (let i = 0; i <= segmentCount; i++) {
      const t = i / segmentCount;
      const angle = t * Math.PI * 3.5;
      const radius = 1.6 + Math.sin(t * Math.PI) * 1.4;
      curvePoints.push(
        new THREE.Vector3(Math.cos(angle) * radius, (t - 0.5) * 4.4, Math.sin(angle) * radius)
      );
    }
    const curve = new THREE.CatmullRomCurve3(curvePoints);
    // <----3D-DESIGN OF YOUR CHOICE----->
    const tubeGeo = new THREE.TubeGeometry(curve, segmentCount, 0.085, 16, false);
    const tubeMat = new THREE.MeshBasicMaterial({
      color: 0xc084fc,
      transparent: true,
      opacity: 0.52,
    });
    const tube = new THREE.Mesh(tubeGeo, tubeMat);
    scene.add(tube);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const nodeGeo = new THREE.SphereGeometry(0.24, 24, 24);
    const nodeMeshes: { mesh: THREE.Mesh; id: string; t: number }[] = [];
    CHAPTERS.forEach((chapter, i) => {
      const t = i / (CHAPTERS.length - 1);
      // <----INSERT YOUR CARD DESIGN----->
      const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(chapter.hue) });
      const m = new THREE.Mesh(nodeGeo, mat);
      m.position.copy(curve.getPoint(t));
      scene.add(m);
      nodeMeshes.push({ mesh: m, id: chapter.id, t });
    });

    const onResize = () => {
      const rw = Math.max(1, container.clientWidth);
      const rh = Math.max(1, container.clientHeight);
      camera.aspect = rw / rh;
      camera.updateProjectionMatrix();
      renderer.setSize(rw, rh);
    };
    window.addEventListener('resize', onResize);

    let disposed = false;
    let raf = 0;
    let last = performance.now();
    const yAxis = new THREE.Vector3(0, 1, 0);

    const loop = (now: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const dt = Math.min((now - last) / 16, 2);
      last = now;
      if (!reducedRef.current) {
        tube.rotation.y = isScrollRef.current ? scrollProgressRef.current * Math.PI * 2.2 : tube.rotation.y + 0.0025 * dt;
        tube.rotation.x = (cursorRef.current.y - 0.5) * 0.25;
        nodeMeshes.forEach(({ mesh, id, t }) => {
          const pt = curve.getPoint((t + now * 0.00012) % 1);
          mesh.position.copy(pt).applyAxisAngle(yAxis, tube.rotation.y);
          const isSel = activeRef.current === id;
          mesh.scale.setScalar((isSel ? 1.55 : 1.0) + Math.sin(now * 0.003 + t * 10) * 0.16);
        });
      }
      renderer.render(scene, camera);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      tubeGeo.dispose();
      tubeMat.dispose();
      nodeGeo.dispose();
      nodeMeshes.forEach(({ mesh }) => (mesh.material as THREE.Material).dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Canvas 2D narrative particle field — ref-driven cursor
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

    const particles = Array.from({ length: 58 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.00035,
      vy: (Math.random() - 0.5) * 0.00035,
      life: Math.random(),
      hue: 280 + Math.random() * 100,
    }));

    let disposed = false;
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      if (disposed) return;
      const dt = Math.min((now - last) / 16, 2);
      last = now;
      ctx.clearRect(0, 0, w, h);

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
          if (dist < 0.16) {
            const force = (0.16 - dist) / 0.16;
            p.x -= (dx / dist) * force * 0.0014 * dt;
            p.y -= (dy / dist) * force * 0.0014 * dt;
          }
        }
        ctx.fillStyle = `hsla(${p.hue}, 90%, 68%, ${0.42 + 0.25 * Math.sin(p.life * 5)})`;
        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, 1.8, 0, Math.PI * 2);
        ctx.fill();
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
        setActiveChapter(null);
        return;
      }
      const ids = CHAPTERS.map((c) => c.id);
      const idx = activeChapter ? ids.indexOf(activeChapter) : -1;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveChapter(ids[(idx + 1) % ids.length]);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveChapter(ids[(idx - 1 + ids.length) % ids.length]);
      }
    },
    [activeChapter]
  );

  const stateContent = useMemo(() => {
    if (status === 'loading') {
      return (
        <div className="relative z-20 flex flex-col items-center justify-center flex-1 text-center text-pink-300 p-8">
          <div className="w-16 h-16 mb-5 border-2 border-pink-400/35 border-t-pink-400 rounded-full animate-spin" />
          <h3 className="text-2xl font-bold tracking-tight text-pink-200 mb-2">NARRATIVE LOADING</h3>
          <p className="text-pink-300/75 text-xs tracking-widest">Weaving story thread & chapter geometry…</p>
        </div>
      );
    }
    if (status === 'empty') {
      return (
        <div className="relative z-20 flex flex-col items-center justify-center flex-1 text-center text-pink-300 p-8">
          <h3 className="text-2xl font-bold tracking-tight text-pink-200 mb-2">STORY VOID</h3>
          <p className="text-pink-300/70 text-xs tracking-widest">No chapters found. Awaiting first thread.</p>
          <button
            type="button"
            onClick={() => onAction?.({ action: 'reset' })}
            className="mt-6 px-6 py-2 border border-pink-400/40 hover:bg-pink-500/15 text-pink-200 text-xs tracking-widest transition-all"
          >
            BEGIN STORY
          </button>
        </div>
      );
    }
    if (status === 'error') {
      return (
        <div className="relative z-20 flex flex-col items-center justify-center flex-1 text-center text-red-400 p-8">
          <div className="w-14 h-14 rounded-full border-2 border-red-400 flex items-center justify-center mb-4 text-red-400 font-bold text-xl">!</div>
          <h3 className="text-2xl font-bold tracking-tight text-red-200 mb-2">NARRATIVE BREACH</h3>
          <p className="text-red-300/75 text-xs tracking-widest">Story thread snapped. Chapter lost.</p>
          <button
            type="button"
            onClick={() => onAction?.({ action: 'retry' })}
            className="mt-6 px-6 py-2 border border-red-400/50 hover:bg-red-500/15 text-red-200 text-xs tracking-widest transition-all"
          >
            REWEAVE THREAD
          </button>
        </div>
      );
    }
    return null;
  }, [status, onAction]);

  const active = CHAPTERS.find((c) => c.id === activeChapter);

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative w-full min-h-[250vh] overflow-x-clip bg-[#06040b]' : 'relative w-full'}
    >
    <section
      className={[
        isScrollMode
          ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-hidden bg-[#06040b] text-white selection:bg-[#ff006e]/30 flex flex-col'
          : 'relative overflow-hidden w-full min-h-[700px] bg-[#06040b] text-white selection:bg-[#ff006e]/30 flex flex-col',
        className,
      ].join(' ')}
      onPointerMove={handlePointerMove}
      onKeyDown={handleKey}
      tabIndex={0}
      role="region"
      aria-label="God-level interactive storytelling narrative interface"
    >
      <svg className="absolute w-0 h-0 pointer-events-none" aria-hidden="true">
        <defs>
          <filter id="narrativeDistort" x="-30%" y="-30%" width="160%" height="160%">
            <feTurbulence type="turbulence" baseFrequency="0.014" numOctaves="3" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="8" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>

      {/* z-0 WebGL curve + Canvas 2D particles */}
      <div ref={threeRef} className="absolute inset-0 w-full h-full z-0 pointer-events-none" aria-hidden="true" />
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 pointer-events-none" aria-hidden="true" />

      {stateContent ? (
        stateContent
      ) : (
        <div className="relative z-10 flex-1 w-full p-6 md:p-12 flex flex-col justify-between gap-6">
          <div>
            <h1 className="text-4xl md:text-6xl font-black tracking-tighter text-white leading-none">
              STORY<span className="text-transparent bg-clip-text bg-gradient-to-r from-pink-300 via-purple-400 to-blue-400">THREAD</span>
            </h1>
            <p className="mt-2 text-pink-300/85 text-xs tracking-[0.28em] uppercase font-mono">
              {isScrollMode
                ? `SCROLL · ${String(Math.round(scrollProgress * 100)).padStart(2, '0')}% · ${active ? `CHAPTER ${active.num}` : 'THREAD'}`
                : 'INTERACTIVE NARRATIVE · CHAPTER NAV v1.1 · THREAD Ω'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 max-w-5xl w-full mx-auto">
            {CHAPTERS.map((chapter) => {
              const isActive = activeChapter === chapter.id;
              return (
                <button
                  key={chapter.id}
                  type="button"
                  onMouseEnter={() => setActiveChapter(chapter.id)}
                  onClick={() => {
                    const next = activeChapter === chapter.id ? null : chapter.id;
                    setActiveChapter(next);
                    onAction?.({ action: 'chapter', id: next });
                  }}
                  aria-pressed={isActive}
                  aria-label={`Chapter ${chapter.title}: ${chapter.body}`}
                  className={[
                    'relative text-left overflow-hidden group cursor-pointer select-none',
                    'border rounded-[28px] p-6 md:p-7 bg-[#0b0714]/65 backdrop-blur-md transition-all duration-300',
                    isActive
                      ? 'border-white/55 shadow-[0_0_40px_rgba(255,255,255,0.16)] bg-[#120b20]/80'
                      : 'border-white/15 hover:border-white/35 hover:bg-[#100a1c]/75',
                  ].join(' ')}
                  style={{
                    transform: reduced ? 'none' : `scale(${isActive ? 1.04 : 1}) rotate(${isActive ? -1.5 : 0}deg)`,
                  }}
                >
                  <div className="flex items-center justify-between mb-4">
                    <div
                      className="w-3.5 h-3.5 rounded-full"
                      style={{ background: chapter.hue, boxShadow: `0 0 16px ${chapter.hue}` }}
                    />
                    <span className="text-[11px] font-mono text-slate-300">CH.{chapter.num}</span>
                  </div>
                  <h3 className="text-xl md:text-2xl font-black tracking-tight text-white leading-none">
                    {chapter.title}
                  </h3>
                  <div className="mt-3 h-[1px] w-16 bg-white/25" />
                  <p className="mt-3 text-sm text-slate-200 leading-relaxed">
                    {chapter.body}
                  </p>
                </button>
              );
            })}
          </div>

          <div
            className="pt-4 border-t border-white/15 overflow-hidden"
            style={{ clipPath: 'polygon(0 0, 100% 0, 100% 90%, 94% 100%, 0 100%)' }}
          >
            <div className="flex items-center justify-between w-full">
              <span
                className="text-xs font-bold tracking-widest uppercase font-mono"
                style={{ color: active?.hue ?? '#cbd5e1' }}
              >
                {active ? `ACTIVE CHAPTER ${active.num}: ${active.title}` : 'CHAPTERS STANDBY · ← → STEP'}
              </span>
              <div className="flex gap-2">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className={`w-1.5 h-3.5 rounded-full ${reduced ? '' : 'animate-pulse'}`}
                    style={{
                      background: active?.hue ?? '#94a3b8',
                      opacity: 0.75,
                      animationDelay: `${i * 0.15}s`,
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {!reduced && !isScrollMode && (
        <div
          className="absolute pointer-events-none z-30 w-3 h-3 rounded-full bg-pink-300/90 shadow-[0_0_18px_rgba(255,0,110,0.7)]"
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
