import { useRef, useState, useEffect, useCallback } from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-382 (COMP-207) — Maximalist visual systems (14-spatial-3d)
 *
 * A dense, maximalist spatial interface: floating shards and particle bursts
 * in vivid colliding pigments behind crisp glass tiles.
 */

// <----INSERT YOUR GALLERY ITEMS----->
const TILES = [
  {
    label: 'EXCESS',
    head: 'More is more.',
    body: 'Layered, loud, unapologetic visual density.',
    hex: '#ff006e',
    threeHex: 0xff006e,
  },
  {
    label: 'CLASH',
    head: 'Vivid collisions.',
    body: 'Colors that fight, type that competes, frames that overlap.',
    hex: '#a855f7',
    threeHex: 0x8338ec,
  },
  {
    label: 'FILL',
    head: 'Zero whitespace.',
    body: 'Every pixel carries information or energy.',
    hex: '#3a86ff',
    threeHex: 0x3a86ff,
  },
  {
    label: 'ACCUMULATE',
    head: 'Stack it all.',
    body: 'Panels, shards, text, particles — maximalist systems compound.',
    hex: '#fb8500',
    threeHex: 0xfb8500,
  },
  {
    label: 'NOISE',
    head: 'Intentional clutter.',
    body: 'A visual system built on abundance, not subtraction.',
    hex: '#ffe135',
    threeHex: 0xffe135,
  },
  {
    label: 'MAX',
    head: 'Spatial maximalism.',
    body: 'Three-dimensional collage layered over dense 2D layout.',
    hex: '#00f5d4',
    threeHex: 0x00f5d4,
  },
] as const;

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export default function Comp207Maximalist({
  className = '',
}: { className?: string } = {}) {
  const containerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [activeTile, setActiveTile] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollProgress = useScrollProgress(containerRef, isScrollMode);
  const scrollRef = useRef(0);
  const isScrollRef = useRef(isScrollMode);
  scrollRef.current = scrollProgress;
  isScrollRef.current = isScrollMode;

  const activeTileRef = useRef(0);
  const reducedMotionRef = useRef(false);
  const pointerTargetRef = useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = useRef({ x: 0.5, y: 0.5 });

  useEffect(() => {
    if (!isScrollMode) return;
    setActiveTile(Math.min(TILES.length - 1, Math.floor(scrollProgress * (TILES.length - 0.001))));
  }, [isScrollMode, scrollProgress]);

  const handlePointerMove = useCallback((e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current.x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    pointerTargetRef.current.y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    pointerTargetRef.current.active = true;
  }, []);

  const handlePointerLeave = useCallback(() => {
    pointerTargetRef.current.active = false;
  }, []);

  useEffect(() => {
    activeTileRef.current = activeTile;
  }, [activeTile]);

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
    if (e.key === 'ArrowLeft') setActiveTile((i) => (i - 1 + TILES.length) % TILES.length);
    else if (e.key === 'ArrowRight') setActiveTile((i) => (i + 1) % TILES.length);
    else if (e.key.toLowerCase() === 'r') setActiveTile(0);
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
    const camera = new THREE.PerspectiveCamera(52, width / height, 0.1, 200);
    camera.position.set(0, 0, 10);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.setClearColor(0x0b0b0f, 1);

    const ambient = new THREE.AmbientLight(0xffffff, 0.55);
    scene.add(ambient);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.4);
    keyLight.position.set(5, 8, 7);
    scene.add(keyLight);

    const shards: THREE.Mesh[] = [];
    for (let i = 0; i < 24; i++) {
      const w = 0.8 + (i % 3) * 0.45;
      const h = 0.9 + ((i + 1) % 3) * 0.5;
      const d = 0.08 + (i % 2) * 0.08;
      // <----3D-DESIGN OF YOUR CHOICE----->
      const geo = new THREE.BoxGeometry(w, h, d);
      const groupIdx = i % TILES.length;
      const mat = new THREE.MeshStandardMaterial({
        color: TILES[groupIdx].threeHex,
        emissive: TILES[groupIdx].threeHex,
        emissiveIntensity: 0.18,
        metalness: 0.45,
        roughness: 0.3,
        transparent: true,
        opacity: 0.85,
      });
      // <----3D-DESIGN OF YOUR CHOICE----->
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(
        (Math.random() - 0.5) * 14,
        (Math.random() - 0.5) * 9,
        (Math.random() - 0.5) * 7
      );
      mesh.rotation.set(Math.random() * 2, Math.random() * 2, Math.random() * 2);
      mesh.userData = {
        groupIdx,
        baseX: mesh.position.x,
        baseY: mesh.position.y,
        baseZ: mesh.position.z,
        phase: i * 0.7,
        rotX: 0.006 + (i % 4) * 0.003,
        rotY: 0.008 + (i % 5) * 0.003,
      };
      scene.add(mesh);
      shards.push(mesh);
    }

    // <----3D-DESIGN OF YOUR CHOICE----->
    const particles = new THREE.BufferGeometry();
    const pCount = 500;
    const pos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount * 3; i++) pos[i] = (Math.random() - 0.5) * 24;
    particles.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.06,
      transparent: true,
      opacity: 0.6,
    });
    const pCloud = new THREE.Points(particles, pMat);
    scene.add(pCloud);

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

    const t0 = performance.now();
    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      raf = requestAnimationFrame(animate);

      const t = (performance.now() - t0) * 0.001;
      const isReduced = reducedMotionRef.current;
      const speed = isReduced ? 0 : 1;
      const selected = activeTileRef.current;

      const isScroll = isScrollRef.current;
      const sp = scrollRef.current;
      const ptr = pointerTargetRef.current;
      const sm = smoothPointerRef.current;
      const tx = !isScroll && ptr.active && !isReduced ? ptr.x : 0.5;
      const ty = !isScroll && ptr.active && !isReduced ? ptr.y : 0.5;
      const lerp = isReduced ? 1 : 0.08;
      sm.x += (tx - sm.x) * lerp;
      sm.y += (ty - sm.y) * lerp;
      const ox = isScroll ? Math.sin(sp * Math.PI * 2) * 0.45 : sm.x - 0.5;
      const oy = isScroll ? Math.cos(sp * Math.PI * 1.5) * 0.25 : sm.y - 0.5;

      camera.position.set(ox * 1.4, -oy * 1.0, isScroll ? 10.2 - sp * 4.4 : 10);
      camera.lookAt(0, 0, 0);
      if (isScroll) camera.rotation.z = (sp - 0.5) * 0.32;
      keyLight.position.set(5 + ox * 6, 8 - oy * 5, 7);

      shards.forEach((s) => {
        const isMatched = s.userData.groupIdx === selected;
        const targetScale = isMatched ? (isScroll ? 1.65 : 1.32) : 0.9;
        s.scale.x += (targetScale - s.scale.x) * 0.19;
        s.scale.y = s.scale.x;
        s.scale.z = s.scale.x;
        const mat = s.material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity += ((isMatched ? 0.75 : 0.14) - mat.emissiveIntensity) * 0.09;

        const targetZ = s.userData.baseZ + (isScroll ? (isMatched ? 2.8 : -0.6) + Math.sin(sp * Math.PI * 2 + s.userData.phase) * 1.1 : 0);
        s.position.z += (targetZ - s.position.z) * 0.19;
        const depth = 1 + (s.position.z + 3.5) * 0.12;
        s.position.x = s.userData.baseX + Math.sin(t * 0.6 + s.userData.phase + sp * 3.5 * Number(isScroll)) * 0.35 * speed + ox * 0.75 * depth;
        s.position.y = s.userData.baseY + Math.cos(t * 0.5 + s.userData.phase + sp * 2.5 * Number(isScroll)) * 0.35 * speed - oy * 0.55 * depth;
        s.rotation.x += s.userData.rotX * speed + (isScroll ? 0.004 * sp : 0);
        s.rotation.y += s.userData.rotY * speed + (isScroll ? 0.006 * sp : 0);
      });

      pCloud.rotation.y = (isScroll ? sp * Math.PI * 1.6 : t * 0.04 * speed + ox * 0.25);
      pCloud.rotation.x = isScroll ? sp * 0.55 : oy * 0.18;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      shards.forEach((s) => {
        s.geometry.dispose();
        (s.material as THREE.Material).dispose();
      });
      particles.dispose();
      pMat.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <section
      ref={containerRef}
      role="region"
      aria-label="Maximalist visual system"
      onPointerMove={isScrollMode ? undefined : handlePointerMove}
      onMouseMove={isScrollMode ? undefined : handlePointerMove}
      onPointerLeave={isScrollMode ? undefined : handlePointerLeave}
      onMouseLeave={isScrollMode ? undefined : handlePointerLeave}
      className={`relative w-full bg-[#0b0b0f] text-white ${isScrollMode ? 'min-h-[260vh]' : 'min-h-[760px] overflow-hidden'} ${className}`}
    >
      <div className={isScrollMode ? 'sticky top-0 w-full min-h-screen overflow-hidden flex items-center' : 'relative w-full min-h-[760px]'}>
        <div className="absolute inset-0 z-0 pointer-events-none">
          <canvas ref={canvasRef} className="w-full h-full block" />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-7xl px-6 py-12">
        <header className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs tracking-[0.3em] uppercase text-[#ffe135]/85 font-mono">
              14 · Spatial / 3D · Maximalist
            </p>
            <h1 className="text-5xl md:text-7xl font-black tracking-tighter text-white mt-1 leading-[0.9]">
              OVERFLOW
            </h1>
            <p className="mt-2.5 text-[#cbd5e1] font-mono tracking-widest text-xs uppercase">
              abundance · collision · accumulation
            </p>
          </div>
          <div className="text-xs font-mono text-[#9ca3af] flex items-center gap-3">
            {isScrollMode && (
              <span className="px-3 py-1 rounded-full border border-white/20 bg-black/70 text-[#ffe135]">
                SCROLL · {String(Math.round(scrollProgress * 100)).padStart(2, '0')}% · {TILES[activeTile].label}
              </span>
            )}
            <span>{isScrollMode ? 'scroll to cascade tiles & shards' : '[←→] cycle tile · [R] reset'}</span>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {TILES.map((t, i) => {
            const active = i === activeTile;
            return (
              <button
                key={t.label}
                type="button"
                onClick={() => setActiveTile(i)}
                aria-pressed={active}
                className={`text-left group relative p-7 border rounded-3xl overflow-hidden transition-all duration-300 bg-[#121218]/45 backdrop-blur-sm focus:outline-none focus:ring-2 focus:ring-white ${
                  active ? 'scale-[1.03] z-10' : 'hover:scale-[1.01]'
                }`}
                style={{
                  borderColor: active ? t.hex : `${t.hex}4d`,
                  boxShadow: active ? `0 0 42px ${t.hex}38` : undefined,
                }}
              >
                <span
                  className="inline-block mb-3 px-2.5 py-0.5 rounded text-[10px] font-bold tracking-widest border"
                  style={{
                    color: t.hex,
                    borderColor: `${t.hex}55`,
                    backgroundColor: `${t.hex}1a`,
                  }}
                >
                  {t.label}
                </span>
                <h2 className="text-2xl md:text-3xl font-black text-white mb-2 leading-tight">
                  {t.head}
                </h2>
                <p className="text-sm text-[#cbd5e1] leading-relaxed">{t.body}</p>
                <div className="mt-6 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: t.hex }} />
                  <span className="text-xs font-mono uppercase tracking-wider" style={{ color: t.hex }}>
                    tile {i + 1} of {TILES.length}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <footer className="mt-12 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[#9ca3af] font-mono border-t border-white/10 pt-6">
          <p>COMP-382 · Maximalist visual system · 24 reactive 3D shards</p>
          <p>prefers-reduced-motion: {reducedMotion ? 'on' : 'off'}</p>
        </footer>
      </div>
      </div>
    </section>
  );
}
