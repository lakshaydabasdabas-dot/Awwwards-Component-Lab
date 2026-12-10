import * as React from 'react';
import * as THREE from 'three';

/**
 * COMP-157 — Monochromatic Indigo System
 *
 * Obsidian Indigo (#06070a) / Mercury (#6366f1) monochromatic visual system.
 * Full-screen Three.js displacement shader with finite-difference surface normals,
 * Fresnel luminance ridges, optional contour lines, and volumetric grain.
 * Mounts fully interactive at frame 0 — no loading states, no timeouts.
 *
 * Palette (bespoke, zero showcase dark-lime cloning):
 *   bg:     #06070a  (Obsidian Indigo)
 *   ink:    #e2e8f0  (slate off-white)
 *   accent: #6366f1  (Mercury indigo)
 *   glow:   #818cf8  (soft indigo halo)
 *
 * @owner sub_6_w3
 * @category 10-editorial
 */

interface COMP157Props {
  /** Optional CSS className merged onto the root wrapper. */
  className?: string;
  /** Displacement amplitude multiplier (0 = flat, 1 = strong). */
  displacement?: number;
  /** Grain density (0 = off, 1 = heavy). */
  grain?: number;
  /** Autoplay speed of the displacement animation. */
  speed?: number;
}

type ShaderMode = 'harmonic' | 'contour' | 'wire';

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const DISPLACEMENT_VS = `
  varying vec2 vUv;
  varying vec3 vViewNormal;
  varying float vDisp;
  uniform float uTime;
  uniform float uAmp;
  uniform float uFreq;
  uniform vec2 uMouse;

  float evalH(vec2 p, vec2 uvCoord) {
    float d = distance(uvCoord, uMouse);
    float ripple = sin(d * 18.0 - uTime * 3.2) * exp(-d * 3.5) * 0.45;
    float wave = sin(p.x * uFreq + uTime * 0.9) * cos(p.y * uFreq + uTime * 0.65) * 0.65;
    wave += sin(p.y * uFreq * 1.6 - uTime * 0.55 + p.x * 0.8) * 0.35;
    return (wave + ripple) * uAmp;
  }

  void main() {
    vUv = uv;
    float h = evalH(position.xy, uv);
    float eps = 0.03;
    float hx = evalH(position.xy + vec2(eps, 0.0), uv + vec2(0.005, 0.0));
    float hy = evalH(position.xy + vec2(0.0, eps), uv + vec2(0.0, 0.005));
    vec3 objNormal = normalize(vec3((h - hx) * 4.5, (h - hy) * 4.5, 1.0));
    vViewNormal = normalize(normalMatrix * objNormal);

    vec3 pos = position;
    pos.z += h * 0.85;
    vDisp = h;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const DISPLACEMENT_FS = `
  varying vec2 vUv;
  varying vec3 vViewNormal;
  varying float vDisp;
  uniform float uTime;
  uniform vec3 uColorDeep;
  uniform vec3 uColorAccent;
  uniform vec3 uColorGlow;
  uniform float uGrain;
  uniform float uContour;

  float random(vec2 st) {
    return fract(sin(dot(st, vec2(12.9898, 78.233))) * 43758.5453);
  }

  void main() {
    vec3 N = normalize(vViewNormal);
    vec3 L = normalize(vec3(0.35, 0.7, 0.95));
    float diff = max(dot(N, L), 0.0);
    float fresnel = pow(1.0 - clamp(abs(dot(N, vec3(0.0, 0.0, 1.0))), 0.0, 1.0), 2.3);

    float heightBand = clamp(vDisp * 0.5 + 0.5, 0.0, 1.0);
    vec3 col = mix(uColorDeep, uColorAccent, heightBand * 0.65 + diff * 0.35);
    col += uColorGlow * fresnel * 0.85;

    float contourVal = abs(fract(vDisp * 5.0) - 0.5) / max(0.001, fwidth(vDisp * 5.0));
    float line = 1.0 - min(contourVal, 1.0);
    col = mix(col, uColorGlow * 1.25, line * 0.55 * uContour);

    float grain = (random(vUv * 18.0 + vec2(uTime * 0.07)) - 0.5) * uGrain * 0.08;
    col += grain;

    float edge = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x)
               * smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
    col = mix(vec3(0.024, 0.027, 0.039), col, edge);

    gl_FragColor = vec4(col, 1.0);
  }
