import * as React from 'react';
import * as THREE from 'three';

interface GodNeoBrutalismProps {
  className?: string;
  heading?: string;
  subheading?: string;
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const BRUTAL_CHECKPOINTS = [
  {
    code: '01',
    title: 'RAW MASS',
    color: '#ff2a2a',
    text: 'Anchored perimeter blocks lock into rigid zero-radius coordinates before scroll acceleration hits.',
    tileIndex: 0,
    targetProgress: 0,
  },
  {
    code: '02',
    title: 'HARD EDGE',
    color: '#ffe600',
    text: 'Camera dives along a steep diagonal axis as typographic shear tilts the brutalist masthead.',
    tileIndex: 2,
    targetProgress: 0.33,
  },
  {
    code: '03',
    title: 'VORTEX GRID',
    color: '#00e55b',
    text: 'Outlined volumes break formation into counter-rotating spirals with high-contrast micro-voxel drift.',
    tileIndex: 5,
    targetProgress: 0.67,
  },
  {
    code: '04',
    title: 'FULL LOCK',
    color: '#e622ff',
    text: 'Terminal scroll depth snaps all 8 cells through full rotation with maximum camera proximity.',
    tileIndex: 7,
    targetProgress: 1,
  },
];

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

function resolveScrollHost(el: HTMLElement | null): HTMLElement | null {
  if (!el || typeof window === 'undefined') return null;
  const stage = el.closest('[data-showcase-scroll-stage="true"]');
  if (stage instanceof HTMLElement) return stage;
  let cur: HTMLElement | null = el.parentElement;
  while (cur) {
    const oy = window.getComputedStyle(cur).overflowY;
    if (oy === 'auto' || oy === 'scroll' || oy === 'overlay') return cur;
    cur = cur.parentElement;
  }
  return null;
}

/**
 * COMP-102-God — Neo-brutalism (god-level).
 *
 * Three.js scroll-driven chunky geometry with neo-brutalist aesthetics,
 * pinned sticky WebGL deck, and full-runway scroll choreography.
 */
// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function GodNeoBrutalism({
  className,
  heading = 'Neo-Brutalism',
  subheading = 'Chunky geometry, hard shadows, high contrast — scroll-driven brutalist deck',
}: GodNeoBrutalismProps) {
  const ref = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  const [progress, setProgress] = React.useState(0);
  const [selectedTile, setSelectedTile] = React.useState<number>(0);
  const [reduced, setReduced] = React.useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  const progressRef = React.useRef(progress);
  progressRef.current = progress;
  const pointerTargetRef = React.useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = React.useRef({ x: 0.5, y: 0.5 });

  const tileColors = ['#ff2a2a', '#ffe600', '#00e55b', '#e622ff'];
  const tileLabels = ['BLOCK', 'GRID', 'RAW', 'ZINE', 'FLUX', 'STAMP', 'MASS', 'INDEX'];

  React.useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  React.useEffect(() => {
    const outer = ref.current;
    if (!outer) return;

    let lastQuantized = -1;
    let rafMeasure = 0;

    const measure = () => {
      const host = resolveScrollHost(outer);
      let p = 0;
      if (host && host.scrollHeight - host.clientHeight > 1) {
        p = clamp01(host.scrollTop / Math.max(1, host.scrollHeight - host.clientHeight));
      } else {
        const doc = document.documentElement;
        const winTop = window.scrollY || doc.scrollTop || 0;
        const winMax = doc.scrollHeight - window.innerHeight;
        if (winMax > 1 && outer.offsetHeight >= doc.scrollHeight * 0.6) {
          p = clamp01(winTop / Math.max(1, winMax));
        } else {
          const rect = outer.getBoundingClientRect();
          const vh = window.innerHeight || 800;
          p = clamp01(-rect.top / Math.max(1, rect.height - vh));
        }
      }

      progressRef.current = p;
      const quantized = Math.round(p * 250);
      if (quantized !== lastQuantized) {
        lastQuantized = quantized;
        setProgress(p);
        const nextTile = Math.min(
          tileLabels.length - 1,
          Math.max(0, Math.round(p * (tileLabels.length - 1)))
        );
        setSelectedTile((prev) => (prev === nextTile ? prev : nextTile));
      }
    };

    const scheduleMeasure = () => {
      measure();
      cancelAnimationFrame(rafMeasure);
      rafMeasure = requestAnimationFrame(measure);
    };

    const host = resolveScrollHost(outer);
    measure();
    host?.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('scroll', measure, { passive: true, capture: true });
    window.addEventListener('wheel', scheduleMeasure, { passive: true, capture: true });
    window.addEventListener('resize', measure, { passive: true });
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(outer);
    if (host) ro?.observe(host);

    return () => {
      cancelAnimationFrame(rafMeasure);
      host?.removeEventListener('scroll', measure);
      window.removeEventListener('scroll', measure, true);
      window.removeEventListener('wheel', scheduleMeasure, true);
      window.removeEventListener('resize', measure);
      ro?.disconnect();
    };
  }, [tileLabels.length]);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const width = Math.max(1, stage.clientWidth, canvas.clientWidth);
    const height = Math.max(1, stage.clientHeight, canvas.clientHeight);
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 100);
    camera.position.set(0, 1.2, 9.0);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);

    const colors = [0xff1e1e, 0xffe600, 0x00d95a, 0xd900ff];
    const anchors: Array<[number, number, number]> = [
      [-4.6, 2.4, -0.8],
      [4.5, 2.2, -1.0],
      [-4.9, -0.4, 0.4],
      [4.8, -0.6, 0.2],
      [-4.1, -2.6, -0.6],
      [4.2, -2.5, -0.4],
      [-2.8, 3.2, -1.8],
      [2.9, 3.0, -1.6],
    ];

    const boxes: THREE.Mesh[] = [];
    const edgeGeos: THREE.EdgesGeometry[] = [];
    const edgeMats: THREE.LineBasicMaterial[] = [];

    for (let i = 0; i < anchors.length; i++) {
      const size = 0.82 + (i % 3) * 0.24;
      // <----3D-DESIGN OF YOUR CHOICE----->
      const geo = new THREE.BoxGeometry(size, size, size);
      const mat = new THREE.MeshStandardMaterial({
        color: colors[i % colors.length],
        roughness: 0.35,
        metalness: 0.08,
      });
      const box = new THREE.Mesh(geo, mat);
      const edges = new THREE.EdgesGeometry(geo);
      const edgeMat = new THREE.LineBasicMaterial({ color: 0x000000 });
      box.add(new THREE.LineSegments(edges, edgeMat));
      edgeGeos.push(edges);
      edgeMats.push(edgeMat);

      const [ax, ay, az] = anchors[i];
      box.position.set(ax, ay, az);
      scene.add(box);
      boxes.push(box);
    }

    const microCount = 20;
    // <----3D-DESIGN OF YOUR CHOICE----->
    const microGeo = new THREE.BoxGeometry(0.32, 0.32, 0.32);
    const microMat = new THREE.MeshStandardMaterial({
      color: 0x111111,
      roughness: 0.4,
      metalness: 0.15,
    });
    const microCubes = new THREE.InstancedMesh(microGeo, microMat, microCount);
    const microDummy = new THREE.Object3D();
    scene.add(microCubes);

    const ambient = new THREE.AmbientLight(0xffffff, 0.9);
    scene.add(ambient);
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.45);
    dirLight.position.set(5, 10, 7);
    scene.add(dirLight);

    let disposed = false;
    let frame = 0;
    const start = performance.now();

    const tick = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const elapsed = (performance.now() - start) / 1000;
      const p = progressRef.current;

      const target = pointerTargetRef.current;
      const smooth = smoothPointerRef.current;
      if (!reduced) {
        const tx = target.active ? target.x : 0.5;
        const ty = target.active ? target.y : 0.5;
        smooth.x += (tx - smooth.x) * 0.08;
        smooth.y += (ty - smooth.y) * 0.08;
      } else {
        smooth.x = 0.5;
        smooth.y = 0.5;
      }
      const px = smooth.x - 0.5;
      const py = smooth.y - 0.5;

      const orbit = reduced ? 0 : (p - 0.5) * 1.95;
      camera.position.x = Math.sin(orbit) * 3.2 + px * 1.5;
      camera.position.y = 1.2 + (reduced ? 0 : Math.sin(p * Math.PI) * 1.5) - py * 0.9;
      camera.position.z = reduced ? 9.0 : 9.2 - Math.sin(p * Math.PI) * 3.1 - p * 1.3;
      camera.lookAt(px * 0.25, 0.35 - py * 0.2, 0);

      const swirlAngle = reduced ? 0 : p * Math.PI * 1.35;
      const cosS = Math.cos(swirlAngle);
      const sinS = Math.sin(swirlAngle);
      const spread = reduced ? 1 : 1 + Math.sin(p * Math.PI) * 0.32;

      boxes.forEach((box, i) => {
        const [ax, ay, az] = anchors[i];
        const rx = (ax * cosS - ay * sinS * 0.45) * spread;
        const ry = (ay + Math.sin(p * Math.PI * 2 + i) * 0.9) * (reduced ? 1 : spread);
        box.rotation.x = reduced ? 0.35 : elapsed * (0.35 + i * 0.08) + p * Math.PI * 2.5 + py * 0.45;
        box.rotation.y = reduced ? 0.45 : elapsed * (0.28 + i * 0.1) - p * Math.PI * 2.2 + px * 0.55;
        box.position.x = (reduced ? ax : rx) + (reduced ? 0 : px * (0.35 + (i % 2) * 0.15));
        box.position.y = (reduced ? ay : ry) + (reduced ? 0 : Math.sin(elapsed * 0.9 + i) * 0.25 - py * 0.28);
        box.position.z = az + (reduced ? 0 : Math.cos(elapsed * 0.6 + i + p * 5.0) * (0.35 + p * 1.4));
        const sc = reduced ? 1 : 0.86 + Math.sin(p * Math.PI * 2 + i * 0.7) * 0.28 + p * 0.3;
        box.scale.setScalar(sc);
      });

      for (let i = 0; i < microCount; i++) {
        const ang = (i / microCount) * Math.PI * 2 + (reduced ? 0 : elapsed * (0.35 + p * 1.1) + p * 4.5);
        const rad = 3.2 + (i % 3) * 1.35 + (reduced ? 0 : p * 1.8);
        microDummy.position.set(
          Math.cos(ang) * rad,
          Math.sin(ang * 1.5) * 2.6,
          Math.sin(ang) * 2.8 - 1.2
        );
        microDummy.rotation.set(ang, ang * 1.3, 0);
        microDummy.scale.setScalar(reduced ? 0.7 : 0.6 + p * 0.75);
        microDummy.updateMatrix();
        microCubes.setMatrixAt(i, microDummy.matrix);
      }
      microCubes.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);
      if (!reduced) {
        frame = requestAnimationFrame(tick);
      }
    };
    frame = requestAnimationFrame(tick);

    const handleResize = () => {
      if (disposed) return;
      const w = Math.max(1, stage.clientWidth, canvas.clientWidth);
      const h = Math.max(1, stage.clientHeight, canvas.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      if (reduced) renderer.render(scene, camera);
    };
    window.addEventListener('resize', handleResize);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    ro?.observe(stage);

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', handleResize);
      ro?.disconnect();
      boxes.forEach((box) => {
        box.geometry.dispose();
        const mat = box.material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else mat.dispose();
      });
      edgeGeos.forEach((g) => g.dispose());
      edgeMats.forEach((m) => m.dispose());
      microGeo.dispose();
      microMat.dispose();
      renderer.dispose();
    };
  }, [reduced]);

  const jumpToTile = (idx: number) => {
    setSelectedTile(idx);
    const outer = ref.current;
    if (!outer) return;
    const host = resolveScrollHost(outer);
    const targetProgress = tileLabels.length > 1 ? idx / (tileLabels.length - 1) : 0;
    const behavior: ScrollBehavior = reduced ? 'auto' : 'smooth';
    if (host && host.scrollHeight - host.clientHeight > 1) {
      host.scrollTo({ top: targetProgress * (host.scrollHeight - host.clientHeight), behavior });
    } else {
      const doc = document.documentElement;
      const winMax = doc.scrollHeight - window.innerHeight;
      if (winMax > 1) window.scrollTo({ top: targetProgress * winMax, behavior });
    }
  };

  const handleCtaMouseDown = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (reduced) return;
    e.currentTarget.style.transform = 'translate(6px, 6px)';
    e.currentTarget.style.boxShadow = '4px 4px 0 #000000';
  };
  const handleCtaMouseUp = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (reduced) return;
    e.currentTarget.style.transform = 'translate(2px, 2px)';
    e.currentTarget.style.boxShadow = '8px 8px 0 #000000';
  };

  const updatePointer = (clientX: number, clientY: number, el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current = {
      x: Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (clientY - rect.top) / rect.height)),
      active: true,
    };
  };

  const scrollPct = Math.round(progress * 100);

  return (
    <section
      ref={ref}
      onPointerMove={(e) => updatePointer(e.clientX, e.clientY, e.currentTarget)}
      onMouseMove={(e) => updatePointer(e.clientX, e.clientY, e.currentTarget)}
      onPointerLeave={() => { pointerTargetRef.current.active = false; }}
      onMouseLeave={() => { pointerTargetRef.current.active = false; }}
      className={[
        'relative w-full min-h-[260vh] overflow-x-clip',
        'bg-[#fafafa] text-[#000000]',
        className ?? '',
      ].join(' ')}
      style={{ backgroundColor: '#fafafa', color: '#000000' }}
    >
      {/* Sticky Neo-Brutalist WebGL stage + pinned interactive deck */}
      <div
        ref={stageRef}
        className="sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip flex flex-col items-center justify-between px-6 sm:px-12 py-6 md:py-8 z-10"
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 z-0 w-full h-full block pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative z-10 w-full max-w-5xl text-center px-2 sm:px-4 my-auto">
          <div className="flex flex-wrap items-center justify-center gap-3 mb-4">
            <span
              className="inline-block tracking-[0.42em] uppercase text-xs font-black border-2 border-black px-3 py-1 shadow-[4px_4px_0_#000000]"
              style={{
                color: '#000000',
                backgroundColor: '#ffe600',
              }}
            >
              Neo-brutalism
            </span>
            <span
              className="inline-block tracking-[0.25em] uppercase text-xs font-black font-mono border-2 border-black px-3 py-1 shadow-[4px_4px_0_#ff2a2a]"
              style={{
                color: '#ffffff',
                backgroundColor: '#000000',
              }}
            >
              SCROLL {String(scrollPct).padStart(2, '0')}%
            </span>
          </div>

          <h1
            className="text-5xl sm:text-7xl md:text-[6.2rem] font-black leading-[0.92] tracking-tighter mb-4 italic"
            style={{
              color: '#000000',
              textShadow: '6px 6px 0 #ff2a2a',
              letterSpacing: '-0.03em',
              transform: reduced
                ? undefined
                : `translate3d(${((progress - 0.5) * -42).toFixed(1)}px, ${((0.5 - progress) * 14).toFixed(1)}px, 0) skewX(${((progress - 0.5) * -10).toFixed(2)}deg)`,
            }}
          >
            {heading}
          </h1>
          <p
            className="text-sm md:text-base font-medium leading-relaxed max-w-2xl mx-auto mb-6"
            style={{ color: '#141414' }}
          >
            {subheading}
          </p>

          <div
            className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 w-full max-w-3xl mx-auto mb-6"
            style={{
              transform: reduced ? undefined : `scale(${0.95 + Math.sin(progress * Math.PI) * 0.05})`,
              transition: reduced ? 'none' : 'transform 0.25s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {tileLabels.map((tag, i) => {
              const accent = tileColors[i % tileColors.length];
              const isSelected = selectedTile === i;
              const waveY = reduced ? 0 : Math.sin(progress * Math.PI * 2 + i * 0.65) * 9;
              return (
                <div
                  key={tag}
                  style={{
                    transform: `translateY(${waveY.toFixed(1)}px)`,
                    transition: reduced ? 'none' : 'transform 0.2s cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => jumpToTile(i)}
                    className="w-full relative h-20 md:h-24 bg-white border-[3px] border-black flex flex-col items-start justify-between p-3 group shadow-[8px_8px_0_#000000] hover:shadow-[4px_4px_0_#000000] hover:translate-x-[3px] hover:translate-y-[3px] transition-all text-left cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#ff2a2a]"
                    style={{
                      backgroundColor: isSelected ? accent : '#ffffff',
                    }}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="text-xs font-black uppercase tracking-widest text-black">
                        0{i}
                      </span>
                      <span
                        className="w-3 h-3 border-2 border-black"
                        style={{ backgroundColor: isSelected ? '#000000' : accent }}
                        aria-hidden="true"
                      />
                    </div>
                    <span className="text-[11px] font-black uppercase tracking-[0.2em] text-black">
                      {tag}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => jumpToTile((selectedTile + 1) % tileLabels.length)}
            className="group relative inline-flex items-center gap-3 px-8 py-3.5 rounded-none text-sm md:text-base font-black uppercase tracking-[0.2em] border-4 border-black transition-transform cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#ff2a2a]"
            style={{
              backgroundColor: '#000000',
              color: '#ffffff',
              boxShadow: '10px 10px 0 #ff2a2a',
            }}
            onMouseDown={handleCtaMouseDown}
            onMouseUp={handleCtaMouseUp}
            onMouseEnter={(e) => {
              if (reduced) return;
              const btn = e.currentTarget;
              btn.style.transform = 'translate(3px, 3px)';
              btn.style.boxShadow = '7px 7px 0 #ff2a2a';
            }}
            onMouseLeave={(e) => {
              if (reduced) return;
              const btn = e.currentTarget;
              btn.style.transform = '';
              btn.style.boxShadow = '10px 10px 0 #ff2a2a';
            }}
          >
            <span>Enter deck · 0{selectedTile}</span>
            <span
              className="transition-transform group-hover:translate-x-1"
              style={{ color: '#ffe600' }}
              aria-hidden="true"
            >
              ▸
            </span>
          </button>
        </div>

        {/* Bottom live SCROLL XX% progress bar */}
        <div className="relative z-10 w-full max-w-3xl mx-auto">
          <div className="flex items-center justify-between text-[11px] font-black font-mono uppercase tracking-[0.2em] mb-1.5">
            <span>ACTIVE CELL: 0{selectedTile} · {tileLabels[selectedTile]}</span>
            <span>SCROLL {scrollPct}%</span>
          </div>
          <div className="h-3 w-full bg-white border-2 border-black shadow-[4px_4px_0_#000000] overflow-hidden">
            <div
              className="h-full"
              style={{
                width: `${Math.max(4, scrollPct)}%`,
                backgroundColor: tileColors[selectedTile % tileColors.length],
                transition: reduced ? 'none' : 'width 120ms linear, background-color 180ms ease',
              }}
            />
          </div>
        </div>
      </div>

      {/* Scrolled brutalist manifesto chapters along margins */}
      <div className="relative z-20 mt-8 w-full max-w-6xl mx-auto px-4 sm:px-8 pb-24 space-y-[24vh] pointer-events-none">
        {BRUTAL_CHECKPOINTS.map((cp, i) => {
          const isEven = i % 2 === 0;
          const isCurrent = Math.abs(progress - cp.targetProgress) < 0.22;
          return (
            <div
              key={cp.code}
              className={`max-w-[310px] mx-auto ${isEven ? 'md:mr-auto md:ml-0' : 'md:ml-auto md:mr-0'}`}
            >
              <button
                type="button"
                onClick={() => jumpToTile(cp.tileIndex)}
                className="pointer-events-auto w-full text-left p-5 border-[3px] border-black bg-white shadow-[8px_8px_0_#000000] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[6px_6px_0_#000000] transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#ff2a2a]"
                style={{
                  backgroundColor: isCurrent ? cp.color : '#ffffff',
                }}
              >
                <div className="flex items-center justify-between text-[10px] font-black font-mono uppercase tracking-[0.24em] mb-2">
                  <span>STAMP {cp.code}</span>
                  <span>{Math.round(cp.targetProgress * 100)}%</span>
                </div>
                <h2 className="text-xl font-black uppercase tracking-tight mb-1.5 text-black">
                  {cp.title}
                </h2>
                <p className="text-xs font-medium leading-relaxed text-black/85">
                  {cp.text}
                </p>
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

GodNeoBrutalism.displayName = 'GodNeoBrutalism';
export default GodNeoBrutalism;
