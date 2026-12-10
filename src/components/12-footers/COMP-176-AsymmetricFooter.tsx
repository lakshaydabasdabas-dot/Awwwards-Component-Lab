import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';

/**
 * COMP-176-AsymmetricFooter
 * Tier-2 Creative Technologist • sub_6_w6 • Form Matrix & Step Flow Builder
 *
 * Asymmetric compositions footer. Swiss Ivory/Vermilion studio world
 * (#F5F3EE / #FF3B00). Oblique Three.js particle field with pointer physics
 * (normal-blended soft particles visible on Swiss Ivory) and asymmetric
 * editorial layout. Mounts interactive at frame 0 — zero external assets.
 *
 * Palette:
 *   bg:      #F5F3EE (Swiss Ivory)
 *   ink:     #111111
 *   accent:  #FF3B00 (Vermilion)
 */

interface COMP176Props {
  className?: string;
  headline?: string;
  deck?: string;
  reducedMotion?: boolean;
}

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const PARTICLE_VERTEX = `
  attribute float aSize;
  attribute float aTone;
  varying float vTone;
  void main() {
    vTone = aTone;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize;
    gl_Position = projectionMatrix * mvPos;
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const PARTICLE_FRAGMENT = `
  varying float vTone;
  uniform vec3 uVermilion;
  uniform vec3 uCharcoal;
  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float alpha = (1.0 - smoothstep(0.18, 0.5, d)) * 0.85;
    vec3 col = mix(uVermilion, uCharcoal, vTone);
    gl_FragColor = vec4(col, alpha);
  }
