import * as React from 'react';
import * as THREE from 'three';

/**
 * COMP-349 (COMP-155) — Generative and Procedural Visuals
 * "Procedural Atelier"
 *
 * Custom Three.js ShaderMaterial displacement field with:
 * - Vertex-displaced point cloud reacting to time + cursor
 * - Per-particle iridescent color shifting driven by depth and pointer proximity
 * - CSS fallback for reduced motion / WebGL-unavailable
 * - Interactive field modes & clean lifecycle disposal
 * - Zero props required — standalone mountable
 */
interface COMP155Props {
  mode?: 'idle' | 'loading' | 'empty' | 'error';
  onModeChange?: (mode: string) => void;
}

const PARTICLE_COUNT = 10000;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const VERTEX_SHADER = `
  uniform float uTime;
  uniform float uPointerX;
  uniform float uPointerY;
  uniform float uPointerRadius;
  uniform float uFlowMode;
  varying vec3 vColor;
  varying float vDepth;
  varying float vDistort;

  void main() {
    vec3 pos = position;
    float noise = sin(pos.x * 0.7 + uTime * 0.8) * cos(pos.y * 0.7 + uTime * 0.65);
    noise += sin(pos.z * 1.1 + uTime * 0.45) * 0.5;

    if (uFlowMode > 0.5 && uFlowMode < 1.5) {
      float a = uTime * 0.35 + length(pos.xy) * 0.18;
      float ca = cos(a);
      float sa = sin(a);
      pos.xy = mat2(ca, -sa, sa, ca) * pos.xy;
    } else if (uFlowMode >= 1.5) {
      pos.y += sin(pos.x * 1.4 - uTime * 1.4) * 0.7;
    }

    vec2 worldPointer = vec2(uPointerX * 5.2, uPointerY * 3.8);
    float dist = distance(pos.xy, worldPointer);
    float distort = 1.0 - smoothstep(0.0, uPointerRadius, dist);

    pos.z += noise * 1.1 + distort * 2.2;
    pos.y += noise * 0.45;
    pos.xy += normalize(pos.xy - worldPointer + vec2(0.0001)) * distort * 0.65;

    vColor = color;
    vDepth = pos.z;
    vDistort = distort;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = clamp((1.8 + distort * 2.6) * (75.0 / max(1.0, -mvPosition.z)), 1.5, 16.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const FRAGMENT_SHADER = `
  varying vec3 vColor;
  varying float vDepth;
  varying float vDistort;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float edge = 1.0 - smoothstep(0.08, 0.5, d);
    float alpha = (0.55 + vDistort * 0.45) * edge;
    vec3 col = mix(vColor, vec3(0.98, 0.45, 0.55), vDistort * 0.75);
    col += vec3(0.1, 0.25, 0.42) * clamp(0.2 + vDepth * 0.06, 0.0, 0.6);
    gl_FragColor = vec4(col, alpha);
  }
