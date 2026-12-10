import * as React from 'react';
import * as THREE from 'three';

/**
 * COMP-245 — Monochromatic Kinetic Type System
 * Single-hue kinetic typography powered by a full-stage Three.js WebGL
 * interference wave shader, magnetic spring-damped floating stage,
 * keyboard state navigation, and responsive high-legibility hierarchy.
 */

interface MonochromeKineticSystemProps {
  headline?: string;
  subhead?: string;
  hue?: number; // 0-360 base hue (monochrome system derives everything from one hue)
  className?: string;
}

const DEFAULT_HEADLINE = 'Monochrome.';
const DEFAULT_SUBHEAD = 'A single-hue kinetic typography system.';
const DEFAULT_HUE = 232; // deep electric indigo-cobalt

const vertexShader = `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uIntensity;
  void main() {
    vUv = uv;
    vec3 pos = position;
    pos.z += sin(position.x * 3.0 + uTime * 1.4) * uIntensity * 0.15;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const fragmentShader = `
  varying vec2 vUv;
  uniform vec3 uColor;
  uniform vec2 uPointer;
  uniform float uTime;
  uniform float uReduced;

  void main() {
    vec2 center = vec2(0.5) + uPointer * 0.16;
    float dist = length((vUv - center) * vec2(1.4, 1.0));
    float t = uReduced > 0.5 ? 0.0 : uTime;
    float rings = sin(dist * 24.0 - t * 2.2) * 0.5 + 0.5;
    float caustic = sin(vUv.x * 9.0 + t * 0.9) * cos(vUv.y * 7.0 - t * 0.7) * 0.5 + 0.5;
    float radialGlow = exp(-dist * 3.1);

    float lum = radialGlow * (0.28 + 0.22 * rings) + caustic * 0.07 * radialGlow;
    vec3 col = uColor * lum;
    float alpha = clamp(lum * 1.35, 0.0, 0.75);
    gl_FragColor = vec4(col, alpha);
  }
