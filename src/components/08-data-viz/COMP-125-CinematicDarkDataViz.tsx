import * as THREE from 'three';
import { useRef, useEffect, useState } from 'react';

export interface COMP125Props {
  className?: string;
  'aria-label'?: string;
}

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const VERTEX_SHADER = `
  attribute float aSeed;
  varying float vGlow;
  varying float vSeed;
  uniform float uTime;
  uniform float uEnergy;
  uniform vec2 uPointer;

  void main() {
    vSeed = aSeed;
    vec3 pos = position;
    float angle = uTime * (0.14 + aSeed * 0.12) * uEnergy;
    mat2 rot = mat2(cos(angle), -sin(angle), sin(angle), cos(angle));
    pos.xz = rot * pos.xz;

    vec2 delta = pos.xy - uPointer * 3.0;
    float dist = length(delta);
    float repel = exp(-dist * 1.15) * 1.1 * uEnergy;
    pos.xy += normalize(delta + vec2(0.0001)) * repel * 0.45;
    pos.z += repel * 0.8 + sin(uTime * 0.8 + aSeed * 6.28) * 0.25;

    vGlow = clamp(0.35 + repel * 0.8 + (pos.z + 1.5) * 0.25, 0.15, 1.0);
    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = (5.0 + aSeed * 6.5 + repel * 8.0) * (1.0 / max(1.0, -mv.z * 0.22));
    gl_Position = projectionMatrix * mv;
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const FRAGMENT_SHADER = `
  precision highp float;
  varying float vGlow;
  varying float vSeed;
  uniform float uGrain;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float falloff = pow(1.0 - d * 2.0, 1.8);
    vec3 indigo = vec3(0.388, 0.400, 0.945);
    vec3 ivory = vec3(0.957, 0.957, 0.941);
    vec3 violet = vec3(0.753, 0.518, 0.988);
    vec3 col = mix(indigo, mix(ivory, violet, vSeed), vGlow * 0.7);
    float grain = 0.88 + uGrain * 0.12 * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    gl_FragColor = vec4(col * grain, falloff * vGlow * 0.9);
  }
