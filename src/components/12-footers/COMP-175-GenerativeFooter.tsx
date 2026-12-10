import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';

/**
 * COMP-175-GenerativeFooter
 * Tier-2 Creative Technologist • sub_6_w6 • Form Matrix & Step Flow Builder
 *
 * Generative & procedural visuals footer. Swiss Ivory/Vermilion studio world
 * (#F5F3EE / #FF3B00). Three.js custom GLSL displacement shader drives a
 * pointer-reactive topographic field with volumetric grain, luminous vermilion
 * contour crests, and kinetic studio telemetry. Mounts interactive at frame 0.
 *
 * Palette:
 *   bg:      #F5F3EE (Swiss Ivory)
 *   ink:     #111111
 *   accent:  #FF3B00 (Vermilion)
 */

interface COMP175Props {
  className?: string;
  headline?: string;
  deck?: string;
  reducedMotion?: boolean;
}

// <----INSERT YOUR FOOTER CONTENT----->
export function COMP175GenerativeFooter({
  className = '',
  headline = 'Generative Procedural',
  deck = 'Real-time GLSL displacement field reacting to pointer',
  reducedMotion = false,
}: COMP175Props): React.ReactElement | null {
  const footerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const mouseRef = useRef({ x: 0, y: 0 });

  const [mode, setMode] = useState<'harmonic' | 'pulse'>('harmonic');
  const [showSpecs, setShowSpecs] = useState(false);
  const modeRef = useRef(mode);
  modeRef.current = mode;

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const reduced = reducedMotion || prefersReduced;

  /* ---------- Three.js scene bootstrap ---------- */
  useEffect(() => {
    const canvas = canvasRef.current;
    const footer = footerRef.current;
    if (!canvas || !footer || typeof window === 'undefined') return undefined;

    let disposed = false;
    const initW = Math.max(1, footer.clientWidth);
    const initH = Math.max(1, footer.clientHeight);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {
      return undefined;
    }

    renderer.setSize(initW, initH, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, initW / initH, 0.1, 100);
    camera.position.set(0, 0, 11);

    /* GLSL generative topographic displacement shader — pointer-reactive ripples + grain */
    const vertexShader = `
      varying vec2 vUv;
      varying float vElevation;
      varying float vDist;
      uniform float uTime;
      uniform vec2 uMouse;
      uniform float uSpeed;
      void main() {
        vUv = uv;
        vec3 pos = position;
        vec2 mouseWorld = uMouse * vec2(10.0, 5.5);
        float d = length(pos.xy - mouseWorld);
        vDist = d;
        float waveA = sin(pos.x * 0.85 + uTime * uSpeed) * cos(pos.y * 0.9 - uTime * 0.7 * uSpeed) * 0.65;
        float pointerRipple = sin(d * 2.1 - uTime * 2.4) * exp(-d * 0.28) * 1.1;
        float elev = waveA + pointerRipple;
        pos.z += elev * 0.65;
        vElevation = elev;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `;

    const fragmentShader = `
      varying vec2 vUv;
      varying float vElevation;
      varying float vDist;
      uniform float uTime;
      uniform vec3 uIvory;
      uniform vec3 uBone;
      uniform vec3 uVermilion;
      uniform float uGrain;
      float hash21(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float snoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      void main() {
        float n = snoise(vUv * 5.0 + uTime * 0.12);
        float band = smoothstep(-0.35, 0.55, vElevation + (n - 0.5) * 0.25);
        vec3 base = mix(uIvory, uBone, band * 0.85);

        // Crisp vermilion topographic contour lines & pointer ring glow
        float contour = abs(fract(vElevation * 3.4 + 0.5) - 0.5);
        float lineMask = 1.0 - smoothstep(0.025, 0.075, contour);
        float pointerGlow = exp(-vDist * 0.35) * 0.45;
        base = mix(base, uVermilion, clamp(lineMask * 0.48 + pointerGlow * 0.55, 0.0, 0.72));

        float grain = (hash21(vUv * 320.0 + uTime) - 0.5) * uGrain;
        gl_FragColor = vec4(base + grain, 1.0);
      }
    `;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.PlaneGeometry(26, 16, 128, 84);
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(0.25, 0.15) },
        uSpeed: { value: 1.0 },
        uIvory: { value: new THREE.Color(0xf5f3ee) },
        uBone: { value: new THREE.Color(0xe2ddd2) },
        uVermilion: { value: new THREE.Color(0xff3b00) },
        uGrain: { value: 0.035 },
      },
      side: THREE.DoubleSide,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const handleMove = (event: PointerEvent) => {
      const rect = footer.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      mouseRef.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouseRef.current.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    };
    const handleLeave = () => {
      mouseRef.current.x = 0.25;
      mouseRef.current.y = 0.15;
    };
    footer.addEventListener('pointermove', handleMove);
    footer.addEventListener('pointerleave', handleLeave);

    const handleResize = () => {
      if (disposed) return;
      const w = Math.max(1, footer.clientWidth);
      const h = Math.max(1, footer.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    ro?.observe(footer);
    window.addEventListener('resize', handleResize);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      disposed = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);

    let time = 0;
    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const speed = modeRef.current === 'pulse' ? 1.85 : 0.95;
      if (!reduced) {
        time += 0.016;
      }
      material.uniforms.uTime.value = time;
      material.uniforms.uSpeed.value = speed;
      material.uniforms.uMouse.value.lerp(
        new THREE.Vector2(mouseRef.current.x, mouseRef.current.y),
        0.08
      );
      mesh.rotation.x = -0.08 + mouseRef.current.y * 0.31;
      mesh.rotation.y = mouseRef.current.x * 0.33;
      renderer.render(scene, camera);

      if (!reduced) {
        rafRef.current = requestAnimationFrame(animate);
      }
    };

    if (reduced) {
      renderer.render(scene, camera);
    } else {
      rafRef.current = requestAnimationFrame(animate);
    }

    return () => {
      disposed = true;
      ro?.disconnect();
      footer.removeEventListener('pointermove', handleMove);
      footer.removeEventListener('pointerleave', handleLeave);
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, [reduced]);

  return (
    <footer
      ref={footerRef}
      className={`
        relative w-full min-h-[760px] flex flex-col justify-between overflow-hidden bg-[#f5f3ee] text-[#111111]
        ${className}
      `}
      aria-label="Footer — generative procedural visuals"
    >
      {/* WebGL canvas layer */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block z-0 pointer-events-auto"
        aria-hidden="true"
      />

      {/* Overlay content — high-contrast Swiss editorial grid */}
      <div className="relative z-10 pointer-events-none flex-1 flex flex-col justify-between w-full mx-auto max-w-[1380px] px-6 py-16 md:px-10 md:py-24 lg:px-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Column 1: Headline — variable-width optical editorial type */}
          <div className="pointer-events-auto lg:col-span-7 rounded-sm bg-[#f5f3ee]/78 backdrop-blur-sm border border-[#111111]/12 p-7 sm:p-10">
            <span className="inline-block rounded-sm bg-[#111111] px-3.5 py-1.5 text-[#f5f3ee] text-xs font-bold tracking-[0.18em] uppercase mb-5">
              Category 12 • Generative GLSL
            </span>
            <h2 className="text-[clamp(2.4rem,5.4vw,4.75rem)] font-black tracking-[-0.035em] italic leading-[0.9] text-[#111111]">
              {headline}
            </h2>
            <p className="mt-5 text-[clamp(1rem,1.4vw,1.2rem)] leading-relaxed text-[#111111]/85 max-w-[48ch]">
              {deck}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-4">
              <div
                className="h-[3px] w-28 bg-[#ff3b00] rounded-sm"
                style={{ transform: 'skewX(-12deg)' }}
                aria-hidden="true"
              />
              <span className="text-xs font-mono uppercase tracking-widest text-[#111111]/70">
                Mode: {mode === 'pulse' ? 'High-Energy Pulse' : 'Harmonic Contours'}
              </span>
            </div>
          </div>

          {/* Column 2: Secondary module */}
          <div className="pointer-events-auto lg:col-span-5">
            <div className="rounded-[3px] border-2 border-[#111111] bg-[#ff3b00] p-8 text-[#111111] shadow-[8px_8px_0_0_#111111]">
              <h3 className="text-[clamp(1.15rem,2vw,1.5rem)] font-black tracking-tight uppercase text-[#111111]">
                System Status
              </h3>
              <p className="mt-3 text-[#111111] text-sm sm:text-base font-medium leading-relaxed">
                Procedural GLSL topographic field active — pointer-reactive vertex
                displacement with contour ripples and surface grain.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setMode((m) => (m === 'harmonic' ? 'pulse' : 'harmonic'))}
                  className="inline-flex items-center justify-center whitespace-nowrap rounded bg-[#111111] px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#f5f3ee] transition-colors hover:bg-[#f5f3ee] hover:text-[#111111] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2 focus-visible:ring-offset-[#ff3b00]"
                >
                  {mode === 'harmonic' ? 'Boost Pulse' : 'Harmonic Field'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowSpecs((s) => !s)}
                  aria-expanded={showSpecs}
                  className="inline-flex items-center justify-center whitespace-nowrap rounded border-2 border-[#111111] bg-transparent px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#111111] transition-colors hover:bg-[#111111] hover:text-[#f5f3ee] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2 focus-visible:ring-offset-[#ff3b00]"
                >
                  {showSpecs ? 'Hide Specs' : 'Specs'}
                </button>
              </div>
              {showSpecs && (
                <div className="mt-5 pt-4 border-t border-[#111111]/25 text-xs font-mono text-[#111111] space-y-1">
                  <div>Grid: 128 × 84 displaced mesh</div>
                  <div>Shader: Analytical ripples + 2D simplex noise</div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom divider + fine print */}
        <div className="pointer-events-auto mt-16 border-t-2 border-[#111111]/20 bg-[#f5f3ee]/82 backdrop-blur-sm px-5 py-6 rounded-sm flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="text-sm text-[#111111]/80 leading-relaxed max-w-[48ch]">
            © 2026 Generative Systems Studio. All procedural artwork rendered live via WebGL GLSL.
          </div>
          <nav className="flex gap-8 text-sm text-[#111111] font-semibold" aria-label="Footer links">
            {['Studio', 'Archive', 'Contact'].map((label) => (
              <a
                key={label}
                href={`#${label.toLowerCase()}`}
                onClick={(e) => e.preventDefault()}
                className="hover:text-[#c92e00] transition-colors focus-visible:outline-none focus-visible:underline focus-visible:underline-offset-4"
              >
                {label}
              </a>
            ))}
          </nav>
        </div>
      </div>

      {/* Reduced-motion fallback note */}
      {reduced && (
        <div className="absolute bottom-4 right-4 z-20 text-xs text-[#111111] bg-[#f5f3ee]/90 border border-[#111111]/20 px-3 py-1.5 rounded">
          Reduced motion active
        </div>
      )}
    </footer>
  );
}

export default COMP175GenerativeFooter;
