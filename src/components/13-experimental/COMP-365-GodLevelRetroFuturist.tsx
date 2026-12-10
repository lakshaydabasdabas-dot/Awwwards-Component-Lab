import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-218 — God-Level Retro-Futurism: "NeonTerminal"
 *
 * Retro-futurist terminal interface with:
 *   • Three.js CRT scanline & chromatic phosphor shader
 *   • Canvas 2D particle data-stream field
 *   • SVG turbulence displacement (signal glitch)
 *   • Monospace Swiss typography kinetics + live terminal log output
 *   • Real idle / loading / empty / error states + keyboard support
 *   • Zero-prop standalone mounting
 */

interface COMP218Props {
  className?: string;
  status?: 'idle' | 'loading' | 'empty' | 'error';
  onAction?: (detail: Record<string, unknown>) => void;
}

// <----INSERT YOUR BUTTON / CTA DESIGN----->
const COMMANDS = [
  { id: 'init', label: 'INITIALIZE SECTOR 7', hint: 'boot --retro', output: 'SECTOR 7 MOUNTED · 60HZ PHOSPHOR SYNC' },
  { id: 'scan', label: 'SCAN NEON GRID', hint: 'scan --freq=60', output: '128 SUBCARRIER NODES LOCKED · SNR 44dB' },
  { id: 'link', label: 'LINK CYBERNETIC NODE', hint: 'link --node=alpha', output: 'ALPHA UPLINK ACTIVE · LATENCY 0.4ms' },
  { id: 'void', label: 'ENTER VOID ZONE', hint: 'void --depth=9', output: 'HORIZON BUFFER ENGAGED · DEPTH 9.0' },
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

const CRTFragmentShader = `
  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uCursor;
  varying vec2 vUv;
  void main() {
    vec2 uv = vUv;
    float scan = sin(uv.y * uResolution.y * 0.4 + uTime * 3.0) * 0.5 + 0.5;
    scan = smoothstep(0.6, 1.0, scan);
    float sweep = exp(-abs(fract(uv.y - uTime * 0.12) - 0.5) * 18.0) * 0.16;
    float chroma = sin((uv.x + uTime * 0.25) * 80.0) * 0.02;
    vec3 phosphor = vec3(0.03 + chroma, 0.12 + sweep, 0.06 - chroma);
    float noise = fract(sin(dot(uv + fract(uTime * 0.1), vec2(12.9898, 78.233))) * 43758.5453);
    phosphor += vec3(0.02, 0.06, 0.03) * noise;
    float cursorGlow = exp(-distance(uv, uCursor) * 4.5) * 0.22;
    phosphor += vec3(0.25, 0.18, 0.04) * cursorGlow;
    float vig = clamp(1.1 - length(uv - 0.5) * 0.9, 0.25, 1.0);
    phosphor *= vig * (1.0 - scan * 0.22);
    gl_FragColor = vec4(phosphor, 0.92);
  }
`;

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export default function COMP218GodLevelRetroFuturist({
  className,
  status = 'idle',
  onAction,
}: COMP218Props) {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const reduced = useReducedMotion();
  const [activeCmd, setActiveCmd] = useState<string | null>(COMMANDS[0].id);
  const [cursor, setCursor] = useState({ x: 0.5, y: 0.5 });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const threeRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef({ x: 0.5, y: 0.5 });
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;

  useEffect(() => {
    if (!isScrollMode) return;
    const idx = Math.min(COMMANDS.length - 1, Math.floor(scrollProgress * COMMANDS.length));
    setActiveCmd(COMMANDS[idx].id);
    cursorRef.current = { x: 0.2 + scrollProgress * 0.6, y: 0.5 + Math.sin(scrollProgress * Math.PI * 2) * 0.22 };
  }, [isScrollMode, scrollProgress]);

  // Three.js CRT phosphor scanline shader — initialized once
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
    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uResolution: { value: new THREE.Vector2(w, h) },
        uCursor: { value: new THREE.Vector2(0.5, 0.5) },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = vec4(position, 1.0); }
      `,
      fragmentShader: CRTFragmentShader,
      transparent: true,
    });
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const onResize = () => {
      const rw = Math.max(1, container.clientWidth);
      const rh = Math.max(1, container.clientHeight);
      material.uniforms.uResolution.value.set(rw, rh);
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
        material.uniforms.uTime.value += dt * 0.04;
      }
      material.uniforms.uCursor.value.set(cursorRef.current.x, 1 - cursorRef.current.y);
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

  // Canvas 2D data-stream particle field — separate RAF & ref-driven cursor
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

    const streams = Array.from({ length: 28 }, (_, idx) => ({
      x: (idx + 0.5) / 28,
      y: Math.random(),
      vy: 0.0012 + Math.random() * 0.0018,
      len: Math.random() * 75 + 35,
      hue: idx % 3 === 0 ? 42 : 155 + Math.random() * 30,
    }));

    let disposed = false;
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      if (disposed) return;
      const dt = Math.min((now - last) / 16, 2);
      last = now;
      ctx.clearRect(0, 0, w, h);

      for (const s of streams) {
        if (!reducedRef.current) {
          s.y += s.vy * dt;
          if (s.y > 1.15) {
            s.y = -0.15;
          }
        }
        const xPx = s.x * w;
        const yPx = s.y * h;
        ctx.fillStyle = `hsla(${s.hue}, 95%, 60%, 0.14)`;
        ctx.fillRect(xPx - 1, yPx - s.len, 2, s.len);
        ctx.fillStyle = `hsla(${s.hue}, 100%, 72%, 0.7)`;
        ctx.fillRect(xPx - 1.5, yPx - 4, 3, 4);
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
        setActiveCmd(null);
        return;
      }
      const ids = COMMANDS.map((c) => c.id);
      const idx = activeCmd ? ids.indexOf(activeCmd) : -1;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        setActiveCmd(ids[(idx + 1) % ids.length]);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        setActiveCmd(ids[(idx - 1 + ids.length) % ids.length]);
      }
    },
    [activeCmd]
  );

  const stateContent = useMemo(() => {
    if (status === 'loading') {
      return (
        <div className="relative z-20 flex flex-col items-center justify-center flex-1 text-center text-amber-300 p-8">
          <div className="w-24 h-1 mb-6 bg-amber-500/20 relative overflow-hidden">
            <div className="w-1/2 h-full bg-amber-400 animate-pulse" />
          </div>
          <h3 className="text-2xl font-mono font-bold tracking-tighter text-amber-200 mb-2">BOOTING NEON TERMINAL</h3>
          <p className="text-amber-300/75 text-xs tracking-widest">Loading CRT shaders & data-stream buffers…</p>
        </div>
      );
    }
    if (status === 'empty') {
      return (
        <div className="relative z-20 flex flex-col items-center justify-center flex-1 text-center text-amber-300 p-8">
          <h3 className="text-2xl font-mono font-bold tracking-tighter text-amber-200 mb-2">TERMINAL VOID</h3>
          <p className="text-amber-300/70 text-xs tracking-widest">No commands available. Awaiting carrier signal.</p>
          <button
            type="button"
            onClick={() => onAction?.({ action: 'reset' })}
            className="mt-6 px-6 py-2 border border-amber-500/40 hover:bg-amber-500/15 text-amber-200 text-xs font-mono tracking-widest transition-all"
          >
            REBOOT TERMINAL
          </button>
        </div>
      );
    }
    if (status === 'error') {
      return (
        <div className="relative z-20 flex flex-col items-center justify-center flex-1 text-center text-red-400 p-8">
          <div className="w-14 h-14 rounded-full border-2 border-red-400 flex items-center justify-center mb-4 text-red-400 font-bold text-xl">!</div>
          <h3 className="text-2xl font-mono font-bold tracking-tighter text-red-200 mb-2">SIGNAL LOST</h3>
          <p className="text-red-300/75 text-xs tracking-widest">Retro-futurist interface breach detected.</p>
          <button
            type="button"
            onClick={() => onAction?.({ action: 'retry' })}
            className="mt-6 px-6 py-2 border border-red-400/50 hover:bg-red-500/15 text-red-200 text-xs font-mono tracking-widest transition-all"
          >
            REESTABLISH LINK
          </button>
        </div>
      );
    }
    return null;
  }, [status, onAction]);

  const currentCmd = COMMANDS.find((c) => c.id === activeCmd) ?? COMMANDS[0];

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative w-full min-h-[250vh] overflow-x-clip bg-[#050505]' : 'relative w-full'}
    >
    <section
      className={[
        isScrollMode
          ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-hidden bg-[#050505] text-amber-100 selection:bg-[#ffbe0b]/30 font-mono flex flex-col'
          : 'relative overflow-hidden w-full min-h-[700px] bg-[#050505] text-amber-100 selection:bg-[#ffbe0b]/30 font-mono flex flex-col',
        className,
      ].join(' ')}
      onPointerMove={handlePointerMove}
      onKeyDown={handleKey}
      tabIndex={0}
      role="region"
      aria-label="God-level retro-futurist neon terminal"
    >
      <svg className="absolute w-0 h-0 pointer-events-none" aria-hidden="true">
        <defs>
          <filter id="glitch" x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence type="turbulence" baseFrequency="0.025" numOctaves="2" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="5" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>

      {/* z-0 WebGL CRT + Canvas 2D streams */}
      <div ref={threeRef} className="absolute inset-0 w-full h-full z-0 pointer-events-none" aria-hidden="true" />
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 pointer-events-none" aria-hidden="true" />

      {stateContent ? (
        stateContent
      ) : (
        <div className="relative z-10 flex-1 w-full p-6 md:p-12 flex flex-col justify-between gap-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-4xl md:text-6xl font-black tracking-tighter text-amber-300 leading-none drop-shadow-[0_0_12px_rgba(255,190,11,0.35)]">
                NEON<span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-orange-400 to-rose-400">TERMINAL</span>
              </h1>
              <p className="mt-2 text-amber-300/80 text-xs tracking-[0.25em] uppercase">
                {isScrollMode
                  ? `SCROLL · ${String(Math.round(scrollProgress * 100)).padStart(2, '0')}% · ${currentCmd.hint}`
                  : 'RETRO-FUTURIST CYBERNETIC INTERFACE · v7.03 · SECTOR Ω'}
              </p>
            </div>
            <div className="px-3 py-1.5 border border-emerald-400/40 bg-black/60 text-emerald-300 text-[11px] tracking-widest">
              CRT PHOSPHOR LOCKED
            </div>
          </div>

          <div className="flex flex-col gap-3">
            {COMMANDS.map((cmd) => {
              const isActive = activeCmd === cmd.id;
              return (
                <button
                  key={cmd.id}
                  type="button"
                  onMouseEnter={() => setActiveCmd(cmd.id)}
                  onClick={() => {
                    setActiveCmd(cmd.id);
                    onAction?.({ action: 'command', id: cmd.id, hint: cmd.hint });
                  }}
                  aria-pressed={isActive}
                  className={[
                    'relative text-left overflow-hidden group cursor-pointer select-none',
                    'border rounded-xl px-5 py-4 transition-all duration-200 backdrop-blur-sm',
                    isActive
                      ? 'border-amber-400 shadow-[0_0_26px_rgba(255,190,11,0.22)] bg-amber-500/15'
                      : 'border-amber-500/25 bg-black/55 hover:border-amber-400/60 hover:bg-black/75',
                  ].join(' ')}
                  style={{
                    transform: reduced ? 'none' : `translateX(${isActive ? 8 : 0}px)`,
                  }}
                >
                  <div className="flex flex-wrap justify-between items-center gap-3">
                    <span className="text-amber-300 text-xs font-bold tracking-widest uppercase">
                      $ {cmd.hint}
                    </span>
                    <div className="text-right">
                      <span className="block text-lg md:text-xl font-black text-amber-100 tracking-tight">
                        {cmd.label}
                      </span>
                      {isActive && (
                        <span className="block text-[11px] text-emerald-300 mt-1">
                          &gt; {cmd.output}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="pt-4 border-t border-amber-500/20 flex flex-wrap justify-between items-center gap-4">
            <div className="text-xs text-amber-200/85 tracking-widest uppercase">
              READY: {currentCmd.hint} // STATUS: {status.toUpperCase()}
            </div>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className={`w-1.5 h-3.5 bg-amber-400/80 rounded ${reduced ? '' : 'animate-pulse'}`}
                  style={{ animationDelay: `${i * 0.15}s` }}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {!reduced && !isScrollMode && (
        <div
          className="absolute pointer-events-none z-30 w-3 h-3 rounded-full bg-amber-300/90 shadow-[0_0_15px_rgba(255,190,11,0.7)]"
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
