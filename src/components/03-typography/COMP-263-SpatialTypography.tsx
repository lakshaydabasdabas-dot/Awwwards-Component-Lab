import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

/**
 * COMP-263 — Spatial & 3D Interfaces (Typography)
 *
 * True 3D spatial typography rendered with Three.js. Renders crisp transparent
 * CanvasTextures onto multi-depth floating planes framed by an orbital wireframe
 * ring and ambient starfield particles. Supports pointer parallax, WASD/Arrow
 * orbit, R reset, and clickable spatial controls.
 */

type SState = 'idle' | 'loading' | 'empty' | 'error';

interface SpatialTypographyProps {
  className?: string;
  state?: SState;
  text?: string;
  onLoad?: () => void;
}

const DEFAULT_TEXT = 'SPATIAL';

function usePrefersReducedMotion(): boolean {
  const [val, setVal] = useState<boolean>(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setVal(mq.matches);
    const h = () => setVal(mq.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);
  return val;
}

function makeTextTexture(text: string, strokeOnly: boolean): THREE.CanvasTexture {
  const off = document.createElement('canvas');
  off.width = 1024;
  off.height = 512;
  // <----INSERT YOUR SHADER / VISUAL EFFECT----->
  const ctx = off.getContext('2d')!;
  ctx.clearRect(0, 0, off.width, off.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 176px Inter, ui-sans-serif, system-ui, sans-serif';

  if (strokeOnly) {
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.strokeText(text, off.width / 2, off.height / 2);
  } else {
    const grad = ctx.createLinearGradient(0, 120, 0, 390);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.55, '#bae6fd');
    grad.addColorStop(1, '#818cf8');
    ctx.shadowColor = 'rgba(56, 189, 248, 0.55)';
    ctx.shadowBlur = 28;
    ctx.fillStyle = grad;
    ctx.fillText(text, off.width / 2, off.height / 2);
  }

  const tex = new THREE.CanvasTexture(off);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function SpatialTypography({
  className = '',
  state: propState = 'idle',
  text: textProp,
  onLoad,
}: SpatialTypographyProps) {
  const text = textProp ?? DEFAULT_TEXT;
  const [state, setState] = useState<SState>(propState);
  const [showGrid, setShowGrid] = useState(true);
  const [webglError, setWebglError] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const mouse = useRef({ x: 0, y: 0 });
  const target = useRef({ x: 0, y: 0 });
  const showGridRef = useRef(true);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    setState(propState);
  }, [propState]);

  useEffect(() => {
    showGridRef.current = showGrid;
  }, [showGrid]);

  const handleReset = useCallback(() => {
    target.current = { x: 0, y: 0 };
    mouse.current = { x: 0, y: 0 };
  }, []);

  const handleKey = useCallback(
    (e: KeyboardEvent) => {
      if (state !== 'idle') return;
      const step = 0.2;
      switch (e.key) {
        case 'ArrowLeft':
        case 'a':
        case 'A':
          target.current.x -= step;
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          target.current.x += step;
          break;
        case 'ArrowUp':
        case 'w':
        case 'W':
          target.current.y += step;
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          target.current.y -= step;
          break;
        case 'r':
        case 'R':
        case 'Escape':
          handleReset();
          break;
      }
    },
    [state, handleReset],
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [handleKey]);

  useEffect(() => {
    if (state !== 'idle') return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    const w0 = canvas.clientWidth || 960;
    const h0 = canvas.clientHeight || 680;
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, w0 / h0, 0.1, 100);
    camera.position.set(0, 0, 4.6);

    renderer.setSize(w0, h0, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x060713, 0);

    // Front luminous typography plane (transparent canvas texture, NO opaque box!)
    const frontTex = makeTextTexture(text, false);
    const backTex = makeTextTexture(text, true);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const planeGeo = new THREE.PlaneGeometry(3.4, 1.7);
    const frontMat = new THREE.MeshBasicMaterial({
      map: frontTex,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const backMat = new THREE.MeshBasicMaterial({
      map: backTex,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const frontMesh = new THREE.Mesh(planeGeo, frontMat);
    frontMesh.position.z = 0.25;
    const backMesh = new THREE.Mesh(planeGeo, backMat);
    backMesh.position.z = -0.35;
    backMesh.scale.set(1.06, 1.06, 1);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const group = new THREE.Group();
    group.add(backMesh);
    group.add(frontMesh);
    scene.add(group);

    // Orbital wireframe geometry frame
    // <----3D-DESIGN OF YOUR CHOICE----->
    const ringGeo = new THREE.TorusGeometry(2.05, 0.012, 12, 96);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.32,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI * 0.36;
    scene.add(ringMesh);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const gridHelper = new THREE.GridHelper(10, 18, 0x818cf8, 0x1e293b);
    gridHelper.position.y = -1.65;
    scene.add(gridHelper);

    // 3D spatial depth starfield
    const count = 180;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 11;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 8;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 7;
    }
    // <----3D-DESIGN OF YOUR CHOICE----->
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0x7dd3fc,
      size: 0.038,
      transparent: true,
      opacity: 0.72,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    const resize = () => {
      const w = canvas.clientWidth || 960;
      const h = canvas.clientHeight || 680;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let disposed = false;
    let rafId = 0;
    const start = performance.now();

    const animate = (now: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const elapsed = (now - start) / 1000;
      gridHelper.visible = showGridRef.current;

      const tx = target.current.x + mouse.current.x * 0.85;
      const ty = target.current.y + mouse.current.y * 0.55;
      camera.position.x += (tx - camera.position.x) * 0.08;
      camera.position.y += (ty - camera.position.y) * 0.08;
      camera.lookAt(0, 0, 0);

      if (!reducedMotion) {
        group.rotation.y = Math.sin(elapsed * 0.55) * 0.22;
        group.rotation.x = Math.cos(elapsed * 0.45) * 0.1;
        frontMesh.position.z = 0.25 + Math.sin(elapsed * 0.8) * 0.08;
        ringMesh.rotation.z = elapsed * 0.2;
        particles.rotation.y = elapsed * 0.04;
      }

      renderer.render(scene, camera);
      if (!reducedMotion) {
        rafId = requestAnimationFrame(animate);
      }
    };

    if (reducedMotion) {
      animate(start);
    } else {
      rafId = requestAnimationFrame(animate);
    }

    onLoad?.();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      frontTex.dispose();
      backTex.dispose();
      planeGeo.dispose();
      frontMat.dispose();
      backMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      gridHelper.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      renderer.dispose();
    };
  }, [state, text, reducedMotion, onLoad]);

  return (
    <section
      ref={sectionRef}
      onPointerMove={(e) => {
        const rect = sectionRef.current?.getBoundingClientRect();
        if (!rect || !rect.width || !rect.height) return;
        mouse.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.current.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      }}
      className={`relative w-full min-h-[680px] flex flex-col justify-between bg-[#060713] text-[#f8fafc] overflow-hidden p-6 md:p-10 ${className}`}
      role="region"
      aria-label="Spatial 3D typography canvas"
      tabIndex={0}
    >
      {/* Subtle radial glow behind 3D stage */}
      <div
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(56, 189, 248, 0.16), rgba(129, 140, 248, 0.08) 38%, rgba(6, 7, 19, 0) 70%)',
        }}
        aria-hidden="true"
      />

      {/* Three.js Spatial Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full z-0"
        aria-hidden="true"
      />

      {/* Top Spatial HUD */}
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-4 pointer-events-none">
        <div className="flex items-center gap-3 font-mono text-[11px] tracking-[0.26em] uppercase text-[#7dd3fc]">
          <span className="w-2 h-2 rounded-full bg-[#38bdf8] shadow-[0_0_10px_#38bdf8]" />
          <span>THREE.JS // 3D SPATIAL LAYER</span>
        </div>

        <div className="flex flex-wrap items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={() => setShowGrid((g) => !g)}
            aria-pressed={showGrid}
            className="px-3 py-1 rounded text-[10px] font-mono tracking-[0.2em] uppercase border border-[#38bdf8]/40 bg-[#060713]/75 text-[#bae6fd] hover:border-[#38bdf8] cursor-pointer"
          >
            {showGrid ? 'Grid: On' : 'Grid: Off'}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="px-3 py-1 rounded text-[10px] font-mono tracking-[0.2em] uppercase border border-[#818cf8]/40 bg-[#060713]/75 text-[#c7d2fe] hover:border-[#818cf8] cursor-pointer"
          >
            Reset [R]
          </button>
          {(['idle', 'loading', 'empty', 'error'] as SState[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setState(s)}
              aria-pressed={state === s}
              className={`px-3 py-1 rounded text-[10px] font-mono tracking-[0.2em] uppercase border transition-colors cursor-pointer ${
                state === s
                  ? 'bg-[#38bdf8] text-[#060713] border-[#38bdf8] font-bold'
                  : 'bg-[#060713]/75 text-[#94a3b8] border-white/20 hover:text-white'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </header>

      {/* Non-idle / Error Overlays */}
      <div className="relative z-10 my-auto flex items-center justify-center pointer-events-none">
        {state === 'loading' && (
          <div className="pointer-events-auto px-8 py-8 rounded-2xl bg-[#060713]/85 border border-[#38bdf8]/40 backdrop-blur-md font-mono text-xs tracking-[0.26em] uppercase text-[#7dd3fc]">
            Rendering 3D spatial planes…
          </div>
        )}
        {state === 'empty' && (
          <div className="pointer-events-auto px-8 py-8 rounded-2xl bg-[#060713]/85 border border-white/20 backdrop-blur-md text-center font-mono text-sm text-[#cbd5e1]">
            <p className="mb-3">No spatial geometry mounted.</p>
            <button
              type="button"
              onClick={() => setState('idle')}
              className="px-4 py-1.5 rounded bg-[#38bdf8] text-[#060713] text-xs font-bold uppercase cursor-pointer"
            >
              Restore Scene
            </button>
          </div>
        )}
        {(state === 'error' || webglError) && (
          <div className="pointer-events-auto px-8 py-8 rounded-2xl bg-[#060713]/90 border border-[#fb7185]/60 backdrop-blur-md text-center font-mono text-sm text-[#fb7185]">
            <p className="mb-3">3D WebGL context unavailable.</p>
            <button
              type="button"
              onClick={() => {
                setWebglError(false);
                setState('idle');
              }}
              className="px-4 py-1.5 rounded border border-[#fb7185] text-xs uppercase cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}
      </div>

      {/* Bottom Orbit Controls Hint */}
      <footer className="relative z-10 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tracking-[0.22em] uppercase text-[#94a3b8] pointer-events-none">
        <span>ARROWS / WASD ORBIT · POINTER PARALLAX · R RESET · ESC CENTER</span>
        <span className="text-[#7dd3fc]">DUAL-DEPTH CANVAS TEXTURE</span>
      </footer>
    </section>
  );
}

export default SpatialTypography;
