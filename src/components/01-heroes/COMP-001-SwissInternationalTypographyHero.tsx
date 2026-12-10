import * as React from 'react';
import * as THREE from 'three';

/**
 * COMP-001 — Swiss International Typography Hero
 *
 * World: Swiss International Style — rigid grid, asymmetric layout,
 * variable-width optical editorial typography with clamp(), a single
 * vermilion accent, and an orthographic Three.js displacement grid
 * driven by a custom GLSL vertex shader. Synthesized artwork only —
 * zero external images. Mounts fully interactive at frame 0.
 *
 * Palette: Swiss Ivory #F5F3EE / Ink #111111 / Vermilion #FF3B00
 */

interface COMP001Props {
  className?: string;
  headline?: string;
  subhead?: string;
  ctaLabel?: string;
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP001_SwissInternationalTypographyHero({
  className = '',
  headline = 'INTERNATIONAL',
  subhead = 'Typographic precision built on the grid.',
  ctaLabel = 'Enter the archive',
}: COMP001Props): React.JSX.Element {
  const containerRef = React.useRef<HTMLElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [archiveOpen, setArchiveOpen] = React.useState(false);
  const ampRef = React.useRef(0.18);

  const prefersReduced = React.useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  );

  React.useEffect(() => {
    ampRef.current = activeIndex === 0 ? 0.18 : activeIndex === 1 ? 0.28 : 0.36;
  }, [activeIndex]);

  // ---- Three.js orthographic displacement grid (custom GLSL) ----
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

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.z = 1;

    const initW = el.clientWidth || 1280;
    const initH = el.clientHeight || 720;
    renderer.setSize(initW, initH, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);

    const gridSize = 48;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const geometry = new THREE.PlaneGeometry(2, 2, gridSize, gridSize);

    const vertexShader = `
      varying vec2 vUv;
      varying float vElev;
      uniform float uTime;
      uniform float uMouseX;
      uniform float uMouseY;
      uniform float uAmp;
      void main() {
        vUv = uv;
        vec3 pos = position;
        vec2 mouse = vec2(uMouseX, uMouseY);
        vec2 delta = uv - mouse;
        float d = length(delta);
        vec2 dir = d > 0.0001 ? delta / d : vec2(0.0);
        float wave = sin(uv.x * 12.0 + uTime * 1.6) * cos(uv.y * 12.0 + uTime * 1.2);
        float lens = exp(-d * 2.4);
        float ripple = sin(d * 22.0 - uTime * 5.0) * exp(-d * 3.2);
        pos.xy += dir * (lens * 0.14 + ripple * 0.035) * uAmp;
        vElev = clamp(lens * 1.15 + ripple * 0.5 + wave * 0.25, -1.0, 1.5);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `;

