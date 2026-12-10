import * as React from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/* ============================================================================
   COMP-201 SwissTypography — Swiss Ivory / Vermilion (#F5F3EE / #FF3B00)
   Museum-grade spatial typography laboratory: Swiss International style in
   3D space. A kinetic lattice of variable-width optical type (clamp-scaled),
   GLSL displacement wave surface, volumetric grain, modular grid, and vermilion
   accent signals. Full-viewport WebGL fills the screen; type is composited
   over it in a rigorous modular grid. No dead space, instant mount at frame 0.
   ============================================================================ */

interface COMP201Props {
  className?: string;
  reducedMotion?: boolean;
}

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const TYPE_WAVES_VS = `
  varying highp vec2 vUv;
  varying highp vec3 vPosition;
  varying highp vec3 vNormal;
  uniform float uTime;
  uniform float uWave;
  void main() {
    vUv = uv;
    vPosition = position;
    vNormal = normal;
    vec3 p = position;
    p += normal * sin(position.x * 2.0 + uTime * 1.2) * uWave * 0.06;
    p += normal * cos(position.z * 2.4 + uTime * 0.9) * uWave * 0.05;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const TYPE_WAVES_FS = `
  varying highp vec2 vUv;
  varying highp vec3 vPosition;
  varying highp vec3 vNormal;
  uniform float uTime;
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
    float n = noise(uv * 5.0 + uTime * 0.3);
    n += noise(uv * 10.0 + uTime * 0.6) * 0.5;
    n += noise(uv * 20.0 + uTime * 1.1) * 0.25;
    n /= 1.75;

    float base = sin(vPosition.x * 3.0 + uTime * 1.0) * 0.5 + 0.5;
    base += n * 0.4;
    vec3 color = mix(vec3(0.96, 0.95, 0.94), vec3(0.7, 0.7, 0.72), clamp(base, 0.0, 1.0));

    // volumetric grain
    float grain = (hash(uv * 140.0 + uTime * 6.0) - 0.5) * uGrain * 0.08;
    color += grain;

    gl_FragColor = vec4(color, 0.92);
  }
