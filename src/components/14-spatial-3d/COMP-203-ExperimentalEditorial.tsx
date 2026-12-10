import * as React from 'react';
import * as THREE from 'three';

/* ============================================================================
   COMP-203 ExperimentalEditorial — Editorial Bone / Burgundy (#F6F1E7 / #8B2635)
   Museum-grade experimental editorial: inline SVG feTurbulence +
   feDisplacementMap distortion mask overlaid on a Three.js fluid displacement
   surface, clip-path polygon masked typography, variable-width optical type
   (clamp), and a rigid editorial grid. Full-viewport WebGL + composited SVG
   distortion — instant mount at frame 0, zero dead space.
   ============================================================================ */

interface COMP203Props {
  className?: string;
  reducedMotion?: boolean;
}

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const FLUID_VS = `
  varying highp vec2 vUv;
  varying highp vec3 vPosition;
  varying highp vec3 vNormal;
  uniform float uTime;
  uniform float uDisp;
  void main() {
    vUv = uv;
    vPosition = position;
    vNormal = normal;
    vec3 p = position;
    p += normal * sin(position.y * 2.2 + uTime * 1.1) * uDisp * 0.07;
    p += normal * cos(position.x * 2.8 + uTime * 0.8) * uDisp * 0.05;
    p += normal * sin(position.y * 4.5 + position.x * 1.8 + uTime * 1.4) * uDisp * 0.04;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const FLUID_FS = `
  varying highp vec2 vUv;
  varying highp vec3 vPosition;
  varying highp vec3 vNormal;
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uGrain;
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i + vec2(0,0)), hash(i + vec2(1,0)), f.x),
               mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
  }
  void main() {
    vec2 uv = vUv;
    float n = noise(uv * 4.0 + uTime * 0.2);
    n += noise(uv * 8.0 + uTime * 0.45) * 0.5;
    n += noise(uv * 16.0 + uTime * 0.9) * 0.25;
    n /= 1.75;

    float base = sin(vPosition.y * 3.0 + uTime * 0.9) * 0.5 + 0.5;
    base += n * 0.45;
    base = clamp(base, 0.0, 1.0);

    vec3 color = mix(uColorA, uColorB, base);

    float grain = (hash(uv * 130.0 + uTime * 5.0) - 0.5) * uGrain * 0.09;
    color += grain;

    float fresnel = pow(1.0 - dot(normalize(vNormal), vec3(0.0, 0.0, 1.0)), 3.5);
    color += vec3(0.55, 0.3, 0.25) * fresnel * 0.18;

    gl_FragColor = vec4(color, 0.93);
  }