    const fragmentShader = `
      varying vec2 vUv;
      varying float vElev;
      uniform float uMouseX;
      uniform float uMouseY;
      uniform vec3 uGridColor;
      uniform vec3 uAccentColor;
      void main() {
        vec2 cell = fract(vUv * vec2(16.0, 10.0));
        float lineX = step(0.968, cell.x) + step(cell.x, 0.022);
        float lineY = step(0.968, cell.y) + step(cell.y, 0.022);
        float grid = clamp(lineX + lineY, 0.0, 1.0);

        // Major Swiss modular axes every 4 cells
        vec2 major = fract(vUv * vec2(4.0, 2.5));
        float majLine = clamp(step(0.984, major.x) + step(0.984, major.y), 0.0, 1.0);

        float d = distance(vUv, vec2(uMouseX, uMouseY));
        float hotspot = exp(-d * 2.6);
        float ring = exp(-pow((d - 0.18) * 14.0, 2.0));

        vec3 color = mix(uGridColor, uAccentColor, clamp(majLine * 0.75 + hotspot * 0.95 + ring * 0.85 + max(0.0, vElev) * 0.5, 0.0, 1.0));
        float alpha = clamp(grid * 0.20 + majLine * 0.30 + hotspot * grid * 0.55 + ring * 0.42 + hotspot * 0.08, 0.0, 0.78);
        gl_FragColor = vec4(color, alpha);
      }
    `;

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMouseX: { value: 0.72 },
        uMouseY: { value: 0.35 },
        uAmp: { value: ampRef.current },
        uGridColor: { value: new THREE.Color('#111111') },
        uAccentColor: { value: new THREE.Color('#FF3B00') },
      },
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
    });

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    let mouseX = 0.72;
    let mouseY = 0.35;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      mouseX = (e.clientX - r.left) / r.width;
      mouseY = 1.0 - (e.clientY - r.top) / r.height;
    };
    el.addEventListener('pointermove', onMove, { passive: true });

    const onResize = () => {
      if (disposed) return;
      const w = el.clientWidth || 1;
      const h = el.clientHeight || 1;
      renderer.setSize(w, h, false);
    };
    window.addEventListener('resize', onResize);

    const start = performance.now();
    const renderFrame = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = prefersReduced ? 0 : (performance.now() - start) / 1000;
      material.uniforms.uTime.value = t;
      material.uniforms.uMouseX.value += (mouseX - material.uniforms.uMouseX.value) * 0.12;
      material.uniforms.uMouseY.value += (mouseY - material.uniforms.uMouseY.value) * 0.12;
      material.uniforms.uAmp.value += (ampRef.current - material.uniforms.uAmp.value) * 0.1;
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

  const principles = [
    { code: '01', title: 'Grid system', spec: '16 × 10 modular field · 1:1.618 proportion' },
    { code: '02', title: 'Optical sizing', spec: 'Fluid clamp() scale · -0.04em display tracking' },
    { code: '03', title: 'Asymmetric balance', spec: '8/4 Swiss column tension · Vermilion focal rule' },
  ];

  return (
    <section
      ref={containerRef}
      className={[
        'relative isolate overflow-hidden bg-[#F5F3EE] text-[#111111] min-h-screen',
        'w-full flex flex-col justify-between',
        className,
      ].join(' ')}
      aria-label="Hero section — Swiss International typography"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 block w-full h-full"
        aria-hidden="true"
      />

      <div className="relative z-10 w-full mx-auto max-w-[1280px] px-6 lg:px-12 pt-12 pb-16 flex-1 flex flex-col justify-between pointer-events-none">
        {/* Asymmetric Swiss masthead */}
        <div className="flex flex-wrap items-center justify-between gap-6 border-b border-[#111111]/15 pb-6 pointer-events-auto">
          <div className="flex items-center gap-4" role="tablist" aria-label="Swiss typographic principles">
            {principles.map((p, i) => {
              const isActive = activeIndex === i;
              return (
                <button
                  key={p.code}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveIndex(i)}
                  className={`px-2 py-1 text-[clamp(1.05rem,1.8vw,1.6rem)] font-mono font-bold tracking-[-0.04em] uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B00] ${
                    isActive
                      ? 'text-[#FF3B00] border-b-2 border-[#FF3B00]'
                      : 'text-[#111111]/55 hover:text-[#111111]'
                  }`}
                >
                  {p.code}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setArchiveOpen((prev) => !prev)}
            className="inline-flex items-center gap-3 rounded-none border border-[#111111] bg-[#111111] text-[#F5F3EE] px-6 py-3 text-xs sm:text-sm font-mono font-semibold tracking-widest uppercase transition-colors hover:bg-[#FF3B00] hover:border-[#FF3B00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B00]"
            aria-expanded={archiveOpen}
            aria-label={ctaLabel}
          >
            {ctaLabel}
            <span className="block w-1.5 h-1.5 bg-[#FF3B00] rotate-45 group-hover:bg-[#F5F3EE]" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start my-auto py-12">
          {/* Headline — optical variable width with clamp */}
          <div className="lg:col-span-8 order-2 lg:order-1 min-w-0 pointer-events-auto">
            <span className="inline-block mb-4 text-xs font-mono font-semibold uppercase tracking-[0.25em] text-[#FF3B00]">
              ZÜRICH MONOGRAPH · {principles[activeIndex].code}
            </span>
            <h1
              className="text-[#111111] leading-tight tracking-tighter italic break-words"
              style={{
                fontSize: 'clamp(2.25rem, 6vw, 5.5rem)',
                lineHeight: 0.92,
                letterSpacing: '-0.04em',
                fontFamily:
                  'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif',
              }}
              aria-label={headline}
            >
              {headline}
            </h1>
            <p
              className="mt-6 text-[#111111]/80 leading-relaxed"
              style={{
                fontSize: 'clamp(1rem, 1.35vw, 1.25rem)',
                maxWidth: '42ch',
                fontFamily:
                  'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
              }}
            >
              {subhead}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-6">
              <a
                href="#begin"
                onClick={(e) => {
                  e.preventDefault();
                  setActiveIndex((prev) => (prev + 1) % principles.length);
                }}
                className="inline-block font-mono text-sm font-semibold uppercase tracking-wider text-[#111111] underline underline-offset-4 decoration-[#FF3B00] decoration-2 hover:text-[#FF3B00] hover:decoration-[#111111] transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B00]"
                aria-label="Begin reading"
              >
                Begin reading →
              </a>
              {archiveOpen && (
                <span className="inline-flex items-center gap-2 border border-[#111111]/25 bg-[#F5F3EE]/90 px-3 py-1.5 text-xs font-mono text-[#111111]">
                  <span className="w-1.5 h-1.5 bg-[#FF3B00]" aria-hidden="true" />
                  {principles[activeIndex].spec}
                </span>
              )}
            </div>
          </div>

          {/* Editorial sidebar / rules */}
          <div className="lg:col-span-4 order-1 lg:order-2 border-l border-[#111111]/25 pl-6 lg:pl-8 pt-2 pointer-events-auto">
            <span className="block h-[2px] bg-[#FF3B00] mb-5" aria-hidden="true" />
            <ul className="space-y-4 text-sm font-mono leading-relaxed">
              {principles.map((p, idx) => {
                const isActive = activeIndex === idx;
                return (
                  <li key={p.code}>
                    <button
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      className={`w-full text-left flex items-start gap-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B00] ${
                        isActive ? 'text-[#111111] font-semibold' : 'text-[#111111]/65 hover:text-[#111111]'
                      }`}
                    >
                      <span
                        className={`w-[2px] h-4 mt-1 shrink-0 ${
                          isActive ? 'bg-[#FF3B00]' : 'bg-[#111111]/25'
                        }`}
                        aria-hidden="true"
                      />
                      <span>
                        {p.title}{' '}
                        <span className={isActive ? 'text-[#FF3B00]' : 'text-[#111111]/70'}>
                          {p.code}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="mt-6 pt-4 border-t border-[#111111]/15 text-xs font-mono text-[#111111]/70">
              {principles[activeIndex].spec}
            </p>
          </div>
        </div>

        {/* Swiss baseline telemetry bar */}
        <div className="border-t border-[#111111]/15 pt-4 flex flex-wrap items-center justify-between gap-4 text-[11px] font-mono uppercase tracking-[0.2em] text-[#111111]/70 pointer-events-auto">
          <span>MODULAR GRID · 16 × 10 GLSL DISPLACEMENT</span>
          <span>ACTIVE AXIS: {principles[activeIndex].title}</span>
        </div>
      </div>
    </section>
  );
}

export default COMP001_SwissInternationalTypographyHero;
