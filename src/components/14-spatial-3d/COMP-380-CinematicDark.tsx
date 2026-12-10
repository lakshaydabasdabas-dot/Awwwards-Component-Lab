import { useRef, useState, useEffect, useCallback } from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-380 (COMP-205) — Cinematic dark interfaces (14-spatial-3d)
 *
 * A moody, volumetric dark control-room interface. Deep blacks, floating glass
 * monolith panels, a slowly rotating emissive hero object, and drifting spotlights
 * give it an Awwwards-style cinematic dark aesthetic.
 */

// <----INSERT YOUR CARD DESIGN----->
const PANEL_DATA = [
  {
    title: 'Primary Signal',
    desc: 'Deep-space telemetry feed decrypted through a layered dark lattice.',
    accent: '#f5b971',
    emissive: 0x6b3e1b,
  },
  {
    title: 'Core Memory',
    desc: 'Volumetric state held in floating obsidian monoliths at rest.',
    accent: '#7aa3ff',
    emissive: 0x1e3a78,
  },
  {
    title: 'Event Horizon',
    desc: 'Cinematic threshold where interface meets immersive darkness.',
    accent: '#ff8fa3',
    emissive: 0x6d1e35,
  },
] as const;

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export default function Comp205CinematicDark({
  className = '',
}: { className?: string } = {}) {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const containerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [panelIndex, setPanelIndex] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  const panelIndexRef = useRef(0);
  const reducedMotionRef = useRef(false);
  const isScrollRef = useRef(isScrollMode);
  const scrollProgressRef = useRef(0);
  const pointerTargetRef = useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = useRef({ x: 0.5, y: 0.5 });

  isScrollRef.current = isScrollMode;
  scrollProgressRef.current = scrollProgress;

  useEffect(() => {
    if (!isScrollMode) return;
    const idx = Math.min(PANEL_DATA.length - 1, Math.floor(scrollProgress * PANEL_DATA.length));
    setPanelIndex((prev) => (prev === idx ? prev : idx));
  }, [isScrollMode, scrollProgress]);

  useEffect(() => {
    panelIndexRef.current = panelIndex;
  }, [panelIndex]);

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
    if (e.key === 'ArrowLeft') setPanelIndex((i) => (i - 1 + 3) % 3);
    else if (e.key === 'ArrowRight') setPanelIndex((i) => (i + 1) % 3);
    else if (e.key.toLowerCase() === 'r') setPanelIndex(0);
  }, []);

  const updatePointer = useCallback((clientX: number, clientY: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current.x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    pointerTargetRef.current.y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    pointerTargetRef.current.active = true;
  }, []);

  const clearPointer = useCallback(() => {
    pointerTargetRef.current.active = false;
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

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 720;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050507, 0.12);

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    camera.position.set(0, 0.9, 6.2);
    camera.lookAt(0, 0.3, 0);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.setClearColor(0x050507, 1);

    const ambient = new THREE.AmbientLight(0xffffff, 0.25);
    scene.add(ambient);

    const spotLight = new THREE.SpotLight(0xf5b971, 28, 30, 0.5, 0.6, 1.2);
    spotLight.position.set(3.2, 4.2, 4.5);
    scene.add(spotLight);

    const spotLight2 = new THREE.SpotLight(0x7aa3ff, 20, 30, 0.5, 0.6, 1.2);
    spotLight2.position.set(-3.2, 3.2, 5);
    scene.add(spotLight2);

    const rimLight = new THREE.PointLight(0xff8fa3, 8, 18);
    rimLight.position.set(0, 1.5, -2.5);
    scene.add(rimLight);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geo = new THREE.TorusKnotGeometry(0.95, 0.32, 128, 28);
    const heroMat = new THREE.MeshStandardMaterial({
      color: 0x161622,
      emissive: 0x422814,
      emissiveIntensity: 1.4,
      metalness: 0.78,
      roughness: 0.22,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const heroMesh = new THREE.Mesh(geo, heroMat);
    heroMesh.position.y = 0.65;
    scene.add(heroMesh);

    // <----INSERT YOUR CARD DESIGN----->
    const panelGeo = new THREE.BoxGeometry(1.45, 2.5, 0.1);
    const positions = [
      [-2.4, 0.3, -1.6],
      [0, 0.15, -2.1],
      [2.4, 0.3, -1.6],
    ];
    const monoliths: THREE.Mesh[] = positions.map((p, i) => {
      // <----3D-DESIGN OF YOUR CHOICE----->
      const m = new THREE.MeshStandardMaterial({
        color: 0x101018,
        metalness: 0.85,
        roughness: 0.18,
        emissive: PANEL_DATA[i].emissive,
        emissiveIntensity: i === 0 ? 1.2 : 0.25,
        transparent: true,
        opacity: 0.9,
      });
      // <----INSERT YOUR CARD DESIGN----->
      const panel = new THREE.Mesh(panelGeo, m);
      panel.position.set(p[0], p[1], p[2]);
      panel.lookAt(camera.position);
      scene.add(panel);
      return panel;
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const floorGeo = new THREE.PlaneGeometry(24, 24);
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x050507, roughness: 0.85, metalness: 0.15 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -2.0;
    scene.add(floor);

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

    const targetEmissive = new THREE.Color();
    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      raf = requestAnimationFrame(animate);

      const t = performance.now() * 0.001;
      const speed = reducedMotionRef.current ? 0 : 1;
      const activeIdx = panelIndexRef.current;

      const pTarget = pointerTargetRef.current;
      const pSmooth = smoothPointerRef.current;
      const tx = !reducedMotionRef.current && pTarget.active ? pTarget.x : 0.5;
      const ty = !reducedMotionRef.current && pTarget.active ? pTarget.y : 0.5;
      pSmooth.x += (tx - pSmooth.x) * 0.07;
      pSmooth.y += (ty - pSmooth.y) * 0.07;
      const scrollSp = isScrollRef.current ? scrollProgressRef.current : 0;
      const ox = isScrollRef.current
        ? (scrollSp - 0.5) * 0.9
        : reducedMotionRef.current ? 0 : pSmooth.x - 0.5;
      const oy = isScrollRef.current
        ? Math.sin(scrollSp * Math.PI * 2) * 0.25
        : reducedMotionRef.current ? 0 : pSmooth.y - 0.5;

      heroMesh.rotation.y = t * 0.22 * speed + ox * 0.85 + scrollSp * Math.PI * 1.4;
      heroMesh.rotation.x = Math.sin(t * 0.4) * 0.25 * speed + oy * 0.55;

      targetEmissive.setHex(PANEL_DATA[activeIdx].emissive);
      heroMat.emissive.lerp(targetEmissive, 0.05);

      monoliths.forEach((m, i) => {
        const mat = m.material as THREE.MeshStandardMaterial;
        const targetInt = i === activeIdx ? 1.35 : 0.2;
        mat.emissiveIntensity += (targetInt - mat.emissiveIntensity) * 0.18;
        const zBoost = isScrollRef.current && i === activeIdx ? 1.15 : 0;
        m.position.z = positions[i][2] + zBoost;
        m.position.y = positions[i][1] + Math.sin(t * 0.9 + i * 1.4) * 0.12 * speed;
      });

      camera.position.x = ox * 1.55;
      camera.position.y = 0.9 - oy * 0.75;
      camera.position.z = 5.4 - scrollSp * 1.2;
      camera.lookAt(ox * 0.25, 0.3 - oy * 0.15, 0);

      spotLight.position.x = Math.sin(t * 0.35) * 3.5 + ox * 2.2;
      spotLight.position.z = 4.2 + Math.cos(t * 0.22) * 1.5;
      spotLight2.position.x = -Math.cos(t * 0.28) * 3.0 - ox * 1.6;
      spotLight2.position.y = 3.2 - oy * 1.4;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      geo.dispose();
      heroMat.dispose();
      panelGeo.dispose();
      monoliths.forEach((m) => (m.material as THREE.Material).dispose());
      floorGeo.dispose();
      floorMat.dispose();
      renderer.dispose();
    };
  }, []);

  const scrollPct = Math.round(scrollProgress * 100);

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative w-full min-h-[250vh] overflow-x-clip bg-[#050507]' : 'relative w-full'}
    >
    <section
      ref={containerRef}
      onPointerMove={(e) => updatePointer(e.clientX, e.clientY)}
      onMouseMove={(e) => updatePointer(e.clientX, e.clientY)}
      onPointerLeave={clearPointer}
      onMouseLeave={clearPointer}
      role="region"
      aria-label="Cinematic dark interface"
      className={`${
        isScrollMode
          ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full flex flex-col justify-between bg-[#050507] text-[#e8e8f0] overflow-hidden'
          : 'relative w-full min-h-[720px] flex flex-col justify-between bg-[#050507] text-[#e8e8f0] overflow-hidden'
      } ${className}`}
    >
      <div className="absolute inset-0 z-0 pointer-events-none">
        <canvas ref={canvasRef} className="w-full h-full block" />
      </div>

      {/* Subtle edge vignette without occluding center canvas */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none z-[1] bg-[radial-gradient(circle_at_center,transparent_40%,rgba(3,3,5,0.75)_95%)]"
      />

      <div className={`relative z-10 mx-auto flex w-full max-w-6xl flex-col justify-between px-6 ${isScrollMode ? 'h-full py-6 md:py-8' : 'min-h-[720px] py-10'}`}>
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs tracking-[0.28em] uppercase text-[#f5b971]/85 font-mono">
              {isScrollMode
                ? `SCROLL · ${String(scrollPct).padStart(2, '0')}% · MONOLITH 0${panelIndex + 1}/0${PANEL_DATA.length}`
                : '14 · Spatial / 3D · Cinematic dark'}
            </p>
            <h2 className="text-3xl md:text-5xl font-semibold tracking-tight text-[#e8e8f0] mt-1">
              Nocturne Console
            </h2>
          </div>
          <div className="flex items-center gap-3 text-xs text-[#9ca3af] font-mono">
            <span className="flex items-center gap-1.5 text-[#f5b971]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#f5b971]" />
              active
            </span>
            <span>[←→] panels · [R] reset</span>
          </div>
        </header>

        <div className={`mt-auto ${isScrollMode ? 'pt-12' : 'pt-36'}`}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {PANEL_DATA.map((p, i) => {
              const active = i === panelIndex;
              return (
                <button
                  key={p.title}
                  type="button"
                  onClick={() => setPanelIndex(i)}
                  aria-pressed={active}
                  className={`text-left relative rounded-xl border p-6 backdrop-blur-md transition-all duration-300 ease-out focus:outline-none focus:ring-2 focus:ring-[#f5b971] ${
                    active
                      ? 'bg-[#10101a]/80 shadow-[0_0_35px_rgba(245,185,113,0.12)]'
                      : 'border-white/10 bg-[#0b0b12]/55 hover:border-white/25'
                  }`}
                  style={{
                    borderColor: active ? p.accent : undefined,
                  }}
                >
                  <span
                    className="inline-block mb-3 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border"
                    style={{
                      color: p.accent,
                      borderColor: `${p.accent}44`,
                      backgroundColor: `${p.accent}18`,
                    }}
                  >
                    panel 0{i + 1}
                  </span>
                  <h3 className="text-lg font-semibold text-[#e8e8f0] mb-1.5">{p.title}</h3>
                  <p className="text-sm text-[#9ca3af] leading-relaxed">{p.desc}</p>
                  <div className="mt-4 h-[1px] bg-white/10" />
                  <p className="text-[11px] font-mono tracking-widest mt-2.5" style={{ color: p.accent }}>
                    {active ? 'MONOLITH FOCUSED' : `CLICK OR [←→] TO FOCUS`}
                  </p>
                </button>
              );
            })}
          </div>

          <footer className="mt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[#6b7280] font-mono border-t border-white/10 pt-5">
            <p>COMP-380 · Cinematic dark interface · volumetric monoliths</p>
            <p>prefers-reduced-motion: {reducedMotion ? 'on' : 'off'}</p>
          </footer>
        </div>
      </div>
    </section>
    </div>
  );
}