`;

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function COMP201_SwissTypography({
  className = '',
  reducedMotion = false,
}: COMP201Props) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const scrollWrapRef = React.useRef<HTMLDivElement>(null);
  const rafRef = React.useRef<number>(0);

  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);
  const isScrollModeRef = React.useRef(isScrollMode);
  const scrollProgressRef = React.useRef(0);

  React.useEffect(() => {
    isScrollModeRef.current = isScrollMode;
    scrollProgressRef.current = scrollProgress;
  }, [isScrollMode, scrollProgress]);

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
    scene.background = new THREE.Color(0xf5f3ee);
    scene.fog = new THREE.FogExp2(0xf5f3ee, 0.045);

    const camera = new THREE.PerspectiveCamera(50, w0 / h0, 0.1, 120);
    camera.position.set(0, 0.3, 10.5);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(w0, h0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0xf5f3ee, 1);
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
    const key = new THREE.DirectionalLight(0xffffff, 1.3);
    key.position.set(6, 10, 7);
    scene.add(key);
    const verm = new THREE.DirectionalLight(0xff3b00, 0.8);
    verm.position.set(-6, -4, 5);
    scene.add(verm);
    const fill = new THREE.DirectionalLight(0xffffff, 0.3);
    fill.position.set(0, -7, 4);
    scene.add(fill);

    /* ---------- Typographic base plane (GLSL displacement wave + grain) ---------- */
    // <----3D-DESIGN OF YOUR CHOICE----->
    const baseGeo = new THREE.PlaneGeometry(13, 13, 140, 140);
    baseGeo.rotateX(-Math.PI / 2);
    const baseMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uWave: { value: 1.0 },
        uGrain: { value: 1.0 },
      },
      vertexShader: TYPE_WAVES_VS,
      fragmentShader: TYPE_WAVES_FS,
      transparent: true,
      side: THREE.DoubleSide,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = -1.3;
    scene.add(base);

    /* ---------- Kinetic text lattice (canvas-textured sprites in 3D) ---------- */
    const words = [
      'INTL.',
      'STYLE',
      'GRID',
      'MODULAR',
      'OPTICAL',
      'CLAMP',
      'RASTER',
      'VECTOR',
      'ALIGN',
      'BASELINE',
    ];
    const sprites: THREE.Sprite[] = [];
    const spriteBases: THREE.Vector3[] = [];
    const spriteTextures: THREE.CanvasTexture[] = [];

    for (let i = 0; i < words.length; i++) {
      const cvs = document.createElement('canvas');
      cvs.width = 512;
      cvs.height = 128;
      // <----INSERT YOUR SHADER / VISUAL EFFECT----->
      const c = cvs.getContext('2d')!;
      c.fillStyle = i % 3 === 0 ? '#ff3b00' : '#111111';
      c.font = 'bold 64px Helvetica, Arial, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(words[i], 256, 64);
      const tex = new THREE.CanvasTexture(cvs);
      tex.colorSpace = THREE.SRGBColorSpace;
      spriteTextures.push(tex);

      const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.92 });
      const sprite = new THREE.Sprite(mat);
      const angle = (i / words.length) * Math.PI * 2;
      const radius = 3.2 + (i % 3) * 0.85;
      const basePos = new THREE.Vector3(
        Math.cos(angle) * radius,
        -0.1 + (i % 2 === 0 ? 0.55 : -0.55) + Math.sin(angle) * 0.35,
        Math.sin(angle) * radius * 0.65,
      );
      sprite.position.copy(basePos);
      sprite.scale.set(2.3, 0.58, 1);
      sprite.userData = { base: basePos.clone(), angle, i, speed: 0.45 + (i % 3) * 0.18 };
      scene.add(sprite);
      sprites.push(sprite);
      spriteBases.push(basePos);
    }

    /* ---------- Interaction ---------- */
    const mouse = new THREE.Vector2(99, 99);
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

      if (isScrollModeRef.current) {
        const sp = scrollProgressRef.current;
        camera.position.x = Math.sin(sp * Math.PI * 2) * 2.1;
        camera.position.y = 0.3 + Math.cos(sp * Math.PI) * 0.9;
        camera.position.z = 10.5 - sp * 3.1;
        mouse.x = Math.cos(sp * Math.PI * 2) * 0.72;
        mouse.y = Math.sin(sp * Math.PI * 2) * 0.52;
      } else {
        camera.position.set(0, 0.3, 10.5);
      }

      baseMat.uniforms.uTime.value = t;
      baseMat.uniforms.uWave.value = isReduced ? 0.25 : 1.0;

      /* kinetic lattice: orbital drift + proportional aspect scale + cursor lift */
      sprites.forEach((s, i) => {
        const b = spriteBases[i];
        const a = s.userData.angle + (isReduced ? 0 : t * s.userData.speed * (i % 2 === 0 ? 1 : -1));
        s.position.x = b.x + Math.cos(a) * 0.3;
        s.position.z = b.z + Math.sin(a) * 0.3;
        s.position.y = b.y + (isReduced ? 0 : Math.cos(t * 1.1 + i * 0.7) * 0.12);

        let mul = isReduced ? 1 : 1 + Math.sin(t * 2.5 + i) * 0.06;
        const dx = Math.abs(mouse.x - s.position.x / 6);
        const dy = Math.abs(mouse.y - s.position.y / 4);
        if (dx < 0.35 && dy < 0.35) {
          mul = 1.45;
          s.material.opacity = 1;
        } else {
          s.material.opacity = 0.88;
        }
        s.scale.set(2.3 * mul, 0.58 * mul, 1);
      });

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
        if ((o as THREE.Mesh | THREE.Sprite).geometry) (o as THREE.Mesh | THREE.Sprite).geometry.dispose();
        const mat = (o as THREE.Mesh | THREE.Sprite).material;
        if (mat) (Array.isArray(mat) ? mat : [mat]).forEach((m) => m.dispose());
      });
      spriteTextures.forEach((tex) => tex.dispose());
    };
  }, [reducedMotion]);

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative min-h-[250vh] w-full overflow-x-clip bg-[#f5f3ee]' : 'relative w-full'}
    >
      <section
        className={`${
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px]'
            : 'relative min-h-[640px]'
        } w-full flex flex-col justify-between overflow-hidden bg-[#f5f3ee] text-[#111111] p-6 md:p-8 ${className}`}
        ref={containerRef}
        data-preview-ready="true"
        aria-label="Swiss International typography spatial lattice"
      >
      <div className="relative z-20 pointer-events-none flex flex-col items-start text-left max-w-full">
        <div className="w-full flex justify-between items-center mb-5">
          <span className="text-xs font-mono text-[#111111]/65 tracking-widest uppercase">
            COMP-201 &bull; Swiss Grid
          </span>
          <span className="text-xs font-mono text-[#ff3b00] tracking-widest uppercase">
            Swiss typography
          </span>
        </div>

        <h2
          className="font-black uppercase tracking-[0.14em] leading-none drop-shadow-[0_2px_0_rgba(255,59,0,0.28)] max-w-full"
          style={{
            fontSize: 'clamp(1.75rem, 5.2vw, 3.85rem)',
            lineHeight: 0.96,
          }}
        >
          SWISS<br />
          <span className="text-[#ff3b00]">INTERNATIONAL</span>
        </h2>
        <p className="mt-4 text-xs font-semibold text-[#c83200] tracking-widest uppercase">
          Variable-width optical type &bull; clamp-scaled &bull; kinetic 3D lattice
        </p>
      </div>

      <div className="relative z-20 pointer-events-none flex justify-between items-end text-[11px] font-mono uppercase tracking-widest text-[#111111]/55">
        <span>Modular 3D Sprite Lattice</span>
        <span>GLSL Wave Plane</span>
      </div>

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        Swiss International typography in 3D space: kinetic text lattice, GLSL displacement wave, volumetric grain
      </div>
      </section>
    </div>
  );
}

export default COMP201_SwissTypography;