`;

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function COMP203_ExperimentalEditorial({
  className = '',
  reducedMotion = false,
}: COMP203Props) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const rafRef = React.useRef<number>(0);

  React.useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    let disposed = false;
    const isReduced =
      reducedMotion ||
      (typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    const w0 = el.clientWidth || 800;
    const h0 = el.clientHeight || 640;

    /* ---------- Scene ---------- */
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf6f1e7);
    scene.fog = new THREE.FogExp2(0xf6f1e7, 0.04);

    const camera = new THREE.PerspectiveCamera(50, w0 / h0, 0.1, 120);
    camera.position.set(0, 1.1, 8.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(w0, h0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0xf6f1e7, 1);
    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.inset = '0';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.zIndex = '0';
    renderer.domElement.style.pointerEvents = 'none';
    el.appendChild(renderer.domElement);

    /* ---------- Lights ---------- */
    const ambient = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambient);
    const key = new THREE.DirectionalLight(0xffffff, 1.2);
    key.position.set(6, 10, 7);
    scene.add(key);
    const burgundy = new THREE.DirectionalLight(0x8b2635, 0.85);
    burgundy.position.set(-6, -4, 5);
    scene.add(burgundy);
    const fill = new THREE.DirectionalLight(0xffffff, 0.35);
    fill.position.set(0, -7, 4);
    scene.add(fill);

    /* ---------- Fluid displacement surface (GLSL) ---------- */
    // <----3D-DESIGN OF YOUR CHOICE----->
    const fluidGeo = new THREE.PlaneGeometry(13, 13, 140, 140);
    fluidGeo.rotateX(-Math.PI / 2);
    const fluidMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: new THREE.Color(0xf6f1e7) },
        uColorB: { value: new THREE.Color(0x8b2635) },
        uGrain: { value: 0.9 },
        uDisp: { value: 1.0 },
      },
      vertexShader: FLUID_VS,
      fragmentShader: FLUID_FS,
      transparent: true,
      side: THREE.DoubleSide,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const fluid = new THREE.Mesh(fluidGeo, fluidMat);
    fluid.position.y = -0.9;
    scene.add(fluid);

    /* ---------- Interaction ---------- */
    const mouse = new THREE.Vector2();
    const onPointerMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };
    el.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      const w = el.clientWidth || 800;
      const h = el.clientHeight || 640;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();

    const stepFrame = () => {
      const t = clock.getElapsedTime();

      fluidMat.uniforms.uTime.value = isReduced ? 0 : t;
      fluidMat.uniforms.uDisp.value = isReduced ? 0.35 : 1.0;

      fluid.rotation.y = mouse.x * 0.33;
      fluid.rotation.x = mouse.y * 0.31;

      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    };

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      stepFrame();
      rafRef.current = requestAnimationFrame(animate);
    };

    if (isReduced) {
      stepFrame();
    } else {
      rafRef.current = requestAnimationFrame(animate);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      el.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      if (renderer.domElement.parentNode === el) {
        el.removeChild(renderer.domElement);
      }
      renderer.dispose();
      scene.traverse((o) => {
        if ((o as THREE.Mesh).geometry) (o as THREE.Mesh).geometry.dispose();
        const mat = (o as THREE.Mesh).material;
        if (mat) (Array.isArray(mat) ? mat : [mat]).forEach((m) => m.dispose());
      });
    };
  }, [reducedMotion]);

  return (
    <section
      className={`relative w-full min-h-[640px] flex flex-col justify-between overflow-hidden bg-[#f6f1e7] text-[#1a1410] p-6 md:p-10 ${className}`}
      ref={containerRef}
      data-preview-ready="true"
      aria-label="Experimental editorial layout"
    >
      {/* SVG feTurbulence + feDisplacementMap geometric wireframe overlay */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none z-10"
        viewBox="0 0 1000 640"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <filter id="editorialTurbulence" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence
              type="turbulence"
              baseFrequency="0.015 0.015"
              numOctaves="3"
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="14"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
        <g filter="url(#editorialTurbulence)" fill="none" stroke="#8b2635" strokeOpacity="0.22">
          <circle cx="720" cy="240" r="180" strokeWidth="1.5" />
          <circle cx="720" cy="240" r="125" strokeWidth="1" strokeDasharray="6 6" />
          <line x1="80" y1="540" x2="920" y2="540" strokeWidth="1" />
          <line x1="600" y1="60" x2="600" y2="580" strokeWidth="1" />
        </g>
      </svg>

      {/* Top editorial bar */}
      <header className="relative z-20 flex justify-between items-center pointer-events-none border-b border-[#1a1410]/15 pb-4">
        <span className="text-[11px] font-mono text-[#1a1410]/65 tracking-widest uppercase">
          COMP-203 &bull; Folio 04
        </span>
        <span className="text-[11px] font-semibold text-[#8b2635] tracking-[0.28em] uppercase">
          Experimental Editorial
        </span>
      </header>

      {/* Main asymmetric grid */}
      <div className="relative z-20 my-auto py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end pointer-events-none">
        <div className="lg:col-span-7">
          <h2
            className="font-black uppercase tracking-[0.04em] leading-none drop-shadow-[3px_3px_0px_rgba(139,38,53,0.3)]"
            style={{
              fontSize: 'clamp(2.5rem, 8vw, 6rem)',
              lineHeight: 0.88,
            }}
          >
            TYPE<br />
            <span className="text-[#8b2635]">SPECIMEN</span>
          </h2>
          <p className="mt-5 max-w-[42ch] text-[clamp(0.9rem,1.5vw,1.08rem)] text-[#1a1410]/90 leading-relaxed font-serif italic bg-[#f6f1e7]/80 backdrop-blur-[2px] p-4 border-l-2 border-[#8b2635]">
            A rigorous editorial grid in spatial 3D: variable-width optical type,
            clip-path polygon masks, SVG feTurbulence displacement, and a fluid
            GLSL surface beneath.
          </p>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <div
            className="bg-[#f6f1e7]/90 backdrop-blur-sm border border-[#8b2635]/25 p-6 shadow-[0_14px_36px_-12px_rgba(26,20,16,0.12)]"
            style={{ clipPath: 'polygon(0 0, 100% 0, 94% 100%, 0 100%)' }}
          >
            <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#8b2635] font-bold">
              01 / Turbid Field
            </span>
            <p className="mt-2 text-xs leading-relaxed text-[#1a1410]/80">
              Orthogonal SVG vector geometry deformed by live procedural turbulence filters over WebGL waves.
            </p>
          </div>
          <div
            className="bg-[#8b2635] text-[#f6f1e7] p-6 shadow-[0_14px_36px_-12px_rgba(139,38,53,0.35)]"
            style={{ clipPath: 'polygon(6% 0, 100% 0, 100% 100%, 0 100%)' }}
          >
            <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#f6f1e7]/80 font-bold">
              02 / Fluid GLSL
            </span>
            <p className="mt-2 text-xs leading-relaxed text-[#f6f1e7]/95">
              Cursor-tilted displacement plane grading from Editorial Bone to deep Burgundy.
            </p>
          </div>
        </div>
      </div>

      {/* Footer rule */}
      <footer className="relative z-20 flex justify-between items-center pointer-events-none border-t border-[#1a1410]/15 pt-4 text-[11px] font-mono uppercase tracking-widest text-[#1a1410]/55">
        <span>SVG feTurbulence</span>
        <span>Optical Clamp &bull; GLSL Surface</span>
      </footer>

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        Experimental editorial: SVG feTurbulence displacement mask, clip-path typography, fluid GLSL surface
      </div>
    </section>
  );
}

export default COMP203_ExperimentalEditorial;
