import * as React from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-004 — Minimalist Luxury Hero
 *
 * World: Minimalist luxury — warm cream, champagne metal, vast negative
 * space, a Three.js iridescent-fresnel sphere (custom GLSL), and a
 * magnetic-spring pointer choreography. Quiet confidence, high craft.
 *
 * Palette: Warm Cream #FFFDF7 / Ink #141414 / Champagne #C5A059
 */

interface COMP004Props {
  className?: string;
  headline?: string;
  subhead?: string;
  ctaLabel?: string;
}

// <----INSERT YOUR FORM INPUTS----->
const FINISHES = [
  { name: 'Champagne', rim: '#C5A059', base: '#F8EFE0', note: '24k brushed champagne halo' },
  { name: 'Alabaster', rim: '#8C7A5B', base: '#FFFDF7', note: 'Matte porcelain silk reflection' },
  { name: 'Bronze', rim: '#9C6B3B', base: '#F3E5D0', note: 'Smoked architectural patina' },
];

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP004_MinimalistLuxuryHero({
  className = '',
  headline = 'Quiet luxury.',
  subhead = 'Crafted in silence. Worn in light.',
  ctaLabel = 'Discover the collection',
}: COMP004Props): React.JSX.Element {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollWrapRef = React.useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const containerRef = React.useRef<HTMLElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const [finishIdx, setFinishIdx] = React.useState(0);
  const [collectionOpen, setCollectionOpen] = React.useState(false);
  const isScrollRef = React.useRef(isScrollMode);
  const scrollProgressRef = React.useRef(0);
  const targetColorsRef = React.useRef({
    rim: new THREE.Color(FINISHES[0].rim),
    base: new THREE.Color(FINISHES[0].base),
  });

  isScrollRef.current = isScrollMode;
  scrollProgressRef.current = scrollProgress;

  React.useEffect(() => {
    if (!isScrollMode) return;
    const idx = Math.min(FINISHES.length - 1, Math.floor(scrollProgress * FINISHES.length));
    setFinishIdx(idx);
  }, [isScrollMode, scrollProgress]);

  const prefersReduced = React.useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  );

  React.useEffect(() => {
    targetColorsRef.current.rim.set(FINISHES[finishIdx].rim);
    targetColorsRef.current.base.set(FINISHES[finishIdx].base);
  }, [finishIdx]);

  // ---- Three.js iridescent-fresnel sphere (custom GLSL) ----
  React.useEffect(() => {
    const el = containerRef.current;
    const canvas = canvasRef.current;
    if (!el || !canvas) return;

    let disposed = false;
    let rafId = 0;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }

    const initW = el.clientWidth || 1280;
    const initH = el.clientHeight || 720;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, initW / initH, 0.1, 100);
    camera.position.z = 4.2;

    renderer.setSize(initW, initH, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.SphereGeometry(1.15, 96, 96);

    const vertexShader = `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec2 vUv;
      uniform float uTime;
      void main() {
        vUv = uv;
        vec3 p = position + normal * (sin(position.y * 2.5 + uTime * 0.9) * cos(position.x * 2.5 + uTime * 0.7) * 0.025);
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        vViewDir = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
      }
    `;

    const fragmentShader = `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec2 vUv;
      uniform vec3 uBaseColor;
      uniform vec3 uRimColor;
      uniform float uTime;
      void main() {
        vec3 n = normalize(vNormal);
        vec3 v = normalize(vViewDir);
        float ndotv = max(dot(n, v), 0.0);
        float fresnel = pow(1.0 - ndotv, 2.4);
        vec3 lightDir = normalize(vec3(0.6, 0.8, 0.7));
        float diff = max(dot(n, lightDir), 0.0);
        float spec = pow(max(dot(reflect(-lightDir, n), v), 0.0), 36.0);
        float shift = sin(uTime * 0.8 + n.x * 3.0 + n.y * 2.0) * 0.5 + 0.5;
        vec3 warmBase = mix(uBaseColor, uRimColor * 1.15, shift * 0.25 + (1.0 - diff) * 0.22);
        vec3 color = mix(warmBase, uRimColor, fresnel * 0.92) + vec3(1.0, 0.98, 0.92) * spec * 0.45;
        gl_FragColor = vec4(color, 0.97);
      }
    `;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uBaseColor: { value: new THREE.Color(FINISHES[0].base) },
        uRimColor: { value: new THREE.Color(FINISHES[0].rim) },
      },
      vertexShader,
      fragmentShader,
      transparent: true,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const sphere = new THREE.Mesh(geometry, material);
    const ringGeo = new THREE.TorusGeometry(1.52, 0.008, 16, 120);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xc5a059,
      transparent: true,
      opacity: 0.45,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI * 0.38;
    ring.rotation.y = -0.25;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const sculpture = new THREE.Group();
    sculpture.add(sphere);
    sculpture.add(ring);
    sculpture.position.set(initW >= 1024 ? 1.05 : 0.0, initW >= 1024 ? 0.0 : -0.55, 0);
    scene.add(sculpture);

    let mx = 0;
    let my = 0;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      mx = (e.clientX - r.left) / r.width - 0.5;
      my = -(e.clientY - r.top) / r.height + 0.5;
    };
    el.addEventListener('pointermove', onMove, { passive: true });

    const onResize = () => {
      if (disposed) return;
      const r = el.getBoundingClientRect();
      const w = r.width || 1;
      const h = r.height || 1;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    window.addEventListener('resize', onResize);

    const start = performance.now();
    const renderFrame = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = prefersReduced ? 0 : (performance.now() - start) / 1000;
      material.uniforms.uTime.value = t;
      material.uniforms.uBaseColor.value.lerp(targetColorsRef.current.base, 0.08);
      material.uniforms.uRimColor.value.lerp(targetColorsRef.current.rim, 0.08);
      ringMat.color.copy(material.uniforms.uRimColor.value);

      const desktop = (el.clientWidth || 1280) >= 1024;
      const anchorX = desktop ? 1.05 : 0.0;
      const anchorY = desktop ? 0.0 : -0.65;

      const sp = isScrollRef.current ? scrollProgressRef.current : 0;
      const sx = isScrollRef.current ? Math.sin(sp * Math.PI * 2) * 0.45 : mx;
      const sy = isScrollRef.current ? (sp - 0.5) * 0.65 : my;
      sphere.rotation.x += (sy * 0.3 - sphere.rotation.x) * 0.06;
      sphere.rotation.y += (sx * 0.55 + sp * Math.PI * 1.4 - sphere.rotation.y) * 0.06;
      ring.rotation.z = t * 0.18 + sx * 0.4 + sp * Math.PI;
      sculpture.position.x += (anchorX + sx * 0.38 - sculpture.position.x) * 0.05;
      sculpture.position.y += (anchorY + sy * 0.28 - sculpture.position.y) * 0.05;
      camera.position.z = 4.2 - sp * 0.9;

      renderer.render(scene, camera);
    };

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      renderFrame();
      if (!prefersReduced) {
        rafId = requestAnimationFrame(animate);
      }
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      el.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', onResize);
      scene.remove(sculpture);
      geometry.dispose();
      material.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      renderer.dispose();
    };
  }, [prefersReduced]);

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative w-full min-h-[250vh] overflow-x-clip bg-[#FFFDF7]' : 'relative w-full'}
    >
    <section
      ref={containerRef}
      className={[
        isScrollMode
          ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full flex items-center overflow-hidden bg-[#FFFDF7] text-[#141414]'
          : 'relative isolate overflow-hidden bg-[#FFFDF7] text-[#141414] min-h-screen w-full flex items-center',
        className,
      ].join(' ')}
      aria-label="Hero section — Minimalist luxury"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 block w-full h-full"
        aria-hidden="true"
      />

      <div className="relative z-10 w-full mx-auto max-w-[1160px] px-6 lg:px-16 py-20 flex flex-col items-center lg:items-start text-center lg:text-left pointer-events-none">
        <span className="pointer-events-auto inline-block mb-8 tracking-[0.35em] uppercase text-xs font-medium text-[#141414]/75 border-b border-[#C5A059] pb-2">
          {isScrollMode
            ? `SCROLL · ${String(Math.round(scrollProgress * 100)).padStart(2, '0')}% · ${FINISHES[finishIdx].name.toUpperCase()}`
            : 'Maison · 2026'}
        </span>

        <h1
          className="pointer-events-auto text-[#141414] font-serif font-bold leading-none max-w-[12ch]"
          style={{
            fontSize: 'clamp(2.8rem, 8.5vw, 7.5rem)',
            lineHeight: 0.92,
            letterSpacing: '-0.04em',
            fontFamily:
              'ui-serif, "Playfair Display", "Iowan Old Style", "Apple Garamond", serif',
          }}
          aria-label={headline}
        >
          {headline}
        </h1>

        <p
          className="pointer-events-auto mt-7 max-w-[38ch] text-[#141414]/75 leading-relaxed"
          style={{ fontSize: 'clamp(1rem, 1.4vw, 1.25rem)' }}
        >
          {subhead}
        </p>

        {/* Finish material selector */}
        <div className="pointer-events-auto mt-8 flex flex-wrap items-center justify-center lg:justify-start gap-3">
          {FINISHES.map((finish, idx) => (
            <button
              key={finish.name}
              type="button"
              onClick={() => setFinishIdx(idx)}
              aria-pressed={finishIdx === idx}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium uppercase tracking-[0.2em] border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A059] ${
                finishIdx === idx
                  ? 'border-[#141414] bg-[#141414] text-[#FFFDF7]'
                  : 'border-[#141414]/25 bg-[#FFFDF7]/80 text-[#141414]/80 hover:border-[#C5A059]'
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full border border-[#141414]/30"
                style={{ backgroundColor: finish.rim }}
                aria-hidden="true"
              />
              {finish.name}
            </button>
          ))}
        </div>

        <div className="pointer-events-auto mt-10 flex flex-col sm:flex-row gap-5 items-center lg:items-start">
          <button
            type="button"
            onClick={() => setCollectionOpen((v) => !v)}
            aria-expanded={collectionOpen}
            className="group relative inline-flex items-center justify-center gap-3 overflow-hidden border border-[#141414]/50 bg-[#FFFDF7]/85 text-[#141414] font-serif font-medium px-10 py-4 text-base transition-colors duration-300 hover:text-[#FFFDF7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A059]"
            aria-label={ctaLabel}
          >
            <span className="relative z-10">{ctaLabel}</span>
            <span
              className={`absolute inset-0 w-full h-full bg-[#141414] origin-left transition-transform duration-500 ${
                prefersReduced ? '' : 'scale-x-0 group-hover:scale-x-100'
              }`}
              aria-hidden="true"
            />
          </button>
          {collectionOpen && (
            <div className="border-l-2 border-[#C5A059] bg-[#FFFDF7]/90 backdrop-blur-sm px-4 py-2 text-left text-xs tracking-wide text-[#141414]/80">
              <span className="block uppercase tracking-[0.2em] text-[#8C7A5B] font-semibold">
                {FINISHES[finishIdx].name} Edition
              </span>
              <span>{FINISHES[finishIdx].note}</span>
            </div>
          )}
        </div>
      </div>
    </section>
    </div>
  );
}

export default COMP004_MinimalistLuxuryHero;
