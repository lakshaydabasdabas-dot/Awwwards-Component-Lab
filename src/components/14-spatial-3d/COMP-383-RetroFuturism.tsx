import { useRef, useState, useEffect, useCallback } from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-383 (COMP-208) — Retro-futurism (14-spatial-3d)
 *
 * A synthwave-inspired spatial interface: a glowing grid floor receding into a
 * starfield, a neon wireframe torus rotating at center, and a subtle CRT scanline overlay.
 */

// <----INSERT YOUR CARD DESIGN----->
const SECTORS = [
  {
    id: 'grid',
    label: 'SECTOR A',
    head: 'Neon Grid',
    body: 'A retreating synthwave floor with wireframe depth.',
    accent: '#00ffff',
    camPos: [0, 5.5, 11.5] as const,
  },
  {
    id: 'torus',
    label: 'SECTOR B',
    head: 'Wireframe Torus',
    body: 'Rotating magenta geometry at the event center.',
    accent: '#ff00ff',
    camPos: [2.8, 3.8, 9.5] as const,
  },
  {
    id: 'stars',
    label: 'SECTOR C',
    head: 'Deep Starfield',
    body: 'Parallax points receding into the digital void.',
    accent: '#ffffff',
    camPos: [-3.2, 4.6, 12.2] as const,
  },
  {
    id: 'hud',
    label: 'SECTOR D',
    head: 'Retro HUD',
    body: 'Framed monospaced readouts with CRT scanline feel.',
    accent: '#00ff88',
    camPos: [0, 7.2, 13.0] as const,
  },
] as const;

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export default function Comp208RetroFuturism({
  className = '',
}: { className?: string } = {}) {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const containerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [activeSector, setActiveSector] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  const activeSectorRef = useRef(0);
  const reducedMotionRef = useRef(false);
  const isScrollRef = useRef(isScrollMode);
  const scrollProgressRef = useRef(0);
  const pointerTargetRef = useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = useRef({ x: 0.5, y: 0.5 });

  isScrollRef.current = isScrollMode;
  scrollProgressRef.current = scrollProgress;

  useEffect(() => {
    if (!isScrollMode) return;
    const idx = Math.min(SECTORS.length - 1, Math.floor(scrollProgress * SECTORS.length));
    setActiveSector((prev) => (prev === idx ? prev : idx));
  }, [isScrollMode, scrollProgress]);

  useEffect(() => {
    activeSectorRef.current = activeSector;
  }, [activeSector]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setReducedMotion(mq.matches);
      reducedMotionRef.current = mq.matches;
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const handleKey = useCallback((e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') setActiveSector((i) => (i - 1 + SECTORS.length) % SECTORS.length);
    else if (e.key === 'ArrowRight') setActiveSector((i) => (i + 1) % SECTORS.length);
    else if (e.key.toLowerCase() === 'r') setActiveSector(0);
  }, []);

  useEffect(() => {
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [handleKey]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let disposed = false;
    let raf = 0;

    const width = container.clientWidth || 1024;
    const height = container.clientHeight || 760;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x05050a, 0.022);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
    camera.position.set(0, 5.5, 11.5);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.setClearColor(0x05050a, 1);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const gridHelper = new THREE.GridHelper(120, 60, 0x00ffff, 0x1a1a2e);
    gridHelper.position.y = -2.2;
    scene.add(gridHelper);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const starGeo = new THREE.BufferGeometry();
    const starCount = 700;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount * 3; i++) starPos[i] = (Math.random() - 0.5) * 160;
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.18 });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const torusGeo = new THREE.TorusGeometry(1.9, 0.65, 18, 84);
    const torusMat = new THREE.MeshBasicMaterial({
      color: 0xff00ff,
      wireframe: true,
    });
    const torus = new THREE.Mesh(torusGeo, torusMat);
    torus.position.set(-1.1, 0.2, 0);
    scene.add(torus);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const ringGeo = new THREE.RingGeometry(3.1, 3.35, 64);
    const ringMat1 = new THREE.MeshBasicMaterial({
      color: 0x00ffff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.4,
    });
    const ringMat2 = new THREE.MeshBasicMaterial({
      color: 0xff00ff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.32,
    });
    const ring1 = new THREE.Mesh(ringGeo, ringMat1);
    ring1.position.copy(torus.position);
    ring1.rotation.x = Math.PI / 2;
    scene.add(ring1);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const ring2 = new THREE.Mesh(ringGeo, ringMat2);
    ring2.position.copy(torus.position);
    ring2.rotation.x = Math.PI / 2.4;
    scene.add(ring2);

    const onResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    const targetCam = new THREE.Vector3();
    const t0 = performance.now();
    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      raf = requestAnimationFrame(animate);

      const t = (performance.now() - t0) * 0.001;
      const isReduced = reducedMotionRef.current;
      const speed = isReduced ? 0 : 1;
      const sector = SECTORS[activeSectorRef.current] ?? SECTORS[0];

      const target = pointerTargetRef.current;
      const smooth = smoothPointerRef.current;
      const tx = !isReduced && target.active ? target.x : 0.5;
      const ty = !isReduced && target.active ? target.y : 0.5;
      smooth.x += (tx - smooth.x) * 0.08;
      smooth.y += (ty - smooth.y) * 0.08;
      const sp = isScrollRef.current ? scrollProgressRef.current : 0;
      const px = isScrollRef.current
        ? Math.sin(sp * Math.PI * 2) * 0.45
        : isReduced ? 0 : smooth.x - 0.5;
      const py = isScrollRef.current
        ? (sp - 0.5) * 0.35
        : isReduced ? 0 : smooth.y - 0.5;

      targetCam.set(sector.camPos[0] + px * 2.4, sector.camPos[1] - py * 1.4, sector.camPos[2] - sp * 1.8);
      camera.position.lerp(targetCam, 0.06);
      camera.lookAt(-0.5 + px * 0.4, -py * 0.3, 0);

      torus.rotation.x = (t * 0.35 + py * 0.55) * speed;
      torus.rotation.y = (t * 0.55 + px * 0.75) * speed;
      torus.position.z = Math.sin(t * 0.75) * 0.6 * speed;
      ring1.rotation.z = t * 0.25 * speed;
      ring2.rotation.z = -t * 0.2 * speed;
      ring1.rotation.y = px * 0.3 * speed;
      ring2.rotation.y = -px * 0.25 * speed;
      ring1.position.y = torus.position.y + Math.sin(t * 0.5) * 0.3 * speed;
      ring2.position.y = torus.position.y - Math.sin(t * 0.5) * 0.3 * speed;
      stars.rotation.y = (t * 0.02 + px * 0.18) * speed;
      stars.rotation.x = py * 0.13 * speed;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      gridHelper.geometry.dispose();
      (Array.isArray(gridHelper.material)
        ? gridHelper.material.forEach((m) => m.dispose())
        : gridHelper.material.dispose());
      starGeo.dispose();
      starMat.dispose();
      torusGeo.dispose();
      torusMat.dispose();
      ringGeo.dispose();
      ringMat1.dispose();
      ringMat2.dispose();
      renderer.dispose();
    };
  }, []);

  const updatePointer = (clientX: number, clientY: number, el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current = {
      x: Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (clientY - rect.top) / rect.height)),
      active: true,
    };
  };

  const scrollPct = Math.round(scrollProgress * 100);

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative w-full min-h-[250vh] overflow-x-clip bg-[#05050a]' : 'relative w-full'}
    >
    <section
      ref={containerRef}
      role="region"
      aria-label="Retro-futurism interface"
      onPointerMove={(e) => updatePointer(e.clientX, e.clientY, e.currentTarget)}
      onMouseMove={(e) => updatePointer(e.clientX, e.clientY, e.currentTarget)}
      onPointerLeave={() => { pointerTargetRef.current.active = false; }}
      onMouseLeave={() => { pointerTargetRef.current.active = false; }}
      className={`${
        isScrollMode
          ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full bg-[#05050a] text-[#e0e0ff] overflow-hidden'
          : 'relative w-full min-h-[760px] bg-[#05050a] text-[#e0e0ff] overflow-hidden'
      } ${className}`}
    >
      <div className="absolute inset-0 z-0 pointer-events-none">
        <canvas ref={canvasRef} className="w-full h-full block" />
      </div>

      {/* Subtle CRT scanlines */}
      <div
        aria-hidden="true"
        className="absolute inset-0 z-[1] pointer-events-none opacity-25"
        style={{
          backgroundImage:
            'linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.28) 50%)',
          backgroundSize: '100% 4px',
        }}
      />

      <div className={`relative z-10 mx-auto max-w-7xl px-6 ${isScrollMode ? 'py-6 h-full flex flex-col justify-between' : 'py-12'}`}>
        <header className={`flex flex-col md:flex-row md:items-end justify-between gap-4 ${isScrollMode ? 'mb-5' : 'mb-10'}`}>
          <div>
            <p className="text-xs tracking-[0.3em] uppercase text-[#00ffff]/80 font-mono">
              {isScrollMode
                ? `SCROLL · ${String(scrollPct).padStart(2, '0')}% · ${SECTORS[activeSector].label}`
                : '14 · Spatial / 3D · Retro-futurism'}
            </p>
            <h1 className="text-5xl md:text-7xl font-bold tracking-tighter text-white mt-1 leading-[0.9]">
              NEON<span className="text-[#ff00ff]">VOID</span>
            </h1>
            <p className="mt-2 text-xs text-[#00ff88]/75 font-mono tracking-widest">
              synthwave · grid · wireframe · crt
            </p>
          </div>
          <div className="text-xs text-[#9ca3af] font-mono">
            <span>[←→] sectors · [R] reset</span>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Compact Left HUD selector */}
          <aside className="md:col-span-5 p-6 border-2 border-[#00ffff]/45 rounded-xl bg-[#0a0a12]/70 backdrop-blur-md shadow-[0_0_28px_rgba(0,255,255,0.14)]">
            <div className="flex items-center gap-2 mb-5">
              <span className="w-2 h-2 rounded-full bg-[#00ffff] animate-pulse" />
              <span className="text-xs font-bold text-[#00ffff] uppercase tracking-widest">
                HUD READOUT
              </span>
            </div>
            <div className="space-y-3 font-mono text-xs">
              {SECTORS.map((s, i) => {
                const active = i === activeSector;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setActiveSector(i)}
                    aria-pressed={active}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded border transition text-left focus:outline-none focus:ring-2 focus:ring-[#00ffff] ${
                      active
                        ? 'bg-[#00ffff]/15 border-[#00ffff] text-[#00ffff]'
                        : 'border-[#00ffff]/25 text-[#c7c7d9] hover:border-[#00ffff]/55'
                    }`}
                  >
                    <span className="font-bold">{s.label}</span>
                    <span className="text-[11px] opacity-85">{s.head}</span>
                    <span className="ml-auto text-[10px] opacity-70">{`0${i + 1}`}</span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right telemetry cards */}
          <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {SECTORS.map((s, i) => {
              const active = i === activeSector;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveSector(i)}
                  aria-pressed={active}
                  className={`text-left p-6 rounded-xl border transition-all duration-300 backdrop-blur-sm focus:outline-none focus:ring-2 focus:ring-white ${
                    active ? 'bg-white/10 scale-[1.02]' : 'border-white/12 bg-[#0a0a12]/40 hover:border-white/30'
                  }`}
                  style={{
                    borderColor: active ? s.accent : undefined,
                    boxShadow: active ? `0 0 32px ${s.accent}2a` : undefined,
                  }}
                >
                  <div className="flex items-center gap-2 mb-3">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: s.accent }} />
                    <span className="text-xs font-bold uppercase tracking-widest" style={{ color: s.accent }}>
                      {s.label}
                    </span>
                  </div>
                  <h2 className="text-xl font-bold text-white mb-2 leading-tight">{s.head}</h2>
                  <p className="text-sm text-[#c7c7d9] leading-relaxed">{s.body}</p>
                </button>
              );
            })}
          </div>
        </div>

        <footer className={`${isScrollMode ? 'mt-4 pt-4' : 'mt-14 pt-6'} flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[#9ca3af] font-mono border-t border-white/10`}>
          <p>COMP-383 · Retro-futurism · spatial · immersive</p>
          <p>prefers-reduced-motion: {reducedMotion ? 'on' : 'off'}</p>
        </footer>
      </div>
    </section>
    </div>
  );
}
