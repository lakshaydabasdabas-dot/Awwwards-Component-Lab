import * as React from 'react';
import * as THREE from 'three';

interface GodExperimentalNavProps {
  className?: string;
  brand?: string;
  navItems?: Array<{ label: string; href: string }>;
}

// <----INSERT YOUR NAV LINKS----->
const DEFAULT_NAV = [
  { label: 'System', href: '#system' },
  { label: 'Deck', href: '#deck' },
  { label: 'Tunnel', href: '#tunnel' },
  { label: 'Grid', href: '#grid' },
  { label: 'Void', href: '#void' },
];

// <----INSERT YOUR NAV LINKS----->
const WAYPOINT_COPY = [
  'Entry ring calibrated at outer orbital perimeter.',
  'Magnetic harmonic deck engages radial vortex velocity.',
  'Torus-knot core twists through deep wormhole compression.',
  'Coordinate lattice locks phase across spectral bands.',
  'Terminal horizon reached — full spatial inversion.',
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
 * COMP-299-God — Experimental navigation (god-level).
 *
 * Three.js torus-knot wormhole choreography with magnetic nav controls,
 * pinned sticky WebGL stage, and full-runway scroll checkpoint navigation.
 */
// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function GodExperimentalNavigation({
  className,
  brand = 'SCROLL.NAV',
  navItems = DEFAULT_NAV,
}: GodExperimentalNavProps) {
  const ref = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  const [progress, setProgress] = React.useState(0);
  const [activeIdx, setActiveIdx] = React.useState(0);
  const [reduced, setReduced] = React.useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  const navRefs = React.useRef<Array<HTMLAnchorElement | null>>([]);
  const progressRef = React.useRef(progress);
  progressRef.current = progress;
  const activeIdxRef = React.useRef(activeIdx);
  activeIdxRef.current = activeIdx;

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
        if (navItems.length > 1) {
          const nextNode = Math.min(
            navItems.length - 1,
            Math.max(0, Math.round(p * (navItems.length - 1)))
          );
          setActiveIdx((prev) => (prev === nextNode ? prev : nextNode));
        }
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
  }, [navItems.length]);

  // Magnetic attraction driven via DOM refs (no mousemove React re-renders)
  React.useEffect(() => {
    if (reduced) return;
    const handleMove = (e: MouseEvent) => {
      for (const el of navRefs.current) {
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = e.clientX - cx;
        const dy = e.clientY - cy;
        const dist = Math.hypot(dx, dy);
        if (dist < 110) {
          const pull = (1 - dist / 110) * 0.22;
          el.style.transform = `translate3d(${(dx * pull).toFixed(1)}px, ${(dy * pull).toFixed(1)}px, 0)`;
        } else if (el.style.transform) {
          el.style.transform = '';
        }
      }
    };
    window.addEventListener('mousemove', handleMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMove);
  }, [reduced]);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const width = Math.max(stage.clientWidth, 320);
    const height = Math.max(stage.clientHeight, 480);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 100);
    camera.position.set(0, 0, 8.4);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch {
      return;
    }
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x05070d, 0);

    const vertexShader = `
      varying vec2 vUv;
      varying vec3 vPosition;
      uniform float uTime;
      uniform float uProgress;
      uniform float uNode;
      void main() {
        vUv = uv;
        vPosition = position;
        vec3 pos = position;
        float twist = uProgress * 2.1 * pos.y;
        float ct = cos(twist);
        float st = sin(twist);
        pos.xz = mat2(ct, -st, st, ct) * pos.xz;
        float dist = length(pos);
        float wave = sin(dist * (2.0 + uNode * 0.45 + uProgress * 3.8) - uTime * 1.6 + uProgress * 12.56) * (0.28 + uProgress * 0.56);
        pos += normal * wave;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `;

    const fragmentShader = `
      varying vec2 vUv;
      varying vec3 vPosition;
      uniform float uTime;
      uniform float uProgress;
      uniform vec3 uColor1;
      uniform vec3 uColor2;
      void main() {
        float bands = smoothstep(0.0, 1.0, abs(sin(vUv.y * (14.0 + uProgress * 18.0) + uTime * 1.2 + uProgress * 9.0)));
        vec3 color = mix(uColor2, uColor1, bands * (0.72 + uProgress * 0.28));
        float glow = 1.0 - smoothstep(0.35, 1.25, length(vPosition) / 3.4);
        color += uColor1 * glow * (0.32 + uProgress * 0.45);
        gl_FragColor = vec4(color, 0.78 + uProgress * 0.16);
      }
    `;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.TorusKnotGeometry(1.75, 0.48, 128, 22);
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: progressRef.current },
        uNode: { value: activeIdxRef.current },
        uColor1: { value: new THREE.Color('#38f2d1') },
        uColor2: { value: new THREE.Color('#1e1b4b') },
      },
      wireframe: true,
      transparent: true,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const tunnel = new THREE.Mesh(geometry, material);
    scene.add(tunnel);

    const starCount = 300;
    // <----3D-DESIGN OF YOUR CHOICE----->
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(starCount * 3);
    const starPhase = new Float32Array(starCount);
    for (let i = 0; i < starCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = 1.8 + Math.random() * 4.5;
      starPos[i * 3] = Math.cos(ang) * rad;
      starPos[i * 3 + 1] = Math.sin(ang) * rad;
      starPos[i * 3 + 2] = (Math.random() - 0.5) * 14;
      starPhase[i] = Math.random();
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhase, 1));
    // <----3D-DESIGN OF YOUR CHOICE----->
    const starMat = new THREE.ShaderMaterial({
      vertexShader: `
        uniform float uTime;
        uniform float uProgress;
        attribute float aPhase;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          float speed = 1.2 + uProgress * 6.5;
          p.z = mod(p.z + uTime * speed + uProgress * 18.0 + 7.0, 14.0) - 7.0;
          float swirl = uProgress * 2.8 + aPhase * 1.5;
          float c = cos(swirl);
          float s = sin(swirl);
          p.xy = mat2(c, -s, s, c) * p.xy * (1.0 + uProgress * 0.45);
          vAlpha = smoothstep(-7.0, 0.0, p.z) * (1.0 - smoothstep(3.5, 7.0, p.z));
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = clamp((14.0 + uProgress * 18.0) / max(-mv.z, 1.0), 2.0, 8.5);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        varying float vAlpha;
        void main() {
          float d = distance(gl_PointCoord, vec2(0.5));
          if (d > 0.5) discard;
          float soft = 1.0 - smoothstep(0.08, 0.5, d);
          gl_FragColor = vec4(vec3(0.22, 0.95, 0.82), soft * vAlpha * 0.85);
        }
      `,
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: progressRef.current },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    let disposed = false;
    let frame = 0;
    const start = performance.now();

    const tick = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const elapsed = (performance.now() - start) / 1000;
      const p = progressRef.current;

      material.uniforms.uTime.value = reduced ? 0 : elapsed;
      material.uniforms.uProgress.value = p;
      material.uniforms.uNode.value = activeIdxRef.current;
      starMat.uniforms.uTime.value = reduced ? 0 : elapsed;
      starMat.uniforms.uProgress.value = p;

      tunnel.rotation.y = (reduced ? 0 : elapsed * 0.36) + p * Math.PI * 2.2 + activeIdxRef.current * 0.42;
      tunnel.rotation.x = (reduced ? 0 : Math.sin(elapsed * 0.3) * 0.25) + (p - 0.5) * 1.45;
      tunnel.rotation.z = p * 1.3;
      const scale = 0.88 + Math.sin(p * Math.PI) * 0.42;
      tunnel.scale.setScalar(scale);

      camera.position.x = Math.sin(p * Math.PI * 1.4) * 1.55;
      camera.position.y = Math.cos(p * Math.PI) * 0.85 - 0.2;
      camera.position.z = 8.4 - p * 4.5;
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
      starGeo.dispose();
      starMat.dispose();
      renderer.dispose();
    };
  }, [reduced]);

  const safeActive = navItems.length > 0 ? activeIdx % navItems.length : 0;
  const activeLabel = navItems[safeActive]?.label ?? 'System';
  const scrollPct = Math.round(progress * 100);

  const activateItem = (e: React.MouseEvent | React.KeyboardEvent, idx: number) => {
    e.preventDefault();
    setActiveIdx(idx);
    const outer = ref.current;
    if (!outer) return;
    const host = resolveScrollHost(outer);
    const targetProgress = navItems.length > 1 ? idx / (navItems.length - 1) : 0;
    const behavior: ScrollBehavior = reduced ? 'auto' : 'smooth';
    if (host && host.scrollHeight - host.clientHeight > 1) {
      host.scrollTo({ top: targetProgress * (host.scrollHeight - host.clientHeight), behavior });
    } else {
      const doc = document.documentElement;
      const winMax = doc.scrollHeight - window.innerHeight;
      if (winMax > 1) window.scrollTo({ top: targetProgress * winMax, behavior });
    }
  };

  return (
    <section
      ref={ref}
      className={[
        'relative w-full min-h-[260vh] overflow-x-clip bg-[#05070d] text-[#f8fafc]',
        className ?? '',
      ].join(' ')}
    >
      {/* Sticky WebGL wormhole stage + pinned navigation HUD */}
      <div
        ref={stageRef}
        className="sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip flex flex-col justify-between px-6 sm:px-12 pb-6 z-10"
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full z-0 block pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col flex-1 justify-between max-w-7xl w-full mx-auto pointer-events-none">
          {/* Top bar */}
          <header className="flex flex-wrap items-center justify-between gap-4 py-6 w-full pointer-events-auto">
            <button
              type="button"
              onClick={(e) => activateItem(e, 0)}
              className="flex items-center gap-3 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38f2d1]"
            >
              <span
                className="w-3 h-3 rounded-full bg-[#38f2d1] shadow-[0_0_12px_rgba(56,242,209,0.7)]"
                aria-hidden="true"
              />
              <span className="text-lg md:text-2xl font-black tracking-tighter uppercase">
                {brand}
              </span>
            </button>

            <nav className="hidden md:flex items-center gap-6" aria-label="Experimental section links">
              {navItems.map((item, i) => {
                const selected = i === safeActive;
                return (
                  <a
                    key={item.label}
                    ref={(node) => {
                      navRefs.current[i] = node;
                    }}
                    href={item.href}
                    onClick={(e) => activateItem(e, i)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') activateItem(e, i);
                    }}
                    aria-current={selected ? 'page' : undefined}
                    className={`text-sm font-mono tracking-wider uppercase transition-colors px-2 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38f2d1] ${
                      selected ? 'text-[#38f2d1]' : 'text-[#e2e8f0]/80 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </a>
                );
              })}
            </nav>

            <span className="text-[11px] font-mono uppercase tracking-[0.22em] px-2.5 py-1 border border-[#38f2d1]/50 bg-[#0c1624]/85 text-[#38f2d1]">
              SCROLL {String(scrollPct).padStart(2, '0')}%
            </span>
          </header>

          {/* Hero */}
          <main className="flex-1 flex flex-col justify-center w-full lg:max-w-[calc(100%-360px)] py-4 pointer-events-auto">
            <span className="inline-block self-start mb-4 tracking-[0.4em] uppercase text-xs font-semibold border-b border-[#38f2d1]/45 pb-1.5 text-[#38f2d1]">
              Experimental navigation
            </span>
            <h1
              className="text-5xl sm:text-7xl xl:text-[6.8rem] font-black tracking-tighter leading-none mb-4 italic text-white drop-shadow-[0_6px_30px_rgba(0,0,0,0.85)] origin-left"
              style={
                reduced
                  ? undefined
                  : {
                      transform: `translate3d(0, ${((0.5 - progress) * 24).toFixed(1)}px, 0) skewX(${((progress - 0.5) * -9).toFixed(2)}deg)`,
                    }
              }
            >
              Tunnel {activeLabel}
            </h1>
            <p className="text-sm md:text-base leading-relaxed max-w-xl mb-7 text-slate-300">
              Scroll-driven wormhole choreography with magnetic links and live torus-knot harmonic control.
            </p>

            {/* Floating nav deck */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 w-full max-w-3xl">
              {navItems.map((item, i) => {
                const selected = i === safeActive;
                return (
                  <a
                    key={item.label}
                    href={item.href}
                    onClick={(e) => activateItem(e, i)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') activateItem(e, i);
                    }}
                    aria-current={selected ? 'page' : undefined}
                    className={`aspect-[5/3] relative overflow-hidden backdrop-blur-sm border flex flex-col items-center justify-center gap-1 group transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38f2d1] ${
                      selected
                        ? 'bg-[#0c1624]/90 border-[#38f2d1] shadow-[0_0_24px_rgba(56,242,209,0.28)]'
                        : 'bg-[#080b14]/78 border-white/15 hover:border-[#818cf8]'
                    }`}
                  >
                    <span className="text-[10px] font-mono text-slate-400">0{i + 1}</span>
                    <span className="text-xs font-mono uppercase tracking-[0.2em] text-[#38f2d1] z-10">
                      {item.label}
                    </span>
                  </a>
                );
              })}
            </div>
          </main>

          {/* Bottom live scroll progress dock */}
          <footer className="pt-3 border-t border-white/12 flex flex-wrap items-center justify-between gap-4 text-[11px] font-mono pointer-events-auto">
            <span className="text-slate-300">
              NODE 0{safeActive + 1}/0{navItems.length} · {activeLabel.toUpperCase()}
            </span>
            <div className="flex items-center gap-3">
              <div className="w-40 sm:w-56 h-1.5 bg-white/12 overflow-hidden">
                <div
                  className="h-full bg-[#38f2d1]"
                  style={{
                    width: `${Math.max(4, scrollPct)}%`,
                    transition: reduced ? 'none' : 'width 120ms linear',
                  }}
                />
              </div>
              <span className="text-[#38f2d1]">SCROLL {scrollPct}%</span>
            </div>
          </footer>
        </div>
      </div>

      {/* Scrolled wormhole waypoint chapters */}
      <div className="relative z-20 mt-6 lg:-mt-[34vh] w-full max-w-7xl mx-auto px-6 sm:px-12 pb-32 pointer-events-none">
        <div className="max-w-md mx-auto lg:mr-0 lg:ml-auto lg:w-[330px] space-y-[26vh]">
          {navItems.map((item, i) => {
            const selected = i === safeActive;
            const waypointPct = navItems.length > 1 ? Math.round((i / (navItems.length - 1)) * 100) : 0;
            const delta = progress - (navItems.length > 1 ? i / (navItems.length - 1) : 0);
            return (
              <a
                key={item.label}
                href={item.href}
                onClick={(e) => activateItem(e, i)}
                style={
                  reduced
                    ? undefined
                    : {
                        transform: `translate3d(0, ${(delta * -22).toFixed(1)}px, 0)`,
                      }
                }
                className={`pointer-events-auto block p-5 border backdrop-blur-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38f2d1] ${
                  selected
                    ? 'bg-[#0c1624]/92 border-[#38f2d1] shadow-[0_0_28px_rgba(56,242,209,0.22)]'
                    : 'bg-[#080b14]/82 border-white/15 hover:border-[#818cf8]'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.25em] text-[#38f2d1] mb-1.5">
                  <span>WAYPOINT 0{i + 1}</span>
                  <span>{waypointPct}% DEPTH</span>
                </div>
                <h2 className="text-xl font-black tracking-tight text-white mb-1.5">
                  {item.label}
                </h2>
                <p className="text-xs leading-relaxed text-slate-300">
                  {WAYPOINT_COPY[i % WAYPOINT_COPY.length]}
                </p>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
}

GodExperimentalNavigation.displayName = 'GodExperimentalNavigation';
export default GodExperimentalNavigation;
