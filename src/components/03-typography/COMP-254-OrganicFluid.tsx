/**
 * src/components/03-typography/COMP-254-OrganicFluid.tsx
 *
 * COMP-254 — Organic and Fluid Layouts Typography
 * Botanical mineral paper palette with a live Canvas 2D fluid vortex
 * particle field (visible at z-0, non-occluded), paired with a local
 * Three.js WebGL liquid headline shader (zero innerHTML mutation).
 */

import * as React from 'react';
import * as THREE from 'three';

type State = 'idle' | 'loading' | 'empty' | 'error';

interface COMP046OrganicFluidProps {
  className?: string;
  initialState?: State;
}

const HEADLINE = 'ORGANIC';
const SUBHEAD = 'Type that flows.';
const BODY =
  'These letterforms behave like ink in water — drawn by gentle currents, ' +
  'disturbed by your cursor, and settling back into quiet equilibrium.';

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const STANZAS = ['ink in water', 'current', 'drift', 'settle', 'bloom'];

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const FLUID_VERTEX = `
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uPointer;
  uniform float uReduced;

  void main() {
    vUv = uv;
    vec3 pos = position;
    if (uReduced < 0.5) {
      float ripple = sin(uTime * 1.4 + uv.x * 4.5 + uv.y * 3.0) * 0.035;
      float cursorDist = clamp(1.0 - length(uPointer - (uv * 2.0 - 1.0)), 0.0, 1.0);
      pos.z += ripple + cursorDist * 0.06;
    }
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const FLUID_FRAGMENT = `
  varying vec2 vUv;
  uniform sampler2D uMap;
  uniform float uTime;
  uniform vec3 uGlowColor;
  uniform float uReduced;

  void main() {
    vec2 uv = vUv;
    float t = uReduced > 0.5 ? 0.0 : uTime;
    vec2 flow = vec2(sin(uv.y * 6.0 + t * 1.3), cos(uv.x * 5.0 - t)) * (uReduced > 0.5 ? 0.0 : 0.004);
    vec4 tex = texture2D(uMap, clamp(uv + flow, 0.0, 1.0));
    float aura = exp(-length(uv - 0.5) * 3.4);
    vec3 col = mix(uGlowColor * 0.4, tex.rgb + uGlowColor * 0.16 * aura, tex.a);
    float alpha = clamp(tex.a + aura * 0.08, 0.0, 1.0);
    gl_FragColor = vec4(col, alpha);
  }
