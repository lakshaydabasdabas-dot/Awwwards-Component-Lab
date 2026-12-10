import * as React from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-011 ArchitecturalInterface
 * Palette: Mineral Stone (#EAE8E3) / Ink (#141413) / Terracotta (#C85A32)
 * Techniques: Three.js isometric architectural block city, GLSL atmospheric fog
 * & solar directional shading, pointer-reactive sun tracking, architectural
 * elevation modes, full keyboard ARIA, prefers-reduced-motion.
 * Zero-prop standalone mount — full interactive visuals at frame 0.
 */

export interface COMP_011_ArchitecturalInterfaceProps {
  heading?: string;
  subheading?: string;
  ctaLabel?: string;
  reducedMotion?: boolean;
}

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const BLOCK_VS = `
varying vec3 vNormal;
varying vec3 vWorldPos;
varying vec2 vUv;
uniform float uTime;
uniform float uElevation;
void main() {
  vUv = uv;
  vec3 pos = position;
  vec4 world = modelMatrix * vec4(pos, 1.0);
  vWorldPos = world.xyz;
  vNormal = normalize((modelMatrix * vec4(normal, 0.0)).xyz);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const BLOCK_FS = `
varying vec3 vNormal;
varying vec3 vWorldPos;
varying vec2 vUv;
uniform vec3 uColorStone;
uniform vec3 uColorTerracotta;
uniform vec3 uColorFog;
uniform vec2 uSun;
uniform float uTime;
void main() {
  vec3 n = normalize(vNormal);
  vec3 sunDir = normalize(vec3(uSun.x * 1.4 + 0.35, 0.95, uSun.y * 1.4 + 0.45));
  float diff = max(dot(n, sunDir), 0.18);
  float topFace = smoothstep(0.5, 0.9, n.y);
  float heightGrad = clamp(vWorldPos.y / 4.2, 0.0, 1.0);

  vec3 facade = mix(uColorStone, uColorTerracotta, heightGrad * 0.85);
  facade = mix(facade, vec3(0.95, 0.92, 0.88), topFace * 0.35);
  vec3 lit = facade * (0.48 + 0.65 * diff);

  // Architectural floor-line striations
  float strata = step(0.92, fract(vWorldPos.y * 2.2));
  lit = mix(lit, uColorStone * 0.85, strata * (1.0 - topFace) * 0.25);

  // Smooth atmospheric stone fog into horizon
  float dist = length(vWorldPos.xz);
  float fog = smoothstep(9.0, 24.0, dist);
  vec3 finalCol = mix(lit, uColorFog, fog);
  gl_FragColor = vec4(finalCol, 1.0);
}
`;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const SOLAR_STATES = [
  { id: 'dawn', label: 'Dawn', sunBias: -0.45, lift: 1.0 },
  { id: 'zenith', label: 'Zenith', sunBias: 0.0, lift: 1.28 },
  { id: 'dusk', label: 'Dusk', sunBias: 0.5, lift: 0.82 },
] as const;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP_011_ArchitecturalInterface({
  heading = 'ARCHITECTURAL FIELD',
  subheading = 'Isometric block terrain shaped by light. Move your pointer to track the sun across the structures.',
  ctaLabel = 'Enter the Structure',
  reducedMotion = false,
}: COMP_011_ArchitecturalInterfaceProps = {}) {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollWrapRef = React.useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const containerRef = React.useRef<HTMLElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  const [solarIdx, setSolarIdx] = React.useState(1);
  const [sectionCut, setSectionCut] = React.useState(false);

  const mouseRef = React.useRef({ x: 0.35, y: 0.35 });
  const isScrollRef = React.useRef(isScrollMode);
  const scrollProgressRef = React.useRef(0);
  const liftTargetRef = React.useRef<number>(SOLAR_STATES[1].lift);
  const sunBiasTargetRef = React.useRef<number>(SOLAR_STATES[1].sunBias);

  isScrollRef.current = isScrollMode;
  scrollProgressRef.current = scrollProgress;

  React.useEffect(() => {
    if (!isScrollMode) return;
    const idx = Math.min(SOLAR_STATES.length - 1, Math.floor(scrollProgress * SOLAR_STATES.length));
    setSolarIdx(idx);
  }, [isScrollMode, scrollProgress]);

  const isReducedMotion = React.useMemo(
    () =>
      reducedMotion ||
      (typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches),
    [reducedMotion]
  );

  React.useEffect(() => {
    const mode = SOLAR_STATES[solarIdx];
    liftTargetRef.current = mode.lift * (sectionCut ? 1.22 : 1.0);
    sunBiasTargetRef.current = mode.sunBias;
  }, [solarIdx, sectionCut]);

  React.useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    let disposed = false;
    let rafId = 0;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: false,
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
    scene.fog = new THREE.Fog(0xeae8e3, 14, 30);

    const camera = new THREE.PerspectiveCamera(42, initW / initH, 0.1, 100);
    camera.position.set(7.5, 7.2, 10.5);
    camera.lookAt(0, 1.2, 0);

    renderer.setSize(initW, initH, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0xeae8e3, 1);

    const uniforms = {
      uTime: { value: 0 },
      uElevation: { value: 1.0 },
      uSun: { value: new THREE.Vector2(0.35, 0.35) },
      uColorStone: { value: new THREE.Color(0xdcd8cf) },
      uColorTerracotta: { value: new THREE.Color(0xc85a32) },
      uColorFog: { value: new THREE.Color(0xeae8e3) },
    };

    // <----3D-DESIGN OF YOUR CHOICE----->
    const blockMaterial = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: BLOCK_VS,
      fragmentShader: BLOCK_FS,
    });

    interface BlockMeta {
      mesh: THREE.Mesh;
      geo: THREE.BoxGeometry;
      baseHeight: number;
      phase: number;
      speed: number;
    }

    const blocks: BlockMeta[] = [];
    const cols = 6;
    const rows = 6;
    const spacing = 2.4;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const gx = (c - (cols - 1) / 2) * spacing;
        const gz = (r - (rows - 1) / 2) * spacing;
        const distFromCenter = Math.hypot(gx, gz);
        const height = 1.2 + ((Math.sin(c * 1.9 + r * 2.3) * 0.5 + 0.5) * 2.6 + (distFromCenter > 3.5 ? 1.1 : 0.4));
        const footprint = 1.15 + ((c + r) % 2) * 0.35;
        // <----3D-DESIGN OF YOUR CHOICE----->
        const geo = new THREE.BoxGeometry(footprint, 1, footprint);
        // Shift origin to bottom face so scale.y grows upward cleanly from ground plane
        geo.translate(0, 0.5, 0);

        // <----3D-DESIGN OF YOUR CHOICE----->
        const mesh = new THREE.Mesh(geo, blockMaterial);
        mesh.position.set(gx, 0, gz);
        mesh.scale.y = height;
        scene.add(mesh);

        blocks.push({
          mesh,
          geo,
          baseHeight: height,
          phase: c * 0.7 + r * 0.9,
          speed: 0.45 + ((c * 3 + r) % 4) * 0.15,
        });
      }
    }

    // Vast seamless ground plane fading into stone fog
    // <----3D-DESIGN OF YOUR CHOICE----->
    const groundGeo = new THREE.PlaneGeometry(140, 140);
    const groundMat = new THREE.MeshBasicMaterial({ color: 0xeae8e3 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = 0;
    scene.add(ground);

    const onResize = () => {
      if (disposed) return;
      const w = container.clientWidth || 1;
      const h = container.clientHeight || 1;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    window.addEventListener('resize', onResize);

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      mouseRef.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouseRef.current.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };
    container.addEventListener('pointermove', onPointerMove, { passive: true });

    let lift = liftTargetRef.current;
    let sunBias = sunBiasTargetRef.current;
    const start = performance.now();

    const renderFrame = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = isReducedMotion ? 0 : (performance.now() - start) * 0.001;
      lift += (liftTargetRef.current - lift) * 0.07;
      sunBias += (sunBiasTargetRef.current - sunBias) * 0.07;

      const sp = isScrollRef.current ? scrollProgressRef.current : 0;
      uniforms.uTime.value = t;
      uniforms.uElevation.value = lift;
      const sx = isScrollRef.current ? (sp - 0.5) * 1.4 : mouseRef.current.x * 0.8 + sunBias;
      const sy = isScrollRef.current ? Math.sin(sp * Math.PI) * 0.85 : mouseRef.current.y * 0.8;
      uniforms.uSun.value.lerp(new THREE.Vector2(sx, sy), 0.08);

      for (const b of blocks) {
        const pulse = isReducedMotion ? 0 : Math.sin(t * b.speed + b.phase) * 0.22;
        b.mesh.scale.y = Math.max(0.4, b.baseHeight * lift + pulse);
      }

      const camX = isScrollRef.current ? 7.5 + (sp - 0.5) * 3.8 : 7.5 + mouseRef.current.x * 1.8;
      const camZ = isScrollRef.current ? 11.2 - sp * 3.2 : 10.5 - mouseRef.current.y * 1.2;
      camera.position.x += (camX - camera.position.x) * 0.04;
      camera.position.z += (camZ - camera.position.z) * 0.04;
      camera.lookAt(-1.2, 1.35, 0);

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
      window.removeEventListener('resize', onResize);
      container.removeEventListener('pointermove', onPointerMove);
      for (const b of blocks) {
        scene.remove(b.mesh);
        b.geo.dispose();
      }
      blockMaterial.dispose();
      groundGeo.dispose();
      groundMat.dispose();
      renderer.dispose();
    };
  }, [isReducedMotion]);

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative w-full min-h-[250vh] overflow-x-clip bg-[#EAE8E3]' : 'relative w-full'}
    >
    <section
      ref={containerRef}
      className={
        isScrollMode
          ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full bg-[#EAE8E3] text-[#141413] overflow-hidden flex items-center'
          : 'relative isolate w-full min-h-screen bg-[#EAE8E3] text-[#141413] overflow-hidden flex items-center'
      }
      role="region"
      aria-label="Architectural interface hero"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 block w-full h-full pointer-events-none"
        aria-hidden="true"
      />

      <div className="relative z-10 w-full mx-auto max-w-[1240px] px-6 lg:px-12 py-16 lg:py-24 pointer-events-none">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 pointer-events-auto bg-[#EAE8E3]/90 backdrop-blur-md border border-[#141413]/20 p-8 sm:p-10 lg:p-12 shadow-[12px_12px_0px_#C85A32]">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <span className="inline-flex items-center gap-2 px-3 py-1 bg-[#141413] text-[#EAE8E3] text-xs font-mono font-bold tracking-widest uppercase">
                <span className="w-2 h-2 bg-[#C85A32]" aria-hidden="true" />
                Architectural Render · 36 Monoliths
              </span>
              <span className="text-xs font-mono font-semibold uppercase tracking-widest text-[#9A3E1D]">
                {isScrollMode
                  ? `SCROLL · ${String(Math.round(scrollProgress * 100)).padStart(2, '0')}% · ${SOLAR_STATES[solarIdx].label}`
                  : `SOLAR // ${SOLAR_STATES[solarIdx].label}`}
              </span>
            </div>

            <h1
              className="font-black tracking-tighter text-[#141413] uppercase"
              style={{ fontSize: 'clamp(2.4rem, 5.5vw, 4.75rem)', lineHeight: 0.94 }}
            >
              {heading}
            </h1>

            <p
              className="mt-5 text-[#141413]/85 max-w-xl leading-relaxed font-normal"
              style={{ fontSize: 'clamp(1rem, 1.4vw, 1.2rem)' }}
            >
              {subheading}
            </p>

            <div className="mt-7 flex flex-wrap gap-2" role="tablist" aria-label="Solar angle study">
              {SOLAR_STATES.map((mode, idx) => (
                <button
                  key={mode.id}
                  type="button"
                  role="tab"
                  aria-selected={solarIdx === idx}
                  onClick={() => setSolarIdx(idx)}
                  className={`px-3.5 py-1.5 text-xs font-mono font-bold uppercase tracking-wider border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C85A32] ${
                    solarIdx === idx
                      ? 'bg-[#C85A32] border-[#C85A32] text-[#EAE8E3]'
                      : 'bg-[#EAE8E3] border-[#141413]/30 text-[#141413] hover:border-[#C85A32]'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => setSectionCut((prev) => !prev)}
                aria-pressed={sectionCut}
                className="inline-flex items-center justify-center gap-3 px-8 py-4 bg-[#C85A32] text-[#EAE8E3] font-mono text-sm uppercase tracking-widest font-bold hover:bg-[#A8431F] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413]"
                aria-label={ctaLabel}
              >
                <span>{sectionCut ? 'Reset Elevation' : ctaLabel}</span>
                <span aria-hidden="true">▸</span>
              </button>
              <span className="text-xs font-mono uppercase tracking-widest text-[#141413]/75">
                {sectionCut ? 'ELEVATION × 1.22 ACTIVE' : 'STRUCTURE LOADED'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
    </div>
  );
}

export default COMP_011_ArchitecturalInterface;
