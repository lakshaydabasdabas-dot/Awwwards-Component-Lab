import { useRef, useState, useEffect, useCallback } from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-384 (COMP-209) — Cybernetic interfaces (14-spatial-3d)
 *
 * A biomechanical cybernetic control panel: a central rotating faceted metallic core
 * with a glowing neural lattice overlay, flanked by pulsing telemetry nodes.
 */

// <----INSERT YOUR CHART DATA----->
const NODES = [
  {
    id: 'cortex',
    label: 'NEURAL CORE',
    head: 'Cortex Sync',
    body: 'Bi-directional neural interface handshake established.',
    status: 'ONLINE',
    accent: '#00ffff',
    threeColor: 0x00ffff,
  },
  {
    id: 'limbic',
    label: 'LIMBIC NODE',
    head: 'Affective Loop',
    body: 'Emotive telemetry routed through chrome feedback lattice.',
    status: 'ACTIVE',
    accent: '#ff4fd8',
    threeColor: 0xff4fd8,
  },
  {
    id: 'motor',
    label: 'MOTOR STRIP',
    head: 'Actuator Chain',
    body: 'Cybernetic limb control signals nominal across all axes.',
    status: 'NOMINAL',
    accent: '#00ff88',
    threeColor: 0x00ff88,
  },
  {
    id: 'sensory',
    label: 'SENSORY ARRAY',
    head: 'Sensorium Feed',
    body: 'Multi-modal input aggregated into unified perceptual stream.',
    status: 'STREAMING',
    accent: '#ffb800',
    threeColor: 0xffb800,
  },
] as const;

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export default function Comp209Cybernetic({
  className = '',
}: { className?: string } = {}) {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const containerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [nodeIndex, setNodeIndex] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  const nodeIndexRef = useRef(0);
  const reducedMotionRef = useRef(false);
  const isScrollRef = useRef(isScrollMode);
  const scrollProgressRef = useRef(0);
  const pointerTargetRef = useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = useRef({ x: 0.5, y: 0.5 });

  isScrollRef.current = isScrollMode;
  scrollProgressRef.current = scrollProgress;

  useEffect(() => {
    if (!isScrollMode) return;
    const idx = Math.min(NODES.length - 1, Math.floor(scrollProgress * NODES.length));
    setNodeIndex((prev) => (prev === idx ? prev : idx));
  }, [isScrollMode, scrollProgress]);

  useEffect(() => {
    nodeIndexRef.current = nodeIndex;
  }, [nodeIndex]);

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
    if (e.key === 'ArrowLeft') setNodeIndex((i) => (i - 1 + NODES.length) % NODES.length);
    else if (e.key === 'ArrowRight') setNodeIndex((i) => (i + 1) % NODES.length);
    else if (e.key.toLowerCase() === 'r') setNodeIndex(0);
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
    scene.fog = new THREE.FogExp2(0x050508, 0.08);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0.4, 6.2);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.setClearColor(0x050508, 1);

    const ambient = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(4, 5, 5);
    scene.add(keyLight);

    const cyanLight = new THREE.PointLight(0x00ffff, 22, 24);
    cyanLight.position.set(2.5, 2, 3.5);
    scene.add(cyanLight);

    const magentaLight = new THREE.PointLight(0xff4fd8, 18, 24);
    magentaLight.position.set(-4, -1.5, 3);
    scene.add(magentaLight);

    // Group positioned slightly left so right-hand HUD cards stay clear
    // <----3D-DESIGN OF YOUR CHOICE----->
    const coreGroup = new THREE.Group();
    coreGroup.position.set(-1.35, -0.15, 0);
    scene.add(coreGroup);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const headGeo = new THREE.IcosahedronGeometry(1.15, 2);
    const headMat = new THREE.MeshStandardMaterial({
      color: 0xb8d4e3,
      metalness: 0.85,
      roughness: 0.18,
      flatShading: true,
    });
    const head = new THREE.Mesh(headGeo, headMat);
    coreGroup.add(head);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const latticeGeo = new THREE.IcosahedronGeometry(1.48, 1);
    const latticeMat = new THREE.MeshBasicMaterial({
      color: 0x00ffff,
      wireframe: true,
      transparent: true,
      opacity: 0.55,
    });
    const lattice = new THREE.Mesh(latticeGeo, latticeMat);
    coreGroup.add(lattice);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const ringGeo = new THREE.TorusGeometry(2.05, 0.015, 12, 96);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x00ffff,
      transparent: true,
      opacity: 0.35,
    });
    const outerRing = new THREE.Mesh(ringGeo, ringMat);
    outerRing.rotation.x = Math.PI / 2.4;
    coreGroup.add(outerRing);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const nodeGeo = new THREE.SphereGeometry(0.16, 16, 16);
    const nodeOffsets = [
      [1.75, 0.7, 0.2],
      [-1.75, -0.7, 0.2],
      [0.7, 1.75, -0.3],
      [-0.7, -1.75, -0.3],
    ];
    const orbitNodes = nodeOffsets.map((p, i) => {
      // <----3D-DESIGN OF YOUR CHOICE----->
      const m = new THREE.MeshStandardMaterial({
        color: NODES[i].threeColor,
        emissive: NODES[i].threeColor,
        emissiveIntensity: 1.4,
      });
      const node = new THREE.Mesh(nodeGeo, m);
      node.position.set(p[0], p[1], p[2]);
      coreGroup.add(node);
      return node;
    });

    const onResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      coreGroup.position.x = w < 1024 ? 0 : -1.35;
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);
    onResize();

    const targetColor = new THREE.Color();
    const t0 = performance.now();
    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      raf = requestAnimationFrame(animate);

      const t = (performance.now() - t0) * 0.001;
      const speed = reducedMotionRef.current ? 0 : 1;
      const activeIdx = nodeIndexRef.current;
      const pt = pointerTargetRef.current;
      const sp = smoothPointerRef.current;
      const tx = pt.active ? pt.x : 0.5;
      const ty = pt.active ? pt.y : 0.5;
      sp.x += (tx - sp.x) * 0.08;
      sp.y += (ty - sp.y) * 0.08;
      const scrollSp = isScrollRef.current ? scrollProgressRef.current : 0;
      const px = isScrollRef.current ? (scrollSp - 0.5) * 1.4 : (sp.x - 0.5) * speed;
      const py = isScrollRef.current ? Math.sin(scrollSp * Math.PI * 2) * 0.35 : (sp.y - 0.5) * speed;

      targetColor.setHex(NODES[activeIdx].threeColor);
      latticeMat.color.lerp(targetColor, 0.08);
      ringMat.color.lerp(targetColor, 0.08);

      coreGroup.rotation.y = px * 0.55 + scrollSp * Math.PI * 1.5;
      coreGroup.rotation.x = py * 0.35;
      camera.position.x = px * 0.9;
      camera.position.y = 0.4 - py * 0.6;
      camera.position.z = 5.6 - scrollSp * 1.1;
      camera.lookAt(0, 0, 0);
      cyanLight.position.set(2.5 + px * 2.5, 2 - py * 2, 3.5);
      magentaLight.position.set(-4 + px * 2, -1.5 - py * 2, 3);

      head.rotation.y = t * 0.28 * speed;
      head.rotation.x = Math.sin(t * 0.45) * 0.16 * speed;
      lattice.rotation.y = -t * 0.2 * speed;
      lattice.rotation.x = Math.cos(t * 0.35) * 0.12 * speed;
      outerRing.rotation.z = t * 0.25 * speed;

      orbitNodes.forEach((n, i) => {
        const isSel = i === activeIdx;
        const pulse = Math.sin(t * 2.4 + i) * 0.3 + 0.7;
        const targetScale = isSel ? 1.45 : 0.85 + pulse * 0.2 * speed;
        n.scale.setScalar(n.scale.x + (targetScale - n.scale.x) * 0.12);
        (n.material as THREE.MeshStandardMaterial).emissiveIntensity = isSel ? 2.6 : 0.9 + pulse * 0.6;
      });

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      headGeo.dispose();
      headMat.dispose();
      latticeGeo.dispose();
      latticeMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      nodeGeo.dispose();
      orbitNodes.forEach((n) => (n.material as THREE.Material).dispose());
      renderer.dispose();
    };
  }, []);

  const updatePointer = (el: HTMLElement, clientX: number, clientY: number) => {
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current.x = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    pointerTargetRef.current.y = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
    pointerTargetRef.current.active = true;
  };
  const resetPointer = () => {
    pointerTargetRef.current.active = false;
  };

  const scrollPct = Math.round(scrollProgress * 100);

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative w-full min-h-[250vh] overflow-x-clip bg-[#050508]' : 'relative w-full'}
    >
    <section
      ref={containerRef}
      onPointerMove={(e) => updatePointer(e.currentTarget, e.clientX, e.clientY)}
      onMouseMove={(e) => updatePointer(e.currentTarget, e.clientX, e.clientY)}
      onPointerLeave={resetPointer}
      onMouseLeave={resetPointer}
      role="region"
      aria-label="Cybernetic interface"
      className={`${
        isScrollMode
          ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full bg-[#050508] text-[#e6fcfc] overflow-hidden'
          : 'relative w-full min-h-[760px] bg-[#050508] text-[#e6fcfc] overflow-hidden'
      } ${className}`}
    >
      <div className="absolute inset-0 z-0 pointer-events-none">
        <canvas ref={canvasRef} className="w-full h-full block" />
      </div>

      <div className={`relative z-10 mx-auto max-w-7xl px-6 ${isScrollMode ? 'py-6 h-full flex flex-col justify-between' : 'py-12'}`}>
        <header className={`flex flex-col md:flex-row md:items-end justify-between gap-4 ${isScrollMode ? 'mb-4' : 'mb-10'}`}>
          <div>
            <p className="text-xs tracking-[0.3em] uppercase text-[#00ffff]/80 font-mono">
              {isScrollMode
                ? `SCROLL · ${String(scrollPct).padStart(2, '0')}% · ${NODES[nodeIndex].label}`
                : '14 · Spatial / 3D · Cybernetic'}
            </p>
            <h1 className="text-5xl md:text-7xl font-black tracking-tighter text-white mt-1 leading-[0.9]">
              CYBER<span className="text-[#00ffff]">NEURAL</span>
            </h1>
            <p className="mt-2 text-xs text-[#00ff88]/75 font-mono tracking-widest">
              biomechanical · neural · chrome · telemetry
            </p>
          </div>
          <div className="text-xs text-[#9ca3af] font-mono">
            <span>[←→] select node · [R] reset</span>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Open spatial stage for 3D neural core */}
          <div className="lg:col-span-8 min-h-[420px] flex flex-col justify-end pointer-events-none">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[#00ffff]/30 bg-[#070b12]/70 px-3.5 py-1.5 text-[10px] font-mono uppercase tracking-[0.25em] text-[#00ffff]">
              <span className="h-2 w-2 rounded-full bg-[#00ffff] animate-pulse" />
              CORE TELEMETRY · {NODES[nodeIndex].label}
            </div>
          </div>

          {/* Right column: stacked node cards */}
          <div className="lg:col-span-4 space-y-3.5">
            {NODES.map((n, i) => {
              const active = i === nodeIndex;
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setNodeIndex(i)}
                  aria-pressed={active}
                  className={`w-full text-left relative p-5 rounded-xl border transition-all duration-300 backdrop-blur-md focus:outline-none focus:ring-2 focus:ring-white ${
                    active ? 'bg-white/10 scale-[1.02]' : 'border-white/12 bg-[#0a0a12]/60 hover:border-white/30'
                  }`}
                  style={{
                    borderColor: active ? n.accent : undefined,
                    boxShadow: active ? `0 0 30px ${n.accent}28` : undefined,
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: n.accent }}>
                      {n.label}
                    </span>
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: n.accent }} />
                  </div>
                  <h2 className="text-lg font-bold text-white mt-1 mb-1.5 leading-tight">{n.head}</h2>
                  <p className="text-xs text-[#c7c7d9] leading-relaxed mb-3">{n.body}</p>
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: n.accent }} />
                    <span className="text-[10px] font-bold font-mono uppercase tracking-widest" style={{ color: n.accent }}>
                      {n.status}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <footer className={`${isScrollMode ? 'mt-4 pt-4' : 'mt-10 pt-6'} flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[#9ca3af] font-mono border-t border-white/10`}>
          <p>COMP-384 · Cybernetic interface · spatial · telemetry</p>
          <p>prefers-reduced-motion: {reducedMotion ? 'on' : 'off'}</p>
        </footer>
      </div>
    </section>
    </div>
  );
}
