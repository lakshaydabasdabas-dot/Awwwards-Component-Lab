import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-217 — God-Level Maximalist Visual System: "ChromaticPulse"
 *
 * Awwwards SOTY / FWA-caliber experimental component demonstrating:
 *   • Bespoke Three.js gradient-mesh shader (animated, responsive)
 *   • Reactive Canvas 2D fluid particle field with pointer repulsion
 *   • SVG turbulence/gooey displacement filter overlay
 *   • Asymmetric Swiss typography kinetics & interactive mosaic layers
 *   • Real interactive / loading / empty / error states + keyboard navigation
 *   • Zero-prop standalone mounting for live showcase
 */

interface COMP217Props {
  className?: string;
  status?: 'idle' | 'loading' | 'empty' | 'error';
  onAction?: (detail: Record<string, unknown>) => void;
}

// <----INSERT YOUR GALLERY ITEMS----->
const TILES = [
  { id: 'a', title: 'LAYER ONE', subtitle: 'CHROMATIC FIELD', hue: '#ff006e' },
  { id: 'b', title: 'LAYER TWO', subtitle: 'VIOLENT BLOOM', hue: '#8338ec' },
  { id: 'c', title: 'LAYER THREE', subtitle: 'CYBER WAVE', hue: '#3a86ff' },
  { id: 'd', title: 'LAYER FOUR', subtitle: 'NEON DEPTH', hue: '#06d6a0' },
  { id: 'e', title: 'LAYER FIVE', subtitle: 'SOLAR FLARE', hue: '#ffbe0b' },
  { id: 'f', title: 'LAYER SIX', subtitle: 'VOID PULSE', hue: '#ef233c' },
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

const GradientVertexShader = `
  varying vec2 vUv;
  varying vec3 vPosition;
  void main() {
    vUv = uv;
    vPosition = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const GradientFragmentShader = `
  uniform float uTime;
  uniform vec2 uCursor;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  varying vec2 vUv;
  varying vec3 vPosition;
  void main() {
    float t = sin(uTime * 0.55 + vPosition.y * 1.4) * 0.5 + 0.5;
    vec3 color = mix(uColorA, uColorB, t);
    color = mix(color, uColorC, sin(uTime * 0.8 + vPosition.x * 1.6) * 0.5 + 0.5);
    float d = distance(vUv, uCursor);
    color += vec3(0.28, 0.16, 0.35) * exp(-d * 2.2);
    color += 0.08 * sin(vUv.x * 28.0 + uTime) * cos(vUv.y * 28.0 + uTime);
    gl_FragColor = vec4(color * 0.55, 0.92);
  }
`;

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export default function COMP217GodLevelMaximalist({
  className,
  status = 'idle',
  onAction,
}: COMP217Props) {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const reduced = useReducedMotion();
  const [focusedId, setFocusedId] = useState<string | null>('a');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [cursor, setCursor] = useState({ x: 0.5, y: 0.5 });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const threeRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef({ x: 0.5, y: 0.5 });
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;

  useEffect(() => {
    if (!isScrollMode) return;
    const idx = Math.min(TILES.length - 1, Math.floor(scrollProgress * TILES.length));
    setFocusedId(TILES[idx].id);
    cursorRef.current = {
      x: 0.2 + scrollProgress * 0.6,
      y: 0.5 + Math.sin(scrollProgress * Math.PI * 2) * 0.25,
    };
  }, [isScrollMode, scrollProgress]);

  // Three.js chromatic gradient shader — initialized once
  useEffect(() => {
    const container = threeRef.current;
    if (!container) return;

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.z = 1;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.inset = '0';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const geometry = new THREE.PlaneGeometry(2, 2, 32, 32);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uCursor: { value: new THREE.Vector2(0.5, 0.5) },
        uColorA: { value: new THREE.Color(0xff006e) },
        uColorB: { value: new THREE.Color(0x8338ec) },
        uColorC: { value: new THREE.Color(0x3a86ff) },
      },
      vertexShader: GradientVertexShader,
      fragmentShader: GradientFragmentShader,
      transparent: true,
    });
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const onResize = () => {
      renderer.setSize(Math.max(1, container.clientWidth), Math.max(1, container.clientHeight));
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
        material.uniforms.uTime.value += dt * 0.04;
        material.uniforms.uCursor.value.set(cursorRef.current.x, 1 - cursorRef.current.y);
      }
      renderer.render(scene, camera);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Canvas 2D particle field with pointer repulsion — ref-driven cursor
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

    const particles = Array.from({ length: 85 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.0005,
      vy: (Math.random() - 0.5) * 0.0005,
      size: Math.random() * 2.5 + 1.2,
      hue: Math.random() * 360,
      life: Math.random(),
    }));

    let disposed = false;
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      if (disposed) return;
      const dt = Math.min((now - last) / 16, 2);
      last = now;
      ctx.clearRect(0, 0, w, h);

      const px = cursorRef.current.x;
      const py = cursorRef.current.y;

      for (const p of particles) {
        if (!reducedRef.current) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          const dx = px - p.x;
          const dy = py - p.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 0.001;
          if (dist < 0.16) {
            const force = (0.16 - dist) / 0.16;
            p.x -= (dx / dist) * force * 0.002 * dt;
            p.y -= (dy / dist) * force * 0.002 * dt;
          }
          if (p.x < 0 || p.x > 1) p.vx *= -1;
          if (p.y < 0 || p.y > 1) p.vy *= -1;
          p.life += 0.002 * dt;
        }
        ctx.fillStyle = `hsla(${(p.hue + p.life * 40) % 360}, 85%, 65%, ${0.45 + 0.2 * Math.sin(p.life * 4)})`;
        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, p.size, 0, Math.PI * 2);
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
        setFocusedId(null);
        return;
      }
      const ids = TILES.map((t) => t.id);
      const idx = focusedId ? ids.indexOf(focusedId) : -1;
      let next = idx;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        next = (idx + 1) % ids.length;
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        next = (idx - 1 + ids.length) % ids.length;
      }
      if (next !== idx) setFocusedId(ids[next]);
    },
    [focusedId]
  );

  const stateContent = useMemo(() => {
    if (status === 'loading') {
      return (
        <div className="relative z-20 flex flex-col items-center justify-center flex-1 text-center p-8">
          <div className="relative w-16 h-16 mb-5">
            <svg className="w-full h-full animate-spin text-[#ff006e]" viewBox="0 0 24 24">
              <circle className="stroke-current stroke-2" cx="12" cy="12" r="10" fill="none" strokeLinecap="round" strokeDasharray="40 20" />
            </svg>
          </div>
          <h3 className="text-2xl font-bold tracking-tight text-white mb-2">ASSEMBLING CHROMATIC FIELD</h3>
          <p className="text-slate-300 tracking-[0.15em] text-xs font-mono">Loading maximalist shaders & particle systems…</p>
        </div>
      );
    }
    if (status === 'empty') {
      return (
        <div className="relative z-20 flex flex-col items-center justify-center flex-1 text-center p-8">
          <h3 className="text-2xl font-bold tracking-tight text-white mb-2">FIELD VOID</h3>
          <p className="text-slate-300 tracking-[0.15em] text-xs font-mono">No layers to display. The mosaic awaits activation.</p>
          <button
            type="button"
            onClick={() => onAction?.({ action: 'reset' })}
            className="mt-6 px-6 py-2 bg-white/10 hover:bg-white/20 border border-white/25 rounded-full text-white text-xs tracking-widest transition-all"
          >
            INITIALIZE MOSAIC
          </button>
        </div>
      );
    }
    if (status === 'error') {
      return (
        <div className="relative z-20 flex flex-col items-center justify-center flex-1 text-center p-8">
          <div className="w-14 h-14 rounded-full border-2 border-red-400 flex items-center justify-center mb-4">
            <span className="text-red-400 font-bold text-xl">!</span>
          </div>
          <h3 className="text-2xl font-bold tracking-tight text-white mb-2">SHADER BREACH</h3>
          <p className="text-slate-300 tracking-[0.15em] text-xs font-mono">A chromatic layer failed to render.</p>
          <button
            type="button"
            onClick={() => onAction?.({ action: 'retry' })}
            className="mt-6 px-6 py-2 bg-white/10 hover:bg-white/20 border border-white/25 rounded-full text-white text-xs tracking-widest transition-all"
          >
            REINITIALIZE
          </button>
        </div>
      );
    }
    return null;
  }, [status, onAction]);

  const scrollPct = Math.round(scrollProgress * 100);

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative w-full min-h-[250vh] overflow-x-clip bg-[#050507]' : 'relative w-full'}
    >
    <section
      className={[
        isScrollMode
          ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] overflow-hidden w-full bg-[#050507] text-white selection:bg-[#ff006e]/30 flex flex-col'
          : 'relative overflow-hidden w-full min-h-[700px] bg-[#050507] text-white selection:bg-[#ff006e]/30 flex flex-col',
        className,
      ].join(' ')}
      onPointerMove={handlePointerMove}
      onKeyDown={handleKey}
      tabIndex={0}
      role="region"
      aria-label="God-level maximalist chromatic mosaic visual system"
    >
      <svg className="absolute w-0 h-0 pointer-events-none" aria-hidden="true">
        <defs>
          <filter id="gooey" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="12" result="blur" />
            <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -8" result="gooey" />
            <feBlend in="SourceGraphic" in2="gooey" />
          </filter>
        </defs>
      </svg>

      {/* z-0 WebGL & Canvas2D layers so visible over section bg */}
      <div ref={threeRef} className="absolute inset-0 w-full h-full z-0 opacity-85 pointer-events-none" aria-hidden="true" />
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 opacity-75 pointer-events-none" aria-hidden="true" />

      {stateContent ? (
        stateContent
      ) : (
        <div className="relative z-10 flex-1 w-full p-6 md:p-10 flex flex-col justify-between gap-6">
          {/* Masthead */}
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[10px] font-mono uppercase tracking-[0.3em] text-pink-300 mb-1">
                {isScrollMode
                  ? `SCROLL · ${String(scrollPct).padStart(2, '0')}% · ${TILES.find((t) => t.id === focusedId)?.title ?? 'LAYER'}`
                  : 'MAXIMALIST CHROMATIC SYSTEM · COMP-217'}
              </p>
              <h1 className="text-4xl md:text-6xl font-black tracking-tighter text-white leading-none">
                CHROMATIC<span className="text-transparent bg-clip-text bg-gradient-to-r from-[#ff006e] via-[#8338ec] to-[#3a86ff]">PULSE</span>
              </h1>
            </div>
            <div className="text-[11px] font-mono uppercase tracking-widest px-3 py-1.5 rounded-full bg-black/50 border border-white/20 text-slate-200">
              ACTIVE: {focusedId ? TILES.find((t) => t.id === focusedId)?.title : 'NONE'}
            </div>
          </div>

          {/* 6 Maximalist Mosaic Tiles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {TILES.map((tile) => {
              const isFocused = focusedId === tile.id;
              const isHovered = hoveredId === tile.id;
              return (
                <button
                  key={tile.id}
                  type="button"
                  onMouseEnter={() => setHoveredId(tile.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => {
                    const next = focusedId === tile.id ? null : tile.id;
                    setFocusedId(next);
                    onAction?.({ action: 'select', id: next });
                  }}
                  aria-pressed={isFocused}
                  aria-label={`${tile.title}: ${tile.subtitle}`}
                  className={[
                    'relative text-left overflow-hidden group cursor-pointer select-none min-h-[205px] p-6 rounded-[22px]',
                    'border backdrop-blur-md transition-all duration-300 ease-out flex flex-col justify-between',
                    isFocused
                      ? 'border-white/60 bg-[#090910]/80 shadow-[0_0_40px_rgba(255,255,255,0.18)]'
                      : 'border-white/20 bg-[#08080e]/65 hover:border-white/40 hover:bg-[#0d0d16]/75',
                  ].join(' ')}
                  style={{
                    transform: reduced
                      ? 'none'
                      : `scale(${isFocused ? 1.03 : isHovered ? 1.02 : 1}) rotate(${isFocused ? -1 : isHovered ? 1 : 0}deg)`,
                  }}
                >
                  <div className="relative z-10">
                    <span
                      className="inline-block mb-3 px-2.5 py-0.5 rounded text-[10px] font-bold tracking-widest uppercase bg-black/50 border border-white/15"
                      style={{ color: tile.hue }}
                    >
                      {tile.subtitle}
                    </span>
                    <h3 className="text-2xl md:text-3xl font-black tracking-tighter text-white leading-none">
                      {tile.title}
                    </h3>
                  </div>

                  <div className="relative z-10 pt-4">
                    <div className="h-[1px] w-16 bg-white/30 mb-3" />
                    <p className="text-xs text-slate-200 leading-relaxed">
                      Chromatic gradient system with shader-driven pulse and fluid particle repulsion.
                    </p>
                  </div>

                  <div
                    className="absolute -bottom-8 -right-8 w-36 h-36 rounded-full opacity-55 group-hover:opacity-80 transition-opacity duration-500 pointer-events-none"
                    style={{
                      background: `radial-gradient(circle, ${tile.hue}88, transparent 70%)`,
                      filter: 'url(#gooey)',
                    }}
                  />
                </button>
              );
            })}
          </div>

          {/* Footer status bar */}
          <div className="pt-4 border-t border-white/15 flex flex-wrap justify-between items-center gap-3 text-[10px] font-mono uppercase tracking-widest text-slate-300">
            <span>← → NAVIGATE LAYERS · ESC CLEAR</span>
            <span>WEBGL SHADER MESH + 85 REPULSIVE PARTICLES</span>
          </div>
        </div>
      )}

      {!reduced && !isScrollMode && (
        <div
          className="absolute pointer-events-none z-30 w-4 h-4 rounded-full bg-white/85 mix-blend-difference shadow-[0_0_16px_rgba(255,255,255,0.6)]"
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
