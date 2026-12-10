import { type MouseEvent as ReactMouseEvent, useRef, useState, useEffect, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-385 (COMP-210) — Spatial and 3D interfaces (14-spatial-3d)
 *
 * A full spatial navigation interface: an explorable 3D gallery of floating
 * artifact nodes connected by luminous edges, driven by OrbitControls.
 */

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const ARTIFACTS = [
  {
    id: 'aether',
    name: 'Aether Core',
    type: 'Energy Node',
    desc: 'A suspended plasma core radiating cyan spatial resonance.',
    accent: '#00e5ff',
    threeColor: 0x00e5ff,
    pos: [-3.8, 0.9, -1.5] as const,
  },
  {
    id: 'void',
    name: 'Void Prism',
    type: 'Matter Anchor',
    desc: 'Magenta crystalline anchor holding the spatial lattice open.',
    accent: '#ff3da5',
    threeColor: 0xff3da5,
    pos: [2.8, -0.9, -2.6] as const,
  },
  {
    id: 'flux',
    name: 'Flux Relay',
    type: 'Signal Hub',
    desc: 'Solar amber relay station routing telemetry between layers.',
    accent: '#ffb800',
    threeColor: 0xffb800,
    pos: [-0.8, 2.5, -3.4] as const,
  },
  {
    id: 'echo',
    name: 'Echo Beacon',
    type: 'Memory Store',
    desc: 'Rose-hued beacon storing spatial waypoints and traces.',
    accent: '#ff8fa3',
    threeColor: 0xff8fa3,
    pos: [3.6, 1.2, -0.6] as const,
  },
] as const;

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export default function Comp210Spatial3D({
  className = '',
}: { className?: string } = {}) {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const viewportRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [activeNode, setActiveNode] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  const activeNodeRef = useRef(0);
  const reducedMotionRef = useRef(false);
  const isScrollRef = useRef(isScrollMode);
  const scrollProgressRef = useRef(0);
  const targetLookRef = useRef(new THREE.Vector3(...ARTIFACTS[0].pos));
  const pointerTargetRef = useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = useRef({ x: 0.5, y: 0.5 });

  isScrollRef.current = isScrollMode;
  scrollProgressRef.current = scrollProgress;

  useEffect(() => {
    if (!isScrollMode) return;
    const idx = Math.min(ARTIFACTS.length - 1, Math.floor(scrollProgress * ARTIFACTS.length));
    setActiveNode((prev) => (prev === idx ? prev : idx));
  }, [isScrollMode, scrollProgress]);

  useEffect(() => {
    activeNodeRef.current = activeNode;
    const p = ARTIFACTS[activeNode].pos;
    targetLookRef.current.set(p[0], p[1], p[2]);
  }, [activeNode]);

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
    if (e.key >= '1' && e.key <= '4') setActiveNode(Number(e.key) - 1);
    else if (e.key.toLowerCase() === 'r') setActiveNode(0);
    else if (e.key === 'ArrowLeft') setActiveNode((i) => (i - 1 + ARTIFACTS.length) % ARTIFACTS.length);
    else if (e.key === 'ArrowRight') setActiveNode((i) => (i + 1) % ARTIFACTS.length);
  }, []);

  useEffect(() => {
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [handleKey]);

  useEffect(() => {
    const viewport = viewportRef.current;
    const canvas = canvasRef.current;
    if (!viewport || !canvas) return;

    let disposed = false;
    let raf = 0;

    const width = viewport.clientWidth || 680;
    const height = viewport.clientHeight || 560;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x03050a, 0.032);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 200);
    camera.position.set(0, 1.8, 12.5);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.setClearColor(0x03050a, 1);

    const ambient = new THREE.AmbientLight(0xffffff, 0.45);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.0);
    keyLight.position.set(6, 10, 8);
    scene.add(keyLight);

    const fillLight = new THREE.PointLight(0x38bdf8, 18, 30);
    fillLight.position.set(-6, -3, 5);
    scene.add(fillLight);

    // Subtle spatial reference grid
    // <----3D-DESIGN OF YOUR CHOICE----->
    const grid = new THREE.GridHelper(32, 24, 0x1e293b, 0x0f172a);
    grid.position.y = -3.2;
    scene.add(grid);

    // Connection edges between artifacts
    // <----3D-DESIGN OF YOUR CHOICE----->
    const lineMaterial = new THREE.LineBasicMaterial({
      color: 0x475569,
      transparent: true,
      opacity: 0.55,
    });
    const linePoints: number[] = [];
    for (let i = 0; i < ARTIFACTS.length; i++) {
      const a = ARTIFACTS[i].pos;
      const b = ARTIFACTS[(i + 1) % ARTIFACTS.length].pos;
      const c = ARTIFACTS[(i + 2) % ARTIFACTS.length].pos;
      linePoints.push(a[0], a[1], a[2], b[0], b[1], b[2]);
      linePoints.push(a[0], a[1], a[2], c[0], c[1], c[2]);
    }
    // <----3D-DESIGN OF YOUR CHOICE----->
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePoints, 3));
    const lines = new THREE.LineSegments(lineGeo, lineMaterial);
    scene.add(lines);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const nodeGeo = new THREE.IcosahedronGeometry(0.68, 1);
    const ringGeo = new THREE.RingGeometry(0.92, 1.04, 48);

    const nodes: THREE.Mesh[] = [];
    const rings: THREE.Mesh[] = [];

    ARTIFACTS.forEach((a, i) => {
      // <----3D-DESIGN OF YOUR CHOICE----->
      const mat = new THREE.MeshStandardMaterial({
        color: a.threeColor,
        emissive: a.threeColor,
        emissiveIntensity: 0.55,
        metalness: 0.55,
        roughness: 0.22,
        flatShading: true,
      });
      // <----3D-DESIGN OF YOUR CHOICE----->
      const node = new THREE.Mesh(nodeGeo, mat);
      node.position.set(a.pos[0], a.pos[1], a.pos[2]);
      node.userData = { baseY: a.pos[1], idx: i };
      scene.add(node);
      nodes.push(node);

      // <----3D-DESIGN OF YOUR CHOICE----->
      const rMat = new THREE.MeshBasicMaterial({
        color: a.threeColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.45,
      });
      const ring = new THREE.Mesh(ringGeo, rMat);
      ring.position.set(a.pos[0], a.pos[1], a.pos[2]);
      ring.rotation.x = Math.PI / 2.2;
      scene.add(ring);
      rings.push(ring);
    });

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 4;
    controls.maxDistance = 32;
    controls.enableZoom = !isScrollRef.current;

    const onResize = () => {
      if (!viewport || disposed) return;
      const w = viewport.clientWidth;
      const h = viewport.clientHeight;
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(viewport);

    const t0 = performance.now();
    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      raf = requestAnimationFrame(animate);

      const t = (performance.now() - t0) * 0.001;
      const speed = reducedMotionRef.current ? 0 : 1;
      const selected = activeNodeRef.current;

      const pTarget = pointerTargetRef.current;
      const pSmooth = smoothPointerRef.current;
      const tx = pTarget.active ? pTarget.x : 0.5;
      const ty = pTarget.active ? pTarget.y : 0.5;
      const lerp = reducedMotionRef.current ? 1 : 0.1;
      pSmooth.x += (tx - pSmooth.x) * lerp;
      pSmooth.y += (ty - pSmooth.y) * lerp;
      const sp = isScrollRef.current ? scrollProgressRef.current : 0;
      controls.enableZoom = !isScrollRef.current;
      const px = isScrollRef.current ? Math.sin(sp * Math.PI * 2) * 0.45 : reducedMotionRef.current ? 0 : pSmooth.x - 0.5;
      const py = isScrollRef.current ? (sp - 0.5) * 0.35 : reducedMotionRef.current ? 0 : pSmooth.y - 0.5;

      scene.rotation.y = px * 0.25 + sp * Math.PI * 0.7;
      scene.rotation.x = py * 0.26;
      fillLight.position.x = -6 + px * 8;
      fillLight.position.y = -3 - py * 6;

      controls.target.lerp(targetLookRef.current, 0.05);

      nodes.forEach((n, i) => {
        const isSel = i === selected;
        const floatY = Math.sin(t * 1.2 + i * 1.1) * 0.2 * speed;
        n.position.y = n.userData.baseY + floatY;
        n.rotation.y = t * 0.35 * speed + px * 0.45;
        n.rotation.x = Math.cos(t * 0.55 + i) * 0.2 * speed + py * 0.3;

        const targetScale = isSel ? 1.28 : 0.95;
        n.scale.setScalar(n.scale.x + (targetScale - n.scale.x) * 0.1);
        (n.material as THREE.MeshStandardMaterial).emissiveIntensity = isSel ? 1.15 : 0.42;

        rings[i].position.y = n.position.y;
        rings[i].rotation.x = Math.PI / 2.2 + py * 0.3;
        rings[i].rotation.y = px * 0.3;
        rings[i].rotation.z = t * 0.4 * speed * (i % 2 === 0 ? 1 : -1);
        rings[i].scale.setScalar(isSel ? 1.25 : 0.95);
      });

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      grid.geometry.dispose();
      (Array.isArray(grid.material)
        ? grid.material.forEach((m) => m.dispose())
        : grid.material.dispose());
      lineGeo.dispose();
      lineMaterial.dispose();
      nodeGeo.dispose();
      ringGeo.dispose();
      nodes.forEach((n) => (n.material as THREE.Material).dispose());
      rings.forEach((r) => (r.material as THREE.Material).dispose());
      renderer.dispose();
    };
  }, []);

  const handlePointerMove = useCallback((e: ReactMouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current.x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    pointerTargetRef.current.y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    pointerTargetRef.current.active = true;
  }, []);

  const handlePointerLeave = useCallback(() => {
    pointerTargetRef.current.active = false;
  }, []);

  const scrollPct = Math.round(scrollProgress * 100);

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative w-full min-h-[250vh] overflow-x-clip bg-[#020408]' : 'relative w-full'}
    >
    <section
      role="region"
      aria-label="Spatial and 3D interface"
      className={`${
        isScrollMode
          ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full bg-[#020408] text-[#e8e8f0] overflow-hidden'
          : 'relative w-full min-h-[760px] bg-[#020408] text-[#e8e8f0] overflow-hidden'
      } ${className}`}
      onPointerMove={handlePointerMove}
      onMouseMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onMouseLeave={handlePointerLeave}
    >
      <div className={`mx-auto max-w-7xl px-6 ${isScrollMode ? 'py-5 h-full flex flex-col justify-between' : 'py-10'}`}>
        <header className={`flex flex-col md:flex-row md:items-end justify-between gap-4 ${isScrollMode ? 'mb-4' : 'mb-8'}`}>
          <div>
            <p className="text-xs tracking-[0.3em] uppercase text-[#ffb800]/85 font-mono">
              {isScrollMode
                ? `SCROLL · ${String(scrollPct).padStart(2, '0')}% · ${ARTIFACTS[activeNode].name}`
                : '14 · Spatial / 3D · Spatial interface'}
            </p>
            <h1 className="text-5xl md:text-7xl font-black tracking-tighter text-white mt-1 leading-[0.9]">
              SPANNER
            </h1>
            <p className="mt-2 text-xs text-[#38bdf8]/80 font-mono tracking-widest">
              fly · orbit · explore · nodes · depth
            </p>
          </div>
          <div className="text-xs text-[#9ca3af] font-mono">
            <span>Drag to orbit · [1-4] fly · [R] reset</span>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Interactive 3D Canvas Viewport */}
          <div
            ref={viewportRef}
            className="lg:col-span-8 relative min-h-[560px] rounded-2xl border border-white/15 overflow-hidden bg-[#03050a] shadow-2xl"
          >
            <canvas ref={canvasRef} className="w-full h-full block cursor-grab active:cursor-grabbing" />
            <div className="pointer-events-none absolute bottom-4 left-4 flex items-center gap-2 rounded-full border border-white/15 bg-[#050811]/80 px-3 py-1.5 text-[10px] uppercase tracking-widest text-[#cbd5e1] font-mono">
              <span
                className="w-2 h-2 rounded-full animate-pulse"
                style={{ backgroundColor: ARTIFACTS[activeNode].accent }}
              />
              Focus: {ARTIFACTS[activeNode].name}
            </div>
          </div>

          {/* Artifact info panels */}
          <div className="lg:col-span-4 space-y-3.5">
            {ARTIFACTS.map((a, i) => {
              const active = i === activeNode;
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setActiveNode(i)}
                  aria-pressed={active}
                  className={`w-full text-left relative p-5 rounded-xl border transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-white ${
                    active ? 'bg-white/10 scale-[1.02]' : 'border-white/12 bg-[#050811]/70 hover:border-white/30'
                  }`}
                  style={{
                    borderColor: active ? a.accent : undefined,
                    boxShadow: active ? `0 0 28px ${a.accent}28` : undefined,
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: a.accent }}>
                      {a.type}
                    </span>
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: a.accent }} />
                  </div>
                  <h2 className="text-lg font-bold text-white mt-1 mb-1.5 leading-tight">{a.name}</h2>
                  <p className="text-xs text-[#c7c7d9] leading-relaxed mb-3">{a.desc}</p>
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: a.accent }} />
                    <span className="text-[10px] font-bold font-mono uppercase tracking-widest" style={{ color: a.accent }}>
                      node 0{i + 1}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <footer className={`${isScrollMode ? 'mt-3 pt-3' : 'mt-10 pt-6'} flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[#9ca3af] font-mono border-t border-white/10`}>
          <p>COMP-385 · Spatial and 3D interface · OrbitControls</p>
          <p>prefers-reduced-motion: {reducedMotion ? 'on' : 'off'}</p>
        </footer>
      </div>
    </section>
    </div>
  );
}
