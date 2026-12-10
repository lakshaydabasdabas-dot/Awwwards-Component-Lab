import * as React from 'react';
import type { JSX } from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/* ------------------------------------------------------------------ */
/*  COMP-145 · Cinematic Dark Configurator                            */
/*  Category: 09-ecommerce                                            */
/*  Palette: Obsidian Indigo / Mercury (#06070A / #6366F1)           */
/*  Tech: Three.js GLSL displacement, iridescent fresnel, volumetric   */
/*         grain, kinetic bezel ring, interactive finish & depth      */
/* ------------------------------------------------------------------ */

interface COMP145Props {
  className?: string;
  productName?: string;
  accentColor?: string;
  intensity?: number;
  disabled?: boolean;
}

const INDIGO = '#06070A';
const MERCURY = '#6366F1';

// <----INSERT YOUR FORM INPUTS----->
const FINISHES = [
  { name: 'Mercury', hex: '#6366F1', code: 'TI-01' },
  { name: 'Cobalt', hex: '#38BDF8', code: 'TI-02' },
  { name: 'Bronze', hex: '#D97706', code: 'BR-04' },
  { name: 'Silver', hex: '#E2E8F0', code: 'PT-09' },
];

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const VERTEX_SHADER = `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vViewNormal;
  varying float vWave;
  uniform float uTime;
  uniform float uDisplace;

  void main() {
    vUv = uv;
    float wave = sin(position.x * 2.4 + uTime * 1.4) * cos(position.y * 2.1 - uTime * 1.1)
               + 0.5 * sin(position.z * 3.0 + uTime * 0.9);
    vec3 objNormal = normalize(normal);
    vec3 displaced = position + objNormal * (wave * 0.35 * uDisplace);
    vWave = wave;
    vec4 worldPosition = modelMatrix * vec4(displaced, 1.0);
    vWorldPos = worldPosition.xyz;
    vViewNormal = normalize(normalMatrix * objNormal);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const FRAGMENT_SHADER = `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vViewNormal;
  varying float vWave;
  uniform vec3 uColor;
  uniform float uTime;
  uniform float uGrain;
  uniform vec3 uEye;

  void main() {
    vec3 N = normalize(vViewNormal);
    vec3 V = normalize(vec3(0.0, 0.0, 1.0));
    float fresnel = pow(1.0 - clamp(abs(dot(N, V)), 0.0, 1.0), 2.8);
    float grain = (fract(sin(dot(vUv * (1.0 + uTime * 0.01), vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * uGrain;
    vec3 irid = mix(uColor * 0.35, vec3(0.75, 0.88, 1.0), fresnel);
    float ridge = smoothstep(-0.2, 1.0, vWave) * 0.45;
    vec3 color = uColor * (0.28 + ridge) + irid * (0.4 + 1.1 * fresnel) + grain;
    gl_FragColor = vec4(color, 1.0);
  }
`;

// <----INSERT YOUR FORM INPUTS----->
function COMP145Inner({
  className = '',
  productName = 'Chronos Watch',
  accentColor = MERCURY,
  intensity = 1,
  disabled = false,
}: COMP145Props): JSX.Element {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollWrapRef = React.useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const containerRef = React.useRef<HTMLDivElement>(null);
  const [depth, setDepth] = React.useState<number>(intensity);
  const [selectedFinish, setSelectedFinish] = React.useState<string>(accentColor);
  const [wireframe, setWireframe] = React.useState<boolean>(false);

  const depthRef = React.useRef(depth);
  const finishRef = React.useRef(selectedFinish);
  const wireframeRef = React.useRef(wireframe);
  const isScrollRef = React.useRef(isScrollMode);
  const scrollProgressRef = React.useRef(0);

  isScrollRef.current = isScrollMode;
  scrollProgressRef.current = scrollProgress;

  React.useEffect(() => {
    if (!isScrollMode) return;
    const idx = Math.min(FINISHES.length - 1, Math.floor(scrollProgress * FINISHES.length));
    setSelectedFinish(FINISHES[idx].hex);
  }, [isScrollMode, scrollProgress]);

  React.useEffect(() => {
    depthRef.current = depth;
  }, [depth]);
  React.useEffect(() => {
    finishRef.current = selectedFinish;
  }, [selectedFinish]);
  React.useEffect(() => {
    wireframeRef.current = wireframe;
  }, [wireframe]);

  const [reducedMotion, setReducedMotion] = React.useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  React.useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  React.useEffect(() => {
    const container = containerRef.current;
    if (!container || disabled) return undefined;

    let disposed = false;
    let rafId = 0;

    const getSize = () => {
      const rect = container.getBoundingClientRect();
      return {
        w: Math.max(1, Math.floor(rect.width || container.clientWidth || 800)),
        h: Math.max(1, Math.floor(rect.height || container.clientHeight || 600)),
      };
    };

    const { w: initW, h: initH } = getSize();
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(INDIGO);
    scene.fog = new THREE.FogExp2(INDIGO, 0.055);

    const camera = new THREE.PerspectiveCamera(44, initW / initH, 0.1, 50);
    camera.position.set(0, 0.15, 5.8);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initW, initH);
    renderer.setClearColor(new THREE.Color(INDIGO), 1);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.IcosahedronGeometry(1.22, 36);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(finishRef.current) },
        uTime: { value: 0 },
        uDisplace: { value: 0.35 * depthRef.current },
        uGrain: { value: 0.05 },
        uEye: { value: camera.position.clone() },
      },
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      side: THREE.DoubleSide,
      wireframe: wireframeRef.current,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const coreMesh = new THREE.Mesh(geometry, material);
    scene.add(coreMesh);

    // Sculptural chronometer bezel ring with emissive sheen so dark metal stays crisp
    // <----3D-DESIGN OF YOUR CHOICE----->
    const ringGeo = new THREE.TorusGeometry(1.78, 0.042, 24, 96);
    const ringMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(finishRef.current),
      emissive: new THREE.Color(finishRef.current),
      emissiveIntensity: 0.28,
      metalness: 0.55,
      roughness: 0.24,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI * 0.35;
    scene.add(ringMesh);

    const ambient = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambient);
    const pointLight = new THREE.PointLight(0xffffff, 6, 18);
    pointLight.position.set(3.5, 3.5, 5);
    scene.add(pointLight);
    const rimLight = new THREE.PointLight(finishRef.current, 6, 18);
    rimLight.position.set(-3, -2, 4);
    scene.add(rimLight);

    const clock = new THREE.Clock();
    let targetRotY = 0;
    let targetRotX = 0;
    let currentRotY = 0;
    let currentRotX = 0;

    const host = container.parentElement ?? container;
    const onPointerMove = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      targetRotY = ((e.clientX - r.left) / r.width - 0.5) * 1.4;
      targetRotX = -((e.clientY - r.top) / r.height - 0.5) * 1.0;
    };
    host.addEventListener('pointermove', onPointerMove as EventListener);

    const onResize = () => {
      if (disposed) return;
      const { w, h } = getSize();
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(container);
    window.addEventListener('resize', onResize);

    const targetColor = new THREE.Color();

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const elapsed = clock.getElapsedTime();

      targetColor.set(finishRef.current);
      material.uniforms.uColor.value.lerp(targetColor, 0.12);
      material.uniforms.uDisplace.value = 0.35 * depthRef.current;
      material.uniforms.uTime.value = elapsed;
      material.uniforms.uEye.value.copy(camera.position);
      if (material.wireframe !== wireframeRef.current) {
        material.wireframe = wireframeRef.current;
      }
      ringMat.color.lerp(targetColor, 0.12);
      ringMat.emissive.lerp(targetColor, 0.12);
      rimLight.color.lerp(targetColor, 0.12);

      // Offset mesh slightly right on desktop so left header & configurator card never collide with sphere
      const offsetX = container.clientWidth >= 768 ? 0.72 : 0;
      coreMesh.position.x = offsetX;
      ringMesh.position.x = offsetX;

      const sp = isScrollRef.current ? scrollProgressRef.current : 0;
      const rotGoalY = isScrollRef.current ? (sp - 0.5) * Math.PI * 2.2 : targetRotY;
      const rotGoalX = isScrollRef.current ? Math.sin(sp * Math.PI * 2) * 0.45 : targetRotX;
      currentRotY += (rotGoalY - currentRotY) * 0.08;
      currentRotX += (rotGoalX - currentRotX) * 0.08;
      coreMesh.rotation.x = currentRotX + elapsed * 0.08;
      coreMesh.rotation.y = currentRotY + elapsed * 0.14;
      coreMesh.rotation.z = Math.sin(elapsed * 0.3) * 0.15;

      ringMesh.rotation.y = currentRotY * 0.7 - elapsed * 0.2;
      ringMesh.rotation.z = Math.cos(elapsed * 0.4) * 0.2;

      renderer.render(scene, camera);
      if (!reducedMotion) {
        rafId = requestAnimationFrame(animate);
      }
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      host.removeEventListener('pointermove', onPointerMove as EventListener);
      window.removeEventListener('resize', onResize);
      geometry.dispose();
      material.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [disabled, reducedMotion]);

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative w-full min-h-[250vh] overflow-x-clip rounded-[2rem]' : 'relative w-full'}
      style={{ backgroundColor: INDIGO }}
    >
    <section
      className={`${
        isScrollMode
          ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[600px] w-full text-white overflow-hidden rounded-[2rem] border border-white/10 shadow-2xl'
          : 'relative w-full h-[75vh] min-h-[600px] text-white overflow-hidden rounded-[2rem] border border-white/10 shadow-2xl'
      } ${className}`}
      style={{ backgroundColor: INDIGO }}
      role="region"
      aria-label="Cinematic dark product configurator"
      aria-roledescription="cinematic configurator"
    >
      {/* Explicit inset-0 ensures non-zero dimensions for WebGL canvas */}
      <div ref={containerRef} className="absolute inset-0 z-0" aria-hidden="true" />

      <div className="relative z-10 h-full flex flex-col justify-between p-6 sm:p-10 pointer-events-none">
        <div className="flex flex-col gap-2 max-w-lg rounded-2xl bg-[#06070A]/65 backdrop-blur-sm px-5 py-4 border border-white/10">
          <span className="text-xs font-mono tracking-widest uppercase" style={{ color: selectedFinish }}>
            {isScrollMode
              ? `SCROLL · ${String(Math.round(scrollProgress * 100)).padStart(2, '0')}% · ${FINISHES.find((f) => f.hex === selectedFinish)?.name ?? 'FINISH'}`
              : '09 · E-Commerce · Cinematic'}
          </span>
          <h2 className={`text-4xl sm:text-6xl font-black tracking-tighter leading-none text-white ${reducedMotion ? 'not-italic' : 'italic'}`}>
            {productName}
          </h2>
          <p className="text-slate-300 text-sm sm:text-base leading-relaxed mt-1">
            GLSL displacement · iridescent fresnel · volumetric grain · kinetic bezel
          </p>
        </div>

        <div className="flex flex-col gap-4 pointer-events-auto max-w-md bg-[#0A0B16]/80 backdrop-blur-md border border-white/15 rounded-2xl p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2" role="group" aria-label="Case finish">
              {FINISHES.map((f) => {
                const active = selectedFinish.toLowerCase() === f.hex.toLowerCase();
                return (
                  <button
                    key={f.code}
                    type="button"
                    onClick={() => setSelectedFinish(f.hex)}
                    aria-pressed={active}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-mono uppercase tracking-wider border transition-all cursor-pointer ${
                      active ? 'bg-white text-black border-white font-bold' : 'bg-white/5 text-slate-200 border-white/20 hover:border-white/50'
                    }`}
                  >
                    {f.name}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setWireframe((w) => !w)}
              aria-pressed={wireframe}
              className="px-2.5 py-1 rounded-full text-[11px] font-mono uppercase tracking-wider border border-white/20 bg-white/5 text-slate-200 hover:border-white/50 cursor-pointer"
            >
              {wireframe ? 'Mesh: Wire' : 'Mesh: Solid'}
            </button>
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="comp145-depth" className="text-xs font-mono uppercase tracking-wider text-slate-300 min-w-[54px]">
              Depth
            </label>
            <input
              id="comp145-depth"
              type="range"
              min="0"
              max="2"
              step="0.05"
              value={depth}
              onChange={(e) => setDepth(parseFloat(e.target.value))}
              className="w-40 cursor-pointer"
              style={{ accentColor: selectedFinish }}
              aria-label="Displacement intensity"
            />
            <span className="text-xs font-mono text-slate-300">{depth.toFixed(2)}</span>
          </div>
          <p className="text-[10px] font-mono text-slate-400 tracking-widest uppercase m-0">
            Three.js · custom GLSL shader · WebGL2
          </p>
        </div>
      </div>
    </section>
    </div>
  );
}

export function COMP145CinematicDarkConfigurator(props: COMP145Props): JSX.Element {
  return <COMP145Inner {...props} />;
}

export default COMP145Inner;
