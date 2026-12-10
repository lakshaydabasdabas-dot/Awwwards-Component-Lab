import * as React from 'react';
import * as THREE from 'three';

interface GodMonoSystemProps {
  className?: string;
  tone?: 'ink' | 'ice' | 'slate' | 'accent';
  heading?: string;
  subheading?: string;
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const TONES: Record<'ink' | 'ice' | 'slate' | 'accent', { bg: string; ink: string; accent: string }> = {
  ink: { bg: '#050506', ink: '#ffffff', accent: '#cbd5e1' },
  ice: { bg: '#f7f7f5', ink: '#0a0a0a', accent: '#334155' },
  slate: { bg: '#0b1020', ink: '#dbe4ff', accent: '#7c8ae8' },
  accent: { bg: '#e8f553', ink: '#0a0a0a', accent: '#1e293b' },
};

// <----INSERT YOUR CARD DESIGN----->
const MONO_CHAPTERS = [
  { cell: 0, code: '01 · ORIGIN', title: 'Harmonic Baseline', note: 'Radial wireframe at rest; low-frequency standing wave across facets.' },
  { cell: 4, code: '02 · INTERFERENCE', title: 'Axial Shear', note: 'Scroll twist rotates equatorial bands and accelerates harmonic pitch.' },
  { cell: 8, code: '03 · COMPRESSION', title: 'Camera Push-In', note: 'Viewport tracks inward while clip-path aura expands across the canvas.' },
  { cell: 11, code: '04 · RESONANCE', title: 'Singular Lock', note: 'Peak displacement and full phase saturation across all 12 cells.' },
] as const;

function findScrollHost(el: HTMLElement | null): HTMLElement | null {
  if (!el || typeof window === 'undefined') return null;
  const stage = el.closest('[data-showcase-scroll-stage="true"]');
  if (stage instanceof HTMLElement) return stage;
  let cur: HTMLElement | null = el.parentElement;
  while (cur && cur !== document.body && cur !== document.documentElement) {
    const oy = window.getComputedStyle(cur).overflowY;
    if ((oy === 'auto' || oy === 'scroll') && cur.scrollHeight > cur.clientHeight + 1) {
      return cur;
    }
    cur = cur.parentElement;
  }
  return null;
}

function measureScrollProgress(el: HTMLElement): number {
  const host = findScrollHost(el);
  if (host) {
    const maxScroll = Math.max(1, host.scrollHeight - host.clientHeight);
    return Math.min(1, Math.max(0, host.scrollTop / maxScroll));
  }
  const doc = document.documentElement;
  const vh = window.innerHeight || doc.clientHeight || 800;
  const rect = el.getBoundingClientRect();
  if (rect.height > vh + 2) {
    const runway = Math.max(1, rect.height - vh);
    return Math.min(1, Math.max(0, -rect.top / runway));
  }
  const winMax = Math.max(1, doc.scrollHeight - vh);
  const winTop = window.scrollY || doc.scrollTop || 0;
  return Math.min(1, Math.max(0, winTop / winMax));
}

/**
 * COMP-297-God — Monochromatic visual systems (god-level).
 *
 * Three.js scroll-driven shader icosahedron with monochromatic tone system.
 * Uses ref-backed uniforms so tone/harmonic/scroll changes never recreate WebGL.
 */
// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function GodMonoSystem({
  className,
  tone: toneProp = 'ink',
  heading = 'Monochrome System',
  subheading = 'A scroll-driven monochrome visual system',
}: GodMonoSystemProps) {
  const ref = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  const [progress, setProgress] = React.useState(0);
  const [tone, setTone] = React.useState<'ink' | 'ice' | 'slate' | 'accent'>(toneProp);
  const [activeCell, setActiveCell] = React.useState(0);

  React.useEffect(() => {
    setTone(toneProp);
  }, [toneProp]);

  const colors = TONES[tone];
  const progressRef = React.useRef(progress);
  progressRef.current = progress;
  const prevScrollRef = React.useRef(0);
  const lastScrollCellRef = React.useRef(0);
  const activeCellRef = React.useRef(activeCell);
  activeCellRef.current = activeCell;
  const colorsRef = React.useRef(colors);
  colorsRef.current = colors;
  const pointerTargetRef = React.useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = React.useRef({ x: 0.5, y: 0.5 });

  const reduced =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  React.useEffect(() => {
    const section = ref.current;
    if (!section) return;
    const host = findScrollHost(section);
    let wheelRaf = 0;

    const onScroll = () => {
      const cur = ref.current;
      if (!cur) return;
      const next = measureScrollProgress(cur);
      const prev = prevScrollRef.current;
      prevScrollRef.current = next;
      progressRef.current = next;
      setProgress((curr) => (Math.abs(curr - next) > 0.001 || next === 0 || next === 1 ? next : curr));

      if (Math.abs(next - prev) > 0.004) {
        const nextCell = Math.min(11, Math.floor(next * 12));
        if (nextCell !== lastScrollCellRef.current) {
          lastScrollCellRef.current = nextCell;
          setActiveCell(nextCell);
        }
      }
    };

    const onWheel = () => {
      onScroll();
      cancelAnimationFrame(wheelRaf);
      wheelRaf = requestAnimationFrame(onScroll);
    };

    onScroll();
    host?.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onScroll) : null;
    ro?.observe(section);
    if (host) ro?.observe(host);

    return () => {
      cancelAnimationFrame(wheelRaf);
      host?.removeEventListener('scroll', onScroll);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onScroll);
      ro?.disconnect();
    };
  }, []);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const width = Math.max(stage.clientWidth, 320);
    const height = Math.max(stage.clientHeight, 480);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(0, 0, 6.4);

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);

    const vertexShader = `
      varying vec2 vUv;
      varying vec3 vNormal;
      uniform float uTime;
      uniform float uProgress;
      uniform float uHarmonic;
      void main() {
        vUv = uv;
        vNormal = normal;
        vec3 pos = position;
        float twist = pos.y * uProgress * 1.85;
        float ct = cos(twist);
        float st = sin(twist);
        pos.xz = mat2(ct, -st, st, ct) * pos.xz;
        float dist = length(pos);
        float freq = 2.6 + uHarmonic * 0.45 + uProgress * 4.5;
        float amp = 0.14 + uProgress * 0.62;
        float wave = sin(dist * freq - uTime * 1.6 + uProgress * 9.42) * amp;
        pos = pos * (0.86 + uProgress * 0.42) + normal * wave;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `;

    const fragmentShader = `
      varying vec2 vUv;
      varying vec3 vNormal;
      uniform float uTime;
      uniform float uProgress;
      uniform vec3 uColor;
      uniform vec3 uAccent;
      uniform vec2 uPointer;
      void main() {
        float bands = smoothstep(0.0, 1.0, abs(sin(vUv.y * (14.0 + uProgress * 28.0) + uTime * 0.8 + uProgress * 9.42)));
        vec3 color = mix(uColor * 0.25, uAccent, bands * (0.68 + uProgress * 0.3));
        float rim = pow(1.0 - max(dot(normalize(vNormal), normalize(vec3(uPointer.x, -uPointer.y, 1.0))), 0.0), 2.0);
        color += uColor * rim * (0.45 + uProgress * 0.55);
        gl_FragColor = vec4(color, 0.65 + uProgress * 0.32);
      }
    `;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.IcosahedronGeometry(2.1, 3);
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: progressRef.current },
        uHarmonic: { value: activeCellRef.current },
        uColor: { value: new THREE.Color(colorsRef.current.ink) },
        uAccent: { value: new THREE.Color(colorsRef.current.accent) },
        uPointer: { value: new THREE.Vector2(0, 0) },
      },
      wireframe: true,
      transparent: true,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    let disposed = false;
    let frame = 0;
    const start = performance.now();

    const tick = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const elapsed = (performance.now() - start) / 1000;
      const p = progressRef.current;
      const pt = pointerTargetRef.current;
      const sp = smoothPointerRef.current;
      const tx = pt.active ? pt.x : 0.5;
      const ty = pt.active ? pt.y : 0.5;
      sp.x += (tx - sp.x) * 0.08;
      sp.y += (ty - sp.y) * 0.08;
      const px = reduced ? 0 : sp.x - 0.5;
      const py = reduced ? 0 : sp.y - 0.5;

      material.uniforms.uTime.value = elapsed;
      material.uniforms.uProgress.value = p;
      material.uniforms.uHarmonic.value = activeCellRef.current;
      material.uniforms.uColor.value.set(colorsRef.current.ink);
      material.uniforms.uAccent.value.set(colorsRef.current.accent);
      material.uniforms.uPointer.value.set(px * 1.2, py * 1.2);

      mesh.rotation.y = (reduced ? 0 : elapsed * 0.32) + p * Math.PI * 2.4 + px * 0.8;
      mesh.rotation.x = (reduced ? 0 : Math.sin(elapsed * 0.45) * 0.28) + p * 1.35 + py * 0.55;
      mesh.rotation.z = p * 0.72;
      camera.position.x = Math.sin(p * Math.PI * 1.5) * 1.5 + px * 0.9;
      camera.position.y = Math.cos(p * Math.PI) * 0.65 - py * 0.7;
      camera.position.z = 6.4 - p * 2.4;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);

      if (!reduced) {
        frame = requestAnimationFrame(tick);
      }
    };
    frame = requestAnimationFrame(tick);

    const handleResize = () => {
      if (disposed) return;
      const w = Math.max(stage.clientWidth, 1);
      const h = Math.max(stage.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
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
      renderer.dispose();
    };
  }, [reduced]);

  const isLight = tone === 'ice' || tone === 'accent';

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

  const scrollPct = Math.round(progress * 100);

  return (
    <section
      ref={ref}
      className={[
        'relative w-full min-h-[260vh] overflow-x-clip',
        className ?? '',
      ].join(' ')}
      style={{ backgroundColor: colors.bg, color: colors.ink }}
    >
      <div
        ref={stageRef}
        onPointerMove={(e) => updatePointer(e.currentTarget, e.clientX, e.clientY)}
        onMouseMove={(e) => updatePointer(e.currentTarget, e.clientX, e.clientY)}
        onPointerLeave={resetPointer}
        onMouseLeave={resetPointer}
        className="sticky top-0 z-10 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip flex flex-col items-center justify-between px-6 sm:px-10 py-8"
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full z-0 block"
          aria-hidden="true"
        />

        <div
          className="absolute inset-0 z-0 pointer-events-none"
          style={{
            WebkitClipPath: `circle(${18 + progress * 76}% at 50% 50%)`,
            clipPath: `circle(${18 + progress * 76}% at 50% 50%)`,
            background: `radial-gradient(circle at 50% 50%, ${colors.accent}33, transparent 70%)`,
            opacity: reduced ? 0.4 : 0.9,
          }}
          aria-hidden="true"
        />

        {/* Top live progress bar & harmonic readout */}
        <div
          className="relative z-10 w-full max-w-5xl flex items-center justify-between gap-4 border-b pb-3"
          style={{ borderColor: isLight ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.16)' }}
        >
          <span className="text-[10px] font-mono uppercase tracking-[0.26em]" style={{ color: colors.accent }}>
            Cell {String(activeCell).padStart(2, '0')} / 11 · Tone {tone}
          </span>
          <div className="flex items-center gap-3">
            <div
              className="w-28 sm:w-40 h-1 overflow-hidden"
              style={{ backgroundColor: isLight ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.14)' }}
              aria-hidden="true"
            >
              <div
                className="h-full"
                style={{ width: `${scrollPct}%`, backgroundColor: colors.ink }}
              />
            </div>
            <span className="text-[10px] font-mono uppercase tracking-[0.24em]" style={{ color: colors.ink }}>
              SCROLL {scrollPct}%
            </span>
          </div>
        </div>

        <div className="relative z-10 w-full max-w-3xl text-center px-4 flex flex-col items-center my-auto">
          <span
            className="inline-block tracking-[0.4em] uppercase text-[0.7rem] font-medium mb-4 border-b pb-1.5"
            style={{
              color: colors.accent,
              borderColor: isLight ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.2)',
            }}
          >
            Scroll-driven monochrome
          </span>

          <h1
            className="text-4xl sm:text-6xl md:text-7xl font-black tracking-tighter leading-none mb-3 italic will-change-transform"
            style={{
              color: colors.ink,
              transform: reduced
                ? undefined
                : `translate3d(${(progress - 0.5) * -32}px, ${progress * -14}px, 0) skewX(${(progress - 0.5) * -10}deg)`,
            }}
          >
            {heading}
          </h1>

          <p
            className="text-sm md:text-lg leading-relaxed max-w-xl mx-auto mb-6 opacity-85"
            style={{
              color: colors.ink,
              transform: reduced ? undefined : `translate3d(0, ${progress * -8}px, 0)`,
            }}
          >
            {subheading}
          </p>

          {/* Interactive tone selector */}
          <div className="flex flex-wrap justify-center gap-2 mb-6" role="group" aria-label="Select monochrome tone">
            {(['ink', 'ice', 'slate', 'accent'] as const).map((t) => {
              const selected = t === tone;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTone(t)}
                  aria-pressed={selected}
                  className="px-4 py-1.5 text-[11px] font-mono uppercase tracking-[0.2em] border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2"
                  style={{
                    borderColor: selected ? colors.ink : isLight ? 'rgba(0,0,0,0.25)' : 'rgba(255,255,255,0.25)',
                    backgroundColor: selected ? colors.ink : 'transparent',
                    color: selected ? colors.bg : colors.ink,
                  }}
                >
                  {t}
                </button>
              );
            })}
          </div>

          <div
            className="grid grid-cols-4 sm:grid-cols-6 gap-2.5 md:gap-4 w-full max-w-2xl"
            style={{
              opacity: 0.72 + progress * 0.28,
              transform: reduced
                ? undefined
                : `translateY(${14 * (1 - progress)}px) scale(${0.95 + progress * 0.06})`,
            }}
          >
            {Array.from({ length: 12 }, (_, i) => {
              const active = i === activeCell;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActiveCell(i)}
                  aria-pressed={active}
                  aria-label={`Harmonic cell ${String(i).padStart(2, '0')}`}
                  className="aspect-square rounded-lg border flex items-center justify-center transition-transform hover:scale-105 cursor-pointer focus-visible:outline-none focus-visible:ring-2"
                  style={{
                    color: active ? colors.bg : colors.ink,
                    backgroundColor: active
                      ? colors.ink
                      : isLight
                        ? `rgba(0,0,0,${0.04 + 0.015 * i})`
                        : `rgba(255,255,255,${0.04 + 0.015 * i})`,
                    borderColor: active
                      ? colors.ink
                      : isLight
                        ? 'rgba(0,0,0,0.18)'
                        : 'rgba(255,255,255,0.18)',
                  }}
                >
                  <span className="text-xs font-mono tracking-wider">
                    {String(i).padStart(2, '0')}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Scrolled checkpoint chapters across the 260vh runway */}
      <div className="relative z-20 pointer-events-none mx-auto w-full max-w-6xl px-6 sm:px-10 pt-[12vh] pb-[18vh] flex flex-col gap-[24vh]">
        {MONO_CHAPTERS.map((ch) => {
          const isCurrent = Math.abs(activeCell - ch.cell) <= 1;
          return (
            <div key={ch.code} className="ml-auto w-full max-w-xs pointer-events-auto">
              <button
                type="button"
                onClick={() => setActiveCell(ch.cell)}
                className="w-full text-left p-4 rounded-lg border backdrop-blur-md transition-colors cursor-pointer"
                style={{
                  backgroundColor: isLight ? 'rgba(255,255,255,0.82)' : 'rgba(10,12,18,0.84)',
                  borderColor: isCurrent
                    ? colors.ink
                    : isLight
                      ? 'rgba(0,0,0,0.2)'
                      : 'rgba(255,255,255,0.2)',
                  color: colors.ink,
                }}
              >
                <div className="text-[10px] font-mono uppercase tracking-[0.25em] mb-1" style={{ color: colors.accent }}>
                  {ch.code}
                </div>
                <div className="text-sm font-bold tracking-tight mb-1">{ch.title}</div>
                <p className="text-xs opacity-75 leading-relaxed">{ch.note}</p>
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

GodMonoSystem.displayName = 'GodMonoSystem';
export default GodMonoSystem;
