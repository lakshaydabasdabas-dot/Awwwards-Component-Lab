import * as React from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-005 — Cinematic Dark Interface Hero
 *
 * World: Cinematic dark interface — obsidian indigo void, volumetric
 * grain, dual-interference displacement (custom GLSL), mercury-accent
 * typography. Moody, cinematic, high-contrast.
 *
 * Palette: Obsidian Indigo #06070A / Paper #F4F4F0 / Mercury #6366F1
 */

interface COMP005Props {
  className?: string;
  headline?: string;
  subhead?: string;
  ctaLabel?: string;
}

// <----INSERT YOUR GALLERY ITEMS----->
const REELS = [
  { id: '01', label: '35mm grain · volumetric displacement', code: '24.00 FPS · ANAMORPHIC' },
  { id: '02', label: 'Dual-interference shader field', code: '1.85:1 · SHADER LOCK' },
  { id: '03', label: 'Cinematic dark interface', code: 'DCI-P3 · MERCURY RIM' },
];

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP005_CinematicDarkInterfaceHero({
  className = '',
  headline = 'CINEMA.',
  subhead = 'Frame by frame. In the dark.',
  ctaLabel = 'Start screening',
}: COMP005Props): React.JSX.Element {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollWrapRef = React.useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const containerRef = React.useRef<HTMLElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const [reelIdx, setReelIdx] = React.useState(0);
  const [screening, setScreening] = React.useState(false);
  const intensityRef = React.useRef(1.0);
  const isScrollRef = React.useRef(isScrollMode);
  const scrollProgressRef = React.useRef(0);

  isScrollRef.current = isScrollMode;
  scrollProgressRef.current = scrollProgress;

  React.useEffect(() => {
    if (!isScrollMode) return;
    const idx = Math.min(REELS.length - 1, Math.floor(scrollProgress * REELS.length));
    setReelIdx(idx);
  }, [isScrollMode, scrollProgress]);

  const prefersReduced = React.useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  );

  React.useEffect(() => {
    intensityRef.current = screening ? 1.55 : 1.0;
  }, [screening]);

  // ---- Three.js volumetric grain + dual-interference displacement (GLSL) ----
  React.useEffect(() => {
    const el = containerRef.current;
    const canvas = canvasRef.current;
    if (!el || !canvas) return;

    let disposed = false;
    let rafId = 0;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }

    const initW = el.clientWidth || 1280;
    const initH = el.clientHeight || 720;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.z = 1;

    renderer.setSize(initW, initH, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x06070a, 1);

    const res = 64;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const geometry = new THREE.PlaneGeometry(2, 2, res, res);

    const vertexShader = `
      varying vec2 vUv;
      varying float vWave;
      uniform float uTime;
      uniform vec2 uMouse;
      uniform float uIntensity;
      void main() {
        vUv = uv;
        vec3 p = position;
        float a = sin(uv.x * 8.0 + uTime * 1.1) * cos(uv.y * 7.0 + uTime * 0.8);
        float b = cos(uv.x * 5.0 - uTime * 1.3) * sin(uv.y * 6.0 + uTime * 0.9);
        vec2 delta = uv - uMouse;
        float d = length(delta);
        vec2 dir = d > 0.0001 ? delta / d : vec2(0.0);
        float pulse = exp(-d * 2.3) * 1.35;
        float disp = (a + b) * 0.3 + pulse;
        p.xy += dir * pulse * 0.075 * uIntensity;
        vWave = disp;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `;

    const fragmentShader = `
      varying vec2 vUv;
      varying float vWave;
      uniform float uTime;
      uniform vec2 uMouse;
      uniform float uIntensity;
      uniform vec3 uVoidColor;
      uniform vec3 uMercuryColor;
      void main() {
        // Animated 35mm film grain
        float grain = fract(sin(dot(vUv * 240.0 + fract(uTime) * 31.7, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
        float dist = distance(vUv, uMouse);
        float radial = exp(-dist * 2.4) * 0.85;
        float halo = exp(-pow((dist - 0.22) * 10.0, 2.0)) * 0.45;
        // Anamorphic interference ribbons
        float ribbon = smoothstep(0.1, 0.95, sin(vWave * 7.0 + vUv.x * 4.5 - uTime * 0.9) * 0.5 + 0.5);
        float beam = exp(-abs(vUv.y - uMouse.y) * 3.5) * 0.6;
        float vign = smoothstep(1.2, 0.12, length(vUv - vec2(0.5)));

        vec3 color = mix(uVoidColor, uMercuryColor * 0.68, clamp((ribbon * 0.48 + beam + radial + halo) * uIntensity, 0.0, 1.25));
        color += grain * 0.045;
        color *= 0.62 + 0.42 * vign;
        gl_FragColor = vec4(color, 0.98);
      }
    `;

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(0.68, 0.48) },
        uIntensity: { value: intensityRef.current },
        uVoidColor: { value: new THREE.Color('#06070A') },
        uMercuryColor: { value: new THREE.Color('#6366F1') },
      },
      vertexShader,
      fragmentShader,
      transparent: true,
    });

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    let mx = 0.68;
    let my = 0.48;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      mx = (e.clientX - r.left) / r.width;
      my = 1.0 - (e.clientY - r.top) / r.height;
    };
    el.addEventListener('pointermove', onMove, { passive: true });

    const onResize = () => {
      if (disposed) return;
      const r = el.getBoundingClientRect();
      renderer.setSize(r.width || 1, r.height || 1, false);
    };
    window.addEventListener('resize', onResize);

    const start = performance.now();
    const renderFrame = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = prefersReduced ? 0 : (performance.now() - start) / 1000;
      const sp = isScrollRef.current ? scrollProgressRef.current : 0;
      material.uniforms.uTime.value = t + sp * 2.5;
      const goalX = isScrollRef.current ? 0.25 + sp * 0.55 : mx;
      const goalY = isScrollRef.current ? 0.25 + sp * 0.55 : my;
      material.uniforms.uMouse.value.lerp(new THREE.Vector2(goalX, goalY), 0.1);
      material.uniforms.uIntensity.value += ((intensityRef.current + sp * 0.55) - material.uniforms.uIntensity.value) * 0.08;
      renderer.render(scene, camera);
    };

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      renderFrame();
      if (!prefersReduced) {
        rafId = requestAnimationFrame(animate);
      }
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      el.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', onResize);
      scene.remove(mesh);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, [prefersReduced]);

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative w-full min-h-[250vh] overflow-x-clip bg-[#06070A]' : 'relative w-full'}
    >
    <section
      ref={containerRef}
      className={[
        isScrollMode
          ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full flex items-center overflow-hidden bg-[#06070A] text-[#F4F4F0]'
          : 'relative isolate overflow-hidden bg-[#06070A] text-[#F4F4F0] min-h-screen w-full flex items-center',
        className,
      ].join(' ')}
      aria-label="Hero section — Cinematic dark interface"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 block w-full h-full"
        aria-hidden="true"
      />

      {/* Subtle cinema letterbox frame */}
      <div className="relative z-10 w-full mx-auto max-w-[1280px] px-6 lg:px-12 py-20 pointer-events-none">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 order-2 lg:order-1 pointer-events-auto">
            <span className="inline-flex items-center gap-2 mb-8 tracking-[0.35em] uppercase text-xs font-mono text-[#A5B4FC] border-b border-[#6366F1]/40 pb-1.5">
              <span className={`w-1.5 h-1.5 rounded-full ${screening ? 'bg-[#F4F4F0]' : 'bg-[#6366F1]'}`} aria-hidden="true" />
              {isScrollMode
                ? `SCROLL · ${String(Math.round(scrollProgress * 100)).padStart(2, '0')}% · REEL ${REELS[reelIdx].id}`
                : screening ? 'Screening live · Reel ' + REELS[reelIdx].id : 'Session open · ' + REELS[reelIdx].code}
            </span>
            <h1
              className="text-[#F4F4F0] font-serif font-bold leading-none tracking-tighter italic"
              style={{
                fontSize: 'clamp(3rem, 10vw, 9.5rem)',
                lineHeight: 0.9,
                letterSpacing: '-0.05em',
                fontFamily:
                  'ui-serif, "Playfair Display", "Iowan Old Style", serif',
              }}
              aria-label={headline}
            >
              {headline}
            </h1>
            <p
              className="mt-8 text-[#F4F4F0]/80 leading-relaxed max-w-[46ch]"
              style={{ fontSize: 'clamp(1rem, 1.4vw, 1.25rem)' }}
            >
              {subhead}
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => setScreening((s) => !s)}
                aria-pressed={screening}
                className="inline-flex items-center gap-3 border border-[#F4F4F0]/50 bg-[#06070A]/60 text-[#F4F4F0] font-mono font-medium px-8 py-4 text-sm uppercase tracking-widest transition-colors hover:bg-[#F4F4F0] hover:text-[#06070A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1]"
                aria-label={ctaLabel}
              >
                {screening ? 'Pause screening' : ctaLabel}
                <span
                  className={`w-1.5 h-1.5 bg-[#6366F1] rotate-45 ${
                    prefersReduced ? '' : 'animate-pulse'
                  }`}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 order-1 lg:order-2 border-l border-[#F4F4F0]/20 pl-6 lg:pl-10 pt-2 pointer-events-auto">
            <ul className="space-y-4 text-xs font-mono leading-relaxed">
              {REELS.map((reel, idx) => {
                const active = reelIdx === idx;
                return (
                  <li key={reel.id}>
                    <button
                      type="button"
                      onClick={() => setReelIdx(idx)}
                      aria-pressed={active}
                      className={`w-full text-left flex items-start gap-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1] ${
                        active ? 'text-[#F4F4F0]' : 'text-[#F4F4F0]/65 hover:text-[#F4F4F0]'
                      }`}
                    >
                      <span
                        className={`w-px h-4 mt-0.5 shrink-0 ${
                          active ? 'bg-[#6366F1]' : 'bg-[#F4F4F0]/35'
                        }`}
                        aria-hidden="true"
                      />
                      <span>
                        <span className="block">{reel.label}</span>
                        <span className="text-[10px] tracking-widest text-[#A5B4FC]/85">{reel.code}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </section>
    </div>
  );
}

export default COMP005_CinematicDarkInterfaceHero;
