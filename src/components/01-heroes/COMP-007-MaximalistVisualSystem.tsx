import * as React from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-007 MaximalistVisualSystem
 * Palette: Swiss Ivory (#F5F3EE) / Ink (#111111) / Vermilion (#FF3B00)
 * Techniques: SVG feTurbulence distortion filter, Canvas 2D kinetic vector lattice,
 * Three.js iridescent GLSL icosahedron cluster, pointer-reactive shock choreography.
 * Zero-prop standalone mount — full interactive visuals at frame 0.
 */
export interface COMP_007_MaximalistVisualSystemProps {
  heading?: string;
  subheading?: string;
  ctaLabel?: string;
  reducedMotion?: boolean;
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const MODES = [
  { id: 'kinetic', label: 'Kinetic', speed: 1.0, turbulence: 6 },
  { id: 'orbital', label: 'Orbital', speed: 1.65, turbulence: 12 },
  { id: 'overdrive', label: 'Overdrive', speed: 2.35, turbulence: 18 },
] as const;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP_007_MaximalistVisualSystem({
  heading = 'EXCESS IS THE DEFAULT',
  subheading = 'A maximalist visual system where color, motion, and texture collide — no safe cards, no safe choices.',
  ctaLabel = 'Enter the excess',
  reducedMotion = false,
}: COMP_007_MaximalistVisualSystemProps = {}) {
  const containerRef = React.useRef<HTMLElement>(null);
  const scrollWrapRef = React.useRef<HTMLDivElement>(null);
  const glCanvasRef = React.useRef<HTMLCanvasElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);
  const isScrollModeRef = React.useRef(isScrollMode);
  const scrollProgressRef = React.useRef(0);
  const lastModeIdxRef = React.useRef(0);

  const [modeIdx, setModeIdx] = React.useState(0);
  const [pulseCount, setPulseCount] = React.useState(0);
  const [excessActive, setExcessActive] = React.useState(false);

  const surgeRef = React.useRef(0);
  const speedRef = React.useRef<number>(MODES[0].speed);

  React.useEffect(() => {
    isScrollModeRef.current = isScrollMode;
    scrollProgressRef.current = scrollProgress;
    if (!isScrollMode) return;
    const nextIdx = Math.min(MODES.length - 1, Math.floor(scrollProgress * MODES.length));
    if (nextIdx !== lastModeIdxRef.current) {
      lastModeIdxRef.current = nextIdx;
      surgeRef.current = 0.65;
    }
    setModeIdx(nextIdx);
  }, [isScrollMode, scrollProgress]);

  const isReducedMotion = React.useMemo(
    () =>
      reducedMotion ||
      (typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches),
    [reducedMotion]
  );

  React.useEffect(() => {
    speedRef.current = MODES[modeIdx].speed * (excessActive ? 1.25 : 1.0);
  }, [modeIdx, excessActive]);

  // ---- Three.js iridescent GLSL icosahedron cluster ----
  React.useEffect(() => {
    const container = containerRef.current;
    const canvas = glCanvasRef.current;
    if (!container || !canvas) return undefined;

    let disposed = false;
    let rafId = 0;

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

    const initW = container.clientWidth || 1280;
    const initH = container.clientHeight || 720;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, initW / initH, 0.1, 100);
    camera.position.set(0, 0, 6.5);

    renderer.setSize(initW, initH, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);

    const sharedUniforms = {
      uTime: { value: 0 },
      uSurge: { value: 0 },
      uColorA: { value: new THREE.Color('#FF3B00') },
      uColorB: { value: new THREE.Color('#111111') },
      uColorC: { value: new THREE.Color('#F5F3EE') },
      uFresnelPower: { value: 2.6 },
    };

    const vertexShader = `
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;
      uniform float uTime;
      uniform float uSurge;
      void main() {
        float disp = sin(position.y * 3.0 + uTime * 1.6) * cos(position.x * 2.5 - uTime * 1.1) * (0.045 + uSurge * 0.08);
        vec3 pos = position + normal * disp;
        vNormal = normalize(normalMatrix * normal);
        vLocalPos = pos;
        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `;

    const fragmentShader = `
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform vec3 uColorC;
      uniform float uTime;
      uniform float uFresnelPower;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;
      void main() {
        vec3 n = normalize(vNormal);
        vec3 v = normalize(vViewPos);
        float ndotv = max(dot(n, v), 0.0);
        float fresnel = pow(1.0 - ndotv, uFresnelPower);
        vec3 lightDir = normalize(vec3(0.7, 0.8, 0.9));
        float diff = max(dot(n, lightDir), 0.15);
        float band = sin(vLocalPos.x * 2.2 + vLocalPos.y * 1.8 + uTime * 0.9) * 0.5 + 0.5;
        vec3 core = mix(uColorA, uColorB, band * 0.42);
        vec3 shaded = core * (0.55 + 0.55 * diff);
        vec3 color = mix(shaded, uColorC, clamp(fresnel * 0.88, 0.0, 1.0));
        gl_FragColor = vec4(color, 0.94);
      }
    `;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const material = new THREE.ShaderMaterial({
      uniforms: sharedUniforms,
      vertexShader,
      fragmentShader,
      transparent: true,
    });

    interface SphereMeta {
      mesh: THREE.Mesh;
      geo: THREE.IcosahedronGeometry;
      origPos: THREE.Vector3;
      speed: number;
      phase: number;
    }

    const spheres: SphereMeta[] = [];
    const sphereCount = 14;
    for (let i = 0; i < sphereCount; i++) {
      const angle = (i / sphereCount) * Math.PI * 2;
      const radiusX = 3.2 + (i % 3) * 1.15;
      const radiusY = 2.0 + (i % 2) * 0.9;
      // <----3D-DESIGN OF YOUR CHOICE----->
      const geo = new THREE.IcosahedronGeometry(0.48 + (i % 4) * 0.2, 2);
      const mesh = new THREE.Mesh(geo, material);
      const x = Math.cos(angle) * radiusX + (i % 2 === 0 ? 0.55 : -0.35);
      const y = Math.sin(angle) * radiusY;
      const z = -1.2 + (i % 5) * 0.55;
      mesh.position.set(x, y, z);
      scene.add(mesh);
      spheres.push({
        mesh,
        geo,
        origPos: mesh.position.clone(),
        speed: 0.45 + (i % 5) * 0.22,
        phase: angle,
      });
    }

    let pointerX = 0;
    let pointerY = 0;
    const onMove = (e: PointerEvent) => {
      const r = container.getBoundingClientRect();
      if (!r.width || !r.height) return;
      pointerX = ((e.clientX - r.left) / r.width - 0.5) * 2;
      pointerY = -(((e.clientY - r.top) / r.height) - 0.5) * 2;
    };
    container.addEventListener('pointermove', onMove, { passive: true });

    const onResize = () => {
      if (disposed) return;
      const w = container.clientWidth || 1;
      const h = container.clientHeight || 1;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    window.addEventListener('resize', onResize);

    const start = performance.now();
    const renderFrame = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = isReducedMotion ? 0 : (performance.now() - start) * 0.001 * speedRef.current;
      surgeRef.current *= 0.93;

      sharedUniforms.uTime.value = t;
      sharedUniforms.uSurge.value = surgeRef.current;

      for (let i = 0; i < spheres.length; i++) {
        const item = spheres[i];
        const s = item.speed;
        const ph = item.phase;
        const burst = 1 + surgeRef.current * 0.28;
        item.mesh.position.x = item.origPos.x * burst + Math.sin(t * s + ph) * 0.45;
        item.mesh.position.y = item.origPos.y * burst + Math.cos(t * s * 0.8 + ph) * 0.38;
        item.mesh.position.z = item.origPos.z + Math.sin(t * s * 1.1 + ph) * 0.35;
        item.mesh.rotation.x = ph + t * 0.35 * s;
        item.mesh.rotation.y = ph + t * 0.28 * s;
      }

      if (isScrollModeRef.current) {
        const sp = scrollProgressRef.current;
        const targetX = Math.sin(sp * Math.PI * 2) * 0.95;
        const targetY = Math.cos(sp * Math.PI * 1.5) * 0.55;
        camera.position.x += (targetX - camera.position.x) * 0.1;
        camera.position.y += (targetY - camera.position.y) * 0.1;
        camera.position.z = 6.5 - sp * 1.25;
      } else {
        camera.position.x += (pointerX * 0.55 - camera.position.x) * 0.33;
        camera.position.y += (pointerY * 0.4 - camera.position.y) * 0.33;
      }
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
    };

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      renderFrame();
      if (!isReducedMotion) {
        rafId = requestAnimationFrame(animate);
      }
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      container.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', onResize);
      for (const item of spheres) {
        scene.remove(item.mesh);
        item.geo.dispose();
      }
      material.dispose();
      renderer.dispose();
    };
  }, [isReducedMotion]);

  // ---- Canvas 2D kinetic vector lattice overlay ----
  React.useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let disposed = false;
    let rafId = 0;
    let width = container.clientWidth || 1280;
    let height = container.clientHeight || 720;

    const resize = () => {
      if (disposed) return;
      const r = container.getBoundingClientRect();
      width = r.width || container.clientWidth || 1280;
      height = r.height || container.clientHeight || 720;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    let mx = width * 0.72;
    let my = height * 0.35;
    const onMove = (e: PointerEvent) => {
      const r = container.getBoundingClientRect();
      mx = e.clientX - r.left;
      my = e.clientY - r.top;
    };
    container.addEventListener('pointermove', onMove, { passive: true });

    const draw = (now: number) => {
      if (disposed) return;
      ctx.clearRect(0, 0, width, height);

      const t = isReducedMotion ? 0 : now * 0.001 * speedRef.current;
      const ringCount = 5;
      const cx = width * 0.5;
      const cy = height * 0.5;
      const maxR = Math.hypot(width, height) * 0.48;

      // Architectural radial orbit rings
      ctx.strokeStyle = 'rgba(17, 17, 17, 0.1)';
      ctx.lineWidth = 1;
      for (let i = 1; i <= ringCount; i++) {
        const r = (i / ringCount) * maxR + Math.sin(t + i) * 8;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(20, r), 0, Math.PI * 2);
        ctx.stroke();
      }

      // Kinetic diagonal maximalist rays toward pointer focus
      ctx.strokeStyle = 'rgba(255, 59, 0, 0.18)';
      ctx.lineWidth = 1.25;
      const rayCount = 12;
      for (let i = 0; i < rayCount; i++) {
        const angle = (i / rayCount) * Math.PI * 2 + t * 0.12;
        const rInner = 90 + Math.sin(t * 2 + i) * 20;
        const rOuter = maxR * 0.92;
        const ox = cx + (mx - cx) * 0.15;
        const oy = cy + (my - cy) * 0.15;
        ctx.beginPath();
        ctx.moveTo(ox + Math.cos(angle) * rInner, oy + Math.sin(angle) * rInner);
        ctx.lineTo(ox + Math.cos(angle) * rOuter, oy + Math.sin(angle) * rOuter);
        ctx.stroke();
      }

      if (!isReducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };
    draw(performance.now());

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      container.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', resize);
    };
  }, [isReducedMotion]);

  const handleEnterExcess = () => {
    surgeRef.current = 1.0;
    setPulseCount((c) => c + 1);
    setExcessActive((v) => !v);
  };

  const words = heading.trim().split(/\s+/);
  const currentMode = MODES[modeIdx];

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative min-h-[250vh] w-full overflow-x-clip bg-[#F5F3EE]' : 'relative w-full'}
    >
      <section
        ref={containerRef}
        className={`${
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px]'
            : 'relative min-h-screen'
        } isolate w-full bg-[#F5F3EE] text-[#111111] overflow-hidden selection:bg-[#FF3B00] selection:text-[#F5F3EE] flex items-center`}
        aria-label="Maximalist visual system hero"
      >
      {/* Hidden SVG turbulence filter definition */}
      <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
        <defs>
          <filter id="comp007-turbulence" x="-15%" y="-15%" width="130%" height="130%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.009"
              numOctaves="3"
              result="noise"
              seed={4 + modeIdx}
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale={excessActive ? currentMode.turbulence : 0}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      {/* Three.js iridescent GLSL spheres layer */}
      <canvas
        ref={glCanvasRef}
        className="absolute inset-0 z-0 block w-full h-full pointer-events-none"
        aria-hidden="true"
      />

      {/* Canvas 2D kinetic vector lattice */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-[1] block w-full h-full pointer-events-none"
        aria-hidden="true"
      />

      <div
        className={`relative z-10 w-full mx-auto max-w-[1280px] px-6 lg:px-12 ${
          isScrollMode ? 'py-8 lg:py-10' : 'py-16 lg:py-24'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8 border-b-2 border-[#111111] pb-5">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-block bg-[#FF3B00] text-[#F5F3EE] px-3 py-1 text-xs font-mono font-bold uppercase tracking-[0.2em] border-2 border-[#111111]">
              SYSTEM 007 · MAXIMALIST
            </span>
            <span className="text-xs font-mono font-bold uppercase tracking-[0.18em] text-[#111111]/80 bg-[#F5F3EE]/85 px-2.5 py-1 border border-[#111111]/25">
              SURGES: {String(pulseCount).padStart(2, '0')}
            </span>
          </div>

          <div className="flex items-center gap-2" role="tablist" aria-label="Maximalist kinetic mode">
            {MODES.map((m, idx) => (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={modeIdx === idx}
                onClick={() => {
                  setModeIdx(idx);
                  surgeRef.current = 0.7;
                }}
                className={`px-3 py-1.5 text-xs font-mono font-bold uppercase tracking-wider border-2 border-[#111111] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B00] ${
                  modeIdx === idx
                    ? 'bg-[#111111] text-[#F5F3EE]'
                    : 'bg-[#F5F3EE]/90 text-[#111111] hover:bg-[#FF3B00] hover:text-[#F5F3EE]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="text-center max-w-5xl mx-auto">
          <h1
            className="font-black uppercase tracking-tighter flex flex-wrap items-baseline justify-center gap-x-[0.28em] gap-y-2"
            style={{
              fontSize: 'clamp(2.75rem, 8vw, 6.5rem)',
              lineHeight: 0.92,
              letterSpacing: '-0.04em',
              filter: !isReducedMotion && excessActive ? 'url(#comp007-turbulence)' : undefined,
            }}
            aria-label={heading}
          >
            {words.map((word, i) => {
              const isHighlight = i % 2 === 0;
              const tilt = isReducedMotion ? 0 : i % 3 === 0 ? -2 : i % 3 === 1 ? 1.5 : -1;
              return (
                <span
                  key={`${word}-${i}`}
                  className={`inline-block px-3 py-1 ${
                    isHighlight
                      ? 'bg-[#FF3B00] text-[#F5F3EE] border-2 border-[#111111] shadow-[6px_6px_0px_#111111]'
                      : 'bg-[#F5F3EE]/90 text-[#111111] border-2 border-[#111111] shadow-[6px_6px_0px_#FF3B00]'
                  }`}
                  style={{ transform: `rotate(${tilt}deg)` }}
                >
                  {word}
                </span>
              );
            })}
          </h1>

          <div className="mt-10 mx-auto max-w-2xl bg-[#F5F3EE]/88 backdrop-blur-sm border-2 border-[#111111] px-6 py-4 shadow-[6px_6px_0px_#111111]">
            <p
              className="text-[#111111] leading-relaxed font-medium"
              style={{ fontSize: 'clamp(1rem, 1.5vw, 1.22rem)' }}
            >
              {subheading}
            </p>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={handleEnterExcess}
              aria-pressed={excessActive}
              className="inline-flex items-center gap-3 px-9 py-4 bg-[#FF3B00] text-[#F5F3EE] border-2 border-[#111111] shadow-[6px_6px_0px_#111111] font-mono font-black text-sm sm:text-base uppercase tracking-widest transition-transform duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-1 active:translate-y-1 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B00]/50"
              aria-label={ctaLabel}
            >
              <span>{excessActive ? 'Release surge' : ctaLabel}</span>
              <span className="inline-block w-2.5 h-2.5 bg-[#111111] rotate-45" aria-hidden="true" />
            </button>
            <span className="px-4 py-3 border-2 border-[#111111] bg-[#F5F3EE]/90 text-xs font-mono font-bold uppercase tracking-widest text-[#111111]">
              14 GLSL ICOSAHEDRONS · {currentMode.label}
            </span>
          </div>
        </div>
      </div>
      </section>
    </div>
  );
}

export default COMP_007_MaximalistVisualSystem;
