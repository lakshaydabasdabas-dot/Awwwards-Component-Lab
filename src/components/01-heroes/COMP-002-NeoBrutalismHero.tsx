import * as React from 'react';
import * as THREE from 'three';

/**
 * COMP-002 — Neo-Brutalism Hero
 *
 * World: Neo-brutalism — hard edges, saturated flat color, thick black
 * outlines, hard drop shadows, and a quantized Three.js particle field
 * driven by a custom GLSL shader. Tactile, clickable, offset button.
 *
 * Palette: Mineral Stone #EAE8E3 / Ink #141413 / Copper #C85A32
 */

interface COMP002Props {
  className?: string;
  headline?: string;
  subhead?: string;
  ctaLabel?: string;
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP002_NeoBrutalismHero({
  className = '',
  headline = 'RAW.',
  subhead = 'No filters. No fallback. Brutal by design.',
  ctaLabel = 'SMASH ENTER',
}: COMP002Props): React.JSX.Element {
  const containerRef = React.useRef<HTMLElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const shockRef = React.useRef(0);

  const prefersReduced = React.useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  );

  // Tactile pressed state + interactive manifesto drawer
  const [pressed, setPressed] = React.useState(false);
  const [smashCount, setSmashCount] = React.useState(0);
  const [showManifesto, setShowManifesto] = React.useState(false);

  // ---- Three.js quantized-grid particle field (custom GLSL) ----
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
    const camera = new THREE.PerspectiveCamera(55, initW / initH, 0.1, 100);
    camera.position.set(0, 0, 3.6);

    renderer.setSize(initW, initH, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);

