import { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-387 (COMP-212) — Interactive Storytelling (14-spatial-3d)
 *
 * A scrollytelling-inspired 3D narrative canvas. A luminous traveler beacon
 * glides along a sculptural Catmull-Rom ribbon spline through five orbital
 * chapter monuments, with click raycasting and timeline scrubbing.
 */

// <----INSERT YOUR CARD DESIGN----->
const CHAPTERS = [
  {
    id: 'prologue',
    title: 'Prologue',
    excerpt: 'First coordinates plotted beyond the outer boundary.',
    color: 0x38bdf8,
    hex: '#38bdf8',
  },
  {
    id: 'departure',
    title: 'Departure',
    excerpt: 'Momentum builds as orbital gravity gives way to open drift.',
    color: 0x2dd4bf,
    hex: '#2dd4bf',
  },
  {
    id: 'crossing',
    title: 'Crossing',
    excerpt: 'Mid-trajectory inflection through the luminous dust belt.',
    color: 0xa78bfa,
    hex: '#a78bfa',
  },
  {
    id: 'abyss',
    title: 'The Abyss',
    excerpt: 'Silent passage across the deepest spatial trough.',
    color: 0xfb7185,
    hex: '#fb7185',
  },
  {
    id: 'return',
    title: 'Return',
    excerpt: 'Signal re-acquired as the narrative arc closes home.',
    color: 0xf59e0b,
    hex: '#f59e0b',
  },
] as const;

interface Props {
  className?: string;
  height?: string;
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export default function Comp212InteractiveStorytelling({
  className = '',
  height = '680px',
}: Props) {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const containerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [activeChapter, setActiveChapter] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  const activeChapterRef = useRef(0);
  const isPlayingRef = useRef(true);
  const reducedRef = useRef(false);
  const isScrollRef = useRef(isScrollMode);
  const scrollProgressRef = useRef(0);
  const progressRef = useRef(0);
  const pointerTargetRef = useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = useRef({ x: 0.5, y: 0.5 });

  isScrollRef.current = isScrollMode;
  scrollProgressRef.current = scrollProgress;

  useEffect(() => {
    if (!isScrollMode) return;
    progressRef.current = scrollProgress;
    const idx = Math.min(CHAPTERS.length - 1, Math.round(scrollProgress * (CHAPTERS.length - 1)));
    activeChapterRef.current = idx;
    setActiveChapter((prev) => (prev === idx ? prev : idx));
  }, [isScrollMode, scrollProgress]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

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

  const jumpToChapter = useCallback((idx: number) => {
    setIsPlaying(false);
    setActiveChapter(idx);
    activeChapterRef.current = idx;
    progressRef.current = idx / (CHAPTERS.length - 1);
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
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let disposed = false;
    let raf = 0;

    const width = container.clientWidth || 960;
    const heightPx = container.clientHeight || 680;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070b14);
    scene.fog = new THREE.FogExp2(0x070b14, 0.036);

    const camera = new THREE.PerspectiveCamera(46, width / heightPx, 0.1, 100);
    camera.position.set(0, 3.6, 11.5);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, heightPx, false);

    const ambient = new THREE.AmbientLight(0xffffff, 0.45);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.5);
    keyLight.position.set(5, 8, 6);
    scene.add(keyLight);

    const travelerLight = new THREE.PointLight(0xf59e0b, 10, 14);
    scene.add(travelerLight);

    // Atmospheric starfield dust
    // <----3D-DESIGN OF YOUR CHOICE----->
    const dustGeo = new THREE.BufferGeometry();
    const dustCount = 550;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount * 3; i++) dustPos[i] = (Math.random() - 0.5) * 28;
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0x94a3b8,
      size: 0.06,
      transparent: true,
      opacity: 0.65,
    });
    const dust = new THREE.Points(dustGeo, dustMat);
    scene.add(dust);

    const points = [
      new THREE.Vector3(-5.8, -0.4, -2.0),
      new THREE.Vector3(-2.6, 1.7, 0.4),
      new THREE.Vector3(0.4, -0.9, 1.2),
      new THREE.Vector3(3.4, 1.5, -0.4),
      new THREE.Vector3(5.8, -0.3, -1.8),
    ];
    const path = new THREE.CatmullRomCurve3(points);

    // Luminous ribbon tube along story curve
    // <----3D-DESIGN OF YOUR CHOICE----->
    const tubeGeo = new THREE.TubeGeometry(path, 120, 0.045, 10, false);
    const tubeMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x1e3a8a,
      emissiveIntensity: 0.9,
      roughness: 0.3,
      transparent: true,
      opacity: 0.78,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const tube = new THREE.Mesh(tubeGeo, tubeMat);
    scene.add(tube);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const nodeGeo = new THREE.OctahedronGeometry(0.36, 1);
    const ringGeo = new THREE.TorusGeometry(0.62, 0.025, 12, 48);
    const nodeMeshes: THREE.Mesh[] = [];
    const ringMeshes: THREE.Mesh[] = [];

    CHAPTERS.forEach((chap, i) => {
      const t = i / (CHAPTERS.length - 1);
      const pos = path.getPoint(t);

      // <----INSERT YOUR CARD DESIGN----->
      const mat = new THREE.MeshStandardMaterial({
        color: chap.color,
        emissive: chap.color,
        emissiveIntensity: 0.75,
        roughness: 0.2,
        metalness: 0.4,
      });
      // <----3D-DESIGN OF YOUR CHOICE----->
      const mesh = new THREE.Mesh(nodeGeo, mat);
      mesh.position.copy(pos);
      mesh.userData = { chapterIndex: i };
      scene.add(mesh);
      nodeMeshes.push(mesh);

      // <----3D-DESIGN OF YOUR CHOICE----->
      const rMat = new THREE.MeshBasicMaterial({
        color: chap.color,
        transparent: true,
        opacity: 0.45,
      });
      const ring = new THREE.Mesh(ringGeo, rMat);
      ring.position.copy(pos);
      ring.rotation.x = Math.PI / 2.6;
      scene.add(ring);
      ringMeshes.push(ring);
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const travelerGeo = new THREE.SphereGeometry(0.2, 20, 20);
    const travelerMat = new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 2.0,
    });
    const traveler = new THREE.Mesh(travelerGeo, travelerMat);
    scene.add(traveler);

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

    const onCanvasClick = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const mouse = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(mouse, camera);
      const hits = raycaster.intersectObjects(nodeMeshes);
      if (hits.length > 0) {
        const idx = hits[0].object.userData.chapterIndex as number;
        jumpToChapter(idx);
      }
    };
    canvas.addEventListener('click', onCanvasClick);

    const t0 = performance.now();
    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      raf = requestAnimationFrame(animate);

      const now = (performance.now() - t0) * 0.001;
      const speed = reducedRef.current ? 0 : 1;

      if (isScrollRef.current) {
        progressRef.current = scrollProgressRef.current;
      } else if (isPlayingRef.current && !reducedRef.current) {
        progressRef.current = (progressRef.current + 0.0018) % 1;
      }

      const t = Math.min(Math.max(progressRef.current, 0), 1);
      const pos = path.getPoint(t);
      traveler.position.copy(pos);
      traveler.position.y += Math.sin(now * 3.0) * 0.1 * speed;
      travelerLight.position.copy(traveler.position);

      let closestIdx = 0;
      let minDist = Infinity;
      nodeMeshes.forEach((m, i) => {
        const d = pos.distanceTo(m.position);
        if (d < minDist) {
          minDist = d;
          closestIdx = i;
        }
        const isSel = i === activeChapterRef.current;
        const targetS = isSel ? 1.35 : 0.92;
        m.scale.setScalar(m.scale.x + (targetS - m.scale.x) * 0.1);
        m.rotation.y = now * 0.7 * speed;
        ringMeshes[i].scale.setScalar(isSel ? 1.45 : 1.0);
        ringMeshes[i].rotation.z = now * 0.5 * speed;
      });

      if (!isScrollRef.current && isPlayingRef.current && closestIdx !== activeChapterRef.current) {
        activeChapterRef.current = closestIdx;
        setActiveChapter(closestIdx);
      }

      const pTarget = pointerTargetRef.current;
      const pSmooth = smoothPointerRef.current;
      const tx = !reducedRef.current && pTarget.active ? pTarget.x : 0.5;
      const ty = !reducedRef.current && pTarget.active ? pTarget.y : 0.5;
      pSmooth.x += (tx - pSmooth.x) * 0.07;
      pSmooth.y += (ty - pSmooth.y) * 0.07;
      const ox = isScrollRef.current ? (t - 0.5) * 1.1 : reducedRef.current ? 0 : pSmooth.x - 0.5;
      const oy = isScrollRef.current ? Math.sin(t * Math.PI * 2) * 0.25 : reducedRef.current ? 0 : pSmooth.y - 0.5;

      if (!reducedRef.current) {
        const targetCamX = pos.x * 0.45 + Math.sin(now * 0.25) * 1.4 + ox * 2.2;
        const targetCamY = 3.6 - oy * 1.35;
        camera.position.x += (targetCamX - camera.position.x) * 0.14;
        camera.position.y += (targetCamY - camera.position.y) * 0.14;
        camera.lookAt(pos.x * 0.25 + ox * 0.5, 0.2 - oy * 0.35, 0);
        dust.rotation.y = now * 0.018 + ox * 0.25;
        dust.rotation.x = oy * 0.12;
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener('click', onCanvasClick);
      dustGeo.dispose();
      dustMat.dispose();
      tubeGeo.dispose();
      tubeMat.dispose();
      nodeGeo.dispose();
      ringGeo.dispose();
      travelerGeo.dispose();
      travelerMat.dispose();
      nodeMeshes.forEach((m) => (m.material as THREE.Material).dispose());
      ringMeshes.forEach((r) => (r.material as THREE.Material).dispose());
      renderer.dispose();
    };
  }, [jumpToChapter]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.key === 'ArrowLeft') {
        jumpToChapter(Math.max(activeChapter - 1, 0));
      } else if (e.key === 'ArrowRight') {
        jumpToChapter(Math.min(activeChapter + 1, CHAPTERS.length - 1));
      } else if (e.key.toLowerCase() === 'r') {
        jumpToChapter(0);
        setIsPlaying(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeChapter, jumpToChapter]);

  const chap = CHAPTERS[activeChapter];
  const scrollPct = Math.round(scrollProgress * 100);

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative w-full min-h-[250vh] overflow-x-clip bg-[#070b14]' : 'relative w-full'}
    >
    <section
      ref={containerRef}
      onPointerMove={(e) => updatePointer(e.clientX, e.clientY)}
      onMouseMove={(e) => updatePointer(e.clientX, e.clientY)}
      onPointerLeave={clearPointer}
      onMouseLeave={clearPointer}
      role="region"
      aria-label="Interactive 3D storytelling canvas"
      style={isScrollMode ? undefined : { width: '100%', minHeight: height }}
      className={`${
        isScrollMode
          ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-hidden bg-[#070b14] text-[#f8fafc]'
          : 'relative overflow-hidden bg-[#070b14] text-[#f8fafc]'
      } ${className}`}
    >
      <div className="absolute inset-0 z-0">
        <canvas ref={canvasRef} className="w-full h-full block cursor-pointer" />
      </div>

      <div className={`relative z-10 flex flex-col justify-between p-6 md:p-10 pointer-events-none ${isScrollMode ? 'h-full' : 'min-h-[680px]'}`}>
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-md rounded-2xl border border-white/12 bg-[#0b1120]/70 p-5 backdrop-blur-md">
            <span
              className="inline-flex items-center gap-2 rounded-full px-2.5 py-0.5 text-[10px] font-mono uppercase tracking-widest border"
              style={{
                color: chap.hex,
                borderColor: `${chap.hex}55`,
                backgroundColor: `${chap.hex}18`,
              }}
            >
              {isScrollMode
                ? `SCROLL · ${String(scrollPct).padStart(2, '0')}% · CH ${activeChapter + 1}/${CHAPTERS.length}`
                : `Chapter ${activeChapter + 1} / ${CHAPTERS.length}`}
            </span>
            <h2 className="mt-2.5 text-2xl md:text-4xl font-bold tracking-tight text-white">
              {chap.title}
            </h2>
            <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">{chap.excerpt}</p>
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="rounded-full border border-white/20 bg-[#0b1120]/80 px-4 py-1.5 text-[11px] font-mono uppercase tracking-widest text-white hover:border-white/50 transition"
            >
              {isPlaying ? 'Pause' : 'Play'}
            </button>
            <button
              type="button"
              onClick={() => {
                jumpToChapter(0);
                setIsPlaying(true);
              }}
              className="rounded-full border border-white/15 bg-[#0b1120]/80 px-3.5 py-1.5 text-[11px] font-mono uppercase tracking-widest text-slate-300 hover:border-white/40"
            >
              [R] Reset
            </button>
          </div>
        </header>

        {/* Bottom Interactive Timeline Scrubber */}
        <footer className="pointer-events-auto rounded-2xl border border-white/12 bg-[#0b1120]/75 p-4 backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {CHAPTERS.map((c, i) => {
                const active = i === activeChapter;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => jumpToChapter(i)}
                    aria-pressed={active}
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-mono transition ${
                      active ? 'bg-white/12 text-white' : 'border-white/10 text-slate-400 hover:border-white/30 hover:text-white'
                    }`}
                    style={{ borderColor: active ? c.hex : undefined }}
                  >
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: c.hex }} />
                    {c.title}
                  </button>
                );
              })}
            </div>

            <p className="text-[10px] font-mono uppercase tracking-[0.22em] text-slate-400">
              Click 3D beacon · [Space] play/pause · [←→] scrub {reducedMotion ? '· Reduced motion' : ''}
            </p>
          </div>
        </footer>
      </div>
    </section>
    </div>
  );
}
