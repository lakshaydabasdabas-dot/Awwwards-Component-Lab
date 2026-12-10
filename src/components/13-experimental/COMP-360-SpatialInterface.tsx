import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

/**
 * COMP-360 (COMP-190) — Spatial & 3D Interface: "OrbitalCanvas"
 *
 * A Three.js-powered spatial interface: rotating wireframe orb surrounded by
 * orbiting starfield particles that react to pointer motion. Interactive orbit
 * controls (↶, ↷, Reset) and keyboard arrows visibly drive the 3D sphere.
 *
 * States: idle / loading / empty / error
 * Zero-prop standalone mountable.
 */
export interface COMP190Props {
  className?: string;
  status?: 'idle' | 'loading' | 'empty' | 'error';
  onAction?: (detail: Record<string, unknown>) => void;
}

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const h = () => setReduced(mq.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);
  return reduced;
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export default function COMP190SpatialInterface({
  className,
  status = 'idle',
  onAction,
}: COMP190Props) {
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [initError, setInitError] = useState(false);
  const animRef = useRef<number>(0);
  const mouseRef = useRef({ x: 0, y: 0 });
  const targetOrbitRef = useRef({ yaw: 0, pitch: 0.25 });

  const isLoading = status === 'loading';
  const isEmpty = status === 'empty';
  const isError = status === 'error';

  useEffect(() => {
    if (isLoading || isEmpty || isError) return;
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;

    setInitError(false);
    let disposed = false;
    let renderer: THREE.WebGLRenderer | null = null;
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];

    try {
      const width = canvas.clientWidth || 800;
      const height = canvas.clientHeight || 540;

      // <----3D-DESIGN OF YOUR CHOICE----->
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
      camera.position.z = 11.5;

      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
      renderer.setSize(width, height, false);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setClearColor(0x000000, 0);

      // <----3D-DESIGN OF YOUR CHOICE----->
      const orbGroup = new THREE.Group();
      scene.add(orbGroup);

      const rings = 20;
      const segs = 32;
      const radius = 2.6;
      // <----3D-DESIGN OF YOUR CHOICE----->
      const lineMat = new THREE.LineBasicMaterial({ color: 0x00f3ff, transparent: true, opacity: 0.42 });
      materials.push(lineMat);

      for (let i = 0; i <= rings; i++) {
        const ringPts: number[] = [];
        const lat = (Math.PI * i) / rings;
        for (let j = 0; j <= segs; j++) {
          const lon = (2 * Math.PI * j) / segs;
          ringPts.push(
            radius * Math.sin(lat) * Math.cos(lon),
            radius * Math.cos(lat),
            radius * Math.sin(lat) * Math.sin(lon)
          );
        }
        // <----3D-DESIGN OF YOUR CHOICE----->
        const ringGeo = new THREE.BufferGeometry().setAttribute(
          'position',
          new THREE.BufferAttribute(new Float32Array(ringPts), 3)
        );
        geometries.push(ringGeo);
        orbGroup.add(new THREE.LineLoop(ringGeo, lineMat));
      }

      for (let j = 0; j <= segs; j++) {
        const colPts: number[] = [];
        const lon = (2 * Math.PI * j) / segs;
        for (let i = 0; i <= rings; i++) {
          const lat = (Math.PI * i) / rings;
          colPts.push(
            radius * Math.sin(lat) * Math.cos(lon),
            radius * Math.cos(lat),
            radius * Math.sin(lat) * Math.sin(lon)
          );
        }
        // <----3D-DESIGN OF YOUR CHOICE----->
        const colGeo = new THREE.BufferGeometry().setAttribute(
          'position',
          new THREE.BufferAttribute(new Float32Array(colPts), 3)
        );
        geometries.push(colGeo);
        orbGroup.add(new THREE.Line(colGeo, lineMat));
      }

      // Orbiting particles
      const count = 650;
      const pos = new Float32Array(count * 3);
      const orig = new Float32Array(count * 3);
      const speeds = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        const r = 2.8 + Math.random() * 5.8;
        const phi = Math.random() * Math.PI * 2;
        const theta = Math.random() * Math.PI;
        orig[i * 3] = r * Math.sin(theta) * Math.cos(phi);
        orig[i * 3 + 1] = r * Math.cos(theta);
        orig[i * 3 + 2] = r * Math.sin(theta) * Math.sin(phi);
        speeds[i] = 0.001 + Math.random() * 0.003;
        pos[i * 3] = orig[i * 3];
        pos[i * 3 + 1] = orig[i * 3 + 1];
        pos[i * 3 + 2] = orig[i * 3 + 2];
      }
      // <----3D-DESIGN OF YOUR CHOICE----->
      const particlesGeo = new THREE.BufferGeometry();
      particlesGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geometries.push(particlesGeo);

      // <----3D-DESIGN OF YOUR CHOICE----->
      const particlesMat = new THREE.PointsMaterial({ color: 0xe0fbff, size: 0.045, transparent: true, opacity: 0.78 });
      materials.push(particlesMat);
      const particles = new THREE.Points(particlesGeo, particlesMat);
      scene.add(particles);

      const onResize = () => {
        if (!canvas || !renderer || disposed) return;
        const w = canvas.clientWidth || 800;
        const h = canvas.clientHeight || 540;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      };

      const onMove = (e: PointerEvent) => {
        const rect = section.getBoundingClientRect();
        mouseRef.current.x = ((e.clientX - rect.left) / (rect.width || 1)) * 4 - 2;
        mouseRef.current.y = -((e.clientY - rect.top) / (rect.height || 1)) * 4 + 2;
      };

      window.addEventListener('resize', onResize);
      section.addEventListener('pointermove', onMove);

      let frame = 0;
      const animate = () => {
        if (disposed || !renderer || renderer.getContext().isContextLost()) return;
        frame += 1;
        const t = frame * 0.002;

        if (!reduced) {
          targetOrbitRef.current.yaw += 0.0025;
        }
        orbGroup.rotation.y += (targetOrbitRef.current.yaw - orbGroup.rotation.y) * 0.18;
        orbGroup.rotation.x += (targetOrbitRef.current.pitch - orbGroup.rotation.x) * 0.18;

        if (!reduced) {
          const positions = particlesGeo.attributes.position.array as Float32Array;
          const mx = mouseRef.current.x;
          const my = mouseRef.current.y;
          for (let i = 0; i < count; i++) {
            const base = i * 3;
            const ox = orig[base];
            const oy = orig[base + 1];
            const oz = orig[base + 2];
            const angle = t * speeds[i] * 36 + i;
            positions[base] = ox * Math.cos(angle) - oz * Math.sin(angle);
            positions[base + 1] = oy + Math.sin(t * 2 + i) * 0.1;
            positions[base + 2] = ox * Math.sin(angle) + oz * Math.cos(angle);
            positions[base] += (mx - positions[base]) * 0.02;
            positions[base + 1] += (my - positions[base + 1]) * 0.02;
          }
          particlesGeo.attributes.position.needsUpdate = true;
        }

        renderer.render(scene, camera);
        if (!reduced) {
          animRef.current = requestAnimationFrame(animate);
        }
      };

      animate();

      return () => {
        disposed = true;
        cancelAnimationFrame(animRef.current);
        window.removeEventListener('resize', onResize);
        section.removeEventListener('pointermove', onMove);
        geometries.forEach((g) => g.dispose());
        materials.forEach((m) => m.dispose());
        renderer?.dispose();
      };
    } catch {
      setInitError(true);
    }
  }, [isLoading, isEmpty, isError, reduced]);

  const orbitLeft = useCallback(() => {
    targetOrbitRef.current.yaw -= 0.45;
    onAction?.({ type: 'orbit-left' });
  }, [onAction]);

  const orbitRight = useCallback(() => {
    targetOrbitRef.current.yaw += 0.45;
    onAction?.({ type: 'orbit-right' });
  }, [onAction]);

  const resetView = useCallback(() => {
    targetOrbitRef.current = { yaw: 0, pitch: 0.25 };
    mouseRef.current = { x: 0, y: 0 };
    onAction?.({ type: 'reset-view' });
  }, [onAction]);

  const handleKey = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        orbitLeft();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        orbitRight();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        resetView();
      }
    },
    [orbitLeft, orbitRight, resetView]
  );

  return (
    <section
      ref={sectionRef}
      tabIndex={0}
      role="region"
      aria-label="Spatial 3D orbital interface"
      aria-live="polite"
      onKeyDown={handleKey}
      className={`
        relative w-full min-h-[680px] rounded-2xl overflow-hidden bg-[#050508]
        border border-white/15 focus:outline-none
        ${className ?? ''}
      `}
    >
      {/* Decorative grid backdrop behind canvas */}
      <div className="absolute inset-0 z-0 opacity-25 pointer-events-none" aria-hidden="true">
        <svg className="w-full h-full" width="100%" height="100%">
          <defs>
            <pattern id="spatial-grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(0,243,255,0.16)" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#spatial-grid)" />
        </svg>
      </div>

      {/* Three.js Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 z-0 w-full h-full block" aria-hidden="true" />

      <div className="relative z-10 min-h-[680px] flex flex-col justify-between p-6 md:p-10 pointer-events-none">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-[#00f3ff]/80 font-mono mb-1">
              SPATIAL INTERFACE
            </p>
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-[#fafafa]">ORBITAL CANVAS</h2>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded border border-[#00f3ff]/35 bg-[#050508]/70 backdrop-blur-sm">
            <span
              className={`w-2 h-2 rounded-full bg-[#00f3ff] ${reduced ? '' : 'animate-pulse'}`}
              aria-hidden="true"
            />
            <span className="text-[10px] uppercase tracking-wider font-bold text-[#fafafa]">RENDERING</span>
          </div>
        </div>

        <div className="flex flex-wrap justify-between items-center gap-4">
          <div className="flex gap-2 pointer-events-auto">
            <button
              type="button"
              onClick={orbitLeft}
              className="px-4 py-2 rounded border border-white/25 bg-[#050508]/75 text-[#fafafa] text-xs font-mono hover:border-[#00f3ff] hover:text-[#00f3ff] transition-colors"
              aria-label="Orbit left"
            >
              ↶
            </button>
            <button
              type="button"
              onClick={orbitRight}
              className="px-4 py-2 rounded border border-white/25 bg-[#050508]/75 text-[#fafafa] text-xs font-mono hover:border-[#00f3ff] hover:text-[#00f3ff] transition-colors"
              aria-label="Orbit right"
            >
              ↷
            </button>
            <button
              type="button"
              onClick={resetView}
              className="px-4 py-2 rounded border border-white/25 bg-[#050508]/75 text-[#fafafa] text-xs font-mono hover:border-[#00f3ff] hover:text-[#00f3ff] transition-colors"
              aria-label="Reset view"
            >
              Reset
            </button>
          </div>
          <p className="text-[10px] uppercase tracking-widest text-[#67e8f9]/75 font-mono">
            WebGL · Three.js · Arrow keys orbit
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#050508]/90 backdrop-blur-sm">
          <div className="w-12 h-12 border-4 border-[#00f3ff] border-t-transparent rounded-full animate-[spin_1s_linear_infinite] mb-4" />
          <p className="text-[#00f3ff] text-xs uppercase tracking-widest font-mono">Initializing spatial engine…</p>
        </div>
      ) : isEmpty ? (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#050508]/90 text-center px-6">
          <p className="text-[#9ca3af] text-xs uppercase tracking-widest font-mono">No spatial data to render.</p>
        </div>
      ) : isError || initError ? (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#050508]/90 text-center px-6 text-[#ff006e]">
          <p className="text-sm font-bold mb-3">WebGL unavailable</p>
          <p className="text-[#9ca3af] text-xs mb-6">Three.js spatial engine could not initialize.</p>
          <button
            type="button"
            onClick={() => onAction?.({ type: 'retry' })}
            className="px-4 py-2 border border-[#ff006e] text-[#ff006e] text-xs font-mono uppercase tracking-wider hover:bg-[#ff006e] hover:text-[#050508] transition-colors"
          >
            Retry engine
          </button>
        </div>
      ) : null}
    </section>
  );
}

COMP190SpatialInterface.displayName = 'COMP190SpatialInterface';