`;

// <----INSERT YOUR CHART DATA----->
export function COMP125_CinematicDarkDataViz({
  className,
  'aria-label': ariaLabel = 'Cinematic Dark Data Visualisation',
}: COMP125Props) {
  const hostRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [nebulaActive, setNebulaActive] = useState(false);
  const [cinematicMode, setCinematicMode] = useState(false);
  const [grainLevel, setGrainLevel] = useState(100);
  const [depthMetric, setDepthMetric] = useState<'∞' | '4.8km' | '12.4px'>('∞');

  const simRef = useRef({ px: 0, py: 0, tx: 0, ty: 0, energy: 1.0, grain: 1.0 });

  useEffect(() => {
    simRef.current.energy = nebulaActive ? 2.1 : 1.0;
    simRef.current.grain = grainLevel / 100;
  }, [nebulaActive, grainLevel]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = hostRef.current;
    if (!canvas || !host) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {
      setReady(true);
      return;
    }

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const w0 = Math.max(1, host.clientWidth);
    const h0 = Math.max(1, host.clientHeight);
    const camera = new THREE.PerspectiveCamera(48, w0 / h0, 0.1, 60);
    camera.position.set(0, 0, 5.8);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w0, h0, false);
    renderer.setClearColor(0x000000, 0);

    const count = 900;
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const r = 0.6 + Math.random() * 3.4;
      const theta = Math.random() * Math.PI * 2;
      positions[i * 3] = Math.cos(theta) * r;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 2.8;
      positions[i * 3 + 2] = Math.sin(theta) * r * 0.65;
      seeds[i] = Math.random();
    }

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

    // <----3D-DESIGN OF YOUR CHOICE----->
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uEnergy: { value: 1.0 },
        uGrain: { value: 1.0 },
        uPointer: { value: new THREE.Vector2(0, 0) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const nebula = new THREE.Points(geo, mat);
    scene.add(nebula);

    // Subtle orbital horizon ring
    // <----3D-DESIGN OF YOUR CHOICE----->
    const ringGeo = new THREE.RingGeometry(2.15, 2.18, 96);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x6366f1,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = 1.15;
    scene.add(ring);

    const syncSize = () => {
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncSize) : null;
    ro?.observe(host);
    window.addEventListener('resize', syncSize);

    const onPointerMove = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      simRef.current.tx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      simRef.current.ty = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    };
    host.addEventListener('pointermove', onPointerMove);

    let disposed = false;
    let rafId = 0;
    const start = performance.now();

    const loop = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = prefersReduced ? 0.5 : (performance.now() - start) / 1000;
      const s = simRef.current;
      s.px += (s.tx - s.px) * 0.08;
      s.py += (s.ty - s.py) * 0.08;

      mat.uniforms.uTime.value = t;
      mat.uniforms.uEnergy.value += (s.energy - mat.uniforms.uEnergy.value) * 0.08;
      mat.uniforms.uGrain.value = s.grain;
      mat.uniforms.uPointer.value.set(s.px, s.py);

      ring.rotation.z = t * 0.15;
      ring.rotation.y = s.px * 0.25;
      nebula.rotation.x = -s.py * 0.26;

      renderer.render(scene, camera);
      if (!prefersReduced) {
        rafId = requestAnimationFrame(loop);
      }
    };

    loop();
    setReady(true);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', syncSize);
      host.removeEventListener('pointermove', onPointerMove);
      geo.dispose();
      mat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      renderer.dispose();
    };
  }, []);

  const cycleDepth = () => {
    setDepthMetric((prev) => (prev === '∞' ? '4.8km' : prev === '4.8km' ? '12.4px' : '∞'));
  };

  return (
    <section
      ref={hostRef}
      className={`relative w-full min-h-[680px] bg-[#06070a] text-[#f4f4f0] overflow-hidden border border-[#6366f1]/25 flex flex-col justify-between ${className ?? ''}`}
      aria-label={ariaLabel}
      role="region"
      data-preview-ready={ready ? 'true' : 'false'}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block z-0"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 z-[1] pointer-events-none bg-[linear-gradient(to_bottom,transparent_55%,rgba(6,7,10,0.88)_100%)]"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 z-[1] pointer-events-none bg-[repeating-linear-gradient(0deg,transparent,transparent_2px,rgba(255,255,255,0.02)_2px,rgba(255,255,255,0.02)_3px)]"
        aria-hidden="true"
      />

      {/* Cinematic Letterbox Bars when engaged */}
      <div
        className={`absolute inset-x-0 top-0 bg-black z-20 transition-all duration-500 pointer-events-none ${
          cinematicMode ? 'h-10' : 'h-0'
        }`}
        aria-hidden="true"
      />
      <div
        className={`absolute inset-x-0 bottom-0 bg-black z-20 transition-all duration-500 pointer-events-none ${
          cinematicMode ? 'h-10' : 'h-0'
        }`}
        aria-hidden="true"
      />

      {/* Top Reticle Telemetry */}
      <div className="relative z-10 px-6 md:px-10 pt-8 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.22em] text-[#a5b4fc] pointer-events-none">
        <span className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${nebulaActive ? 'bg-[#818cf8] animate-ping' : 'bg-[#6366f1]'}`} />
          SECTOR 09 // {nebulaActive ? 'NEBULA SURGE' : 'ORBITAL DRIFT'}
        </span>
        <span>900 PARTICLES · {cinematicMode ? '2.39:1 SCOPE' : 'FULL FRAME'}</span>
      </div>

      {/* Main Content */}
      <div className="relative z-10 mx-auto w-full max-w-6xl px-6 md:px-10 py-12 grid grid-cols-12 gap-8 items-center pointer-events-none">
        <div className="col-span-12 lg:col-span-7">
          <h2
            className="text-[clamp(2.6rem,5.5vw,4.6rem)] font-[900] tracking-tighter leading-[0.98] mb-5 text-[#f4f4f0] italic"
            style={{ fontFamily: 'Georgia, "Times New Roman", serif', letterSpacing: '-0.03em' }}
          >
            Cinematic Dark
          </h2>
          <p className="text-[clamp(1rem,1.15vw,1.15rem)] leading-relaxed max-w-lg mb-8 text-[#f4f4f0]/75">
            Volumetric grain shader, additive particle nebula with pointer repulsion, iridescent fresnel glow,
            and filmic reticle framing in an obsidian-indigo atmosphere.
          </p>
          <div className="flex gap-3 flex-wrap pointer-events-auto">
            <button
              type="button"
              onClick={() => setNebulaActive((v) => !v)}
              aria-pressed={nebulaActive}
              className={`px-6 py-2.5 border text-sm font-medium rounded-md transition-colors cursor-pointer ${
                nebulaActive
                  ? 'border-[#818cf8] bg-[#6366f1]/25 text-[#f4f4f0]'
                  : 'border-[#6366f1]/50 text-[#f4f4f0]/90 hover:bg-[#6366f1]/15'
              }`}
            >
              {nebulaActive ? 'Stabilize nebula' : 'Activate nebula'}
            </button>
            <button
              type="button"
              onClick={() => setCinematicMode((v) => !v)}
              aria-pressed={cinematicMode}
              className={`px-6 py-2.5 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                cinematicMode
                  ? 'bg-[#f4f4f0] text-[#06070a]'
                  : 'bg-[#6366f1] text-[#f4f4f0] hover:bg-[#4f46e5]'
              }`}
            >
              {cinematicMode ? 'Exit cinematic view' : 'Enter cinematic view'}
            </button>
          </div>
        </div>

        <div className="col-span-12 lg:col-span-5 grid grid-cols-2 gap-4 pointer-events-auto">
          <button
            type="button"
            onClick={cycleDepth}
            aria-label={`Cycle depth field mode, current ${depthMetric}`}
            className="text-left p-5 border border-[#6366f1]/30 bg-[#0a0c12]/65 backdrop-blur-sm shadow-[4px_4px_0px_rgba(99,102,241,0.2)] hover:border-[#818cf8] transition-colors relative overflow-hidden cursor-pointer min-h-[156px] flex flex-col justify-between"
          >
            <div className="absolute top-0 left-0 w-1 h-full bg-[#6366f1]" />
            <span className="text-[11px] uppercase tracking-widest font-bold text-[#a5b4fc]">DEPTH</span>
            <span className="text-3xl font-bold text-[#f4f4f0] leading-none font-mono">{depthMetric}</span>
            <span className="text-xs text-[#a5b4fc]/70">tap to cycle field</span>
          </button>

          <button
            type="button"
            onClick={() => setGrainLevel((g) => (g === 100 ? 40 : g === 40 ? 150 : 100))}
            aria-label={`Toggle volumetric grain intensity, current ${grainLevel}%`}
            className="text-left p-5 border border-[#6366f1]/30 bg-[#0a0c12]/65 backdrop-blur-sm shadow-[4px_4px_0px_rgba(99,102,241,0.2)] hover:border-[#818cf8] transition-colors relative overflow-hidden cursor-pointer min-h-[156px] flex flex-col justify-between"
          >
            <div className="absolute top-0 left-0 w-1 h-full bg-[#6366f1]" />
            <span className="text-[11px] uppercase tracking-widest font-bold text-[#a5b4fc]">GRAIN</span>
            <span className="text-3xl font-bold text-[#f4f4f0] leading-none font-mono tabular-nums">{grainLevel}%</span>
            <span className="text-xs text-[#a5b4fc]/70">volumetric shader</span>
          </button>
        </div>
      </div>

      <div className="relative z-10 px-6 md:px-10 pb-8 flex justify-between items-center font-mono text-[11px] text-[#a5b4fc]/60 pointer-events-none">
        <span>COMP-125 · OBSIDIAN NEBULA ENGINE</span>
        <span>POINTER REPULSION ACTIVE</span>
      </div>
    </section>
  );
}

export default COMP125_CinematicDarkDataViz;