`;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
function ThreeCanvas({
  flowMode,
  onFallback,
}: {
  flowMode: number;
  onFallback: () => void;
}) {
  const hostRef = React.useRef<HTMLDivElement>(null);
  const flowRef = React.useRef<number>(flowMode);

  React.useEffect(() => {
    flowRef.current = flowMode;
  }, [flowMode]);

  React.useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const reducedMotion =
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      onFallback();
      return;
    }

    let disposed = false;
    let raf = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    let geometry: THREE.BufferGeometry | null = null;
    let material: THREE.ShaderMaterial | null = null;

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 420;

    try {
      // <----3D-DESIGN OF YOUR CHOICE----->
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
      camera.position.set(0, 0, 7.5);

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setClearColor(0x090e1a, 1);
      renderer.domElement.className = 'w-full h-full block';
      container.appendChild(renderer.domElement);

      const positions = new Float32Array(PARTICLE_COUNT * 3);
      const colors = new Float32Array(PARTICLE_COUNT * 3);
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 12;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 9;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 5;
        const t = i / PARTICLE_COUNT;
        colors[i * 3] = 0.2 + t * 0.45;
        colors[i * 3 + 1] = 0.65 + Math.sin(t * Math.PI) * 0.3;
        colors[i * 3 + 2] = 0.92 + Math.random() * 0.08;
      }

      // <----3D-DESIGN OF YOUR CHOICE----->
      geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      // <----3D-DESIGN OF YOUR CHOICE----->
      material = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uPointerX: { value: 0 },
          uPointerY: { value: 0 },
          uPointerRadius: { value: 2.8 },
          uFlowMode: { value: flowRef.current },
        },
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        vertexColors: true,
        blending: THREE.AdditiveBlending,
      });

      // <----3D-DESIGN OF YOUR CHOICE----->
      const points = new THREE.Points(geometry, material);
      scene.add(points);

      let frame = 0;
      const pointer = new THREE.Vector2(0, 0);
      const target = new THREE.Vector2(0, 0);

      const onMove = (e: PointerEvent) => {
        const rect = container.getBoundingClientRect();
        target.x = ((e.clientX - rect.left) / (rect.width || 1)) * 2 - 1;
        target.y = -((e.clientY - rect.top) / (rect.height || 1)) * 2 + 1;
      };
      container.addEventListener('pointermove', onMove);

      const onResize = () => {
        if (!renderer || disposed) return;
        const w = container.clientWidth || 720;
        const h = container.clientHeight || 420;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener('resize', onResize);

      const tick = () => {
        if (disposed || !renderer || renderer.getContext().isContextLost()) return;
        frame += 0.014;
        pointer.lerp(target, 0.08);
        if (material) {
          material.uniforms.uTime.value = frame;
          material.uniforms.uPointerX.value = pointer.x;
          material.uniforms.uPointerY.value = pointer.y;
          material.uniforms.uFlowMode.value = flowRef.current;
        }
        renderer.render(scene, camera);
        raf = requestAnimationFrame(tick);
      };
      tick();

      return () => {
        disposed = true;
        if (raf) cancelAnimationFrame(raf);
        window.removeEventListener('resize', onResize);
        container.removeEventListener('pointermove', onMove);
        material?.dispose();
        geometry?.dispose();
        if (renderer) {
          if (renderer.domElement.parentNode === container) {
            container.removeChild(renderer.domElement);
          }
          renderer.dispose();
        }
      };
    } catch {
      onFallback();
    }
  }, [onFallback]);

  return <div className="w-full h-full min-h-[340px]" ref={hostRef} />;
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const FLOW_MODES = ['Textile Wave', 'Orbital Drift', 'Harmonic Grid'] as const;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export default function COMP155GenerativeVisuals({
  mode: modeProp = 'idle',
  onModeChange,
}: COMP155Props) {
  const [mode, setMode] = React.useState<'idle' | 'loading' | 'empty' | 'error'>(modeProp);
  const [webgl, setWebgl] = React.useState<boolean>(true);
  const [flowMode, setFlowMode] = React.useState<number>(0);

  React.useEffect(() => {
    setMode(modeProp);
  }, [modeProp]);

  const handleFallback = React.useCallback(() => setWebgl(false), []);

  return (
    <section
      className="relative w-full min-h-[680px] bg-[#070a12] text-[#f1f5f9] overflow-hidden selection:bg-[#38bdf8] selection:text-[#070a12]"
      role="region"
      aria-label="Generative procedural lookbook visuals"
      tabIndex={-1}
    >
      {/* Loading */}
      {mode === 'loading' && (
        <div className="inset-0 absolute flex flex-col items-center justify-center z-40 bg-[#070a12]/90 backdrop-blur-md">
          <div className="relative w-full max-w-2xl h-[360px] rounded-sm bg-[#0d1322] border border-[#1e293b] animate-pulse overflow-hidden">
            <div className="absolute inset-0 rounded-full bg-[#38bdf8]/15 blur-[160px]" />
          </div>
          <p className="mt-6 text-[10px] tracking-[0.3em] uppercase text-[#94a3b8]">Generating procedural field…</p>
        </div>
      )}

      {/* Empty */}
      {mode === 'empty' && (
        <div className="inset-0 absolute flex flex-col items-center justify-center z-40 text-center px-6">
          <div className="w-24 h-[1px] bg-[#1e293b] mb-6" />
          <h3 className="text-3xl font-light tracking-tighter italic text-[#94a3b8]">No field</h3>
          <p className="mt-3 text-sm text-[#64748b] max-w-xs mx-auto">The generative canvas has no procedure to render.</p>
          <button
            type="button"
            onClick={() => {
              setMode('idle');
              onModeChange?.('idle');
            }}
            className="mt-8 inline-flex items-center gap-2 text-[10px] tracking-[0.2em] uppercase border border-[#1e293b] px-6 py-3 text-[#f1f5f9] hover:border-[#38bdf8] hover:text-[#38bdf8] transition-colors"
          >
            Initialize field
          </button>
        </div>
      )}

      {/* Error */}
      {mode === 'error' && (
        <div className="inset-0 absolute flex flex-col items-center justify-center z-40 text-center px-6">
          <div className="w-24 h-[1px] bg-[#fb7185] mb-6" />
          <h3 className="text-3xl font-light tracking-tighter italic text-[#fb7185]">Generation fault</h3>
          <p className="mt-3 text-sm text-[#94a3b8] max-w-xs mx-auto">Unable to initialize procedural visuals. Retry to regenerate.</p>
          <button
            type="button"
            onClick={() => {
              setMode('idle');
              onModeChange?.('idle');
            }}
            className="mt-8 inline-flex items-center gap-2 text-[10px] tracking-[0.2em] uppercase border border-[#fb7185] px-6 py-3 text-[#f1f5f9] hover:bg-[#fb7185] hover:text-[#070a12] transition-colors"
          >
            Retry generation
          </button>
        </div>
      )}

      {/* Idle */}
      {mode === 'idle' && (
        <div className="relative z-10 w-full max-w-[1200px] mx-auto px-6 py-10 md:px-12 md:py-12 flex flex-col items-center">
          <header className="mb-8 text-center max-w-2xl mx-auto">
            <p className="text-[10px] tracking-[0.35em] uppercase text-[#38bdf8] mb-2 font-mono">
              Lookbook · Procedural C-01
            </p>
            <h2 className="text-4xl sm:text-6xl md:text-7xl font-light leading-none tracking-tight italic text-[#f1f5f9] mb-4">
              Procedural <span className="text-[#38bdf8]">Atelier</span>
            </h2>
            <p className="text-xs tracking-[0.2em] uppercase text-[#94a3b8] max-w-md mx-auto leading-relaxed">
              Generative field · Cursor-reactive displacement · Custom Three.js shaders
            </p>
          </header>

          <div className="relative w-full max-w-3xl aspect-[16/10] bg-[#090e1a] border border-[#1e293b] overflow-hidden shadow-[0_20px_70px_rgba(0,0,0,0.65)]">
            {webgl ? (
              <ThreeCanvas flowMode={flowMode} onFallback={handleFallback} />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#0d1322] via-[#090e1a] to-[#1a1026]">
                <div className="text-center px-6">
                  <div className="w-32 h-32 mx-auto mb-4 rounded-full bg-gradient-to-tr from-[#38bdf8]/30 to-[#fb7185]/30 blur-xl" />
                  <p className="text-[11px] font-mono tracking-[0.2em] uppercase text-[#94a3b8]">
                    Static procedural fallback active
                  </p>
                </div>
              </div>
            )}
            <div className="pointer-events-none absolute bottom-4 left-4 text-[10px] font-mono tracking-[0.2em] uppercase text-[#94a3b8]/90 bg-[#070a12]/70 px-3 py-1 border border-[#1e293b]">
              {FLOW_MODES[flowMode]} · 10K Shaders
            </div>
          </div>

          <div className="mt-8 w-full max-w-3xl grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-7">
              <p className="text-[10px] font-mono tracking-[0.24em] uppercase text-[#fb7185] mb-1.5">
                Series C-01 · Generative Visuals
              </p>
              <p className="text-xs sm:text-sm text-[#94a3b8] leading-relaxed">
                A custom WebGL ShaderMaterial point cloud driven by real-time sinusoidal displacement and pointer proximity.
              </p>
            </div>
            <div className="md:col-span-5 flex flex-wrap md:justify-end gap-2">
              {FLOW_MODES.map((label, idx) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setFlowMode(idx)}
                  className={`px-3.5 py-2 text-[10px] font-mono tracking-[0.18em] uppercase border transition-colors ${
                    flowMode === idx
                      ? 'border-[#38bdf8] bg-[#38bdf8] text-[#070a12] font-semibold'
                      : 'border-[#1e293b] text-[#94a3b8] hover:border-[#38bdf8]/60 hover:text-[#f1f5f9]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