`;

// <----INSERT YOUR FOOTER CONTENT----->
export function COMP176AsymmetricFooter({
  className = '',
  headline = 'Asymmetric Compositions',
  deck = 'Oblique particle field with pointer physics and diagonal grid geometry',
  reducedMotion = false,
}: COMP176Props): React.ReactElement | null {
  const footerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const mouseRef = useRef({ x: 0, y: 0 });
  const burstRef = useRef(0);

  const [obliqueSnap, setObliqueSnap] = useState<'drift' | 'aligned'>('drift');
  const obliqueRef = useRef(obliqueSnap);
  obliqueRef.current = obliqueSnap;

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const reduced = reducedMotion || prefersReduced;

  useEffect(() => {
    const canvas = canvasRef.current;
    const footer = footerRef.current;
    if (!canvas || !footer || typeof window === 'undefined') return undefined;

    let disposed = false;
    let width = Math.max(1, footer.clientWidth);
    let height = Math.max(1, footer.clientHeight);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {
      return undefined;
    }

    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(
      -width / 2,
      width / 2,
      height / 2,
      -height / 2,
      -1000,
      1000
    );

    /* Oblique particle field — visible soft discs on Swiss Ivory */
    const count = reduced ? 180 : 520;
    const positions = new Float32Array(count * 3);
    const basePositions = new Float32Array(count * 3);
    const offsets = new Float32Array(count);
    const sizes = new Float32Array(count);
    const tones = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const u = (i % 26) / 25 - 0.5;
      const v = Math.floor(i / 26) / Math.max(1, Math.floor(count / 26)) - 0.5;
      const jitterX = (Math.random() - 0.5) * 60;
      const jitterY = (Math.random() - 0.5) * 55;
      basePositions[i3] = u * width * 1.15 + v * 180 + jitterX;
      basePositions[i3 + 1] = v * height * 1.1 + jitterY;
      basePositions[i3 + 2] = (Math.random() - 0.5) * 160;
      positions[i3] = basePositions[i3];
      positions[i3 + 1] = basePositions[i3 + 1];
      positions[i3 + 2] = basePositions[i3 + 2];
      offsets[i] = Math.random() * Math.PI * 2;
      sizes[i] = 4.5 + Math.random() * 8.5;
      tones[i] = i % 3 === 0 ? 1.0 : 0.0;
    }

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('aTone', new THREE.BufferAttribute(tones, 1));

    // <----3D-DESIGN OF YOUR CHOICE----->
    const material = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERTEX,
      fragmentShader: PARTICLE_FRAGMENT,
      uniforms: {
        uVermilion: { value: new THREE.Color(0xff3b00) },
        uCharcoal: { value: new THREE.Color(0x111111) },
      },
      transparent: true,
      depthWrite: false,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const particles = new THREE.Points(geometry, material);
    scene.add(particles);

    const handleMove = (event: PointerEvent) => {
      const rect = footer.getBoundingClientRect();
      mouseRef.current.x = event.clientX - rect.left - rect.width / 2;
      mouseRef.current.y = -(event.clientY - rect.top) + rect.height / 2;
    };
    const handleLeave = () => {
      mouseRef.current.x = 9999;
      mouseRef.current.y = 9999;
    };
    footer.addEventListener('pointermove', handleMove);
    footer.addEventListener('pointerleave', handleLeave);

    const handleResize = () => {
      if (disposed) return;
      width = Math.max(1, footer.clientWidth);
      height = Math.max(1, footer.clientHeight);
      renderer.setSize(width, height, false);
      camera.left = -width / 2;
      camera.right = width / 2;
      camera.top = height / 2;
      camera.bottom = -height / 2;
      camera.updateProjectionMatrix();
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    ro?.observe(footer);
    window.addEventListener('resize', handleResize);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      disposed = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);

    const positionsAttr = geometry.attributes.position as THREE.BufferAttribute;
    let time = 0;

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      if (!reduced) time += 0.016;
      if (burstRef.current > 0) burstRef.current *= 0.92;

      const pos = positionsAttr.array as Float32Array;
      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;
      const isAligned = obliqueRef.current === 'aligned';

      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        const bx = basePositions[i3];
        const by = basePositions[i3 + 1];
        const dx = bx - mx;
        const dy = by - my;
        const dist = Math.hypot(dx, dy);
        const force = Math.max(0, 260 - dist) / 260;
        const push = (force * 75 + burstRef.current * 45) / Math.max(1, dist);
        const wave = isAligned ? 0 : Math.sin(time * 1.1 + offsets[i]) * 16;

        pos[i3] = bx + dx * push + wave * 0.8;
        pos[i3 + 1] = by + dy * push + wave * 0.6;
        pos[i3 + 2] = basePositions[i3 + 2];
      }
      positionsAttr.needsUpdate = true;

      particles.rotation.z = isAligned ? 0 : Math.sin(time * 0.25) * 0.03;
      renderer.render(scene, camera);

      if (!reduced) {
        rafRef.current = requestAnimationFrame(animate);
      }
    };

    if (reduced) {
      renderer.render(scene, camera);
    } else {
      rafRef.current = requestAnimationFrame(animate);
    }

    return () => {
      disposed = true;
      ro?.disconnect();
      footer.removeEventListener('pointermove', handleMove);
      footer.removeEventListener('pointerleave', handleLeave);
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, [reduced]);

  return (
    <footer
      ref={footerRef}
      className={`
        relative w-full min-h-[760px] flex flex-col justify-between overflow-hidden bg-[#f5f3ee] text-[#111111]
        ${className}
      `}
      aria-label="Footer — asymmetric compositions"
    >
      {/* WebGL canvas: oblique particle field */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block z-0 pointer-events-auto"
        aria-hidden="true"
      />

      <div className="relative z-10 pointer-events-none flex-1 flex flex-col justify-between w-full mx-auto max-w-[1380px] px-6 py-16 md:px-10 md:py-24 lg:px-14">
        {/* Asymmetric grid: non-overlapping 7/5 split */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-12 items-start">
          {/* Left edge: bold angled editorial headline */}
          <div className="pointer-events-auto md:col-span-7 min-w-0 bg-[#f5f3ee]/82 backdrop-blur-sm border border-[#111111]/10 p-7 sm:p-10 md:-rotate-1 origin-top-left">
            <span className="inline-block rounded bg-[#ff3b00] px-4 py-1.5 text-[#111111] text-xs font-black tracking-[0.16em] uppercase mb-5">
              Category 12 • Footers
            </span>
            <h2 className="text-[clamp(2.4rem,5.2vw,4.75rem)] font-black tracking-[-0.04em] leading-[0.88] mb-5 text-[#111111]">
              {headline}
            </h2>
            <p className="text-[clamp(1rem,1.5vw,1.2rem)] leading-relaxed text-[#111111]/85 max-w-[44ch]">
              {deck}
            </p>
          </div>

          {/* Right edge: offset dark monolith module */}
          <div className="pointer-events-auto md:col-span-5 min-w-0 md:mt-14">
            <div className="rounded-[2px] bg-[#111111] p-8 sm:p-10 text-[#f5f3ee] shadow-[10px_10px_0_0_#ff3b00]">
              <h3 className="text-[clamp(1.15rem,2vw,1.5rem)] font-bold tracking-tight uppercase mb-3">
                Asymmetric Module
              </h3>
              <p className="text-[#f5f3ee]/88 leading-relaxed text-sm md:text-base mb-6">
                Oblique particle choreography with spring repulsion reacting to
                pointer movement across the Swiss Ivory canvas.
              </p>
              <div className="flex gap-3 flex-wrap">
                <button
                  type="button"
                  onClick={() => setObliqueSnap((s) => (s === 'drift' ? 'aligned' : 'drift'))}
                  className="inline-flex items-center gap-2 rounded border border-[#f5f3ee]/80 bg-transparent px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#f5f3ee] transition-colors hover:bg-[#f5f3ee] hover:text-[#111111] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5f3ee]"
                >
                  {obliqueSnap === 'drift' ? 'Snap Grid' : 'Drift Oblique'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    burstRef.current = 3.5;
                  }}
                  className="inline-flex items-center gap-2 rounded bg-[#f5f3ee] px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#111111] transition-colors hover:bg-[#ff3b00] hover:text-[#111111] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff3b00]"
                >
                  Pulse Lab
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom asymmetric rule + fine print */}
        <div className="pointer-events-auto mt-14 pt-8 border-t-2 border-[#111111]/20 bg-[#f5f3ee]/85 backdrop-blur-sm px-5 py-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="text-sm text-[#111111]/80 leading-relaxed max-w-[44ch]">
            © 2026 Asymmetric Studio. Brutalist diagonal compositions.
          </div>
          <nav className="flex flex-wrap gap-6 text-sm text-[#111111] font-semibold" aria-label="Footer links">
            {['Studio', 'Archive', 'Contact'].map((label) => (
              <a
                key={label}
                href={`#${label.toLowerCase()}`}
                onClick={(e) => e.preventDefault()}
                className="hover:text-[#c92e00] transition-colors focus-visible:outline-none focus-visible:underline focus-visible:underline-offset-4"
              >
                {label}
              </a>
            ))}
          </nav>
        </div>
      </div>

      {reduced && (
        <div className="absolute bottom-4 right-4 z-20 text-xs text-[#111111] bg-[#f5f3ee]/90 border border-[#111111]/20 px-3 py-1.5 rounded">
          Reduced motion active
        </div>
      )}
    </footer>
  );
}

export default COMP176AsymmetricFooter;
