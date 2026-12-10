import * as React from 'react';
import * as THREE from 'three';

interface GodMaterialTreatmentsProps {
  className?: string;
  heading?: string;
  subheading?: string;
}

// <----INSERT YOUR FORM INPUTS----->
const MATERIAL_SPECS = [
  { id: 'glass', label: 'Glass', metric: 'IOR 1.52 · Transmission 0.94', accent: '#7dd3fc' },
  { id: 'metallic', label: 'Metallic', metric: 'Metalness 1.0 · Roughness 0.14', accent: '#e2e8f0' },
  { id: 'liquid', label: 'Liquid', metric: 'GLSL Ripple · Iridescent Blend', accent: '#a78bfa' },
] as const;

// <----INSERT YOUR CARD DESIGN----->
const MATERIAL_CHAPTERS = [
  {
    idx: 0,
    code: '01 · REFRACTION',
    title: 'Optical Glass Core',
    note: 'High-IOR clearcoat shell separates studio highlights into spectral rim arcs.',
  },
  {
    idx: 1,
    code: '02 · SPECULAR',
    title: 'Anisotropic Mirror Alloy',
    note: 'Metallic surface transitions from brushed satin toward razor-sharp chrome reflection.',
  },
  {
    idx: 2,
    code: '03 · TURBULENCE',
    title: 'Iridescent Liquid Shader',
    note: 'GLSL normal ripple amplifies by 3x as camera orbits inward through peak scroll.',
  },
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

/** Creates a lightweight equirectangular studio reflection texture for Glass & Metal materials. */
function createStudioEnvTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  // <----INSERT YOUR SHADER / VISUAL EFFECT----->
  const ctx = c.getContext('2d');
  if (ctx) {
    const bg = ctx.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0, '#1e293b');
    bg.addColorStop(0.5, '#090b10');
    bg.addColorStop(1, '#111827');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 256);

    // Studio softbox highlights
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(60, 28, 120, 42);
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(280, 46, 95, 36);
    ctx.fillStyle = '#c084fc';
    ctx.fillRect(390, 140, 80, 40);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * COMP-300-God — Glass, metallic and liquid material treatments (god-level).
 *
 * Three.js material showcase with studio environment reflections for Glass,
 * Metallic, and shader-displaced Liquid spheres, interactive selection, and
 * ref-backed uniforms to avoid WebGL re-initialization on scroll.
 */
// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function GodMaterialTreatments({
  className,
  heading = 'Material Treatments',
  subheading = 'Glass · Metallic · Liquid — scroll-driven WebGL material system',
}: GodMaterialTreatmentsProps) {
  const ref = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  const [progress, setProgress] = React.useState(0);
  const [activeMat, setActiveMat] = React.useState(1);
  const progressRef = React.useRef(progress);
  progressRef.current = progress;
  const prevScrollRef = React.useRef(0);
  const lastScrollMatRef = React.useRef(1);
  const activeMatRef = React.useRef(activeMat);
  activeMatRef.current = activeMat;
  const pointerTargetRef = React.useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = React.useRef({ x: 0.5, y: 0.5 });

  const reduced =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const updatePointer = React.useCallback((el: HTMLElement, clientX: number, clientY: number) => {
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current.x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    pointerTargetRef.current.y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    pointerTargetRef.current.active = true;
  }, []);

  const clearPointer = React.useCallback(() => {
    pointerTargetRef.current.active = false;
  }, []);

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

      if (Math.abs(next - prev) > 0.005) {
        const nextMat = Math.min(2, Math.floor(next * 3));
        if (nextMat !== lastScrollMatRef.current) {
          lastScrollMatRef.current = nextMat;
          setActiveMat(nextMat);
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
    const envTex = createStudioEnvTexture();
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0.15, 7.6);

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setClearColor(0x09090b, 0);

    // Glass sphere (clearcoat + iridescence optical crystal without slow transmission pass)
    // <----3D-DESIGN OF YOUR CHOICE----->
    const glassGeo = new THREE.SphereGeometry(1.05, 32, 32);
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      metalness: 0.14,
      roughness: 0.05,
      ior: 1.52,
      iridescence: 0.9,
      iridescenceIOR: 1.4,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.82,
      envMapIntensity: 2.0,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const glassSphere = new THREE.Mesh(glassGeo, glassMat);
    glassSphere.position.set(-2.35, 0.45, 0);
    scene.add(glassSphere);

    // Metallic sphere
    // <----3D-DESIGN OF YOUR CHOICE----->
    const metalGeo = new THREE.SphereGeometry(1.05, 48, 48);
    const metalMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 1.0,
      roughness: 0.18,
      envMapIntensity: 1.8,
    });
    const metalSphere = new THREE.Mesh(metalGeo, metalMat);
    metalSphere.position.set(0, 0.45, 0);
    scene.add(metalSphere);

    // Liquid sphere with custom shader
    // <----3D-DESIGN OF YOUR CHOICE----->
    const liquidGeo = new THREE.SphereGeometry(1.05, 48, 48);
    const liquidMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: progressRef.current },
        uPointer: { value: new THREE.Vector2(0.5, 0.5) },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        uniform float uTime;
        uniform float uProgress;
        void main() {
          vUv = uv;
          vNormal = normal;
          vec3 pos = position;
          float freq = 4.0 + uProgress * 4.5;
          float wave = sin(pos.y * freq + uTime * 2.1) * 0.07 + cos(pos.x * (freq * 0.75) + uTime * 1.6) * 0.05;
          pos += normal * wave * (0.65 + uProgress * 2.2);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        uniform float uTime;
        uniform float uProgress;
        uniform vec2 uPointer;
        void main() {
          float ripple = sin(vUv.x * 28.0 + uTime * 2.5 + uProgress * 10.0) * 0.25;
          ripple += cos(vUv.y * 22.0 + uTime * 2.0 + uProgress * 6.0) * 0.2;
          vec3 cool = vec3(0.16, 0.56, 0.96);
          vec3 violet = vec3(0.76, 0.34, 0.88);
          vec3 base = mix(cool, violet, 0.5 + 0.5 * sin(uTime * 0.7 + vUv.y * 3.0 + uProgress * 4.0));
          vec3 lightDir = normalize(vec3((uPointer.x - 0.5) * 0.85, (0.5 - uPointer.y) * 0.85, 1.0));
          float rim = pow(1.0 - max(dot(normalize(vNormal), lightDir), 0.0), 2.0);
          base += vec3(0.45, 0.85, 1.0) * (rim * (0.55 + uProgress * 0.45) + ripple * (0.25 + uProgress * 0.35));
          gl_FragColor = vec4(clamp(base, 0.0, 1.0), 0.94);
        }
      `,
      transparent: true,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const liquidSphere = new THREE.Mesh(liquidGeo, liquidMat);
    liquidSphere.position.set(2.35, 0.45, 0);
    scene.add(liquidSphere);

    // Studio lighting
    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(5, 6, 5);
    scene.add(keyLight);
    const fillLight = new THREE.PointLight(0x38bdf8, 2.2, 20);
    fillLight.position.set(-4, -1, 4);
    scene.add(fillLight);

    const spheres = [glassSphere, metalSphere, liquidSphere];
    const baseXs = [-2.35, 0, 2.35];

    let disposed = false;
    let frame = 0;
    const start = performance.now();

    const tick = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const elapsed = (performance.now() - start) / 1000;
      const p = progressRef.current;
      const focused = activeMatRef.current;

      const pTarget = pointerTargetRef.current;
      const pSmooth = smoothPointerRef.current;
      const tx = !reduced && pTarget.active ? pTarget.x : 0.5;
      const ty = !reduced && pTarget.active ? pTarget.y : 0.5;
      pSmooth.x += (tx - pSmooth.x) * 0.08;
      pSmooth.y += (ty - pSmooth.y) * 0.08;
      const px = reduced ? 0.5 : pSmooth.x;
      const py = reduced ? 0.5 : pSmooth.y;
      const ox = px - 0.5;
      const oy = py - 0.5;

      liquidMat.uniforms.uTime.value = elapsed;
      liquidMat.uniforms.uProgress.value = p;
      (liquidMat.uniforms.uPointer.value as THREE.Vector2).set(px, py);

      metalMat.roughness = 0.24 - p * 0.16;
      renderer.toneMappingExposure = 1.05 + p * 0.35;

      spheres.forEach((s, i) => {
        const targetScale = i === focused ? 1.24 + p * 0.12 : 0.86;
        s.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.08);
        s.position.x = baseXs[i] * (1.08 - p * 0.22);
        s.position.y = 0.45 + Math.sin(p * Math.PI * 2 + i * 2.1) * 0.5;
        s.position.z = Math.cos(p * Math.PI * 1.4 + i * 2.1) * 1.15;
        s.rotation.y = (reduced ? 0 : elapsed * 0.35 + i * 0.7) + p * Math.PI * 2.0 + ox * 0.55;
        s.rotation.x = p * 0.85 + oy * 0.4;
      });

      fillLight.position.x = -4 + p * 8 + ox * 4.5;
      fillLight.position.y = -1 + Math.sin(p * Math.PI) * 3.0 - oy * 3.5;

      camera.position.x = Math.sin(p * Math.PI * 1.5) * 2.25 + (reduced ? 0 : Math.sin(elapsed * 0.22) * 0.45) + ox * 0.95;
      camera.position.y = 0.15 + Math.sin(p * Math.PI) * 1.0 - oy * 0.55;
      camera.position.z = 7.6 - p * 2.65;
      camera.lookAt(ox * 0.2, 0.1 - oy * 0.15, 0);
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
      envTex.dispose();
      glassGeo.dispose();
      glassMat.dispose();
      metalGeo.dispose();
      metalMat.dispose();
      liquidGeo.dispose();
      liquidMat.dispose();
      renderer.dispose();
    };
  }, [reduced]);

  const scrollPct = Math.round(progress * 100);
  const currentSpec = MATERIAL_SPECS[activeMat] ?? MATERIAL_SPECS[1];

  return (
    <section
      ref={ref}
      className={[
        'relative w-full min-h-[260vh] bg-[#090b10] text-[#fafafa] overflow-x-clip',
        className ?? '',
      ].join(' ')}
    >
      <div
        ref={stageRef}
        onPointerMove={(e) => updatePointer(e.currentTarget, e.clientX, e.clientY)}
        onMouseMove={(e) => updatePointer(e.currentTarget, e.clientX, e.clientY)}
        onPointerLeave={clearPointer}
        onMouseLeave={clearPointer}
        className="sticky top-0 z-10 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip flex flex-col items-center justify-between px-6 sm:px-10 py-8"
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full z-0 block"
          aria-hidden="true"
        />

        {/* Top telemetry & live scroll progress bar */}
        <div className="relative z-10 w-full max-w-5xl flex flex-col gap-5">
          <div className="flex items-center justify-between gap-4 border-b border-white/15 pb-3">
            <span className="text-[10px] font-mono uppercase tracking-[0.26em]" style={{ color: currentSpec.accent }}>
              0{activeMat + 1} · {currentSpec.label} Focus
            </span>
            <div className="flex items-center gap-3">
              <div className="w-28 sm:w-40 h-1 bg-white/10 rounded-full overflow-hidden" aria-hidden="true">
                <div
                  className="h-full bg-gradient-to-r from-[#7dd3fc] via-[#e2e8f0] to-[#a78bfa]"
                  style={{ width: `${scrollPct}%` }}
                />
              </div>
              <span className="text-[10px] font-mono uppercase tracking-[0.24em] text-white">
                SCROLL {scrollPct}%
              </span>
            </div>
          </div>

          <div className="text-center px-4">
            <span className="inline-block tracking-[0.35em] uppercase text-xs font-medium mb-3 border-b border-white/15 pb-1 text-[#7dd3fc]">
              Material treatments
            </span>
            <h1
              className="text-4xl sm:text-5xl md:text-7xl font-black tracking-tighter leading-none mb-3 italic text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)] will-change-transform"
              style={
                reduced
                  ? undefined
                  : {
                      transform: `translate3d(${(progress - 0.5) * -28}px, ${progress * -12}px, 0) skewX(${(progress - 0.5) * -8}deg)`,
                    }
              }
            >
              {heading}
            </h1>
            <p className="text-sm md:text-base leading-relaxed max-w-2xl mx-auto text-slate-300">
              {subheading}
            </p>
          </div>
        </div>

        <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 w-full max-w-4xl mt-auto">
          {MATERIAL_SPECS.map((mat, i) => {
            const selected = i === activeMat;
            return (
              <button
                key={mat.id}
                type="button"
                onClick={() => setActiveMat(i)}
                aria-pressed={selected}
                className={`relative p-5 rounded-2xl border backdrop-blur-md text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                  selected
                    ? 'bg-[#0f1420]/85 border-white/60 shadow-[0_0_28px_rgba(125,211,252,0.22)] -translate-y-1'
                    : 'bg-[#0b0d14]/70 border-white/12 hover:border-white/35'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span
                    className="text-xs font-bold tracking-[0.22em] uppercase"
                    style={{ color: mat.accent }}
                  >
                    0{i + 1} · {mat.label}
                  </span>
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: selected ? mat.accent : 'rgba(255,255,255,0.2)' }}
                    aria-hidden="true"
                  />
                </div>
                <p className="text-xs font-mono text-slate-300">{mat.metric}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrolled material study chapters across 260vh runway */}
      <div className="relative z-20 pointer-events-none mx-auto w-full max-w-6xl px-6 sm:px-10 pt-[14vh] pb-[20vh] flex flex-col gap-[32vh]">
        {MATERIAL_CHAPTERS.map((ch) => {
          const spec = MATERIAL_SPECS[ch.idx];
          const isCurrent = activeMat === ch.idx;
          return (
            <div key={ch.code} className="ml-auto w-full max-w-xs sm:max-w-sm pointer-events-auto">
              <button
                type="button"
                onClick={() => setActiveMat(ch.idx)}
                className={`w-full text-left p-5 rounded-2xl border backdrop-blur-md transition-colors cursor-pointer ${
                  isCurrent
                    ? 'bg-[#101624]/90 border-white/55 shadow-[0_0_28px_rgba(125,211,252,0.2)]'
                    : 'bg-[#0b0e17]/80 border-white/15 hover:border-white/40'
                }`}
              >
                <div className="text-[10px] font-mono uppercase tracking-[0.26em] mb-1.5" style={{ color: spec.accent }}>
                  {ch.code}
                </div>
                <h3 className="text-base font-bold text-white mb-1">{ch.title}</h3>
                <p className="text-xs text-slate-300 leading-relaxed">{ch.note}</p>
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

GodMaterialTreatments.displayName = 'GodMaterialTreatments';
export default GodMaterialTreatments;