`;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP157_MonochromaticIndigoSystem({
  className = '',
  displacement = 0.9,
  grain = 0.7,
  speed = 1.0,
}: COMP157Props = {}): React.ReactElement {
  const hostRef = React.useRef<HTMLDivElement>(null);
  const [amp, setAmp] = React.useState<number>(displacement);
  const [shaderMode, setShaderMode] = React.useState<ShaderMode>('contour');

  const ampRef = React.useRef(amp);
  const grainRef = React.useRef(grain);
  const speedRef = React.useRef(speed);
  const modeRef = React.useRef<ShaderMode>(shaderMode);

  React.useEffect(() => {
    setAmp(displacement);
  }, [displacement]);
  React.useEffect(() => {
    ampRef.current = amp;
  }, [amp]);
  React.useEffect(() => {
    grainRef.current = grain;
  }, [grain]);
  React.useEffect(() => {
    speedRef.current = speed;
  }, [speed]);
  React.useEffect(() => {
    modeRef.current = shaderMode;
  }, [shaderMode]);

  const [reducedMotion, setReducedMotion] = React.useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const reducedRef = React.useRef(reducedMotion);
  React.useEffect(() => {
    reducedRef.current = reducedMotion;
  }, [reducedMotion]);

  React.useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  React.useEffect(() => {
    const container = hostRef.current;
    if (!container) return undefined;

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
    scene.background = new THREE.Color(0x06070a);

    const camera = new THREE.PerspectiveCamera(44, initW / initH, 0.1, 100);
    camera.position.set(0, 0, 4.4);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setSize(initW, initH);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x06070a, 1);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.PlaneGeometry(5.6, 3.8, 96, 68);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uAmp: { value: ampRef.current },
        uFreq: { value: 2.3 },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uColorDeep: { value: new THREE.Color(0x0b0e24) },
        uColorAccent: { value: new THREE.Color(0x4f46e5) },
        uColorGlow: { value: new THREE.Color(0x818cf8) },
        uGrain: { value: grainRef.current },
        uContour: { value: modeRef.current === 'contour' ? 1.0 : 0.0 },
      },
      vertexShader: DISPLACEMENT_VS,
      fragmentShader: DISPLACEMENT_FS,
      wireframe: modeRef.current === 'wire',
      side: THREE.DoubleSide,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const target = new THREE.Vector2(0.5, 0.5);
    const current = new THREE.Vector2(0.5, 0.5);

    const section = container.parentElement ?? container;
    const onPointerMove = (e: PointerEvent | TouchEvent) => {
      const cx = 'touches' in e && e.touches.length > 0 ? e.touches[0].clientX : (e as PointerEvent).clientX;
      const cy = 'touches' in e && e.touches.length > 0 ? e.touches[0].clientY : (e as PointerEvent).clientY;
      const rect = section.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      target.set(
        Math.max(0, Math.min(1, (cx - rect.left) / rect.width)),
        Math.max(0, Math.min(1, 1 - (cy - rect.top) / rect.height))
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const step = 0.04;
      if (e.key === 'ArrowLeft') target.x = Math.max(0, target.x - step);
      if (e.key === 'ArrowRight') target.x = Math.min(1, target.x + step);
      if (e.key === 'ArrowUp') target.y = Math.min(1, target.y + step);
      if (e.key === 'ArrowDown') target.y = Math.max(0, target.y - step);
    };

    section.addEventListener('pointermove', onPointerMove as EventListener, { passive: true });
    section.addEventListener('touchmove', onPointerMove as EventListener, { passive: true });
    section.addEventListener('keydown', onKeyDown as EventListener);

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

    let last = performance.now();
    const animate = (now: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      current.lerp(target, 0.09);
      const isWire = modeRef.current === 'wire';
      if (material.wireframe !== isWire) {
        material.wireframe = isWire;
      }

      if (!reducedRef.current) {
        material.uniforms.uTime.value += dt * speedRef.current;
        mesh.rotation.x = (current.y - 0.5) * 0.34 + Math.sin(now * 0.0004) * 0.06;
        mesh.rotation.y = (current.x - 0.5) * 0.34 + Math.cos(now * 0.0003) * 0.05;
      }
      material.uniforms.uMouse.value.copy(current);
      material.uniforms.uAmp.value = ampRef.current;
      material.uniforms.uGrain.value = grainRef.current;
      material.uniforms.uContour.value = modeRef.current === 'contour' ? 1.0 : 0.0;

      renderer.render(scene, camera);
      if (!reducedRef.current) {
        rafId = requestAnimationFrame(animate);
      }
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      section.removeEventListener('pointermove', onPointerMove as EventListener);
      section.removeEventListener('touchmove', onPointerMove as EventListener);
      section.removeEventListener('keydown', onKeyDown as EventListener);
      window.removeEventListener('resize', onResize);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <section
      className={[
        'relative w-full min-h-[680px] md:h-[80vh] overflow-hidden rounded-3xl bg-[#06070a] text-[#e2e8f0] border border-[#6366f1]/25 shadow-2xl flex flex-col',
        className,
      ]
        .join(' ')
        .trim()}
      data-preview-ready="true"
      role="region"
      aria-label="Monochromatic indigo displacement system"
      aria-roledescription="interactive WebGL visual system"
      tabIndex={0}
    >
      <div ref={hostRef} className="absolute inset-0 z-0" aria-hidden="true" />

      <div className="relative z-10 flex-1 w-full mx-auto max-w-[1280px] p-6 sm:p-10 md:p-14 flex flex-col justify-between pointer-events-none">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-indigo-400/20 pb-4">
          <span className="text-xs font-mono font-bold tracking-[0.26em] uppercase text-[#a5b4fc]">
            10 · EDITORIAL · MONOCHROMATIC
          </span>
          <span className="text-xs font-mono uppercase tracking-widest text-slate-300/80">
            OBSIDIAN INDIGO · MERCURY
          </span>
        </div>

        <div className="my-auto text-center">
          <h1
            className="m-0 font-black uppercase tracking-tighter text-[#e2e8f0] leading-none drop-shadow-[0_4px_28px_rgba(6,7,10,0.9)]"
            style={{
              fontSize: 'clamp(2.35rem, 6.8vw, 5.25rem)',
              letterSpacing: '-0.04em',
            }}
          >
            MONOCHROMATIC
          </h1>
          <p className="mt-4 text-xs sm:text-sm font-medium tracking-[0.22em] uppercase text-[#a5b4fc] drop-shadow-[0_2px_12px_rgba(6,7,10,0.9)]">
            OBSIDIAN INDIGO · MERCURY · VOLUMETRIC GRAIN
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="pointer-events-auto flex flex-wrap items-center gap-4 bg-[#06070a]/82 border border-indigo-400/25 rounded-2xl px-4 py-3 backdrop-blur-md">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Shader surface mode">
              {(
                [
                  { id: 'contour', label: 'Contour' },
                  { id: 'harmonic', label: 'Harmonic' },
                  { id: 'wire', label: 'Lattice' },
                ] as const
              ).map((m) => {
                const active = shaderMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setShaderMode(m.id)}
                    aria-pressed={active}
                    className={`px-3 py-1.5 rounded-lg border text-[11px] font-mono font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                      active
                        ? 'border-[#818cf8] bg-[#6366f1] text-[#06070a]'
                        : 'border-indigo-300/25 bg-indigo-500/10 text-indigo-200 hover:border-[#818cf8]'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2.5">
              <label htmlFor="comp157-amp" className="text-[11px] font-mono uppercase tracking-wider text-indigo-200">
                Depth
              </label>
              <input
                id="comp157-amp"
                type="range"
                min="0"
                max="1.5"
                step="0.05"
                value={amp}
                onChange={(e) => setAmp(parseFloat(e.target.value))}
                className="w-24 cursor-pointer"
                style={{ accentColor: '#818cf8' }}
              />
            </div>
          </div>

          <p className="text-xs font-mono tracking-widest text-[#a5b4fc] uppercase bg-[#06070a]/80 px-3.5 py-2 rounded-full border border-indigo-400/30 m-0">
            MOVE • RIPPLE • ARROW KEYS
          </p>
        </div>
      </div>
    </section>
  );
}

export default COMP157_MonochromaticIndigoSystem;
