import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

/**
 * COMP-208 Retro-Futurism — Bauhaus Cream / Cobalt style world
 *
 * Retro-futuristic interface: CRT scanlines + curvature distortion, oscilloscope
 * sweep, geometric chrome primitives, variable-width monospace typography with
 * clamp, and a Three.js wireframe kinetic geometry. Procedural only — no images.
 * Frame-0 mount, zero props, keyboard ARIA, prefers-reduced-motion, 390px mobile.
 *
 * Palette: Bauhaus Cream #FFFDF7 / Cobalt #2563EB / chrome silver #CBD5E1.
 * Never uses the showcase dark-lime chrome.
 */

interface COMP208Props {
  className?: string;
  accentColor?: string;
  reducedMotion?: boolean;
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const DEFAULTS = {
  bg: '#fffdf7',
  accent: '#2563eb',
  chrome: '#cbd5e1',
  ink: '#111827',
} as const;

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function COMP_208_RetroFuturism({
  className = '',
  accentColor = DEFAULTS.accent,
  reducedMotion: propReducedMotion,
}: COMP208Props): React.ReactElement {
  const threeStageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const raf2dRef = useRef<number>(0);
  const raf3dRef = useRef<number>(0);
  const boostRef = useRef<boolean>(false);
  const pointerTargetRef = useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = useRef({ x: 0.5, y: 0.5 });

  const handlePointerMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current.x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    pointerTargetRef.current.y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    pointerTargetRef.current.active = true;
  }, []);

  const handlePointerLeave = useCallback(() => {
    pointerTargetRef.current.active = false;
  }, []);
  const [harmonicBoost, setHarmonicBoost] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reduced =
    propReducedMotion ??
    (typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  useEffect(() => {
    boostRef.current = harmonicBoost;
  }, [harmonicBoost]);

  // Canvas 2D CRT oscilloscope sweep + scanlines
  const initCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    const size = {
      width: Math.max(canvas.parentElement?.clientWidth ?? 520, 280),
      height: Math.max(canvas.parentElement?.clientHeight ?? 340, 220),
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.parentElement?.getBoundingClientRect();
      size.width = Math.max(rect?.width ?? 520, 280);
      size.height = Math.max(rect?.height ?? 340, 220);
      canvas.width = Math.floor(size.width * dpr);
      canvas.height = Math.floor(size.height * dpr);
      canvas.style.width = `${size.width}px`;
      canvas.style.height = `${size.height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    window.addEventListener('resize', resize, { passive: true });
    resize();

    let phase = 0;
    let last = performance.now();
    let smooth2dX = 0.5;
    let smooth2dY = 0.5;

    const drawFrame = (dt: number) => {
      const { width, height } = size;
      const mult = boostRef.current ? 2.1 : 1.0;
      if (!reduced) {
        phase += dt * 0.055 * mult;
        const ptr = pointerTargetRef.current;
        const tx = ptr.active ? ptr.x : 0.5;
        const ty = ptr.active ? ptr.y : 0.5;
        smooth2dX += (tx - smooth2dX) * 0.08;
        smooth2dY += (ty - smooth2dY) * 0.08;
      }
      const ox = smooth2dX - 0.5;
      const oy = smooth2dY - 0.5;

      ctx.clearRect(0, 0, width, height);

      // Phosphor grid lines
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.lineWidth = 1;
      const stepX = width / 8;
      const stepY = height / 6;
      for (let gx = stepX; gx < width; gx += stepX) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, height);
        ctx.stroke();
      }
      for (let gy = stepY; gy < height; gy += stepY) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
        ctx.stroke();
      }

      // Scanlines
      ctx.strokeStyle = 'rgba(2, 6, 23, 0.25)';
      for (let y = 0; y < height; y += 4) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Primary oscilloscope trace (cobalt-cyan glow)
      const midY = height * (0.52 + oy * 0.14);
      const amp = (boostRef.current ? 46 : 32) * (1 + Math.abs(ox) * 0.35);
      const freqShift = ox * 1.4;
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.32)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      for (let x = 0; x <= width; x += 4) {
        const nx = (x / width) * Math.PI * 4;
        const y =
          midY +
          Math.sin(nx + phase * 1.4 + freqShift) * amp +
          Math.cos(nx * 2.2 - phase * 0.9) * (amp * 0.35);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.strokeStyle = '#60a5fa';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Secondary harmonic trace
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let x = 0; x <= width; x += 6) {
        const nx = (x / width) * Math.PI * 3;
        const y = midY + Math.cos(nx - phase * 1.1 - freqShift * 0.7) * (amp * 0.55);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Retro telemetry nodes along trace
      ctx.fillStyle = '#93c5fd';
      for (let i = 0; i < 11; i++) {
        const bx = (i / 10) * (width - 28) + 14;
        const nx = (bx / width) * Math.PI * 4;
        const by =
          midY +
          Math.sin(nx + phase * 1.4 + freqShift) * amp +
          Math.cos(nx * 2.2 - phase * 0.9) * (amp * 0.35);
        ctx.beginPath();
        ctx.arc(bx, by, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const animate = (now: number) => {
      if (disposed) return;
      const dt = Math.min((now - last) / 16.67, 1.5);
      last = now;
      drawFrame(dt);
      raf2dRef.current = requestAnimationFrame(animate);
    };

    drawFrame(0.5);
    if (!reduced) {
      raf2dRef.current = requestAnimationFrame(animate);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(raf2dRef.current);
      window.removeEventListener('resize', resize);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [reduced]);

  // Three.js kinetic chrome wireframe geometry inside dedicated stage card
  const initThree = useCallback(() => {
    const container = threeStageRef.current;
    if (!container) return;
    try {
      let disposed = false;
      const width = container.clientWidth || 440;
      const height = container.clientHeight || 340;

      // <----3D-DESIGN OF YOUR CHOICE----->
      const scene2 = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 50);
      camera.position.set(0, 0, 5.2);

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setClearColor(0x000000, 0);
      renderer.domElement.style.cssText =
        'position:absolute; inset:0; width:100%; height:100%; display:block; z-index:0; pointer-events:none;';
      container.appendChild(renderer.domElement);

      // <----3D-DESIGN OF YOUR CHOICE----->
      const geometry = new THREE.IcosahedronGeometry(1.55, 1);
      const material = new THREE.MeshBasicMaterial({
        color: 0x2563eb,
        wireframe: true,
        transparent: true,
        opacity: 0.42,
      });
      const mesh = new THREE.Mesh(geometry, material);
      scene2.add(mesh);

      // <----3D-DESIGN OF YOUR CHOICE----->
      const edges = new THREE.EdgesGeometry(geometry);
      const lineMat = new THREE.LineBasicMaterial({
        color: 0x1d4ed8,
        transparent: true,
        opacity: 0.72,
      });
      const line = new THREE.LineSegments(edges, lineMat);
      scene2.add(line);

      // <----3D-DESIGN OF YOUR CHOICE----->
      const outerGeo = new THREE.OctahedronGeometry(2.05, 0);
      const outerEdges = new THREE.EdgesGeometry(outerGeo);
      const outerMat = new THREE.LineBasicMaterial({
        color: 0x64748b,
        transparent: true,
        opacity: 0.45,
      });
      const outerLine = new THREE.LineSegments(outerEdges, outerMat);
      scene2.add(outerLine);

      let t = 0;
      let last = performance.now();

      const stepFrame = (dt: number) => {
        const mult = boostRef.current ? 1.9 : 1.0;
        if (!reduced) {
          const ptr = pointerTargetRef.current;
          const sm = smoothPointerRef.current;
          const tx = ptr.active ? ptr.x : 0.5;
          const ty = ptr.active ? ptr.y : 0.5;
          sm.x += (tx - sm.x) * 0.08;
          sm.y += (ty - sm.y) * 0.08;
          const ox = sm.x - 0.5;
          const oy = sm.y - 0.5;

          t += dt * 0.015 * mult;
          mesh.rotation.x = Math.sin(t * 0.7) * 0.55 + oy * 0.65;
          mesh.rotation.y = t * 0.8 + ox * 0.85;
          mesh.rotation.z = Math.cos(t * 0.4) * 0.35;
          line.rotation.copy(mesh.rotation);
          outerLine.rotation.y = -t * 0.45 - ox * 0.5;
          outerLine.rotation.x = t * 0.25 + oy * 0.4;
          camera.position.set(ox * 0.55, -oy * 0.4, 5.2);
          camera.lookAt(0, 0, 0);
        }
        renderer.render(scene2, camera);
      };

      const animate = (now: number) => {
        if (disposed || renderer.getContext().isContextLost()) return;
        const dt = Math.min((now - last) / 16.67, 1.5);
        last = now;
        stepFrame(dt);
        raf3dRef.current = requestAnimationFrame(animate);
      };

      const handleResize = () => {
        const w = container.clientWidth || 440;
        const h = container.clientHeight || 340;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener('resize', handleResize, { passive: true });

      stepFrame(0.5);
      if (!reduced) {
        raf3dRef.current = requestAnimationFrame(animate);
      }

      return () => {
        disposed = true;
        cancelAnimationFrame(raf3dRef.current);
        window.removeEventListener('resize', handleResize);
        geometry.dispose();
        edges.dispose();
        outerGeo.dispose();
        outerEdges.dispose();
        material.dispose();
        lineMat.dispose();
        outerMat.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Three.js init failed');
    }
  }, [reduced]);

  useEffect(() => {
    const cCleanup = initCanvas();
    const tCleanup = initThree();
    return () => {
      cCleanup && cCleanup();
      tCleanup && tCleanup();
    };
  }, [initCanvas, initThree]);

  if (error) {
    return (
      <div
        className={`min-h-[620px] w-full overflow-x-clip bg-[#fffdf7] text-[#111827] flex items-center justify-center p-8 font-mono text-sm ${className}`}
        role="alert"
        aria-live="polite"
      >
        <p>Retro-Futurism interface could not initialize: {error}</p>
      </div>
    );
  }

  return (
    <div
      onPointerMove={handlePointerMove}
      onMouseMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onMouseLeave={handlePointerLeave}
      className={`relative min-h-[640px] w-full overflow-x-hidden bg-[#fffdf7] text-[#111827] ${className}`}
      role="region"
      aria-label="Retro-futurism interface"
      data-preview-ready="true"
      tabIndex={-1}
    >
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute top-0 left-1/4 w-48 h-48 bg-[#2563eb]/15 rounded-full blur-[120px]"
          style={{ transform: 'translate(-50%, -50%)' }}
        />
        <div
          className="absolute bottom-0 right-1/4 w-64 h-64 bg-[#7c3aed]/10 rounded-full blur-[140px]"
          style={{ transform: 'translate(50%, 50%)' }}
        />
      </div>

      <main className="relative z-10 w-full max-w-6xl mx-auto px-6 py-8 flex flex-col">
        <header className="text-center mb-10 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#2563eb]/40 bg-[#2563eb]/10 text-[#2563eb] font-mono text-xs tracking-widest uppercase mb-4">
            RETRO<span className="w-px h-3 bg-[#2563eb]/30 mx-1" />FUTURE
          </div>
          <h1
            className="text-[#111827] leading-none tracking-tighter font-display"
            style={{ fontSize: 'clamp(2rem, 6.5vw, 4.5rem)', letterSpacing: '-0.05em' }}
          >
            Retro<span style={{ color: accentColor }}>Futurism</span>
          </h1>
          <p
            className="mt-3 text-[#4b5563] font-mono"
            style={{ fontSize: 'clamp(0.85rem, 1.8vw, 0.98rem)', lineHeight: 1.65 }}
          >
            CRT scanlines, oscilloscope sweep, geometric chrome wireframe and
            Bauhaus geometry — a procedural retro-future interface.
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          {/* Left card: Live CRT Oscilloscope monitor */}
          <div className="relative h-[340px] rounded-3xl overflow-hidden border border-[#2563eb]/35 bg-[#0c1324] shadow-xl">
            <canvas
              ref={canvasRef}
              className="absolute inset-0 w-full h-full block"
              aria-label="Retro oscilloscope sweep canvas"
              role="img"
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle at center, transparent 45%, rgba(2, 6, 23, 0.55) 100%)',
              }}
              aria-hidden="true"
            />
            <div className="relative z-10 pointer-events-none h-full flex flex-col justify-between p-6 text-[11px] font-mono uppercase tracking-widest text-[#93c5fd]">
              <div className="flex justify-between items-center">
                <span>CRT // CH-01</span>
                <span>{harmonicBoost ? '2.1x Harmonic' : '60Hz Lock'}</span>
              </div>
              <div className="flex justify-between items-center text-[#cbd5e1]/80">
                <span>Oscilloscope Trace</span>
                <span>Scanline CRT</span>
              </div>
            </div>
          </div>

          {/* Right card: Three.js Chrome Wireframe + Bauhaus typography */}
          <div
            ref={threeStageRef}
            className="relative h-[340px] rounded-3xl overflow-hidden border border-[#2563eb]/25 bg-[#f8fafc] shadow-xl flex flex-col justify-between p-7"
          >
            <div className="relative z-10 flex justify-between items-center text-[#2563eb] font-mono text-xs tracking-widest uppercase">
              <span>geometry / kinetic</span>
              <span>COMP-208</span>
            </div>

            <div className="relative z-10 bg-[#fffdf7]/86 backdrop-blur-[3px] p-5 rounded-2xl border border-[#2563eb]/20">
              <h2
                className="text-[#111827] font-serif leading-tight mb-2"
                style={{ fontSize: 'clamp(1.4rem, 3.5vw, 2.2rem)' }}
              >
                Chrome <span style={{ color: accentColor }}>wireframe</span>
              </h2>
              <p className="text-[#374151] font-mono text-xs md:text-sm leading-relaxed mb-4">
                Icosahedron wireframe rotates in real time, rendered with pure
                WebGL geometry — no textures, no images.
              </p>
              <div className="flex items-center justify-between">
                <div className="flex gap-2">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className={`w-2.5 h-2.5 rounded-full ${i % 2 === 0 ? 'bg-[#2563eb]' : 'bg-[#cbd5e1]'}`}
                      aria-hidden="true"
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setHarmonicBoost((v) => !v)}
                  aria-pressed={harmonicBoost}
                  className="px-3.5 py-1.5 rounded-full border border-[#2563eb]/40 bg-[#2563eb]/10 text-[#2563eb] hover:bg-[#2563eb] hover:text-white transition-colors font-mono text-[11px] uppercase tracking-wider cursor-pointer"
                >
                  {harmonicBoost ? 'Reset Gain' : 'Boost Sweep'}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-4 text-xs text-[#4b5563]/75 font-mono">
          <span>{reduced ? 'Reduced motion active' : 'CRT sweep • wireframe spin'}</span>
          <span>Canvas 2D sweep</span>
          <span>Three.js wireframe</span>
          <span>Zero props • frame 0</span>
        </div>
      </main>
    </div>
  );
}

export default COMP_208_RetroFuturism;