`;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
function OrganicShaderHeadline({
  text,
  reducedMotion,
  pointerRef,
}: {
  text: string;
  reducedMotion: boolean;
  pointerRef: React.MutableRefObject<{ normX: number; normY: number }>;
}) {
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const reducedRef = React.useRef(reducedMotion);
  reducedRef.current = reducedMotion;

  React.useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return undefined;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch {
      return undefined;
    }

    let disposed = false;
    let raf = 0;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.z = 1;

    const textCanvas = document.createElement('canvas');
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const tCtx = textCanvas.getContext('2d');
    const texture = new THREE.CanvasTexture(textCanvas);

    const drawTextTexture = (w: number, h: number) => {
      if (!tCtx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      textCanvas.width = Math.max(Math.floor(w * dpr), 1);
      textCanvas.height = Math.max(Math.floor(h * dpr), 1);
      tCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      tCtx.clearRect(0, 0, w, h);
      const fontSize = Math.max(36, Math.min(92, (w * 0.78) / Math.max(text.length * 0.62, 1)));
      tCtx.font = `800 ${fontSize}px Inter, ui-sans-serif, system-ui, sans-serif`;
      tCtx.textAlign = 'center';
      tCtx.textBaseline = 'middle';
      tCtx.fillStyle = '#14221a';
      tCtx.fillText(text, w / 2, h / 2);
      texture.needsUpdate = true;
    };

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: texture },
        uTime: { value: 0 },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uGlowColor: { value: new THREE.Color('#10b981') },
        uReduced: { value: reducedRef.current ? 1 : 0 },
      },
      vertexShader: FLUID_VERTEX,
      fragmentShader: FLUID_FRAGMENT,
      transparent: true,
      depthWrite: false,
    });

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const geometry = new THREE.PlaneGeometry(2, 2, 28, 14);
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const updateSize = () => {
      const w = Math.max(host.clientWidth, 1);
      const h = Math.max(host.clientHeight, 1);
      const aspect = w / h;
      camera.left = -aspect;
      camera.right = aspect;
      camera.top = 1;
      camera.bottom = -1;
      camera.updateProjectionMatrix();
      mesh.scale.set(aspect, 1, 1);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      drawTextTexture(w, h);
    };
    updateSize();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateSize) : null;
    ro?.observe(host);
    window.addEventListener('resize', updateSize);

    const start = performance.now();
    const animate = (now: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      material.uniforms.uTime.value = (now - start) / 1000;
      material.uniforms.uPointer.value.set(pointerRef.current.normX, -pointerRef.current.normY);
      material.uniforms.uReduced.value = reducedRef.current ? 1 : 0;
      renderer.render(scene, camera);
      if (!reducedRef.current && !disposed) {
        raf = requestAnimationFrame(animate);
      }
    };
    animate(performance.now());

    return () => {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener('resize', updateSize);
      texture.dispose();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, [text, reducedMotion, pointerRef]);

  return (
    <div ref={hostRef} className="relative w-full h-36 md:h-44 overflow-hidden">
      <canvas ref={canvasRef} className="block w-full h-full" aria-label={text} />
    </div>
  );
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP046OrganicFluid({
  className = '',
  initialState = 'idle',
}: COMP046OrganicFluidProps) {
  const [state, setState] = React.useState<State>(initialState);
  const [activeStanza, setActiveStanza] = React.useState(0);
  const [scramble, setScramble] = React.useState(false);
  const [reducedMotion, setReducedMotion] = React.useState(false);

  const sectionRef = React.useRef<HTMLElement | null>(null);
  const fluidCanvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const pointerRef = React.useRef({ x: -9999, y: -9999, normX: 0, normY: 0 });

  React.useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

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
      }
      if (e.key === ' ') {
        e.preventDefault();
        setScramble((s) => !s);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Full-stage non-occluded Canvas 2D botanical fluid particle field
  React.useEffect(() => {
    const canvas = fluidCanvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section || state !== 'idle') return undefined;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let disposed = false;
    let raf = 0;
    let w = Math.max(section.clientWidth, 1);
    let h = Math.max(section.clientHeight, 1);

    const resize = () => {
      w = Math.max(section.clientWidth, 1);
      h = Math.max(section.clientHeight, 1);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(section);
    window.addEventListener('resize', resize);

    const pts = Array.from({ length: 48 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.7,
      vy: (Math.random() - 0.5) * 0.7,
      r: 2 + Math.random() * 3.5,
      phase: Math.random() * Math.PI * 2,
    }));

    let time = 0;
    const loop = () => {
      if (disposed) return;
      time += 0.014;
      ctx.clearRect(0, 0, w, h);

      // Gentle botanical current ribbons
      ctx.strokeStyle = 'rgba(21, 128, 61, 0.14)';
      ctx.lineWidth = 1.25;
      for (let curve = 0; curve < 3; curve++) {
        ctx.beginPath();
        const baseY = h * (0.28 + curve * 0.22);
        for (let x = 0; x <= w; x += 24) {
          const y = baseY + Math.sin(x * 0.005 + time + curve * 1.4) * 32;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      const mx = pointerRef.current.x;
      const my = pointerRef.current.y;

      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        if (!reducedMotion) {
          p.vx += Math.cos(time + p.phase) * 0.015;
          p.vy += Math.sin(time * 0.8 + p.phase) * 0.015;
          if (mx > -100) {
            const dx = mx - p.x;
            const dy = my - p.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 180 && dist > 2) {
              // Subtle swirl vortex
              const f = (1 - dist / 180) * 0.14;
              p.vx += (dx / dist) * f - (dy / dist) * f * 0.45;
              p.vy += (dy / dist) * f + (dx / dist) * f * 0.45;
            }
          }
          p.vx *= 0.96;
          p.vy *= 0.96;
          p.x += p.vx;
          p.y += p.vy;

          if (p.x < 0) p.x = w;
          if (p.x > w) p.x = 0;
          if (p.y < 0) p.y = h;
          if (p.y > h) p.y = 0;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(16, 185, 129, 0.26)';
        ctx.fill();
      }

      // Organic meniscus connections
      ctx.strokeStyle = 'rgba(21, 128, 61, 0.15)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const dist = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
          if (dist < 95) {
            ctx.moveTo(pts[i].x, pts[i].y);
            ctx.lineTo(pts[j].x, pts[j].y);
          }
        }
      }
      ctx.stroke();

      if (!reducedMotion && !disposed) {
        raf = requestAnimationFrame(loop);
      }
    };
    loop();

    return () => {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, [reducedMotion, state]);

  const handlePointerMove = React.useCallback((e: React.PointerEvent<HTMLElement>) => {
    const rect = sectionRef.current?.getBoundingClientRect();
    if (!rect) return;
    pointerRef.current.x = e.clientX - rect.left;
    pointerRef.current.y = e.clientY - rect.top;
    pointerRef.current.normX = (pointerRef.current.x / Math.max(rect.width, 1)) * 2 - 1;
    pointerRef.current.normY = (pointerRef.current.y / Math.max(rect.height, 1)) * 2 - 1;
  }, []);

  const handlePointerLeave = React.useCallback(() => {
    pointerRef.current.x = -9999;
    pointerRef.current.y = -9999;
    pointerRef.current.normX = 0;
    pointerRef.current.normY = 0;
  }, []);

  const scrambleText = (text: string): string =>
    text
      .split('')
      .map(() => String.fromCharCode(65 + Math.floor(Math.random() * 26)))
      .join('');

  const displayHeadline = React.useMemo(
    () => (scramble ? scrambleText(HEADLINE) : HEADLINE),
    [scramble]
  );

  return (
    <section
      ref={sectionRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative w-full min-h-[680px] bg-[#f3f5ee] text-[#14221a] overflow-hidden select-none flex flex-col justify-between ${className}`}
      aria-label="Organic fluid kinetic typography"
      role="region"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === '1') setState('idle');
        if (e.key === '2') setState('loading');
        if (e.key === '3') setState('empty');
        if (e.key === '4') setState('error');
        if (e.key === ' ') {
          e.preventDefault();
          setScramble((s) => !s);
        }
      }}
    >
      {/* Canvas 2D fluid vortex background at z-0 (visible over outer section bg) */}
      <canvas ref={fluidCanvasRef} className="absolute inset-0 w-full h-full z-0 block" aria-hidden="true" />

      {/* Top botanical masthead */}
      <header className="relative z-10 pointer-events-none flex items-center justify-between px-6 md:px-12 pt-7 pb-4 border-b border-[#14221a]/12 font-mono text-[10px] tracking-[0.28em] uppercase text-[#15803d]">
        <span>FLUID FIELD // BOTANICAL INK</span>
        <button
          type="button"
          onClick={() => setScramble((s) => !s)}
          className="pointer-events-auto px-3 py-1 rounded-full border border-[#15803d]/40 text-[#14221a] hover:bg-[#15803d]/10 transition-colors cursor-pointer"
        >
          {scramble ? 'Restore' : 'Ripple [Space]'}
        </button>
      </header>

      {/* Main fluid composition */}
      <div className="relative z-10 pointer-events-none flex-1 max-w-5xl w-full mx-auto px-6 md:px-12 py-10 flex flex-col justify-center">
        <OrganicShaderHeadline
          text={displayHeadline}
          reducedMotion={reducedMotion}
          pointerRef={pointerRef}
        />

        {/* Floating stanza pills */}
        <div className="pointer-events-auto my-8 flex flex-wrap gap-3 justify-center">
          {STANZAS.map((word, i) => {
            const active = i === activeStanza;
            return (
              <button
                key={word}
                type="button"
                onClick={() => setActiveStanza(i)}
                aria-pressed={active}
                className={`px-5 py-2 rounded-full border text-xs italic tracking-wide transition-all duration-300 cursor-pointer ${
                  reducedMotion ? '' : 'animate-float'
                } ${
                  active
                    ? 'border-[#15803d] bg-[#15803d] text-[#f3f5ee] shadow-sm'
                    : 'border-[#15803d]/35 bg-white/75 text-[#14221a] hover:border-[#15803d]'
                }`}
                style={{ animationDelay: `${i * 220}ms` }}
              >
                {word}
              </button>
            );
          })}
        </div>

        <div className="max-w-xl mx-auto text-center">
          <p className="text-sm md:text-base leading-relaxed text-[#14221a]/80 italic">{BODY}</p>
          <p className="mt-5 font-mono text-[11px] tracking-[0.45em] uppercase text-[#15803d] font-semibold">
            {SUBHEAD}
          </p>
        </div>
      </div>

      {/* State overlays */}
      {state === 'loading' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#f3f5ee]/90 text-[#14221a]">
          <div className="w-10 h-10 border-2 border-[#15803d] border-t-transparent rounded-full animate-spin mb-3" />
          <p className="font-mono text-[11px] tracking-widest uppercase">Flowing type…</p>
          <button
            type="button"
            onClick={() => setState('idle')}
            className="mt-4 px-3 py-1 border border-[#15803d] text-[#15803d] font-mono text-[10px] uppercase tracking-widest"
          >
            Return
          </button>
        </div>
      )}
      {state === 'empty' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#f3f5ee]/92 text-[#14221a]/60">
          <p className="font-mono text-xs tracking-[0.5em] uppercase">Still</p>
          <button
            type="button"
            onClick={() => setState('idle')}
            className="mt-4 px-3 py-1 border border-[#15803d] text-[#15803d] font-mono text-[10px] uppercase tracking-widest"
          >
            Restore
          </button>
        </div>
      )}
      {state === 'error' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#f3f5ee]/92 text-[#991b1b]">
          <p className="font-mono text-xs tracking-widest uppercase">Current broken</p>
          <button
            type="button"
            onClick={() => setState('idle')}
            className="mt-4 px-4 py-1.5 bg-[#15803d] text-[#f3f5ee] font-mono text-[10px] uppercase tracking-widest"
          >
            Reset
          </button>
        </div>
      )}

      {/* Footer hints */}
      <footer className="relative z-10 pointer-events-none flex flex-wrap items-center justify-between gap-4 px-6 md:px-12 py-4 border-t border-[#14221a]/12 font-mono text-[10px] tracking-[0.22em] uppercase text-[#14221a]/70">
        <span>Canvas Vortex &amp; WebGL Fluid &middot; {reducedMotion ? 'Static' : 'Live'}</span>
        <div className="pointer-events-auto flex items-center gap-2">
          {(['idle', 'loading', 'empty', 'error'] as const).map((st, idx) => (
            <button
              key={st}
              type="button"
              onClick={() => setState(st)}
              className={`px-2 py-0.5 rounded border text-[10px] uppercase transition-colors cursor-pointer ${
                state === st
                  ? 'border-[#15803d] text-[#15803d] font-semibold'
                  : 'border-[#14221a]/20 hover:text-[#14221a]'
              }`}
            >
              {idx + 1}&middot;{st}
            </button>
          ))}
        </div>
      </footer>
    </section>
  );
}

COMP046OrganicFluid.displayName = 'COMP-254 OrganicFluid';

export default COMP046OrganicFluid;
