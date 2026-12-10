import * as React from 'react';
import * as THREE from 'three';

interface GodHighContrastProps {
  className?: string;
  headline?: string;
  kicker?: string;
  body?: string;
  ctaLabel?: string;
  accentColor?: string;
}

// <----INSERT YOUR CARD DESIGN----->
const CONTRAST_CHAPTERS = [
  { id: 'c1', code: '01 / THRESHOLD', title: 'Compressive Scale', detail: 'Type opens tight and taut at 0.90× before accelerating across scroll.' },
  { id: 'c2', code: '02 / POLARITY', title: 'Optical Inversion', detail: 'Crossing 45% in INVERT mode flips field polarity from obsidian to stark paper.' },
  { id: 'c3', code: '03 / VELOCITY', title: 'Particle Vortex', detail: '220 WebGL particles spiral faster with camera dolly zoom toward center.' },
  { id: 'c4', code: '04 / TERMINAL', title: 'Maximum Contrast', detail: 'Headline reaches +4.5° tilt, -7° shear, and 1.24× full-bleed tension.' },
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
 * COMP-298-God — High-contrast typography (god-level).
 *
 * Three.js kinetic typography system with extreme polarity contrast.
 * Features ref-backed WebGL particle updates (zero renderer rebuilds),
 * interactive BLACK / WHITE / INVERT polarity switcher, and crisp scaling.
 */
// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function GodHighContrastTypography({
  className,
  headline = 'EXTREME CONTRAST',
  kicker = 'Typography System',
  body = 'Toggle polarity or scroll to drive type kinetics, particle vortex velocity, and surface inversion.',
  ctaLabel = 'Enter system',
  accentColor = '#ff3b30',
}: GodHighContrastProps) {
  const ref = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  const [progress, setProgress] = React.useState(0);
  const [mode, setMode] = React.useState<'black' | 'white' | 'invert'>('black');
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

  const invert = mode === 'white' || (mode === 'invert' && progress > 0.45);
  const scale = reduced ? 1 : 0.9 + progress * 0.34;
  const rotate = reduced ? 0 : -4.5 + progress * 9;
  const skewX = reduced ? 0 : (progress - 0.5) * -14;

  const invertRef = React.useRef(invert);
  invertRef.current = invert;
  const progressRef = React.useRef(progress);
  progressRef.current = progress;
  const pointerTargetRef = React.useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = React.useRef({ x: 0.5, y: 0.5 });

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

    const width = Math.max(stage.clientWidth, 320);
    const height = Math.max(stage.clientHeight, 480);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 100);
    camera.position.set(0, 0, 6.5);

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);

    const particleCount = reduced ? 60 : 220;
    const positions = new Float32Array(particleCount * 3);
    const velocities = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 12;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 9;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 6;
      velocities[i * 3] = (Math.random() - 0.5) * 0.02;
      velocities[i * 3 + 1] = (Math.random() - 0.5) * 0.02;
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.02;
    }

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({
      size: reduced ? 0.06 : 0.11,
      color: invertRef.current ? 0x111111 : 0xffffff,
      transparent: true,
      opacity: 0.78,
    });
    const particles = new THREE.Points(geometry, material);
    scene.add(particles);

    let disposed = false;
    let frame = 0;
    const start = performance.now();

    const tick = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const elapsed = (performance.now() - start) / 1000;
      const p = progressRef.current;
      material.color.setHex(invertRef.current ? 0x111111 : 0xffffff);
      material.size = reduced ? 0.06 : 0.09 + p * 0.09;

      const pTarget = pointerTargetRef.current;
      const pSmooth = smoothPointerRef.current;
      const tx = pTarget.active ? pTarget.x : 0.5;
      const ty = pTarget.active ? pTarget.y : 0.5;
      const lerp = reduced ? 1 : 0.1;
      pSmooth.x += (tx - pSmooth.x) * lerp;
      pSmooth.y += (ty - pSmooth.y) * lerp;
      const px = reduced ? 0 : pSmooth.x - 0.5;
      const py = reduced ? 0 : pSmooth.y - 0.5;

      if (!reduced) {
        const pos = geometry.attributes.position.array as Float32Array;
        const boost = 1 + p * 3.6;
        const swirl = p * 0.022;
        for (let i = 0; i < particleCount; i++) {
          const ix = i * 3;
          const x = pos[ix];
          const y = pos[ix + 1];
          pos[ix] = x + velocities[ix] * boost - y * swirl;
          pos[ix + 1] = y + velocities[ix + 1] * boost + x * swirl;
          pos[ix + 2] += velocities[ix + 2] * boost;
          if (Math.abs(pos[ix]) > 6.5) {
            pos[ix] = Math.sign(pos[ix]) * 6.5;
            velocities[ix] *= -1;
          }
          if (Math.abs(pos[ix + 1]) > 5.0) {
            pos[ix + 1] = Math.sign(pos[ix + 1]) * 5.0;
            velocities[ix + 1] *= -1;
          }
          if (Math.abs(pos[ix + 2]) > 3.5) {
            pos[ix + 2] = Math.sign(pos[ix + 2]) * 3.5;
            velocities[ix + 2] *= -1;
          }
        }
        geometry.attributes.position.needsUpdate = true;
        particles.rotation.y = elapsed * (0.14 + p * 0.4) + p * 2.1 + px * 0.65;
        particles.rotation.z = (p - 0.5) * 1.25;
        particles.rotation.x = py * 0.35 + (p - 0.5) * 0.4;
        particles.scale.setScalar(0.85 + p * 0.7);
        camera.position.z = 6.5 - p * 3.1;
        camera.position.x = px * 1.1 + Math.sin(p * Math.PI) * 1.0;
        camera.position.y = -py * 0.7 + (p - 0.5) * 0.75;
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

  const handleCta = () => {
    setMode((m) => (m === 'black' ? 'white' : 'black'));
  };

  const handlePointerMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current.x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    pointerTargetRef.current.y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    pointerTargetRef.current.active = true;
  };

  const handlePointerLeave = () => {
    pointerTargetRef.current.active = false;
  };

  const pct = Math.round(progress * 100);
  const activeStep = Math.min(CONTRAST_CHAPTERS.length - 1, Math.floor(progress * CONTRAST_CHAPTERS.length));

  return (
    <section
      ref={ref}
      className={[
        'relative w-full min-h-[260vh] overflow-x-clip transition-colors duration-300',
        className ?? '',
      ].join(' ')}
      style={{
        backgroundColor: invert ? '#f7f7f5' : '#050505',
        color: invert ? '#050505' : '#ffffff',
      }}
    >
      <div
        ref={stageRef}
        onPointerMove={handlePointerMove}
        onMouseMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onMouseLeave={handlePointerLeave}
        className="sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip flex flex-col items-center justify-center px-6 sm:px-12 py-10"
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full z-0 block"
          aria-hidden="true"
        />

        <div
          className="absolute inset-0 z-0 pointer-events-none"
          style={{
            WebkitClipPath: `circle(${22 + progress * 74}% at 50% 50%)`,
            clipPath: `circle(${22 + progress * 74}% at 50% 50%)`,
            background: `radial-gradient(circle at 50% 50%, ${invert ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.14)'} 0%, transparent 72%)`,
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 w-full max-w-5xl text-center px-4 flex flex-col items-center">
          <span
            className="inline-block mb-5 md:mb-6 tracking-[0.45em] uppercase text-xs font-semibold border-b border-current pb-1.5"
            style={{
              color: invert ? '#050505' : '#ffffff',
              transform: reduced ? undefined : `translateX(${(progress - 0.5) * -48}px)`,
            }}
          >
            {kicker} · {CONTRAST_CHAPTERS[activeStep]?.code}
          </span>

          <h1
            className="block font-black tracking-tighter leading-[0.9] mb-5 italic select-none max-w-full break-words"
            style={{
              fontSize: 'clamp(2.8rem, 8vw, 6.75rem)',
              transform: `scale(${scale}) rotate(${rotate}deg) skewX(${skewX}deg)`,
              transformOrigin: 'center',
              color: invert ? '#050505' : '#ffffff',
              transition: reduced ? 'none' : 'transform 0.2s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {headline}
          </h1>

          <p
            className="text-base md:text-lg leading-relaxed max-w-xl mx-auto mb-8 opacity-85"
            style={{
              color: invert ? '#18181b' : '#e4e4e7',
              transform: reduced ? undefined : `translateY(${(progress - 0.5) * -16}px)`,
            }}
          >
            {body}
          </p>

          <div className="flex flex-wrap justify-center gap-3 mb-7" role="group" aria-label="Contrast polarity mode">
            {(['black', 'white', 'invert'] as const).map((label) => {
              const active = mode === label;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => setMode(label)}
                  aria-pressed={active}
                  className="px-6 py-2.5 rounded-none text-xs font-black tracking-[0.2em] uppercase transition-colors border-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2"
                  style={{
                    backgroundColor: active ? (invert ? '#050505' : '#ffffff') : 'transparent',
                    color: active ? (invert ? '#ffffff' : '#050505') : invert ? '#050505' : '#ffffff',
                    borderColor: invert ? '#050505' : '#ffffff',
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleCta}
            className="relative inline-flex items-center gap-2 px-10 py-3.5 rounded-none text-base font-black uppercase tracking-[0.18em] border-2 transition-transform active:translate-x-1 active:translate-y-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2"
            style={{
              backgroundColor: invert ? '#050505' : '#ffffff',
              color: invert ? '#ffffff' : '#050505',
              borderColor: invert ? '#050505' : '#ffffff',
              boxShadow: invert ? `8px 8px 0 ${accentColor}` : `-8px -8px 0 ${accentColor}`,
            }}
          >
            {ctaLabel}
          </button>

          <div className="mt-10 w-full max-w-2xl">
            <div className="flex items-center justify-between text-[11px] font-mono font-bold tracking-[0.22em] uppercase mb-2">
              <span>{invert ? 'POLARITY: LIGHT' : 'POLARITY: DARK'}</span>
              <span style={{ color: accentColor }}>SCROLL {String(pct).padStart(2, '0')}%</span>
            </div>
            <div className={`h-1.5 w-full overflow-hidden ${invert ? 'bg-black/15' : 'bg-white/20'}`}>
              <div
                className="h-full"
                style={{
                  width: `${Math.max(4, pct)}%`,
                  backgroundColor: invert ? '#050505' : accentColor,
                  transition: reduced ? 'none' : 'width 0.12s linear',
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Scrolled kinetic checkpoints along outer edge */}
      <div className="relative z-20 w-full max-w-7xl mx-auto px-6 sm:px-10 pt-8 pb-24 pointer-events-none">
        <div className="space-y-[26vh]">
          {CONTRAST_CHAPTERS.map((ch, idx) => {
            const active = idx === activeStep;
            const alignRight = idx % 2 === 1;
            return (
              <article
                key={ch.id}
                className={`pointer-events-auto max-w-xs border-2 p-4 backdrop-blur-md transition-colors ${
                  alignRight ? 'ml-auto' : 'mr-auto'
                }`}
                style={{
                  backgroundColor: invert ? 'rgba(247,247,245,0.92)' : 'rgba(5,5,5,0.88)',
                  borderColor: active ? accentColor : invert ? 'rgba(5,5,5,0.2)' : 'rgba(255,255,255,0.2)',
                  color: invert ? '#050505' : '#ffffff',
                }}
              >
                <span className="block text-[10px] font-mono font-bold tracking-[0.25em] uppercase mb-1" style={{ color: accentColor }}>
                  {ch.code}
                </span>
                <h2 className="text-sm font-black uppercase tracking-tight">{ch.title}</h2>
                <p className="mt-1 text-xs opacity-80 leading-relaxed">{ch.detail}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

GodHighContrastTypography.displayName = 'GodHighContrastTypography';
export default GodHighContrastTypography;
