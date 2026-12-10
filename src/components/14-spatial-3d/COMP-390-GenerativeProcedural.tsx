import { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';

/**
 * COMP-390 (COMP-215) — Generative & Procedural Visuals (14-spatial-3d)
 *
 * A procedural harmonic particle sculpture: 3,600 bioluminescent particles
 * distributed across spherical shells and perturbed by harmonic wave math,
 * rendered with cached radial glow sprites and interactive pointer tilt.
 */

interface Props {
  className?: string;
  height?: string;
}

const PARTICLE_COUNT = 3600;

function createGlowSprite(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  // <----INSERT YOUR SHADER / VISUAL EFFECT----->
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.35, 'rgba(180, 240, 255, 0.75)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export default function Comp215GenerativeProcedural({
  className = '',
  height = '680px',
}: Props) {
  const containerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [evolving, setEvolving] = useState(true);
  const [generation, setGeneration] = useState(1);
  const [reducedMotion, setReducedMotion] = useState(false);

  const evolvingRef = useRef(true);
  const reducedRef = useRef(false);
  const pointerRef = useRef({ x: 0, y: 0 });
  const basePositionsRef = useRef<Float32Array | null>(null);
  const phasesRef = useRef<Float32Array | null>(null);
  const pointsRef = useRef<THREE.Points | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  useEffect(() => {
    evolvingRef.current = evolving;
  }, [evolving]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setReducedMotion(mq.matches);
      reducedRef.current = mq.matches;
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const populateField = useCallback((basePos: Float32Array, phases: Float32Array, colors?: Float32Array) => {
    const palette = [
      new THREE.Color(0x2dd4bf),
      new THREE.Color(0x38bdf8),
      new THREE.Color(0xfb7185),
    ];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const shell = i % 3;
      const r = 3.2 + shell * 1.45 + Math.random() * 1.3;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      basePos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      basePos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      basePos[i * 3 + 2] = r * Math.cos(phi);
      phases[i * 3] = Math.random() * Math.PI * 2;
      phases[i * 3 + 1] = Math.random() * Math.PI * 2;
      phases[i * 3 + 2] = Math.random() * Math.PI * 2;
      if (colors) {
        const c = palette[shell];
        colors[i * 3] = c.r;
        colors[i * 3 + 1] = c.g;
        colors[i * 3 + 2] = c.b;
      }
    }
  }, []);

  const regenerate = useCallback(() => {
    const basePos = basePositionsRef.current;
    const phases = phasesRef.current;
    const points = pointsRef.current;
    if (!basePos || !phases || !points) return;

    populateField(basePos, phases);
    const posAttr = points.geometry.attributes.position;
    (posAttr.array as Float32Array).set(basePos);
    posAttr.needsUpdate = true;
    setGeneration((g) => g + 1);
  }, [populateField]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let disposed = false;
    let raf = 0;

    const width = container.clientWidth || 960;
    const heightPx = container.clientHeight || 680;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060a13);

    const camera = new THREE.PerspectiveCamera(52, width / heightPx, 0.1, 100);
    camera.position.set(0, 0, 14.5);
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, heightPx, false);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.BufferGeometry();
    const basePos = new Float32Array(PARTICLE_COUNT * 3);
    const livePos = new Float32Array(PARTICLE_COUNT * 3);
    const phases = new Float32Array(PARTICLE_COUNT * 3);
    const colors = new Float32Array(PARTICLE_COUNT * 3);

    populateField(basePos, phases, colors);
    livePos.set(basePos);

    geometry.setAttribute('position', new THREE.BufferAttribute(livePos, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const spriteTex = createGlowSprite();
    // <----3D-DESIGN OF YOUR CHOICE----->
    const material = new THREE.PointsMaterial({
      size: 0.22,
      map: spriteTex ?? undefined,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const particles = new THREE.Points(geometry, material);
    scene.add(particles);

    // Subtle geometric inner wireframe cage for scale reference
    // <----3D-DESIGN OF YOUR CHOICE----->
    const coreGeo = new THREE.IcosahedronGeometry(2.2, 2);
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      wireframe: true,
      transparent: true,
      opacity: 0.12,
    });
    const core = new THREE.Mesh(coreGeo, coreMat);
    scene.add(core);

    basePositionsRef.current = basePos;
    phasesRef.current = phases;
    pointsRef.current = particles;

    const onResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    let time = 0;
    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      raf = requestAnimationFrame(animate);

      if (!reducedRef.current && evolvingRef.current) {
        time += 0.016;
        const posAttr = particles.geometry.attributes.position;
        const arr = posAttr.array as Float32Array;
        for (let i = 0; i < PARTICLE_COUNT; i++) {
          const i3 = i * 3;
          arr[i3] = basePos[i3] + Math.sin(time * 0.9 + phases[i3]) * 0.45;
          arr[i3 + 1] = basePos[i3 + 1] + Math.cos(time * 0.75 + phases[i3 + 1]) * 0.45;
          arr[i3 + 2] = basePos[i3 + 2] + Math.sin(time * 0.8 + phases[i3 + 2]) * 0.45;
        }
        posAttr.needsUpdate = true;
        particles.rotation.y = time * 0.09;
        core.rotation.y = -time * 0.14;
      }

      particles.rotation.x += (pointerRef.current.y * 0.35 - particles.rotation.x) * 0.16;
      camera.position.x += (pointerRef.current.x * 2.0 - camera.position.x) * 0.33;
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      geometry.dispose();
      material.dispose();
      spriteTex?.dispose();
      coreGeo.dispose();
      coreMat.dispose();
      renderer.dispose();
    };
  }, [populateField]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'g') regenerate();
      else if (e.key.toLowerCase() === 's') setEvolving((ev) => !ev);
      else if (e.key.toLowerCase() === 'r') {
        pointerRef.current = { x: 0, y: 0 };
        cameraRef.current?.position.set(0, 0, 14.5);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [regenerate]);

  return (
    <section
      ref={containerRef}
      role="region"
      aria-label="Generative procedural 3D particle field"
      onMouseMove={(e) => {
        const rect = containerRef.current?.getBoundingClientRect();
        if (!rect || !rect.width || !rect.height) return;
        pointerRef.current = {
          x: ((e.clientX - rect.left) / rect.width - 0.5) * 2,
          y: ((e.clientY - rect.top) / rect.height - 0.5) * 2,
        };
      }}
      onMouseLeave={() => {
        pointerRef.current = { x: 0, y: 0 };
      }}
      style={{ width: '100%', minHeight: height }}
      className={`relative overflow-hidden bg-[#060a13] text-white ${className}`}
    >
      <div className="absolute inset-0 z-0 pointer-events-none">
        <canvas ref={canvasRef} className="w-full h-full block" />
      </div>

      <div className="relative z-10 flex min-h-[680px] flex-col justify-between p-6 md:p-10 pointer-events-none">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-mono tracking-[0.35em] uppercase text-[#2dd4bf]">
              PROCEDURAL LAB · COMP-390
            </p>
            <h2 className="mt-1.5 text-4xl md:text-6xl font-light tracking-tight text-white">
              Field <span className="font-mono text-[#38bdf8]">#{generation}</span>
            </h2>
            <p className="mt-1.5 text-xs text-slate-300">
              {PARTICLE_COUNT.toLocaleString()} harmonic bioluminescent particles · move pointer to tilt
            </p>
          </div>

          <div className="pointer-events-auto flex flex-wrap gap-2">
            <button
              type="button"
              onClick={regenerate}
              className="rounded-full border border-[#2dd4bf]/45 bg-[#091220]/80 px-3.5 py-1.5 text-[10px] font-mono uppercase tracking-widest text-[#2dd4bf] hover:border-[#2dd4bf]"
            >
              [G] Regenerate
            </button>
            <button
              type="button"
              onClick={() => setEvolving((ev) => !ev)}
              className="rounded-full border border-white/20 bg-[#091220]/80 px-3.5 py-1.5 text-[10px] font-mono uppercase tracking-widest text-white hover:border-[#38bdf8]"
            >
              [S] {evolving ? 'Pause' : 'Evolve'}
            </button>
            <button
              type="button"
              onClick={() => {
                pointerRef.current = { x: 0, y: 0 };
                cameraRef.current?.position.set(0, 0, 14.5);
              }}
              className="rounded-full border border-white/15 bg-[#091220]/80 px-3.5 py-1.5 text-[10px] font-mono uppercase tracking-widest text-slate-300 hover:border-white/40"
            >
              [R] Reset
            </button>
          </div>
        </header>

        <footer className="flex flex-wrap items-center justify-between gap-4 text-[10px] font-mono uppercase tracking-[0.25em] text-slate-300">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#091220]/80 px-3.5 py-1.5">
            <span className="h-2 w-2 rounded-full bg-[#2dd4bf]" />
            {reducedMotion ? 'STATIC' : evolving ? 'EVOLVING HARMONICS' : 'PAUSED'}
          </div>
          <span>[G] REGENERATE · [S] EVOLVE · [R] RESET CAMERA</span>
        </footer>
      </div>
    </section>
  );
}
