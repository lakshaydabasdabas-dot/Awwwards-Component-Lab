import * as React from 'react';
import * as THREE from 'three';

interface GodSwissTypographyProps {
  className?: string;
  heading?: string;
  subheading?: string;
}

// <----INSERT YOUR CARD DESIGN----->
const SWISS_CHAPTERS = [
  { id: 's1', code: '01 / RATIO 1:1.414', title: 'Modular Baseline', detail: 'Orthographic mesh enters flat before diagonal tension shifts the raster plane.' },
  { id: 's2', code: '02 / DIAGONAL AXIS', title: 'Vermilion Vector', detail: 'The crimson axis rotates 54° across scroll while wireframe wave amplitude triples.' },
  { id: 's3', code: '03 / AKZIDENZ SHEAR', title: 'Asymmetric Display', detail: 'Oversized type shears -3.5° to +3.5° against counter-gliding kicker alignment.' },
  { id: 's4', code: '04 / RASTER LOCK', title: 'Harmonic Grid', detail: 'All 8 Swiss modules settle in sequence as camera zoom locks to 1.34×.' },
] as const;

function findScrollHost(el: HTMLElement | null): HTMLElement | null {
  if (!el) return null;
  const stage = el.closest('[data-showcase-scroll-stage="true"]');
  if (stage instanceof HTMLElement) return stage;
  let parent = el.parentElement;
  while (parent) {
    const oy = window.getComputedStyle(parent).overflowY;
    if ((oy === 'auto' || oy === 'scroll') && parent.scrollHeight > parent.clientHeight + 1) {
      return parent;
    }
    parent = parent.parentElement;
  }
  return null;
}

function readHostProgress(host: HTMLElement | null): number {
  if (host) {
    const max = Math.max(1, host.scrollHeight - host.clientHeight);
    return Math.min(1, Math.max(0, host.scrollTop / max));
  }
  const doc = document.documentElement;
  const max = Math.max(1, doc.scrollHeight - window.innerHeight);
  const top = window.scrollY || doc.scrollTop || 0;
  return Math.min(1, Math.max(0, top / max));
}

/**
 * COMP-101-God — Swiss international typography (god-level).
 *
 * Three.js scroll-driven asymmetric typographic composition with grid.
 * Features:
 *  - WebGL grid of particles with scroll-driven displacement
 *  - Asymmetric high-fashion typographic layout (rotated kicker, oversized headline)
 *  - Swiss grid system with ruled lines and modular scale
 *  - Scroll-choreographed opacity/scale on grid cells
 *  - prefers-reduced-motion support (static grid, no particle motion)
 *  - Keyboard accessible, zero-prop standalone mount
 *  - Responsive grid and typography
 */
// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function GodSwissTypography({
  className,
  heading = 'Swiss International',
  subheading = 'Asymmetric typographic composition — grid-driven editorial system',
}: GodSwissTypographyProps) {
  const ref = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  const [progress, setProgress] = React.useState(0);
  const progressRef = React.useRef(0);
  const pointerTargetRef = React.useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = React.useRef({ x: 0.5, y: 0.5 });
  const [activeCard, setActiveCard] = React.useState<number | null>(null);
  const [reduced, setReduced] = React.useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  React.useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const handlePointerMove = React.useCallback((e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current.x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    pointerTargetRef.current.y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    pointerTargetRef.current.active = true;
  }, []);

  const handlePointerLeave = React.useCallback(() => {
    pointerTargetRef.current.active = false;
  }, []);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const host = findScrollHost(el);
    let wheelRaf = 0;

    const measure = () => {
      const p = readHostProgress(host);
      progressRef.current = p;
      setProgress((prev) => (Math.abs(prev - p) >= 0.002 ? p : prev));
    };

    const onWheel = () => {
      cancelAnimationFrame(wheelRaf);
      wheelRaf = requestAnimationFrame(measure);
    };

    measure();
    host?.addEventListener('scroll', measure, { passive: true });
    host?.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('scroll', measure, { passive: true, capture: true });
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('resize', measure, { passive: true });
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    if (host) ro?.observe(host);

    return () => {
      cancelAnimationFrame(wheelRaf);
      host?.removeEventListener('scroll', measure);
      host?.removeEventListener('wheel', onWheel);
      window.removeEventListener('scroll', measure, true);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', measure);
      ro?.disconnect();
    };
  }, []);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const width = Math.max(1, stage.clientWidth, canvas.clientWidth);
    const height = Math.max(1, stage.clientHeight, canvas.clientHeight);
    const aspect = width / height;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(
      -aspect * 4,
      aspect * 4,
      4,
      -4,
      0.1,
      100
    );
    camera.position.z = 10;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);

    const cols = reduced ? 10 : 20;
    const rows = reduced ? 8 : 14;
    const spacing = 0.72;
    const basePositions = new Float32Array(cols * rows * 3);
    const positions = new Float32Array(cols * rows * 3);
    const indices: number[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        const x = (c - (cols - 1) / 2) * spacing;
        const y = (r - (rows - 1) / 2) * spacing;
        basePositions[i * 3] = x;
        basePositions[i * 3 + 1] = y;
        basePositions[i * 3 + 2] = 0;
        positions[i * 3] = x;
        positions[i * 3 + 1] = y;
        positions[i * 3 + 2] = 0;
        if (c < cols - 1 && r < rows - 1) {
          indices.push(i, i + 1, i + cols, i + 1, i + cols + 1, i + cols);
        }
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    const material = new THREE.MeshBasicMaterial({
      color: 0x18181b,
      wireframe: true,
      transparent: true,
      opacity: 0.2,
    });
    const grid = new THREE.Mesh(geometry, material);
    scene.add(grid);

    // Swiss vermilion diagonal axis rule
    const axisGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-aspect * 4.8, -2.8, 0.2),
      new THREE.Vector3(aspect * 4.8, 2.8, 0.2),
    ]);
    const axisMat = new THREE.LineBasicMaterial({
      color: 0xdc2626,
      transparent: true,
      opacity: 0.65,
    });
    const axisLine = new THREE.Line(axisGeo, axisMat);
    scene.add(axisLine);

    let disposed = false;
    let frame = 0;
    let smoothActive = 0;
    const start = performance.now();
    const posAttr = geometry.getAttribute('position') as THREE.BufferAttribute;

    const tick = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const elapsed = (performance.now() - start) / 1000;
      const p = progressRef.current;

      if (!reduced) {
        const ptr = pointerTargetRef.current;
        const sm = smoothPointerRef.current;
        const tx = ptr.active ? ptr.x : 0.5;
        const ty = ptr.active ? ptr.y : 0.5;
        sm.x += (tx - sm.x) * 0.08;
        sm.y += (ty - sm.y) * 0.08;
        smoothActive += ((ptr.active ? 1 : 0) - smoothActive) * 0.08;
        const ox = sm.x - 0.5;
        const oy = sm.y - 0.5;
        const pxWorld = ox * (camera.right - camera.left);
        const pyWorld = -oy * 8;

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const i = r * cols + c;
            const bx = basePositions[i * 3];
            const by = basePositions[i * 3 + 1];
            const wave = Math.sin(bx * (0.65 + p * 0.7) + elapsed * 0.9 + p * 8.0) * (0.14 + p * 0.44);
            const dx = bx - pxWorld;
            const dy = by - pyWorld;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const pull = Math.exp(-dist * 0.45) * 0.4 * smoothActive;
            posAttr.setXYZ(
              i,
              bx + dx * pull * 0.14,
              by + wave + dy * pull * 0.14,
              Math.cos(by * 0.55 + elapsed * 0.7 + p * 5.5) * (0.25 + p * 0.95) + pull
            );
          }
        }
        posAttr.needsUpdate = true;
        material.opacity = 0.16 + p * 0.22;
        grid.rotation.z = Math.sin(elapsed * 0.35) * 0.03 + (p - 0.5) * 0.46 + ox * 0.06;
        grid.rotation.y = (p - 0.5) * 0.48 + ox * 0.16;
        grid.rotation.x = (p - 0.5) * 0.28 + oy * 0.14;
        axisLine.rotation.z = -0.35 + p * 0.95 - ox * 0.08;
        axisLine.scale.setScalar(0.9 + p * 0.45);
        camera.zoom = 0.86 + p * 0.48;
        camera.updateProjectionMatrix();
        camera.position.set(ox * 0.45 + (p - 0.5) * 0.7, -oy * 0.35, 10);
        camera.lookAt(0, 0, 0);
      }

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
      const nextAspect = w / h;
      camera.left = -nextAspect * 4;
      camera.right = nextAspect * 4;
      camera.top = 4;
      camera.bottom = -4;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
    };
    window.addEventListener('resize', handleResize);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    ro?.observe(stage);

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', handleResize);
      ro?.disconnect();
      geometry.dispose();
      material.dispose();
      axisGeo.dispose();
      axisMat.dispose();
      renderer.dispose();
    };
  }, [reduced]);

  const cellSpecs = [
    'MOD-01 · 1:1.414',
    'MOD-02 · BASELINE',
    'MOD-03 · AKZIDENZ',
    'MOD-04 · ASYMMETRY',
    'MOD-05 · AXIS 08°',
    'MOD-06 · RASTER',
    'MOD-07 · CONTRAST',
    'MOD-08 · PROPORTION',
  ];

  const pct = Math.round(progress * 100);
  const scrollCell = Math.min(cellSpecs.length - 1, Math.floor(progress * cellSpecs.length));
  const effectiveActive = activeCard ?? scrollCell;
  const activeChapter = Math.min(SWISS_CHAPTERS.length - 1, Math.floor(progress * SWISS_CHAPTERS.length));

  return (
    <section
      ref={ref}
      className={[
        'relative w-full min-h-[260vh] overflow-x-clip bg-[#fafafb] text-[#000000]',
        className ?? '',
      ].join(' ')}
      style={{ backgroundColor: '#fafafb', color: '#000000' }}
    >
      <div
        ref={stageRef}
        onPointerMove={handlePointerMove}
        onMouseMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onMouseLeave={handlePointerLeave}
        className="sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip flex flex-col items-start justify-center px-6 sm:px-12 py-8 md:py-10"
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 z-0 w-full h-full block pointer-events-none"
          aria-hidden="true"
        />

        {/* Swiss ruled baseline / grid lines */}
        <div
          className="absolute inset-0 z-[1] pointer-events-none bg-[linear-gradient(to_right,#000000_1px,transparent_1px),linear-gradient(to_bottom,#000000_1px,transparent_1px)] bg-[size:48px_48px] opacity-[0.045]"
          aria-hidden="true"
        />

        <div className="relative z-10 w-full max-w-6xl mx-auto px-2 sm:px-6 flex-1 flex flex-col justify-between">
          {/* Asymmetric kicker & display headline */}
          <div className="flex flex-col mb-5 md:mb-6 pl-6 md:pl-8 border-l-4 border-black">
            <div className="flex items-center justify-between gap-4 mb-2">
              <div className="flex items-center gap-3">
                <span className="inline-block w-2 h-2 bg-[#dc2626]" aria-hidden="true" />
                <span
                  className="inline-block tracking-[0.4em] uppercase text-[0.75rem] font-bold"
                  style={{
                    color: '#000000',
                    transform: reduced
                      ? 'rotate(-1.5deg)'
                      : `rotate(${-2.5 + progress * 4}deg) translateX(${(progress - 0.5) * 44}px)`,
                    transformOrigin: 'left',
                  }}
                >
                  Swiss typography · {SWISS_CHAPTERS[activeChapter]?.code}
                </span>
              </div>
              <span className="font-mono text-xs font-bold tracking-[0.22em] text-[#dc2626]">
                SCROLL {String(pct).padStart(2, '0')}%
              </span>
            </div>

            <h1
              className="text-5xl sm:text-7xl md:text-8xl lg:text-[6.5rem] font-black leading-[0.94] tracking-tight mb-4 italic"
              style={{
                color: '#000000',
                transform: reduced
                  ? 'rotate(-1deg)'
                  : `rotate(${-2 + progress * 2.5}deg) skewX(${(progress - 0.5) * -7}deg) translateX(${(progress - 0.5) * -28}px)`,
                transformOrigin: 'left',
              }}
            >
              {heading}
            </h1>
            <p
              className="text-base md:text-lg leading-7 max-w-xl"
              style={{ color: '#1a1a1a', fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif' }}
            >
              {subheading}
            </p>
          </div>

          {/* Grid cards */}
          <div
            className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 w-full max-w-6xl"
            style={{
              opacity: 0.72 + progress * 0.28,
              transform: `scale(${reduced ? 1 : 0.94 + progress * 0.08})`,
              transition: reduced ? 'none' : 'opacity 0.35s ease, transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {cellSpecs.map((spec, i) => {
              const isSelected = effectiveActive === i;
              const cellWave = reduced
                ? 0
                : Math.sin(progress * Math.PI * 2 + i * 0.65) * 10 + (1 - progress) * (i % 2 === 0 ? 16 : -12);
              return (
                <button
                  key={spec}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setActiveCard(activeCard === i ? null : i)}
                  className="group relative h-24 md:h-32 border bg-white/85 backdrop-blur-[2px] p-3.5 md:p-4 flex flex-col justify-between text-left overflow-hidden focus:outline-none focus:ring-2 focus:ring-[#dc2626] cursor-pointer"
                  style={{
                    borderColor: isSelected ? '#dc2626' : `rgba(0,0,0,${0.22 + i * 0.05})`,
                    boxShadow: isSelected ? '0 10px 28px rgba(220,38,38,0.14)' : undefined,
                    transform: `translateY(${cellWave}px)`,
                    transition: reduced ? 'none' : 'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.2s ease',
                  }}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className="text-xs md:text-sm font-mono font-bold tracking-wider transition-colors"
                      style={{ color: isSelected ? '#dc2626' : '#000000' }}
                    >
                      0{i}
                    </span>
                    <span
                      className="w-1.5 h-1.5 rounded-full transition-colors"
                      style={{ backgroundColor: isSelected ? '#dc2626' : 'rgba(0,0,0,0.25)' }}
                      aria-hidden="true"
                    />
                  </div>
                  <span className="text-[10px] font-mono tracking-[0.18em] uppercase text-black/70 group-hover:text-black transition-colors">
                    {spec}
                  </span>
                  <div
                    className="absolute inset-0 bg-black/[0.04] opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>

          {/* Ruled progress bar */}
          <div className="mt-6 pt-3 border-t border-black/15 flex flex-wrap items-center justify-between gap-4 text-[11px] font-mono uppercase tracking-[0.18em]">
            <span>ACTIVE MODULE: {cellSpecs[effectiveActive]}</span>
            <div className="flex items-center gap-3">
              <span className="font-bold text-[#dc2626]">SCROLL {String(pct).padStart(2, '0')}%</span>
              <div className="w-32 h-1.5 bg-black/10 overflow-hidden">
                <div
                  className="h-full bg-[#dc2626]"
                  style={{
                    width: `${pct}%`,
                    transition: reduced ? 'none' : 'width 0.12s linear',
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Scrolled Swiss editorial checkpoints */}
      <div className="relative z-20 w-full max-w-6xl mx-auto px-6 sm:px-12 pt-8 pb-24 pointer-events-none">
        <div className="max-w-sm ml-auto space-y-[26vh]">
          {SWISS_CHAPTERS.map((ch, idx) => {
            const active = idx === activeChapter;
            return (
              <article
                key={ch.id}
                className={`pointer-events-auto border p-5 backdrop-blur-md transition-colors ${
                  active ? 'bg-white/95 border-[#dc2626] shadow-[0_12px_32px_rgba(220,38,38,0.12)]' : 'bg-white/85 border-black/20'
                }`}
              >
                <span className="block text-[10px] font-mono font-bold tracking-[0.22em] uppercase text-[#dc2626] mb-1">
                  {ch.code}
                </span>
                <h2 className="text-base font-black tracking-tight text-black">{ch.title}</h2>
                <p className="mt-1.5 text-xs text-black/75 leading-relaxed">{ch.detail}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

GodSwissTypography.displayName = 'GodSwissTypography';
export default GodSwissTypography;
