import * as React from 'react';
import type { JSX } from 'react';
import * as THREE from 'three';

/* ------------------------------------------------------------------ */
/*  COMP-149 · Cybernetic Interface                                   */
/*  Category: 09-ecommerce                                            */
/*  Palette: Cyber Phosphor / Neon Cyan (#030A07 / #00FFA3)          */
/*  Tech: Three.js raymarched metaballs, volumetric grain,            */
/*         iridescent fresnel, cyberpunk HUD density, wireframe HUD   */
/* ------------------------------------------------------------------ */

interface COMP149Props {
  className?: string;
  productName?: string;
  accentColor?: string;
  metaballCount?: number;
  disabled?: boolean;
}

const PHOSPHOR = '#030A07';
const NEON_CYAN = '#00FFA3';

// <----3D-DESIGN OF YOUR CHOICE----->
const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// <----3D-DESIGN OF YOUR CHOICE----->
const FRAGMENT_SHADER = `
  varying vec2 vUv;
  uniform vec3 uColor;
  uniform float uTime;
  uniform float uGrain;
  uniform vec2 uPointer;
  uniform vec2 uResolution;
  uniform float uMetaballs;

  float smin(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
  }

  float mapMetaballs(vec3 p) {
    float k = 0.65;
    vec3 pointerTarget = vec3(uPointer.x * 1.4, uPointer.y * 1.1, 0.25);
    float d = length(p - pointerTarget * 0.55) - 0.62;

    if (uMetaballs >= 2.0) {
      vec3 c2 = vec3(sin(uTime * 0.8) * 1.15, cos(uTime * 0.65) * 0.75, sin(uTime * 0.5) * 0.4);
      d = smin(d, length(p - c2) - 0.58, k);
    }
    if (uMetaballs >= 3.0) {
      vec3 c3 = vec3(-cos(uTime * 0.7) * 1.2, sin(uTime * 0.9) * 0.85, cos(uTime * 0.4) * 0.45);
      d = smin(d, length(p - c3) - 0.54, k);
    }
    if (uMetaballs >= 4.0) {
      vec3 c4 = vec3(cos(uTime * 1.1) * 0.85, -sin(uTime * 0.75) * 1.05, sin(uTime * 0.85) * 0.35);
      d = smin(d, length(p - c4) - 0.48, k);
    }
    if (uMetaballs >= 5.0) {
      vec3 c5 = vec3(-sin(uTime * 0.55) * 1.0, -cos(uTime * 0.8) * 0.75, -cos(uTime * 0.6) * 0.4);
      d = smin(d, length(p - c5) - 0.52, k);
    }
    return d;
  }

  vec3 calcNormal(vec3 p) {
    vec2 e = vec2(0.002, 0.0);
    return normalize(vec3(
      mapMetaballs(p + e.xyy) - mapMetaballs(p - e.xyy),
      mapMetaballs(p + e.yxy) - mapMetaballs(p - e.yxy),
      mapMetaballs(p + e.yyx) - mapMetaballs(p - e.yyx)
    ));
  }

  void main() {
    vec2 uv = (vUv - 0.5) * 2.0;
    uv.x *= uResolution.x / max(uResolution.y, 1.0);

    vec3 ro = vec3(0.0, 0.0, 4.2);
    vec3 rd = normalize(vec3(uv, -1.6));

    float t = 0.0;
    float minD = 10.0;
    bool hit = false;
    for (int i = 0; i < 64; i++) {
      vec3 p = ro + rd * t;
      float d = mapMetaballs(p);
      minD = min(minD, d);
      if (d < 0.002) {
        hit = true;
        break;
      }
      t += d;
      if (t > 10.0) break;
    }

    vec3 bg = vec3(0.012, 0.039, 0.027);
    float gridLine = step(0.96, fract(vUv.x * 24.0)) + step(0.96, fract(vUv.y * 16.0));
    vec3 color = bg + uColor * gridLine * 0.06;

    // Volumetric metaball aura
    color += uColor * exp(-minD * 3.2) * 0.35;

    if (hit) {
      vec3 p = ro + rd * t;
      vec3 n = calcNormal(p);
      vec3 v = -rd;
      float fresnel = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.5);
      float diff = max(dot(n, normalize(vec3(0.6, 0.8, 0.9))), 0.0);
      vec3 irid = mix(uColor, vec3(0.25, 0.85, 1.0), fresnel);
      color = bg * 1.4 + uColor * diff * 0.45 + irid * (0.25 + 1.15 * fresnel);
    }

    float grain = (fract(sin(dot(vUv * (1.0 + uTime * 0.02), vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * uGrain;
    color += grain;
    gl_FragColor = vec4(color, 1.0);
  }
`;