    const count = 900;
    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * 6.5;
      const y = (Math.random() - 0.5) * 4.2;
      const z = (Math.random() - 0.5) * 3.0;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      seeds[i] = Math.random();
    }
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

    const vertexShader = `
      attribute float aSeed;
      varying float vDist;
      varying float vSeed;
      uniform float uTime;
      uniform float uShock;
      uniform vec2 uMouse;
      void main() {
        vSeed = aSeed;
        float q = floor(position.x * 4.0) / 4.0;
        float r = floor(position.y * 4.0) / 4.0;
        vec3 p = position;
        p.x = mix(position.x, q, 0.72) + sin(uTime * 2.2 + position.z * 3.0 + aSeed * 6.28) * 0.16;
        p.y = mix(position.y, r, 0.72) + cos(uTime * 1.8 + position.x * 2.5) * 0.14;
        p.z += sin(uTime * 1.5 + position.x * 2.0) * 0.22 + uShock * (aSeed - 0.5) * 1.6;

        vec2 mPos = uMouse * vec2(3.3, 2.1);
        vec2 delta = p.xy - mPos;
        float dist = length(delta);
        vec2 dir = dist > 0.001 ? delta / dist : vec2(0.0, 1.0);
        float force = exp(-dist * 0.85);
        p.xy += dir * force * 0.85 + vec2(-dir.y, dir.x) * force * 0.38 * sin(uTime * 2.5 + aSeed * 4.0);
        p.z += force * 0.75;

        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        vDist = dist;
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = clamp((28.0 + force * 24.0 + uShock * 20.0) / max(1.0, -mvPosition.z), 5.0, 34.0);
      }
    `;

    const fragmentShader = `
      varying float vDist;
      varying float vSeed;
      uniform float uShock;
      void main() {
        // Hard-edged brutalist square particles
        vec2 c = abs(gl_PointCoord - vec2(0.5));
        if (max(c.x, c.y) > 0.44) discard;
        vec3 ink = vec3(0.078, 0.078, 0.075);
        vec3 copper = vec3(0.784, 0.353, 0.196);
        float hot = step(vDist, 1.85 + uShock * 1.4) + step(0.84, vSeed);
        vec3 col = mix(ink, copper, clamp(hot, 0.0, 1.0));
        float alpha = mix(0.35, 0.95, clamp(hot, 0.0, 1.0));
        gl_FragColor = vec4(col, alpha);
      }
    `;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uShock: { value: 0 },
        uMouse: { value: new THREE.Vector2(0.25, 0.0) },
      },
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const points = new THREE.Points(geometry, material);
    scene.add(points);

    let mx = 0.25;
    let my = 0.0;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      mx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      my = -(((e.clientY - r.top) / r.height) - 0.5) * 2;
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
      shockRef.current *= 0.92;
      material.uniforms.uTime.value = t;
      material.uniforms.uShock.value = shockRef.current;
      material.uniforms.uMouse.value.lerp(new THREE.Vector2(mx, my), 0.14);
      camera.lookAt(0, 0, 0);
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
      scene.remove(points);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, [prefersReduced]);

  const handleSmash = () => {
    shockRef.current = 1.0;
    setSmashCount((c) => c + 1);
  };

  return (
    <section
      ref={containerRef}
      className={[
        'relative isolate overflow-hidden bg-[#EAE8E3] text-[#141413] min-h-screen',
        'w-full flex items-center',
        className,
      ].join(' ')}
      aria-label="Hero section — Neo-brutalism"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 block w-full h-full"
        aria-hidden="true"
      />

      <div className="relative z-10 w-full mx-auto max-w-[1280px] px-6 lg:px-12 py-20 pointer-events-none">
        {/* Thick brutalist frame around headline */}
        <div
          className="pointer-events-auto border-4 border-[#141413] bg-[#EAE8E3] shadow-[12px_12px_0px_#141413] p-8 lg:p-12 max-w-[660px] relative"
          style={prefersReduced ? {} : { transform: 'rotate(-1.5deg)' }}
        >
          <div className="flex items-center justify-between gap-4 mb-2">
            <span className="inline-block bg-[#C85A32] px-3 py-1 text-[#141413] text-xs font-mono font-bold uppercase tracking-widest border-2 border-[#141413] shadow-[3px_3px_0px_#141413]">
              RAW SYSTEM · 002
            </span>
            <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#141413]">
              IMPULSES: {String(smashCount).padStart(2, '0')}
            </span>
          </div>
          <h1
            className={`mt-4 text-[#141413] font-mono font-black leading-none ${prefersReduced ? '' : 'italic'}`}
            style={{ fontSize: 'clamp(2.8rem, 9vw, 8.5rem)', letterSpacing: '-0.03em' }}
            aria-label={headline}
          >
            {headline}
          </h1>
          <p className="mt-4 text-[#141413]/85 font-medium leading-relaxed" style={{ fontSize: 'clamp(1rem, 1.5vw, 1.25rem)' }}>
            {subhead}
          </p>
        </div>

        <div className="mt-10 lg:mt-14 flex flex-wrap gap-6 items-start pointer-events-auto">
          <button
            type="button"
            onClick={handleSmash}
            onMouseDown={() => setPressed(true)}
            onMouseUp={() => setPressed(false)}
            onMouseLeave={() => setPressed(false)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') setPressed(true);
            }}
            onKeyUp={(e) => {
              if (e.key === 'Enter' || e.key === ' ') setPressed(false);
            }}
            className={[
              'inline-flex items-center justify-center gap-3 border-4 border-[#141413] bg-[#141413] text-[#EAE8E3] font-mono font-bold uppercase tracking-widest px-8 sm:px-10 py-4 text-base sm:text-lg',
              'transition-transform duration-75 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#C85A32]',
              pressed
                ? 'shadow-[2px_2px_0px_#141413] translate-x-[4px] translate-y-[4px]'
                : 'shadow-[6px_6px_0px_#141413] hover:bg-[#C85A32] hover:text-[#141413]',
            ].join(' ')}
            aria-label={ctaLabel}
          >
            {ctaLabel}
            <span
              className={`block w-2.5 h-2.5 bg-[#C85A32] rotate-45 ${
                prefersReduced ? '' : 'animate-pulse'
              }`}
              aria-hidden="true"
            />
          </button>
          <button
            type="button"
            onClick={() => setShowManifesto((v) => !v)}
            aria-expanded={showManifesto}
            className="inline-flex items-center gap-2 border-4 border-[#141413] bg-[#EAE8E3] text-[#141413] font-mono font-bold uppercase tracking-widest px-8 sm:px-10 py-4 text-base sm:text-lg shadow-[6px_6px_0px_#141413] hover:bg-[#141413] hover:text-[#EAE8E3] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#C85A32]"
            aria-label="Read manifesto"
          >
            Manifesto {showManifesto ? '×' : '→'}
          </button>
        </div>

        {showManifesto && (
          <div className="pointer-events-auto mt-8 max-w-[660px] border-4 border-[#141413] bg-[#C85A32] text-[#141413] p-6 shadow-[8px_8px_0px_#141413] font-mono text-sm leading-relaxed">
            <strong className="uppercase tracking-wider block mb-1">01 / ZERO ROUNDED CORNERS</strong>
            Quantized 900-particle lattice reacts to pointer velocity and shock triggers with zero smooth easing masks.
          </div>
        )}
      </div>
    </section>
  );
}

export default COMP002_NeoBrutalismHero;
