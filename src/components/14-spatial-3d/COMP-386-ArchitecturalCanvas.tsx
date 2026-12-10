import { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-386 (COMP-211) — Architectural Interfaces (14-spatial-3d)
 *
 * A clean, structural 3D architectural canvas inspired by contemporary
 * architecture studio sites. Extruded building-like forms sit on a
 * gridded ground plane with directional sunlight and soft ambient fill.
 *
 * Keyboard: [1-4] focus architectural cluster, [R] reset camera, [Esc] pause drift
 * Responsive: ResizeObserver updates camera & renderer cleanly
 */

// <----INSERT YOUR CHART DATA----->
const CLUSTERS = [
  { name: 'NORTH PAVILION', angle: -0.65, accent: '#e07a5f', color: 0xeae6df },
  { name: 'CENTRAL TOWER', angle: 0.15, accent: '#5b8def', color: 0xcbd5e1 },
  { name: 'EAST CANTILEVER', angle: 1.45, accent: '#e07a5f', color: 0xe07a5f },
  { name: 'WEST ATRIUM', angle: 3.1, accent: '#81b29a', color: 0x81b29a },
] as const;

interface Props {
  className?: string;
  height?: string;
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export default function Comp211ArchitecturalCanvas({
  className = '',
  height = '680px',
}: Props) {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const containerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [activeCluster, setActiveCluster] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const pausedRef = useRef(false);
  const reducedRef = useRef(false);
  const isScrollRef = useRef(isScrollMode);
  const scrollProgressRef = useRef(0);
  const dragRef = useRef({ down: false, startX: 0, baseYaw: 0.35, targetYaw: 0.35, currentYaw: 0.35, zoom: 15.5, targetZoom: 15.5, ptrX: 0, ptrY: 0 });

  isScrollRef.current = isScrollMode;
  scrollProgressRef.current = scrollProgress;

  useEffect(() => {
    if (!isScrollMode) return;
    const idx = Math.min(CLUSTERS.length - 1, Math.floor(scrollProgress * CLUSTERS.length));
    setActiveCluster((prev) => (prev === idx ? prev : idx));
  }, [isScrollMode, scrollProgress]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setReducedMotion(mq.matches);
      reducedRef.current = mq.matches;
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const focusCluster = useCallback((idx: number) => {
    setActiveCluster(idx);
    dragRef.current.targetYaw = CLUSTERS[idx].angle;
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let disposed = false;
    let raf = 0;

    const width = container.clientWidth || 960;
    const heightPx = container.clientHeight || 680;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0d1117);
    scene.fog = new THREE.Fog(0x0d1117, 14, 48);

    const camera = new THREE.PerspectiveCamera(42, width / heightPx, 0.1, 100);
    camera.position.set(0, 7.5, 15.5);
    camera.lookAt(0, 1.4, 0);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, heightPx, false);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const ambient = new THREE.AmbientLight(0xffffff, 0.42);
    scene.add(ambient);

    const sun = new THREE.DirectionalLight(0xfff4e6, 1.45);
    sun.position.set(9, 14, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    sun.shadow.camera.left = -16;
    sun.shadow.camera.right = 16;
    sun.shadow.camera.top = 16;
    sun.shadow.camera.bottom = -16;
    scene.add(sun);

    const fill = new THREE.DirectionalLight(0x5b8def, 0.55);
    fill.position.set(-10, 5, -7);
    scene.add(fill);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const grid = new THREE.GridHelper(44, 44, 0x30363d, 0x161b22);
    grid.position.y = 0.01;
    scene.add(grid);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const groundGeo = new THREE.PlaneGeometry(46, 46);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x11161d,
      roughness: 0.85,
      metalness: 0.1,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const specs = [
      { x: -6.5, z: -3.2, count: 5, color: CLUSTERS[0].color },
      { x: 0.4, z: -4.2, count: 7, color: CLUSTERS[1].color },
      { x: 6.8, z: -1.8, count: 5, color: CLUSTERS[2].color },
      { x: -2.8, z: 4.8, count: 6, color: CLUSTERS[3].color },
    ];

    const createdGeos: THREE.BufferGeometry[] = [];
    const createdMats: THREE.Material[] = [];

    specs.forEach(({ x, z, count, color }, gIdx) => {
      // <----3D-DESIGN OF YOUR CHOICE----->
      const group = new THREE.Group();
      group.position.set(x, 0, z);
      const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.38, metalness: 0.18 });
      createdMats.push(mat);

      for (let i = 0; i < count; i++) {
        const h = 1.6 + ((i * 1.37 + gIdx * 0.7) % 4.8);
        const w = 0.95 + ((i * 0.43) % 1.0);
        const d = 0.95 + ((i * 0.61) % 1.0);
        // <----3D-DESIGN OF YOUR CHOICE----->
        const geo = new THREE.BoxGeometry(w, h, d);
        createdGeos.push(geo);
        const mesh = new THREE.Mesh(geo, mat);
        const angle = (i / count) * Math.PI * 2;
        const rad = 0.9 + (i % 2) * 0.9;
        mesh.position.set(Math.cos(angle) * rad, h / 2, Math.sin(angle) * rad);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);
      }
      scene.add(group);
    });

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

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      raf = requestAnimationFrame(animate);

      const d = dragRef.current;
      if (isScrollRef.current) {
        const sp = scrollProgressRef.current;
        d.targetYaw = -0.65 + sp * Math.PI * 1.45;
        d.targetZoom = 16.5 - Math.sin(sp * Math.PI) * 4.5;
      } else if (!d.down && !pausedRef.current && !reducedRef.current) {
        d.targetYaw += 0.002;
      }
      d.currentYaw += (d.targetYaw - d.currentYaw) * 0.17;
      d.zoom += (d.targetZoom - d.zoom) * 0.18;

      camera.position.x = Math.sin(d.currentYaw + d.ptrX * 0.22) * d.zoom;
      camera.position.z = Math.cos(d.currentYaw + d.ptrX * 0.22) * d.zoom;
      camera.position.y = 6.8 - d.ptrY * 1.4;
      camera.lookAt(d.ptrX * 0.6, 1.8, 0);

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      grid.geometry.dispose();
      (Array.isArray(grid.material)
        ? grid.material.forEach((m) => m.dispose())
        : grid.material.dispose());
      groundGeo.dispose();
      groundMat.dispose();
      createdGeos.forEach((g) => g.dispose());
      createdMats.forEach((m) => m.dispose());
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '1' && e.key <= '4') {
        focusCluster(Number(e.key) - 1);
      } else if (e.key.toLowerCase() === 'r') {
        setActiveCluster(0);
        setPaused(false);
        dragRef.current.targetYaw = 0.35;
        dragRef.current.targetZoom = 15.5;
      } else if (e.key === 'Escape') {
        setPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [focusCluster]);

  const scrollPct = Math.round(scrollProgress * 100);

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative w-full min-h-[250vh] overflow-x-clip bg-[#0d1117]' : 'relative w-full'}
    >
    <section
      ref={containerRef}
      role="region"
      aria-label="Architectural 3D canvas"
      onMouseDown={(e) => {
        dragRef.current.down = true;
        dragRef.current.startX = e.clientX;
        dragRef.current.baseYaw = dragRef.current.targetYaw;
      }}
      onMouseMove={(e) => {
        const rect = containerRef.current?.getBoundingClientRect();
        if (rect && rect.width && rect.height && !reducedRef.current) {
          dragRef.current.ptrX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
          dragRef.current.ptrY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
        }
        if (!dragRef.current.down) return;
        const dx = e.clientX - dragRef.current.startX;
        dragRef.current.targetYaw = dragRef.current.baseYaw - dx * 0.006;
      }}
      onMouseUp={() => {
        dragRef.current.down = false;
      }}
      onMouseLeave={() => {
        dragRef.current.down = false;
        dragRef.current.ptrX = 0;
        dragRef.current.ptrY = 0;
      }}
      onWheel={
        isScrollMode
          ? undefined
          : (e) => {
              dragRef.current.targetZoom = Math.min(Math.max(dragRef.current.targetZoom + e.deltaY * 0.012, 8), 24);
            }
      }
      style={isScrollMode ? undefined : { width: '100%', minHeight: height }}
      className={`${
        isScrollMode
          ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-hidden bg-[#0d1117] text-[#eae6df]'
          : 'relative overflow-hidden bg-[#0d1117] text-[#eae6df] cursor-grab active:cursor-grabbing'
      } ${className}`}
    >
      <div className="absolute inset-0 z-0">
        <canvas ref={canvasRef} className="w-full h-full block" />
      </div>

      <div className={`relative z-10 flex flex-col justify-between p-6 md:p-10 pointer-events-none ${isScrollMode ? 'h-full' : 'min-h-[680px]'}`}>
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#e07a5f]">
              {isScrollMode
                ? `SCROLL · ${String(scrollPct).padStart(2, '0')}% · YAW ORBIT`
                : 'ATELIER SPATIAL · COMP-386'}
            </p>
            <h2 className="mt-1.5 text-3xl md:text-5xl font-bold tracking-tight text-[#eae6df]">
              Massing Study 04
            </h2>
            <p className="mt-1 text-xs font-mono uppercase tracking-widest text-slate-400">
              {CLUSTERS[activeCluster].name}
            </p>
          </div>

          <div className="pointer-events-auto flex flex-wrap gap-2">
            {CLUSTERS.map((c, idx) => {
              const active = idx === activeCluster;
              return (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => focusCluster(idx)}
                  aria-pressed={active}
                  className={`rounded-full border px-3 py-1.5 text-[10px] font-mono uppercase tracking-widest transition ${
                    active
                      ? 'border-[#e07a5f] bg-[#e07a5f]/20 text-white'
                      : 'border-white/15 bg-[#0d1117]/75 text-slate-300 hover:border-white/40'
                  }`}
                >
                  0{idx + 1} · {c.name}
                </button>
              );
            })}
          </div>
        </header>

        <footer className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-[10px] font-mono uppercase tracking-[0.22em] text-slate-400">
            Drag to orbit · Scroll to zoom · [1-4] clusters · {reducedMotion ? 'Static' : paused ? 'Paused' : 'Orbiting'}
          </p>
          <div className="pointer-events-auto flex gap-2">
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="rounded border border-white/15 bg-[#0d1117]/80 px-3 py-1 text-[10px] font-mono uppercase tracking-widest text-slate-200 hover:border-white/40"
            >
              {paused ? 'Resume' : 'Pause'}
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveCluster(0);
                setPaused(false);
                dragRef.current.targetYaw = 0.35;
                dragRef.current.targetZoom = 15.5;
              }}
              className="rounded border border-white/15 bg-[#0d1117]/80 px-3 py-1 text-[10px] font-mono uppercase tracking-widest text-slate-200 hover:border-white/40"
            >
              [R] Reset
            </button>
          </div>
        </footer>
      </div>
    </section>
    </div>
  );
}
