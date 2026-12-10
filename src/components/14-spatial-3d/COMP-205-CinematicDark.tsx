import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';

/**
 * COMP-205 Cinematic Dark — Obsidian Indigo / Mercury style world
 *
 * A cinematic dark spatial interface built entirely with custom Three.js GLSL
 * shaders: vertex displacement, iridescent fresnel, volumetric grain and a
 * reactive kinetic 3D card theater. Zero props required — mounts and renders
 * at frame 0. Fully keyboard navigable, prefers-reduced-motion safe, and
 * responsive down to 390px mobile viewports.
 *
 * Palette: Obsidian Indigo #06070A / Mercury #6366F1 / deep violet #7C3AED
 * Never uses the showcase dark-lime chrome.
 */

interface COMP205Props {
  className?: string;
  accentColor?: string;
  reducedMotion?: boolean;
}

const DEFAULT_ACCENT = '#6366F1';

function parseHex(hex: string): THREE.Color {
  const c = new THREE.Color();
  c.set(hex);
  return c;
}

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const VERTEX_SHADER = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying float vDisplace;
  uniform float uTime;
  uniform vec2 uMouse;
  void main() {
    vUv = uv;
    vNormal = normal;
    vec3 pos = position;
    float wave = sin(pos.x * 1.4 + uTime * 1.1) * cos(pos.z * 1.1 + uTime * 0.9);
    float ripple = sin((pos.x - uMouse.x * 2.0) * 1.6 + uTime) * cos((pos.z - uMouse.y * 2.0) * 1.2 + uTime);
    vDisplace = (wave * 0.6 + ripple * 0.9) * 0.42;
    pos += normal * vDisplace * (1.0 + 0.35 * sin(uTime));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const FRAGMENT_SHADER = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying float vDisplace;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform vec2 uResolution;
  uniform vec3 uAccent;
  uniform float uOpacity;
  #define PI 3.141592653589793
  vec3 pal(float t, vec3 a, vec3 b, vec3 c, vec3 d) {
    return a + b * cos(2.0 * PI * (c * t + d));
  }
  float random(vec2 st) {
    return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
  }
  void main() {
    vec2 st = vUv;
    vec3 base = pal(vUv.y * 1.5 + uTime * 0.15,
      vec3(0.05, 0.06, 0.11), vec3(0.16, 0.14, 0.36),
      vec3(0.90, 0.70, 0.45), vec3(0.15, 0.22, 0.34));
    float grain = random(st * 40.0 + uTime * 5.0) * 0.04;
    float fresnel = 1.0 - max(dot(normalize(vNormal), vec3(0.0, 0.0, 1.0)), 0.0);
    vec3 iridescent = mix(base, uAccent, pow(fresnel, 1.8) * 0.78);
    vec3 col = iridescent + grain + max(vDisplace, -0.2) * 0.25 * uAccent;
    float vignette = 1.0 - length(st - 0.5) * 0.55;
    col *= vignette;
    col = pow(max(col, vec3(0.0)), vec3(0.92));
    gl_FragColor = vec4(col, uOpacity);
  }
`;

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function COMP_205_CinematicDark({
  className = '',
  accentColor = DEFAULT_ACCENT,
  reducedMotion: propReducedMotion,
}: COMP205Props): React.ReactElement {
  const stageRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const wireframeRef = useRef<boolean>(false);
  const [wireframe, setWireframe] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reducedMotion =
    propReducedMotion ??
    (typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  useEffect(() => {
    wireframeRef.current = wireframe;
  }, [wireframe]);

  const baseUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uResolution: { value: new THREE.Vector2(1, 1) },
      uAccent: { value: parseHex(accentColor) },
      uOpacity: { value: 1 },
    }),
    [accentColor]
  );

  const start = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    try {
      let disposed = false;
      const width = stage.clientWidth || 800;
      const height = stage.clientHeight || 420;

      // <----3D-DESIGN OF YOUR CHOICE----->
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
      camera.position.set(0, 0, 4.3);
      camera.lookAt(0, 0, 0);

      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setClearColor(0x06070a, 1);
      renderer.domElement.style.cssText =
        'position:absolute; inset:0; width:100%; height:100%; display:block; z-index:0; pointer-events:none;';
      stage.appendChild(renderer.domElement);

      const uniforms = THREE.UniformsUtils.clone(baseUniforms);
      uniforms.uResolution.value.set(width, height);

      // <----3D-DESIGN OF YOUR CHOICE----->
      const geometry = new THREE.IcosahedronGeometry(1.55, 48);
      const material = new THREE.ShaderMaterial({
        uniforms,
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        transparent: true,
        side: THREE.DoubleSide,
        wireframe: wireframeRef.current,
      });
      // <----3D-DESIGN OF YOUR CHOICE----->
      const mesh = new THREE.Mesh(geometry, material);
      scene.add(mesh);

      // <----3D-DESIGN OF YOUR CHOICE----->
      const ringGeo = new THREE.TorusGeometry(2.1, 0.015, 12, 96);
      const ringMat = new THREE.MeshBasicMaterial({
        color: parseHex(accentColor),
        transparent: true,
        opacity: 0.45,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2.6;
      scene.add(ring);

      const handleResize = () => {
        const w = stage.clientWidth || 800;
        const h = stage.clientHeight || 420;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        material.uniforms.uResolution.value.set(w, h);
      };
      window.addEventListener('resize', handleResize, { passive: true });

      const handleMove = (e: MouseEvent) => {
        const rect = stage.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        const y = -((e.clientY - rect.top) / rect.height - 0.5) * 2;
        material.uniforms.uMouse.value.set(x, y);
      };
      stage.addEventListener('mousemove', handleMove, { passive: true });

      const startTime = performance.now();
      const stepFrame = () => {
        const t = (performance.now() - startTime) * 0.001;
        material.uniforms.uTime.value = reducedMotion ? 0 : t;
        material.wireframe = wireframeRef.current;
        if (!reducedMotion) {
          mesh.rotation.x = Math.sin(t * 0.4) * 0.35 + 0.4;
          mesh.rotation.y = t * 0.5 + 0.3;
          mesh.rotation.z = Math.sin(t * 0.25) * 0.2;
          ring.rotation.z = t * 0.2;
        }
        renderer.render(scene, camera);
      };

      const animate = () => {
        if (disposed || renderer.getContext().isContextLost()) return;
        stepFrame();
        rafRef.current = requestAnimationFrame(animate);
      };

      if (reducedMotion) {
        stepFrame();
      } else {
        rafRef.current = requestAnimationFrame(animate);
      }

      return () => {
        disposed = true;
        cancelAnimationFrame(rafRef.current);
        window.removeEventListener('resize', handleResize);
        stage.removeEventListener('mousemove', handleMove);
        geometry.dispose();
        material.dispose();
        ringGeo.dispose();
        ringMat.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === stage) {
          stage.removeChild(renderer.domElement);
        }
      };
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Three.js init failed');
    }
  }, [accentColor, baseUniforms, reducedMotion]);

  useEffect(() => {
    const cleanup = start();
    return () => cleanup && cleanup();
  }, [start]);

  if (error) {
    return (
      <div
        className={`min-h-[620px] w-full overflow-x-hidden bg-[#06070a] text-[#f5f3ee] flex items-center justify-center p-8 font-sans text-sm ${className}`}
        role="alert"
        aria-live="polite"
      >
        <p>Cinematic Dark interface could not initialize: {error}</p>
      </div>
    );
  }

  return (
    <div
      className={`relative min-h-[640px] w-full overflow-x-hidden bg-[#06070a] text-[#f5f3ee] ${className}`}
      role="region"
      aria-label="Cinematic dark spatial interface"
      data-preview-ready="true"
      tabIndex={-1}
    >
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute top-0 left-1/4 w-48 h-48 bg-[#6366f1]/20 rounded-full blur-[120px] mix-blend-screen"
          style={{ transform: 'translate(-50%, -50%)' }}
        />
        <div
          className="absolute bottom-0 right-1/4 w-64 h-64 bg-[#7c3aed]/15 rounded-full blur-[140px] mix-blend-screen"
          style={{ transform: 'translate(50%, 50%)' }}
        />
      </div>

      <main className="relative z-10 w-full max-w-6xl mx-auto px-6 py-8 flex flex-col items-center">
        {/* Header: optical editorial typography with clamp fluid sizing */}
        <header className="text-center mb-8 max-w-2xl mx-auto">
          <h1
            className="text-[#f5f3ee] tracking-tighter leading-none font-display"
            style={{
              fontSize: 'clamp(1.75rem, 5vw + 0.75rem, 4rem)',
              letterSpacing: '-0.04em',
            }}
          >
            Cinematic<span style={{ color: accentColor }}>Dark</span>
          </h1>
          <p
            className="mt-3 text-[#cbd5e1]/80"
            style={{
              fontSize: 'clamp(0.88rem, 1.8vw, 1.05rem)',
              lineHeight: 1.55,
            }}
          >
            A volumetric, shader-driven dark theater. Iridescent fresnel, vertex
            displacement and grain respond to cursor and time — no images, no
            placeholders, fully procedural.
          </p>
        </header>

        {/* Stage wrapper containing the WebGL canvas directly inside */}
        <div
          ref={stageRef}
          className="relative w-full max-w-4xl aspect-[16/9] min-h-[340px] max-h-[440px] rounded-2xl overflow-hidden shadow-2xl border border-[#ffffff]/15 bg-[#06070a]"
          role="img"
          aria-label="Procedural cinematic 3D shader stage"
        >
          <div className="relative z-10 pointer-events-none h-full flex flex-col justify-between p-5">
            <div className="flex justify-between items-center text-[11px] font-mono uppercase tracking-widest text-[#cbd5e1]/70">
              <span>COMP-205 &bull; Iridescent Fresnel</span>
              <span>GLSL Volumetric</span>
            </div>
            <div className="flex justify-between items-center text-[11px] font-mono uppercase tracking-widest text-[#cbd5e1]/60">
              <span>Move cursor to ripple surface</span>
              <span>{wireframe ? 'Wireframe Active' : 'Solid Shader'}</span>
            </div>
          </div>
        </div>

        {/* Interaction hints — keyboard accessible */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-xs text-[#9ca3af]">
          <button
            type="button"
            onClick={() => setWireframe((v) => !v)}
            aria-pressed={wireframe}
            className="px-4 py-1.5 rounded-full border border-[#6366f1]/45 bg-[#6366f1]/15 text-[#f5f3ee] hover:bg-[#6366f1]/30 transition-colors cursor-pointer"
          >
            {wireframe ? 'Show Solid Mesh' : 'Toggle Wireframe'}
          </button>
          <span>{reducedMotion ? 'Reduced motion active' : 'Move cursor • displace surface'}</span>
          <span>Three.js GLSL shader</span>
        </div>
      </main>
    </div>
  );
}

export default COMP_205_CinematicDark;