`;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function MonochromeKineticSystem({
  headline = DEFAULT_HEADLINE,
  subhead = DEFAULT_SUBHEAD,
  hue = DEFAULT_HUE,
  className = '',
}: MonochromeKineticSystemProps) {
  const [reducedMotion, setReducedMotion] = React.useState(false);
  const [sceneState, setSceneState] = React.useState<'idle' | 'loading' | 'empty' | 'error'>('idle');
  const [activeStep, setActiveStep] = React.useState(0);

  const sectionRef = React.useRef<HTMLElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const textGroupRef = React.useRef<HTMLDivElement | null>(null);

  const pointerTargetRef = React.useRef({ x: 0, y: 0 });
  const pointerCurrentRef = React.useRef({ x: 0, y: 0 });
  const activeStepRef = React.useRef(0);
  activeStepRef.current = activeStep;

  React.useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Full-stage Three.js shader scene + ref-driven spring parallax (zero per-frame React state)
  React.useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return undefined;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return undefined;
    }

    let disposed = false;
    let raf: number | null = null;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.z = 1;

    const updateSize = () => {
      const w = Math.max(section.clientWidth, 1);
      const h = Math.max(section.clientHeight, 1);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
    };
    updateSize();

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const geometry = new THREE.PlaneGeometry(2, 2, 24, 24);
    const shaderColor = new THREE.Color().setHSL((((hue % 360) + 360) % 360) / 360, 0.78, 0.62);
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0.08 },
        uColor: { value: shaderColor },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uReduced: { value: reducedMotion ? 1 : 0 },
      },
      transparent: true,
      depthWrite: false,
    });

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateSize) : null;
    ro?.observe(section);
    window.addEventListener('resize', updateSize);

    const start = performance.now();
    const loop = (now: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const elapsed = (now - start) / 1000;

      // Spring-damp pointer without triggering React re-renders
      pointerCurrentRef.current.x += (pointerTargetRef.current.x - pointerCurrentRef.current.x) * 0.18;
      pointerCurrentRef.current.y += (pointerTargetRef.current.y - pointerCurrentRef.current.y) * 0.18;

      if (!reducedMotion && textGroupRef.current) {
        const tx = pointerCurrentRef.current.x * 16;
        const ty = pointerCurrentRef.current.y * 12;
        const scale = 1 + activeStepRef.current * 0.025;
        textGroupRef.current.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale})`;
      }

      material.uniforms.uTime.value = elapsed;
      material.uniforms.uReduced.value = reducedMotion ? 1 : 0;
      material.uniforms.uPointer.value.set(
        pointerCurrentRef.current.x,
        -pointerCurrentRef.current.y
      );
      const lightness = 0.56 + activeStepRef.current * 0.08 + (reducedMotion ? 0 : Math.sin(elapsed) * 0.04);
      material.uniforms.uColor.value.setHSL((((hue % 360) + 360) % 360) / 360, 0.78, lightness);

      renderer.render(scene, camera);
      if (!reducedMotion && !disposed) {
        raf = requestAnimationFrame(loop);
      }
    };

    loop(performance.now());

    return () => {
      disposed = true;
      if (raf !== null) cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener('resize', updateSize);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, [reducedMotion, hue]);

  const handlePointerMove = React.useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (reducedMotion || !sectionRef.current) return;
      const rect = sectionRef.current.getBoundingClientRect();
      pointerTargetRef.current.x = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
      pointerTargetRef.current.y = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;
    },
    [reducedMotion]
  );

  const handlePointerLeave = React.useCallback(() => {
    pointerTargetRef.current.x = 0;
    pointerTargetRef.current.y = 0;
  }, []);

  const handleKeyDown = React.useCallback((e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === '1') setSceneState('idle');
    if (e.key === '2') setSceneState('loading');
    if (e.key === '3') setSceneState('empty');
    if (e.key === '4') setSceneState('error');
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveStep((s) => (s + 1) % 3);
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveStep((s) => (s + 2) % 3);
    }
  }, []);

  const stepLabels = ['PRIMARY', 'SECONDARY', 'TERTIARY'];
  const stepLuminance = [86, 72, 60];

  const normHue = ((hue % 360) + 360) % 360;
  const bgColor = `hsl(${normHue}, 38%, 5%)`;
  const primaryInk = `hsl(${normHue}, 92%, 78%)`;
  const subInk = `hsl(${normHue}, 65%, 74%)`;
  const accentGlow = `hsl(${normHue}, 90%, 62%)`;

  const stateOverlay =
    sceneState === 'loading'
      ? 'System calibrating…'
      : sceneState === 'empty'
        ? 'No glyphs in monochrome register.'
        : sceneState === 'error'
          ? 'Render error — press 1 to reset.'
          : null;

  return (
    <section
      ref={sectionRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="region"
      aria-label="Monochromatic kinetic typography system"
      aria-live="polite"
      className={`relative w-full min-h-[680px] flex flex-col justify-between overflow-hidden select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-current ${className}`}
      style={{ backgroundColor: bgColor, color: primaryInk }}
    >
      {/* Full-bleed WebGL monochrome wave shader canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 block" aria-hidden="true" />

      {/* Top tonal bar */}
      <header className="relative z-10 pointer-events-none flex items-center justify-between px-6 md:px-12 pt-7 pb-4 border-b border-white/10 font-mono text-[11px] tracking-[0.25em] uppercase">
        <span>Hue {normHue}&deg; // Single-Spectrum</span>
        <span style={{ color: subInk }}>
          Register: {stepLabels[activeStep]}
        </span>
      </header>

      {/* Magnetic floating typographic core */}
      <div className="relative z-10 pointer-events-none flex-1 flex flex-col items-center justify-center px-6 md:px-12 py-12 text-center">
        <div ref={textGroupRef} className="flex flex-col items-center max-w-full transition-transform duration-150 ease-out">
          <h1
            className="text-[clamp(2.5rem,9vw,7.25rem)] font-black tracking-tight uppercase leading-none max-w-full break-words"
            style={{
              color: `hsl(${normHue}, 88%, ${stepLuminance[activeStep]}%)`,
              textShadow: `0 0 36px ${accentGlow}55`,
            }}
          >
            {headline}
          </h1>

          <p
            className="mt-5 text-[clamp(0.8rem,1.5vw,1.1rem)] tracking-[0.28em] uppercase font-medium max-w-2xl"
            style={{ color: subInk }}
          >
            {subhead}
          </p>

          {/* Three-step monochrome luminance hierarchy */}
          <div className="pointer-events-auto mt-10 flex flex-wrap items-center justify-center gap-3 md:gap-5">
            {stepLabels.map((label, i) => {
              const active = i === activeStep;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => setActiveStep(i)}
                  aria-pressed={active}
                  className="px-4 py-2 rounded-full border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current cursor-pointer font-mono text-xs tracking-[0.2em] uppercase"
                  style={{
                    color: `hsl(${normHue}, 85%, ${stepLuminance[i]}%)`,
                    borderColor: active ? `hsl(${normHue}, 85%, 72%)` : `hsla(${normHue}, 60%, 60%, 0.25)`,
                    backgroundColor: active ? `hsla(${normHue}, 75%, 55%, 0.18)` : 'transparent',
                    fontWeight: active ? 700 : 500,
                    transform: active ? 'scale(1.06)' : 'scale(1)',
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* Monochrome tonal swatch ramp */}
          <div className="mt-8 flex items-center gap-2" aria-hidden="true">
            {[20, 35, 50, 65, 80, 92].map((l, idx) => (
              <span
                key={l}
                className="h-1.5 rounded-full transition-all duration-300"
                style={{
                  width: idx === activeStep + 3 ? 36 : 18,
                  backgroundColor: `hsl(${normHue}, 80%, ${l}%)`,
                }}
              />
            ))}
          </div>

          {stateOverlay && (
            <div
              className="mt-6 px-4 py-2 rounded-lg border text-xs font-mono tracking-widest uppercase"
              style={{
                borderColor: `hsla(${normHue}, 75%, 65%, 0.35)`,
                backgroundColor: `hsla(${normHue}, 40%, 8%, 0.85)`,
              }}
            >
              {stateOverlay}
            </div>
          )}
        </div>
      </div>

      {/* Bottom controls & hints */}
      <footer className="relative z-10 pointer-events-none flex flex-wrap items-center justify-between gap-4 px-6 md:px-12 py-4 border-t border-white/10 font-mono text-[10px] tracking-[0.22em] uppercase" style={{ color: subInk }}>
        <span>&larr;&rarr; Register &middot; 1-4 State</span>
        <div className="pointer-events-auto flex items-center gap-2">
          {(['idle', 'loading', 'empty', 'error'] as const).map((st, idx) => (
            <button
              key={st}
              type="button"
              onClick={() => setSceneState(st)}
              className={`px-2 py-0.5 rounded border text-[10px] uppercase transition-colors ${
                sceneState === st ? 'border-current text-white' : 'border-white/15 opacity-60 hover:opacity-100'
              }`}
            >
              {idx + 1}&middot;{st}
            </button>
          ))}
        </div>
      </footer>
    </section>
  );
}

MonochromeKineticSystem.displayName = 'COMP-245 MonochromeKineticSystem';

export default MonochromeKineticSystem;
