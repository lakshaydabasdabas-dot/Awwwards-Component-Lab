/**
 * src/components/03-typography/COMP-256-RetroFuturism.tsx
 *
 * COMP-048 / COMP-256 — Retro-futurism Typography
 *
 * Synthwave / retro-futurist kinetic typography stage with a self-contained
 * Three.js WebGL horizon-grid shader, chrome gradient display type, CRT
 * scanline atmosphere, pointer-reactive chromatic tilt, and keyboard-first
 * state cycling (1-4 + Space scramble).
 */

import * as React from 'react';
import * as THREE from 'three';

type State = 'idle' | 'loading' | 'empty' | 'error';

interface COMP048RetroFuturismProps {
  className?: string;
  initialState?: State;
}

const HEADLINE = 'NEON_84';
const SUBHEAD = 'RETRO-FUTURISM // HORIZON SYNTHESIS';
const BODY =
  'Jack into the vector horizon. Chrome typography, laser perspective grids, and a warm CRT hum rendered live on the GPU. Move your cursor to bend the horizon field or trigger chromatic scramble.';

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const SYNTH_VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const SYNTH_FRAGMENT = `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform vec2 uResolution;
  uniform float uScramble;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  void main() {
    vec2 uv = vUv;
    vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
    vec2 p = (uv - 0.5) * aspect;
    vec2 m = (uMouse - 0.5) * 0.35;

    // Sky gradient: deep midnight violet to magenta horizon
    vec3 skyTop = vec3(0.025, 0.015, 0.075);
    vec3 skyMid = vec3(0.11, 0.03, 0.24);
    vec3 horizonGlow = vec3(1.0, 0.16, 0.52);
    vec3 cyanNeon = vec3(0.0, 0.94, 1.0);

    float horizonY = -0.08 + m.y * 0.14;
    float above = smoothstep(horizonY - 0.02, horizonY + 0.45, p.y);
    vec3 col = mix(skyMid, skyTop, clamp((p.y - horizonY) * 1.9, 0.0, 1.0));

    // Synthwave sun disc with horizontal scan slices
    vec2 sunCenter = vec2(m.x * 0.45, horizonY + 0.19);
    float dSun = length(p - sunCenter);
    float sunDisc = smoothstep(0.24, 0.232, dSun);
    float sliceFreq = sin((p.y - sunCenter.y) * 95.0 - uTime * 2.2);
    float sunMask = sunDisc * mix(1.0, step(-0.25, sliceFreq), smoothstep(sunCenter.y + 0.05, horizonY - 0.05, p.y));
    vec3 sunCol = mix(vec3(1.0, 0.18, 0.55), vec3(1.0, 0.82, 0.28), clamp((p.y - sunCenter.y + 0.22) / 0.44, 0.0, 1.0));
    col = mix(col, sunCol, sunMask * above);

    // Horizon bloom
    float hBloom = exp(-abs(p.y - horizonY) * 14.0);
    col += horizonGlow * hBloom * 0.55;

    // Perspective laser floor below horizon (GLSL1-safe anti-aliased grid)
    if (p.y < horizonY) {
      float depth = 0.22 / max(horizonY - p.y, 0.008);
      vec2 gridUv = vec2((p.x - m.x * 0.5) * depth, depth + uTime * 1.6);
      vec2 distToLine = abs(fract(gridUv * 0.95 - 0.5) - 0.5);
      float thickness = clamp(0.025 + depth * 0.008, 0.025, 0.16);
      float line = max(
        1.0 - smoothstep(0.0, thickness, distToLine.x),
        1.0 - smoothstep(0.0, thickness, distToLine.y)
      );
      float fade = exp(-depth * 0.085);
      vec3 floorBase = vec3(0.03, 0.015, 0.08);
      vec3 gridCol = mix(cyanNeon, horizonGlow, clamp(abs(p.x) * 0.85, 0.0, 1.0));
      col = mix(floorBase, gridCol, line * fade * 0.92);
      col += cyanNeon * hBloom * 0.25;
    }

    // Subtle CRT scanlines + glitch pulse
    float scanline = 0.92 + 0.08 * sin(uv.y * uResolution.y * 1.15);
    col *= scanline;
    if (uScramble > 0.5) {
      float band = step(0.86, hash(vec2(floor(uv.y * 42.0), floor(uTime * 18.0))));
      col += cyanNeon * band * 0.28;
    }

    // Vignette
    float vig = 1.0 - dot(uv - 0.5, uv - 0.5) * 0.85;
    col *= clamp(vig, 0.35, 1.0);

    gl_FragColor = vec4(col, 1.0);
  }
`;

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = React.useState(false);
  React.useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP048RetroFuturism({
  className = '',
  initialState = 'idle',
}: COMP048RetroFuturismProps) {
  const [state, setState] = React.useState<State>(initialState);
  const [scramble, setScramble] = React.useState(false);
  const [webglFallback, setWebglFallback] = React.useState(false);
  const [tilt, setTilt] = React.useState({ x: 0, y: 0 });
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const sectionRef = React.useRef<HTMLElement>(null);
  const mouseRef = React.useRef({ x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 });
  const scrambleRef = React.useRef(false);
  const reducedMotion = usePrefersReducedMotion();

  React.useEffect(() => {
    scrambleRef.current = scramble;
  }, [scramble]);

  // Keyboard state cycling & scramble toggle
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const map: Record<string, State> = {
        '1': 'idle',
        '2': 'loading',
        '3': 'empty',
        '4': 'error',
      };
      if (map[e.key]) {
        setState(map[e.key]);
        setScramble(false);
      } else if (e.key === ' ' || e.key === 'Enter') {
        if (document.activeElement?.tagName !== 'BUTTON') {
          e.preventDefault();
          setScramble((s) => !s);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Self-contained Three.js WebGL synthwave horizon shader
  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFallback(true);
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const w0 = canvas.clientWidth || 960;
    const h0 = canvas.clientHeight || 680;
    renderer.setSize(w0, h0, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uResolution: { value: new THREE.Vector2(w0, h0) },
        uScramble: { value: 0 },
      },
      vertexShader: SYNTH_VERTEX,
      fragmentShader: SYNTH_FRAGMENT,
      depthTest: false,
      depthWrite: false,
    });

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const geometry = new THREE.PlaneGeometry(2, 2);
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const resize = () => {
      const w = canvas.clientWidth || 960;
      const h = canvas.clientHeight || 680;
      renderer.setSize(w, h, false);
      material.uniforms.uResolution.value.set(w, h);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let disposed = false;
    let rafId = 0;
    const start = performance.now();

    const renderFrame = (now: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const m = mouseRef.current;
      m.x += (m.tx - m.x) * 0.1;
      m.y += (m.ty - m.y) * 0.1;
      material.uniforms.uTime.value = reducedMotion ? 1.2 : (now - start) / 1000;
      material.uniforms.uMouse.value.set(m.x, 1 - m.y);
      material.uniforms.uScramble.value = scrambleRef.current ? 1 : 0;
      renderer.render(scene, camera);
      if (!reducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    if (reducedMotion) {
      renderFrame(start);
    } else {
      rafId = requestAnimationFrame(renderFrame);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, [reducedMotion]);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const rect = sectionRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    mouseRef.current.tx = nx;
    mouseRef.current.ty = ny;
    if (!reducedMotion) {
      setTilt({ x: (nx - 0.5) * 14, y: (ny - 0.5) * 10 });
    }
  };

  const handlePointerLeave = () => {
    mouseRef.current.tx = 0.5;
    mouseRef.current.ty = 0.5;
    setTilt({ x: 0, y: 0 });
  };

  const displayHeadline = React.useMemo(() => {
    if (!scramble) return HEADLINE;
    const glyphs = '0123456789#$%&*';
    return HEADLINE.split('')
      .map((ch, idx) => (ch === '_' ? '_' : glyphs[(idx * 5 + 3) % glyphs.length]))
      .join('');
  }, [scramble]);

  return (
    <section
      ref={sectionRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative w-full min-h-[680px] flex flex-col justify-between bg-[#060411] text-[#e8f4ff] overflow-hidden select-none p-6 md:p-12 ${className}`}
      aria-label="Retro-futurism kinetic typography"
      role="region"
      tabIndex={0}
    >
      {/* WebGL Synthwave Horizon Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full z-0"
        aria-hidden="true"
      />

      {/* Fallback gradient if WebGL fails */}
      {webglFallback && (
        <div
          className="absolute inset-0 z-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 42%, rgba(255,42,133,0.35), rgba(6,4,17,0.96) 65%)',
          }}
          aria-hidden="true"
        />
      )}

      {/* Top Telemetry Bar */}
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-4 pointer-events-none">
        <div className="flex items-center gap-3 font-mono text-[11px] tracking-[0.28em] uppercase text-[#00f0ff]">
          <span className="inline-block w-2 h-2 rounded-full bg-[#ff2a85] shadow-[0_0_10px_#ff2a85]" />
          <span>SYS.84 // CHROMATIC VECTOR</span>
        </div>

        <div className="flex flex-wrap items-center gap-2 pointer-events-auto">
          {(['idle', 'loading', 'empty', 'error'] as State[]).map((s, idx) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setState(s);
                setScramble(false);
              }}
              aria-pressed={state === s}
              className={`px-3 py-1.5 text-[10px] font-mono tracking-[0.22em] uppercase border transition-colors cursor-pointer ${
                state === s
                  ? 'bg-[#00f0ff] text-[#060411] border-[#00f0ff] font-bold shadow-[0_0_18px_rgba(0,240,255,0.45)]'
                  : 'bg-[#060411]/70 text-[#b8d8f8] border-[#00f0ff]/30 hover:border-[#ff2a85] hover:text-white'
              }`}
            >
              {idx + 1}·{s}
            </button>
          ))}
        </div>
      </header>

      {/* Center Display Composition */}
      <main className="relative z-10 my-auto py-8 flex flex-col items-center text-center pointer-events-none">
        {state === 'loading' && (
          <div className="pointer-events-auto px-8 py-10 rounded-xl bg-[#060411]/85 border border-[#00f0ff]/40 backdrop-blur-md flex flex-col items-center gap-4">
            <div className="w-10 h-10 border-2 border-[#00f0ff] border-t-[#ff2a85] rounded-full animate-spin" />
            <p className="text-xs font-mono tracking-[0.3em] uppercase text-[#00f0ff]">
              Synchronizing CRT Vector Grid…
            </p>
          </div>
        )}

        {state === 'empty' && (
          <div className="pointer-events-auto px-8 py-10 rounded-xl bg-[#060411]/85 border border-[#ff2a85]/40 backdrop-blur-md flex flex-col items-center gap-4 max-w-md">
            <p className="text-xs font-mono tracking-[0.3em] uppercase text-[#ff2a85]">
              CARRIER SIGNAL LOST
            </p>
            <p className="text-sm text-[#cbd5e1]">
              Horizon buffer cleared. Restore the live synthwave transmission.
            </p>
            <button
              type="button"
              onClick={() => setState('idle')}
              className="px-5 py-2 text-xs font-mono tracking-[0.24em] uppercase bg-[#00f0ff] text-[#060411] font-bold cursor-pointer"
            >
              Restore Signal
            </button>
          </div>
        )}

        {state === 'error' && (
          <div className="pointer-events-auto px-8 py-10 rounded-xl bg-[#060411]/90 border border-[#ff2a85] backdrop-blur-md flex flex-col items-center gap-3 max-w-md shadow-[0_0_36px_rgba(255,42,133,0.3)]">
            <p className="text-xs font-mono tracking-[0.3em] uppercase text-[#ff2a85] font-bold">
              CRT_FAIL_048 // VECTOR COLLAPSE
            </p>
            <p className="text-sm text-[#f1f5f9]">
              Vertical sync destabilized. Re-lock oscillator to resume.
            </p>
            <button
              type="button"
              onClick={() => setState('idle')}
              className="mt-2 px-5 py-2 text-xs font-mono tracking-[0.24em] uppercase border border-[#ff2a85] text-[#ff2a85] hover:bg-[#ff2a85] hover:text-white transition-colors cursor-pointer"
            >
              Re-Lock Grid
            </button>
          </div>
        )}

        {state === 'idle' && (
          <div className="max-w-4xl mx-auto flex flex-col items-center">
            <div
              className="relative"
              style={{
                transform: reducedMotion
                  ? 'none'
                  : `perspective(900px) rotateY(${tilt.x * 0.55}deg) rotateX(${-tilt.y * 0.55}deg)`,
                transition: 'transform 120ms ease-out',
              }}
            >
              <span
                aria-hidden="true"
                className="block text-[clamp(3.6rem,11vw,7.5rem)] font-black italic tracking-tighter leading-none text-[#ff2a85]/70 translate-x-[4px] translate-y-[3px] blur-[0.5px]"
              >
                {displayHeadline}
              </span>
              <h1
                className="absolute inset-0 text-[clamp(3.6rem,11vw,7.5rem)] font-black italic tracking-tighter leading-none text-transparent bg-clip-text"
                style={{
                  backgroundImage:
                    'linear-gradient(180deg, #ffffff 0%, #c8f3ff 48%, #00f0ff 56%, #ff2a85 100%)',
                  filter: 'drop-shadow(0 0 22px rgba(0, 240, 255, 0.45))',
                }}
              >
                {displayHeadline}
              </h1>
            </div>

            <div className="mt-5 flex items-center gap-3">
              <span className="w-14 h-[2px] bg-[#00f0ff] shadow-[0_0_10px_#00f0ff]" />
              <p className="text-xs md:text-sm font-mono tracking-[0.38em] uppercase text-[#8ceeff]">
                {SUBHEAD}
              </p>
              <span className="w-14 h-[2px] bg-[#ff2a85] shadow-[0_0_10px_#ff2a85]" />
            </div>

            <p className="mt-6 max-w-xl px-5 py-4 rounded-xl bg-[#060411]/65 border border-[#00f0ff]/20 backdrop-blur-sm font-mono text-xs md:text-sm leading-relaxed text-[#dbeafe]">
              {BODY}
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3 pointer-events-auto">
              <button
                type="button"
                onClick={() => setScramble((s) => !s)}
                aria-pressed={scramble}
                className={`px-6 py-2.5 text-xs font-mono font-bold tracking-[0.25em] uppercase border transition-all cursor-pointer ${
                  scramble
                    ? 'bg-[#ff2a85] text-white border-[#ff2a85] shadow-[0_0_24px_rgba(255,42,133,0.55)]'
                    : 'bg-[#060411]/80 text-[#00f0ff] border-[#00f0ff]/60 hover:bg-[#00f0ff] hover:text-[#060411]'
                }`}
              >
                {scramble ? 'Stabilize Signal [Space]' : 'Trigger Glitch [Space]'}
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Keyboard & Telemetry Footer */}
      <footer className="relative z-10 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#00f0ff]/20 text-[10px] font-mono tracking-[0.25em] uppercase text-[#93c5fd] pointer-events-none">
        <span>KEYS 1–4: STATES · SPACE: CHROMATIC GLITCH</span>
        <span>POINTER: HORIZON PARALLAX</span>
      </footer>
    </section>
  );
}

export default COMP048RetroFuturism;
