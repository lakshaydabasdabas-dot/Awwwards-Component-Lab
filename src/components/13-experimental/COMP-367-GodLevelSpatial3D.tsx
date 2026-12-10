import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-220 — God-Level Spatial & 3D Interface: "OrbitalDepth"
 *
 * Spatial 3D interface with:
 *   • Three.js orbital camera + torus-knot geometry with custom Fresnel rim shader
 *   • Canvas 2D depth-particle field with pointer repulsion
 *   • Asymmetric Swiss typography + spring card elevation
 *   • Real idle / loading / empty / error states + keyboard navigation
 *   • Zero-prop standalone mounting
 */

interface COMP220Props {
  className?: string;
  status?: 'idle' | 'loading' | 'empty' | 'error';
  onAction?: (detail: Record<string, unknown>) => void;
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const SPHERES = [
  { id: 's1', label: 'CORE X', role: 'ORBITAL PRIME', hue: '#3a86ff', dist: 2.2 },
  { id: 's2', label: 'CORE Y', role: 'ORBITAL SECONDARY', hue: '#06d6a0', dist: 3.1 },
  { id: 's3', label: 'CORE Z', role: 'ORBITAL TERTIARY', hue: '#ffbe0b', dist: 4.0 },
  { id: 's4', label: 'CORE W', role: 'ORBITAL VOID', hue: '#ef233c', dist: 4.9 },
];

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(mq.matches);
    setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

const TorusFragmentShader = `
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vNormal;
  void main() {
    vec3 n = normalize(vNormal);
    float lit = dot(n, normalize(vec3(0.5, 1.0, 0.8)));
    vec3 base = vec3(0.06, 0.12, 0.28);
    vec3 glow = vec3(0.25, 0.72, 1.0) * pow(max(lit, 0.0), 2.2);
    float rim = pow(1.0 - max(dot(n, vec3(0.0, 0.0, 1.0)), 0.0), 2.5);
    vec3 color = base + glow + vec3(0.45, 0.25, 0.85) * rim;
    color += 0.12 * sin(vUv.x * 12.0 + uTime) * cos(vUv.y * 12.0 + uTime);
    gl_FragColor = vec4(color, 0.92);
  }
`;

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export default function COMP220GodLevelSpatial3D({
  className,
  status = 'idle',
  onAction,
}: COMP220Props) {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const reduced = useReducedMotion();
  const [cursor, setCursor] = useState({ x: 0.5, y: 0.5 });
  const [focused, setFocused] = useState<string | null>('s1');

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const threeRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef({ x: 0.5, y: 0.5 });
  const isScrollRef = useRef(isScrollMode);
  const scrollProgressRef = useRef(0);
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;
  isScrollRef.current = isScrollMode;
  scrollProgressRef.current = scrollProgress;
  const focusedRef = useRef<string | null>(focused);
  focusedRef.current = focused;

  useEffect(() => {
    if (!isScrollMode) return;
    const idx = Math.min(SPHERES.length - 1, Math.floor(scrollProgress * SPHERES.length));
    setFocused(SPHERES[idx].id);
    cursorRef.current = { x: 0.2 + scrollProgress * 0.6, y: 0.5 + Math.cos(scrollProgress * Math.PI * 2) * 0.22 };
  }, [isScrollMode, scrollProgress]);

  // Three.js spatial scene — initialized once
  useEffect(() => {
    const container = threeRef.current;
    if (!container) return;

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(52, w / h, 0.1, 100);
    camera.position.set(0, 0, 8.2);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.inset = '0';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const knotGeo = new THREE.TorusKnotGeometry(1.5, 0.44, 120, 24);
    const knotMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        void main() {
          vUv = uv;
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: TorusFragmentShader,
      transparent: true,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const knot = new THREE.Mesh(knotGeo, knotMat);
    scene.add(knot);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const sphereGeo = new THREE.SphereGeometry(0.28, 28, 28);
    const sphereMeshes: { mesh: THREE.Mesh; id: string; dist: number; speed: number; offset: number }[] = [];
    SPHERES.forEach((s, i) => {
      const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(s.hue) });
      const m = new THREE.Mesh(sphereGeo, mat);
      scene.add(m);
      sphereMeshes.push({ mesh: m, id: s.id, dist: s.dist * 0.85, speed: 0.0007 + i * 0.00025, offset: i * 1.6 });
    });

    const onResize = () => {
      const rw = Math.max(1, container.clientWidth);
      const rh = Math.max(1, container.clientHeight);
      camera.aspect = rw / rh;
      camera.updateProjectionMatrix();
      renderer.setSize(rw, rh);
    };
    window.addEventListener('resize', onResize);

    let disposed = false;
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const dt = Math.min((now - last) / 16, 2);
      last = now;
      if (!reducedRef.current) {
        knot.rotation.x += 0.004 * dt;
        knot.rotation.y += 0.006 * dt;
        knotMat.uniforms.uTime.value += dt * 0.04;
        const sp = isScrollRef.current ? scrollProgressRef.current : 0;
        camera.position.x += ((cursorRef.current.x - 0.5) * 2.2 - camera.position.x) * 0.06;
        camera.position.y += ((0.5 - cursorRef.current.y) * 1.5 - camera.position.y) * 0.06;
        camera.position.z += ((8.2 - sp * 2.4) - camera.position.z) * 0.06;
        camera.lookAt(0, 0, 0);
        sphereMeshes.forEach(({ mesh, id, dist, speed, offset }) => {
          const t = now * speed + offset;
          mesh.position.set(Math.cos(t) * dist, Math.sin(t * 0.7) * dist * 0.55, Math.sin(t) * dist * 0.8);
          mesh.scale.setScalar(focusedRef.current === id ? 1.55 : 1.0);
        });
      }
      renderer.render(scene, camera);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      knotGeo.dispose();
      knotMat.dispose();
      sphereGeo.dispose();
      sphereMeshes.forEach(({ mesh }) => (mesh.material as THREE.Material).dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Canvas 2D depth particle field — ref-driven cursor
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 1;
    let h = 1;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, canvas.clientWidth);
      h = Math.max(1, canvas.clientHeight);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const particles = Array.from({ length: 80 }, () => ({
      x: Math.random(),
      y: Math.random(),
      z: Math.random(),
      vx: (Math.random() - 0.5) * 0.00035,
      vy: (Math.random() - 0.5) * 0.00035,
      size: Math.random() * 2 + 0.8,
      hue: 195 + Math.random() * 140,
    }));

    let disposed = false;
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      if (disposed) return;
      const dt = Math.min((now - last) / 16, 2);
      last = now;
      ctx.clearRect(0, 0, w, h);

      const cx = cursorRef.current.x;
      const cy = cursorRef.current.y;

      for (const p of particles) {
        if (!reducedRef.current) {
          p.x += p.vx * dt * (1 + p.z);
          p.y += p.vy * dt * (1 + p.z);
          if (p.x < 0 || p.x > 1) p.vx *= -1;
          if (p.y < 0 || p.y > 1) p.vy *= -1;
          const dx = cx - p.x;
          const dy = cy - p.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 0.001;
          if (dist < 0.16) {
            const force = (0.16 - dist) / 0.16;
            p.x -= (dx / dist) * force * 0.0014 * dt;
            p.y -= (dy / dist) * force * 0.0014 * dt;
          }
        }
        const alpha = 0.28 + 0.45 * (1 - p.z);
        ctx.fillStyle = `hsla(${p.hue}, 90%, 66%, ${alpha})`;
        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, p.size * (0.9 + p.z), 0, Math.PI * 2);
        ctx.fill();
      }
      if (!reducedRef.current) {
        raf = requestAnimationFrame(loop);
      }
    };
    raf = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const next = {
      x: (e.clientX - rect.left) / (rect.width || 1),
      y: (e.clientY - rect.top) / (rect.height || 1),
    };
    cursorRef.current = next;
    setCursor(next);
  }, []);

  const handleKey = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFocused(null);
        return;
      }
      const ids = SPHERES.map((s) => s.id);
      const idx = focused ? ids.indexOf(focused) : -1;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        setFocused(ids[(idx + 1) % ids.length]);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setFocused(ids[(idx - 1 + ids.length) % ids.length]);
      }
    },
    [focused]
  );

  const stateContent = useMemo(() => {
    if (status === 'loading') {
      return (
        <div className="relative z-20 flex flex-col items-center justify-center flex-1 text-center text-blue-300 p-8">
          <div className="w-16 h-16 mb-5 border-2 border-blue-400/30 border-t-blue-400 rounded-full animate-spin" />
          <h3 className="text-2xl font-bold tracking-tight text-blue-200 mb-2">SPATIAL RENDERING</h3>
          <p className="text-blue-300/75 text-xs tracking-widest">Initializing WebGL geometry & orbital camera…</p>
        </div>
      );
    }
    if (status === 'empty') {
      return (
        <div className="relative z-20 flex flex-col items-center justify-center flex-1 text-center text-blue-300 p-8">
          <h3 className="text-2xl font-bold tracking-tight text-blue-200 mb-2">DEPTH VOID</h3>
          <p className="text-blue-300/70 text-xs tracking-widest">No spatial layers detected. Awaiting orbital insertion.</p>
          <button
            type="button"
            onClick={() => onAction?.({ action: 'reset' })}
            className="mt-6 px-6 py-2 border border-blue-400/40 hover:bg-blue-500/15 text-blue-200 text-xs tracking-widest transition-all"
          >
            INSERT ORBIT
          </button>
        </div>
      );
    }
    if (status === 'error') {
      return (
        <div className="relative z-20 flex flex-col items-center justify-center flex-1 text-center text-red-400 p-8">
          <div className="w-14 h-14 rounded-full border-2 border-red-400 flex items-center justify-center mb-4 text-red-400 font-bold text-xl">!</div>
          <h3 className="text-2xl font-bold tracking-tight text-red-200 mb-2">SPATIAL BREACH</h3>
          <p className="text-red-300/75 text-xs tracking-widest">WebGL context lost. Depth field collapsed.</p>
          <button
            type="button"
            onClick={() => onAction?.({ action: 'retry' })}
            className="mt-6 px-6 py-2 border border-red-400/50 hover:bg-red-500/15 text-red-200 text-xs tracking-widest transition-all"
          >
            RESTORE CONTEXT
          </button>
        </div>
      );
    }
    return null;
  }, [status, onAction]);

  const activeSphere = SPHERES.find((s) => s.id === focused);

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative w-full min-h-[250vh] overflow-x-clip bg-[#04060d]' : 'relative w-full'}
    >
    <section
      className={[
        isScrollMode
          ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-hidden bg-[#04060d] text-white selection:bg-[#3a86ff]/30 flex flex-col'
          : 'relative overflow-hidden w-full min-h-[700px] bg-[#04060d] text-white selection:bg-[#3a86ff]/30 flex flex-col',
        className,
      ].join(' ')}
      onPointerMove={handlePointerMove}
      onKeyDown={handleKey}
      tabIndex={0}
      role="region"
      aria-label="God-level spatial 3D orbital interface"
    >
      <svg className="absolute w-0 h-0 pointer-events-none" aria-hidden="true">
        <defs>
          <filter id="spatialDistort" x="-30%" y="-30%" width="160%" height="160%">
            <feTurbulence type="turbulence" baseFrequency="0.012" numOctaves="3" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="10" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>

      {/* z-0 WebGL + Canvas2D spatial layers */}
      <div ref={threeRef} className="absolute inset-0 w-full h-full z-0 pointer-events-none" aria-hidden="true" />
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 pointer-events-none" aria-hidden="true" />

      {stateContent ? (
        stateContent
      ) : (
        <div className="relative z-10 flex-1 w-full p-6 md:p-12 flex flex-col justify-between gap-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-4xl md:text-6xl font-black tracking-tighter text-white leading-none">
                ORBITAL<span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-300 via-cyan-400 to-purple-400">DEPTH</span>
              </h1>
              <p className="mt-2 text-blue-300/85 text-xs tracking-[0.28em] uppercase font-mono">
                {isScrollMode
                  ? `SCROLL · ${String(Math.round(scrollProgress * 100)).padStart(2, '0')}% · ${activeSphere?.label ?? 'ORBIT'}`
                  : 'SPATIAL 3D INTERFACE · ORBITAL CAMERA v4.1 · Z-AXIS Ω'}
              </p>
            </div>
            <div className="px-3.5 py-1.5 rounded-full border border-blue-400/35 bg-[#060c1a]/75 text-xs font-mono text-blue-200">
              {activeSphere ? `${activeSphere.label} · Z=${activeSphere.dist.toFixed(1)}` : 'ORBIT FREE'}
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-5 max-w-6xl w-full mx-auto">
            {SPHERES.map((sphere) => {
              const isFocused = focused === sphere.id;
              return (
                <button
                  key={sphere.id}
                  type="button"
                  onMouseEnter={() => setFocused(sphere.id)}
                  onClick={() => {
                    const next = focused === sphere.id ? null : sphere.id;
                    setFocused(next);
                    onAction?.({ action: 'focus', sphere: next });
                  }}
                  aria-pressed={isFocused}
                  aria-label={`Orbital sphere ${sphere.label}: ${sphere.role}`}
                  className={[
                    'relative text-left overflow-hidden group cursor-pointer select-none',
                    'border rounded-[32px] p-6 bg-[#060b16]/60 backdrop-blur-md transition-all duration-300',
                    isFocused
                      ? 'border-blue-300/75 shadow-[0_0_36px_rgba(58,134,255,0.28)] bg-[#0b152a]/75'
                      : 'border-white/15 hover:border-white/35 hover:bg-[#091224]/70',
                  ].join(' ')}
                  style={{
                    transform: reduced ? 'none' : `scale(${isFocused ? 1.05 : 1}) rotate(${isFocused ? 1.5 : 0}deg)`,
                  }}
                >
                  <div
                    className="w-4 h-4 rounded-full mb-4"
                    style={{ background: sphere.hue, boxShadow: `0 0 16px ${sphere.hue}` }}
                  />
                  <h3 className="text-lg font-bold tracking-tight text-white">{sphere.label}</h3>
                  <p className="mt-1 text-[11px] text-blue-200/80 tracking-widest uppercase font-mono">
                    {sphere.role}
                  </p>
                  <div className="mt-4 h-[1px] w-16 bg-white/25" />
                  <p className="mt-2 text-xs text-slate-300 leading-snug">
                    Orbital depth {sphere.dist.toFixed(1)} · spatial layer active
                  </p>
                </button>
              );
            })}
          </div>

          <div
            className="pt-4 border-t border-white/15 overflow-hidden"
            style={{ clipPath: 'polygon(0 0, 100% 0, 100% 85%, 94% 100%, 0 100%)' }}
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-xs text-slate-300 tracking-widest uppercase font-mono">
                Z-AXIS POSITION: {focused ? 'LOCKED' : 'DRIFTING'} · ← → ORBIT STEP
              </span>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div
                    key={i}
                    className={`w-1.5 h-3.5 bg-blue-400/80 rounded-full ${reduced ? '' : 'animate-pulse'}`}
                    style={{ animationDelay: `${i * 0.1}s` }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {!reduced && !isScrollMode && (
        <div
          className="absolute pointer-events-none z-30 w-3 h-3 rounded-full bg-blue-300/90 shadow-[0_0_18px_rgba(58,134,255,0.7)]"
          style={{
            left: `${cursor.x * 100}%`,
            top: `${cursor.y * 100}%`,
            transform: 'translate(-50%, -50%)',
          }}
          aria-hidden="true"
        />
      )}
    </section>
    </div>
  );
}