// <----INSERT YOUR FORM INPUTS----->
function COMP149Inner({
  className = '',
  productName = 'Neural Core',
  accentColor = NEON_CYAN,
  metaballCount = 5,
  disabled = false,
}: COMP149Props): JSX.Element {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [balls, setBalls] = React.useState<number>(Math.max(1, Math.min(5, metaballCount)));
  const [hudOverlay, setHudOverlay] = React.useState<boolean>(true);
  const ballsRef = React.useRef<number>(balls);
  const accentRef = React.useRef<string>(accentColor);

  React.useEffect(() => {
    ballsRef.current = balls;
  }, [balls]);
  React.useEffect(() => {
    accentRef.current = accentColor;
  }, [accentColor]);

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
      const r = container.getBoundingClientRect();
      return {
        w: Math.max(1, Math.floor(r.width || container.clientWidth || 800)),
        h: Math.max(1, Math.floor(r.height || container.clientHeight || 600)),
      };
    };

    const { w: initW, h: initH } = getSize();
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initW, initH);
    renderer.setClearColor(new THREE.Color(PHOSPHOR), 1);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const geometry = new THREE.PlaneGeometry(2, 2);
    // <----3D-DESIGN OF YOUR CHOICE----->
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(accentRef.current) },
        uTime: { value: 0 },
        uGrain: { value: 0.04 },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uResolution: { value: new THREE.Vector2(initW, initH) },
        uMetaballs: { value: ballsRef.current },
      },
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      depthTest: false,
      depthWrite: false,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const clock = new THREE.Clock();
    const targetPointer = new THREE.Vector2(0, 0);
    const currentPointer = new THREE.Vector2(0, 0);

    const host = container.parentElement ?? container;
    const onPointerMove = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      targetPointer.set(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        -(((e.clientY - r.top) / r.height) * 2 - 1)
      );
    };
    host.addEventListener('pointermove', onPointerMove as EventListener);

    const onResize = () => {
      if (disposed) return;
      const { w, h } = getSize();
      renderer.setSize(w, h);
      material.uniforms.uResolution.value.set(w, h);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(container);
    window.addEventListener('resize', onResize);

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const elapsed = clock.getElapsedTime();
      currentPointer.lerp(targetPointer, 0.08);
      material.uniforms.uTime.value = elapsed;
      material.uniforms.uPointer.value.copy(currentPointer);
      material.uniforms.uMetaballs.value = ballsRef.current;
      material.uniforms.uColor.value.set(accentRef.current);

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
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [disabled, reducedMotion]);

  return (
    <section
      className={`relative w-full h-[75vh] min-h-[600px] text-white overflow-hidden rounded-[2rem] border border-emerald-400/20 shadow-2xl ${className}`}
      style={{ backgroundColor: PHOSPHOR }}
      role="region"
      aria-label="Cybernetic interface configurator"
      aria-roledescription="cybernetic"
    >
      <div ref={containerRef} className="absolute inset-0 z-0" aria-hidden="true" />

      {/* Optional cybernetic crosshair HUD */}
      {hudOverlay && (
        <div className="absolute inset-0 z-[5] pointer-events-none flex items-center justify-center" aria-hidden="true">
          <div className="w-64 h-64 sm:w-80 sm:h-80 rounded-full border border-emerald-400/25 border-dashed flex items-center justify-center">
            <div className="w-40 h-40 rounded-full border border-emerald-400/20" />
          </div>
        </div>
      )}

      <div className="relative z-10 h-full flex flex-col justify-between p-6 sm:p-10 pointer-events-none">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="flex flex-col gap-2 max-w-lg rounded-2xl border border-emerald-400/20 bg-[#030A07]/72 px-5 py-4 backdrop-blur-sm">
            <span className="text-xs font-mono tracking-widest uppercase" style={{ color: accentColor }}>
              09 · E-Commerce · Cybernetic
            </span>
            <h2 className={`text-4xl sm:text-6xl font-black tracking-tighter leading-none text-white ${reducedMotion ? 'not-italic' : 'italic'}`}>
              {productName}
            </h2>
            <p className="text-emerald-100/90 text-sm sm:text-base leading-relaxed mt-1">
              Raymarched metaballs · volumetric grain · iridescent fresnel · cyberpunk HUD
            </p>
          </div>

          <button
            type="button"
            onClick={() => setHudOverlay((v) => !v)}
            aria-pressed={hudOverlay}
            className="pointer-events-auto self-start px-3.5 py-2 rounded-xl border border-emerald-400/35 bg-[#030A07]/80 text-xs font-mono uppercase tracking-wider text-emerald-300 hover:border-emerald-300 cursor-pointer"
          >
            {hudOverlay ? 'Reticle: Active' : 'Reticle: Hidden'}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pointer-events-auto bg-[#030A07]/85 border border-emerald-400/25 rounded-2xl px-5 py-3.5 max-w-lg backdrop-blur-md">
          <div className="flex items-center gap-3">
            <label htmlFor="comp149-balls" className="text-xs font-mono uppercase tracking-wider text-emerald-300">
              Neural link
            </label>
            <input
              id="comp149-balls"
              type="range"
              min="1"
              max="5"
              step="1"
              value={balls}
              onChange={(e) => setBalls(parseInt(e.target.value, 10))}
              className="w-32 cursor-pointer"
              style={{ accentColor }}
              aria-label="Metaball count"
            />
            <span className="text-xs font-mono font-bold text-emerald-300">{balls} nodes</span>
          </div>
          <p className="text-[10px] font-mono text-emerald-300/75 tracking-widest uppercase m-0">
            Three.js · SDF raymarch · WebGL2
          </p>
        </div>
      </div>
    </section>
  );
}

export function COMP149CyberneticInterface(props: COMP149Props): JSX.Element {
  return <COMP149Inner {...props} />;
}

export default COMP149Inner;
