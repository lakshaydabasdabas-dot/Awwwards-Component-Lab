import React, { useState, useCallback, useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  Layout,
  RotateCcw,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';

/**
 * COMP-010 — Spatial and 3D Interfaces
 *
 * A Three.js-powered spatial hero: nested rotating isometric wireframe volumes
 * suspended in an abyssal slate void with depth layers, ambient point lights,
 * floating telemetry sprite tags, and editorial copy. Keyboard navigable,
 * respects prefers-reduced-motion, and mounts live at frame 0.
 */

interface Comp010Props {
  className?: string;
  headline?: string;
  subhead?: string;
  onRotateToggle?: (spinning: boolean) => void;
}

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia(REDUCED_MOTION_QUERY);
    const handler = () => setReduced(mql.matches);
    handler();
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, []);
  return reduced;
}

function EmptyState() {
  return (
    <div className="relative z-10 flex flex-col items-center justify-center min-h-[400px] text-center p-8">
      <Layout className="w-16 h-16 text-[#38bdf8]/40 mb-4" />
      <h3 className="text-[#38bdf8] font-mono font-bold mb-2">NO SPATIAL DATA</h3>
      <p className="text-[#94a3b8] font-mono text-xs max-w-xs">3D volume not yet initialized.</p>
    </div>
  );
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="relative z-10 flex flex-col items-center justify-center min-h-[400px] text-center p-8">
      <div className="w-16 h-16 rounded-full bg-[#f59e0b]/15 flex items-center justify-center mb-4">
        <AlertTriangle className="w-8 h-8 text-[#f59e0b]" />
      </div>
      <h3 className="text-[#f59e0b] font-mono font-bold mb-2">WEBGL UNAVAILABLE</h3>
      <p className="text-[#94a3b8] font-mono text-xs max-w-xs mb-6">Spatial interface requires WebGL. Retry after enabling WebGL.</p>
      <button
        type="button"
        onClick={onRetry}
        className="px-6 py-3 border border-[#38bdf8] text-[#38bdf8] font-mono font-bold rounded hover:bg-[#38bdf8] hover:text-[#070b14] transition-colors focus:outline-none focus:ring-2 focus:ring-[#38bdf8]"
      >
        RETRY RENDER
      </button>
    </div>
  );
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP_010_SpatialAnd3DInterfaces({
  className = '',
  headline = 'SPATIAL',
  subhead = 'Three-dimensional interface depth with calibrated orbital wireframes and live depth telemetry.',
  onRotateToggle,
}: Comp010Props) {
  const reducedMotion = usePrefersReducedMotion();
  const [status, setStatus] = useState<'idle' | 'empty' | 'error'>('idle');
  const [spinning, setSpinning] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const rafRef = useRef<number | null>(null);
  const groupRef = useRef<THREE.Group | null>(null);
  const spinningRef = useRef(spinning);
  const reducedRef = useRef(reducedMotion);
  const pointerRef = useRef({ x: 0, y: 0 });

  spinningRef.current = spinning;
  reducedRef.current = reducedMotion;

  const toggleSpin = useCallback(() => {
    setSpinning((prev) => {
      const next = !prev;
      onRotateToggle?.(next);
      return next;
    });
  }, [onRotateToggle]);

  const resetOrientation = useCallback(() => {
    if (groupRef.current) {
      groupRef.current.rotation.set(0.35, -0.55, 0);
    }
    setStatus('idle');
  }, []);

  useEffect(() => {
    if (status === 'error' || status === 'empty') return;
    const canvas = canvasRef.current;
    const host = sectionRef.current;
    if (!canvas || !host) return;

    let disposed = false;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setStatus('error');
      return;
    }

    const w0 = host.clientWidth || 800;
    const h0 = host.clientHeight || 700;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, w0 / Math.max(h0, 1), 0.1, 100);
    camera.position.set(0, 0.2, 6.2);

    renderer.setSize(w0, h0, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    // Lights
    const ambient = new THREE.AmbientLight(0xffffff, 0.55);
    scene.add(ambient);
    const point = new THREE.PointLight(0x38bdf8, 2.5, 16);
    point.position.set(3, 3, 5);
    scene.add(point);
    const point2 = new THREE.PointLight(0xf59e0b, 2.0, 16);
    point2.position.set(-3, -2, 4);
    scene.add(point2);

    // Spatial volume: nested wireframe boxes + glowing core
    // <----3D-DESIGN OF YOUR CHOICE----->
    const group = new THREE.Group();
    group.rotation.set(0.35, -0.55, 0);

    const makeBox = (size: number, color: number, wireframe: boolean) => {
      // <----3D-DESIGN OF YOUR CHOICE----->
      const geo = new THREE.BoxGeometry(size, size, size);
      const mat = new THREE.MeshStandardMaterial({
        color,
        wireframe,
        transparent: true,
        opacity: wireframe ? 0.55 : 0.88,
        roughness: 0.25,
        metalness: 0.4,
      });
      // <----3D-DESIGN OF YOUR CHOICE----->
      return new THREE.Mesh(geo, mat);
    };

    const outer = makeBox(2.7, 0x38bdf8, true);
    const mid = makeBox(1.85, 0x818cf8, true);
    const inner = makeBox(1.05, 0xf59e0b, false);
    // <----3D-DESIGN OF YOUR CHOICE----->
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 28, 28),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0x38bdf8, emissiveIntensity: 0.65 })
    );

    group.add(outer, mid, inner, core);

    const textures: THREE.Texture[] = [];
    function makeSprite(text: string, color: string) {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 64;
      // <----INSERT YOUR SHADER / VISUAL EFFECT----->
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.fillStyle = 'rgba(7, 11, 20, 0.88)';
        ctx.fillRect(0, 0, 256, 64);
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.strokeRect(2, 2, 252, 60);
        ctx.fillStyle = color;
        ctx.font = 'bold 28px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, 128, 33);
      }
      const tex = new THREE.CanvasTexture(c);
      textures.push(tex);
      const spriteMat = new THREE.SpriteMaterial({ map: tex, transparent: true });
      const sprite = new THREE.Sprite(spriteMat);
      sprite.scale.set(1.75, 0.45, 1);
      return sprite;
    }

    const spr1 = makeSprite('LAYER_01', '#38bdf8');
    spr1.position.set(-1.35, 1.05, 0.25);
    const spr2 = makeSprite('LAYER_02', '#818cf8');
    spr2.position.set(0.1, -1.25, 0.25);
    const spr3 = makeSprite('CORE', '#f59e0b');
    spr3.position.set(1.4, 0.15, 0.25);
    group.add(spr1, spr2, spr3);

    const syncGroupOffset = (width: number) => {
      group.position.x = width >= 768 ? 1.25 : 0;
    };
    syncGroupOffset(w0);

    scene.add(group);
    groupRef.current = group;

    const onResize = () => {
      if (disposed || !host) return;
      const w = host.clientWidth || 800;
      const h = host.clientHeight || 700;
      camera.aspect = w / Math.max(h, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      syncGroupOffset(w);
    };

    window.addEventListener('resize', onResize);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(host);

    let frame = 0;
    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      rafRef.current = requestAnimationFrame(animate);
      frame += 1;
      if (!reducedRef.current && spinningRef.current) {
        group.rotation.x += 0.006;
        group.rotation.y += 0.01;
        spr1.position.z = 0.25 + Math.sin(frame * 0.03) * 0.14;
        spr2.position.z = 0.25 + Math.cos(frame * 0.025) * 0.14;
        spr3.position.z = 0.25 + Math.sin(frame * 0.035) * 0.14;
      }
      camera.position.x += (pointerRef.current.x * 0.65 - camera.position.x) * 0.33;
      camera.position.y += (0.2 + pointerRef.current.y * 0.45 - camera.position.y) * 0.33;
      camera.lookAt(group.position.x * 0.4, 0, 0);
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      textures.forEach((t) => t.dispose());
      scene.traverse((obj) => {
        const o = obj as THREE.Object3D & { geometry?: THREE.BufferGeometry; material?: THREE.Material | THREE.Material[] };
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
          else o.material.dispose();
        }
      });
      renderer.dispose();
    };
  }, [status]);

  return (
    <section
      ref={sectionRef}
      onPointerMove={(e) => {
        const rect = sectionRef.current?.getBoundingClientRect();
        if (!rect || !rect.width || !rect.height) return;
        pointerRef.current = {
          x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
          y: -((e.clientY - rect.top) / rect.height) * 2 + 1,
        };
      }}
      className={[
        'relative min-h-[700px] w-full overflow-hidden bg-[#070b14] text-[#f8fafc] antialiased flex items-center',
        className,
      ].join(' ')}
    >
      {/* Ambient backdrop glow */}
      <div
        className="absolute inset-0 z-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 22% 28%, rgba(56,189,248,0.12) 0%, transparent 45%), radial-gradient(circle at 78% 68%, rgba(245,158,11,0.1) 0%, transparent 48%)',
        }}
        aria-hidden="true"
      />
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 w-full h-full block pointer-events-none"
        aria-label="Spatial 3D interface"
        role="region"
        aria-roledescription="3D spatial canvas"
      />

      {status === 'empty' && <EmptyState />}
      {status === 'error' && <ErrorState onRetry={resetOrientation} />}

      {status === 'idle' && (
        <div className="relative z-10 w-full px-6 py-16 md:px-14 md:py-24 pointer-events-none">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 mb-6 px-3 py-1.5 rounded border border-[#38bdf8]/30 bg-[#070b14]/75 backdrop-blur-sm">
              <Layout className="w-4 h-4 text-[#38bdf8]" aria-hidden="true" />
              <span className="text-[#38bdf8] text-xs font-mono font-bold tracking-widest uppercase">
                Spatial 3D Interface
              </span>
            </div>
            <h1
              className="text-5xl md:text-7xl font-black tracking-tighter leading-tight text-[#f8fafc]"
              style={{ textTransform: 'uppercase' }}
            >
              {headline}
            </h1>
            <div className="mt-5 h-1 w-24 bg-[#38bdf8]/30 relative overflow-hidden">
              <div className="h-full w-2/3 bg-[#f59e0b]" aria-hidden="true" />
            </div>
            <p className="mt-6 text-base md:text-lg text-[#cbd5e1] max-w-md leading-relaxed">
              {subhead}
            </p>
            <div className="mt-10 flex flex-wrap gap-4 pointer-events-auto">
              <button
                type="button"
                onClick={toggleSpin}
                className="inline-flex items-center gap-2 px-7 py-3.5 border-2 border-[#38bdf8] text-[#38bdf8] font-mono text-xs font-bold tracking-widest uppercase bg-[#070b14]/70 hover:bg-[#38bdf8] hover:text-[#070b14] transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-[#38bdf8] focus:ring-offset-2 focus:ring-offset-[#070b14]"
                aria-label={spinning ? 'Pause rotation' : 'Resume rotation'}
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                {spinning ? 'PAUSE VOLUME' : 'RESUME VOLUME'}
              </button>
              <button
                type="button"
                onClick={resetOrientation}
                className="inline-flex items-center gap-2 px-7 py-3.5 border-2 border-[#94a3b8]/40 text-[#f8fafc] font-mono text-xs font-bold tracking-widest uppercase bg-[#070b14]/70 hover:border-[#f59e0b] hover:text-[#f59e0b] transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-[#f59e0b] focus:ring-offset-2 focus:ring-offset-[#070b14]"
                aria-label="Reset spatial orientation"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                RESET AXIS
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

COMP_010_SpatialAnd3DInterfaces.displayName = 'COMP_010_SpatialAnd3DInterfaces';
