/**
 * src/components/03-typography/COMP-255-Maximalist.tsx
 *
 * COMP-255 — Maximalist Visual Systems Typography
 * Neo-Pop high-density kinetic typography: multi-channel WebGL chromatic
 * shader headline (zero innerHTML mutation), overlapping angled collage
 * frames, vivid ultraviolet/magenta/gold/cyan palette, and interactive
 * layer focus + keyboard controls.
 */

import * as React from 'react';
import * as THREE from 'three';

type State = 'idle' | 'loading' | 'empty' | 'error';

interface COMP047MaximalistProps {
  className?: string;
  initialState?: State;
}

const HEADLINE = 'MAXIMALISM';
const SUBHEAD = 'More is more.';
// <----INSERT YOUR TYPOGRAPHY / COPY----->
const LAYERS = [
  { word: 'EXCESS', color: '#ff006e', rot: -4, symbol: '●' },
  { word: 'LAYER', color: '#ffbe0b', rot: 5, symbol: '◆' },
  { word: 'DENSE', color: '#00f5d4', rot: -3, symbol: '▲' },
  { word: 'SYSTEM', color: '#fb5607', rot: 4, symbol: '✦' },
  { word: 'TYPE', color: '#c77dff', rot: -2, symbol: '★' },
];

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const ACCENTS = ['●', '◆', '▲', '✦', '▼', '★', '◆', '●'];

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const MAX_VERTEX = `
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uPointer;
  uniform float uReduced;
  uniform float uZDepth;

  void main() {
    vUv = uv;
    vec3 pos = position;
    if (uReduced < 0.5) {
      float wave = sin(uTime * 2.4 + uv.x * 6.0) * 0.16 + cos(uTime * 1.9 + uv.y * 4.5) * 0.10;
      float magnet = clamp(1.0 - length(uPointer - (uv * 2.0 - 1.0)), 0.0, 1.0) * 0.38;
      float tiltZ = (uv.y - 0.5) * uPointer.y * 0.44;
      pos.z += (wave + magnet + tiltZ) * uZDepth;
    }
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const MAX_FRAGMENT = `
  varying vec2 vUv;
  uniform sampler2D uMap;
  uniform float uTime;
  uniform vec2 uPointer;
  uniform float uReduced;
  uniform float uAberr;

  void main() {
    vec2 uv = vUv;
    float t = uReduced > 0.5 ? 0.0 : uTime;
    float ptrProx = clamp(1.0 - length((uv * 2.0 - 1.0) - uPointer) * 0.7, 0.0, 1.0);
    float split = (0.015 + 0.018 * ptrProx + 0.007 * sin(t * 2.2 + uv.y * 8.0)) * uAberr * (uReduced > 0.5 ? 0.35 : 1.0);

    vec4 rTex = texture2D(uMap, clamp(uv + vec2(split, split * 0.35), 0.002, 0.998));
    vec4 gTex = texture2D(uMap, clamp(uv + vec2(split * 0.14, 0.0), 0.002, 0.998));
    vec4 bTex = texture2D(uMap, clamp(uv - vec2(split, split * 0.35), 0.002, 0.998));

    float mask = clamp(max(max(rTex.a, gTex.a), bTex.a), 0.0, 1.0);
    vec3 chroma = vec3(rTex.a * 1.15, gTex.a * 0.85, bTex.a * 1.2);
    vec3 col = mix(vec3(1.0, 0.0, 0.43), vec3(1.0, 0.97, 0.91), gTex.a) + chroma * vec3(0.4, 0.9, 0.8) * 0.35;
    float glow = exp(-length(uv - 0.5) * 3.0);

    vec3 outCol = mix(vec3(0.51, 0.22, 0.93) * glow * 0.45, col, mask);
    float alpha = clamp(mask + glow * 0.2, 0.0, 1.0);
    gl_FragColor = vec4(outCol, alpha);
  }
`;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
function MaximalShaderHeadline({
  text,
  reducedMotion,
  pointerRef,
  aberrRef,
  aberrScale,
  zDepthRef,
  zDepthScale,
}: {
  text: string;
  reducedMotion: boolean;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  aberrRef: React.MutableRefObject<number>;
  aberrScale: number;
  zDepthRef: React.MutableRefObject<number>;
  zDepthScale: number;
}) {
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const reducedRef = React.useRef(reducedMotion);
  reducedRef.current = reducedMotion;
  const renderOnceRef = React.useRef<(() => void) | null>(null);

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
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 25);
    camera.position.z = 2.62;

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
      const fontSize = Math.max(32, Math.min(86, (w * 0.85) / Math.max(text.length * 0.64, 1)));
      tCtx.font = `900 ${fontSize}px Inter, ui-sans-serif, system-ui, sans-serif`;
      tCtx.textAlign = 'center';
      tCtx.textBaseline = 'middle';
      tCtx.fillStyle = '#fff8e7';
      tCtx.fillText(text, w / 2, h / 2);
      texture.needsUpdate = true;
    };

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: texture },
        uTime: { value: 0 },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uReduced: { value: reducedRef.current ? 1 : 0 },
        uAberr: { value: aberrRef.current },
        uZDepth: { value: zDepthRef.current },
      },
      vertexShader: MAX_VERTEX,
      fragmentShader: MAX_FRAGMENT,
      transparent: true,
      depthWrite: false,
    });

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const geometry = new THREE.PlaneGeometry(2, 2, 64, 24);
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const updateSize = () => {
      const w = Math.max(host.clientWidth, 1);
      const h = Math.max(host.clientHeight, 1);
      const aspect = w / h;
      const planeH = 2 * Math.tan((42 * Math.PI) / 360) * 2.62;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      mesh.scale.set((planeH * aspect) / 2, planeH / 2, 1);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      drawTextTexture(w, h);
    };
    updateSize();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateSize) : null;
    ro?.observe(host);
    window.addEventListener('resize', updateSize);

    const start = performance.now();
    const drawFrame = (now: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      material.uniforms.uTime.value = (now - start) / 1000;
      material.uniforms.uPointer.value.set(pointerRef.current.x, -pointerRef.current.y);
      material.uniforms.uReduced.value = reducedRef.current ? 1 : 0;
      material.uniforms.uAberr.value = aberrRef.current;
      material.uniforms.uZDepth.value = zDepthRef.current;
      const zTilt = Math.min(1.6, zDepthRef.current * 0.45);
      mesh.rotation.x = pointerRef.current.y * 0.28 * zTilt;
      mesh.rotation.y = pointerRef.current.x * 0.22 * zTilt;
      renderer.render(scene, camera);
    };
    renderOnceRef.current = () => drawFrame(performance.now());
    const animate = (now: number) => {
      drawFrame(now);
      if (!reducedRef.current && !disposed) {
        raf = requestAnimationFrame(animate);
      }
    };
    animate(performance.now());

    return () => {
      disposed = true;
      renderOnceRef.current = null;
      if (raf) cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener('resize', updateSize);
      texture.dispose();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, [text, reducedMotion, pointerRef, aberrRef, zDepthRef]);

  React.useEffect(() => {
    if (reducedMotion) renderOnceRef.current?.();
  }, [aberrScale, zDepthScale, reducedMotion]);

  return (
    <div ref={hostRef} className="relative w-full h-36 md:h-44 overflow-hidden">
      <canvas ref={canvasRef} className="block w-full h-full" aria-label={text} />
    </div>
  );
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP047Maximalist({
  className = '',
  initialState = 'idle',
}: COMP047MaximalistProps) {
  const [state, setState] = React.useState<State>(initialState);
  const [activeLayer, setActiveLayer] = React.useState<number>(0);
  const [scramble, setScramble] = React.useState(false);
  const [reducedMotion, setReducedMotion] = React.useState(false);
  const [aberrScale, setAberrScale] = React.useState(1.25);
  const [zDepthScale, setZDepthScale] = React.useState(1.75);

  const sectionRef = React.useRef<HTMLElement | null>(null);
  const pointerRef = React.useRef({ x: 0, y: 0 });
  const aberrRef = React.useRef(aberrScale);
  aberrRef.current = aberrScale;
  const zDepthRef = React.useRef(zDepthScale);
  zDepthRef.current = zDepthScale;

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

  const scrambleText = (text: string): string =>
    text
      .split('')
      .map(() => String.fromCharCode(65 + Math.floor(Math.random() * 26)))
      .join('');

  const handlePointerMove = React.useCallback((e: React.PointerEvent<HTMLElement>) => {
    const rect = sectionRef.current?.getBoundingClientRect();
    if (!rect) return;
    pointerRef.current.x = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
    pointerRef.current.y = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;
  }, []);

  const displayHeadline = React.useMemo(
    () => (scramble ? scrambleText(HEADLINE) : HEADLINE),
    [scramble]
  );

  return (
    <section
      ref={sectionRef}
      onPointerMove={handlePointerMove}
      className={`relative w-full min-h-[680px] bg-[#0d0714] text-[#fff8e7] overflow-hidden select-none flex flex-col justify-between ${className}`}
      aria-label="Maximalist visual systems kinetic typography"
      role="region"
      tabIndex={0}
    >
      {/* Multi-spectrum saturated ambient field */}
      <div
        className="absolute inset-0 pointer-events-none z-0"
        style={{
          background:
            'radial-gradient(circle at 20% 22%, rgba(255, 0, 110, 0.2) 0%, transparent 45%), radial-gradient(circle at 82% 76%, rgba(0, 245, 212, 0.16) 0%, transparent 45%), radial-gradient(circle at 52% 50%, rgba(255, 190, 11, 0.08) 0%, transparent 55%)',
        }}
      />

      {/* Top hyper-dense badge bar */}
      <header className="relative z-10 flex items-center justify-between px-6 md:px-12 pt-6 pb-4 border-b border-white/12 font-mono text-[10px] tracking-[0.26em] uppercase">
        <span className="text-[#ffbe0b]">MAXIMAL SYSTEM // RGB SPLIT</span>
        <button
          type="button"
          onClick={() => setScramble((s) => !s)}
          className="px-3 py-1 rounded border border-[#ff006e] text-[#ff006e] hover:bg-[#ff006e] hover:text-white transition-colors cursor-pointer"
        >
          {scramble ? 'Restore' : 'Overload [Space]'}
        </button>
      </header>

      {/* Main collage viewport */}
      <div className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-6 md:px-12 py-8 flex flex-col justify-center">
        <MaximalShaderHeadline
          text={displayHeadline}
          reducedMotion={reducedMotion}
          pointerRef={pointerRef}
          aberrRef={aberrRef}
          aberrScale={aberrScale}
          zDepthRef={zDepthRef}
          zDepthScale={zDepthScale}
        />

        {/* Overlapping Neo-Pop typographic layer cluster */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4 md:gap-6">
          {LAYERS.map((layer, i) => {
            const active = i === activeLayer;
            return (
              <button
                key={layer.word}
                type="button"
                onClick={() => setActiveLayer(i)}
                aria-pressed={active}
                className={`relative px-5 py-4 border-2 bg-[#160c24]/85 transition-all duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                  active ? 'scale-110 z-20 shadow-[0_0_32px_rgba(255,0,110,0.35)]' : 'hover:scale-105 z-10'
                }`}
                style={{
                  borderColor: layer.color,
                  color: layer.color,
                  transform: `rotate(${active ? 0 : layer.rot}deg) scale(${active ? 1.08 : 1})`,
                }}
              >
                <span className="block text-left font-mono text-[10px] tracking-widest opacity-80">
                  {layer.symbol} 0{i + 1}
                </span>
                <span className="block text-3xl md:text-4xl font-black tracking-tighter leading-none mt-1">
                  {layer.word}
                </span>
              </button>
            );
          })}
        </div>

        {/* Geometric accent scatter */}
        <div className="mt-10 flex justify-between items-center max-w-3xl w-full mx-auto px-4">
          {ACCENTS.map((ch, i) => (
            <span
              key={`${ch}-${i}`}
              className={`text-xl md:text-2xl ${reducedMotion ? '' : 'animate-float'}`}
              style={{
                color: LAYERS[i % LAYERS.length].color,
                animationDelay: `${i * 180}ms`,
              }}
            >
              {ch}
            </span>
          ))}
        </div>

        <p className="mt-6 text-center font-mono text-xs tracking-[0.5em] uppercase font-black text-[#00f5d4]">
          {SUBHEAD}
        </p>
      </div>

      {/* State overlays */}
      {state === 'loading' && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#0d0714]/90 text-[#ffbe0b]">
          <div className="w-10 h-10 border-2 border-[#ffbe0b] border-t-transparent rounded-full animate-spin mb-3" />
          <p className="font-mono text-xs tracking-widest uppercase">Overloading system…</p>
          <button
            type="button"
            onClick={() => setState('idle')}
            className="mt-4 px-3 py-1 border border-[#ffbe0b] text-[#ffbe0b] font-mono text-[10px] uppercase tracking-widest"
          >
            Return
          </button>
        </div>
      )}
      {state === 'empty' && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#0d0714]/92 text-[#c77dff]">
          <p className="font-mono text-xs tracking-widest uppercase">Null layer</p>
          <button
            type="button"
            onClick={() => setState('idle')}
            className="mt-4 px-3 py-1 border border-[#00f5d4] text-[#00f5d4] font-mono text-[10px] uppercase tracking-widest"
          >
            Restore
          </button>
        </div>
      )}
      {state === 'error' && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#0d0714]/92 text-[#ff006e]">
          <p className="font-mono text-sm">OVERFLOW_047</p>
          <p className="mt-1 font-mono text-[11px] tracking-widest uppercase">Layer collision</p>
          <button
            type="button"
            onClick={() => setState('idle')}
            className="mt-4 px-4 py-1.5 bg-[#ff006e] text-white font-mono text-[10px] font-bold uppercase tracking-widest"
          >
            Reset
          </button>
        </div>
      )}

      {/* Footer state bar */}
      <footer className="relative z-10 flex flex-wrap items-center justify-between gap-4 px-6 md:px-12 py-4 border-t border-white/12 font-mono text-[10px] tracking-[0.22em] uppercase text-[#fff8e7]/70">
        <div className="flex flex-wrap items-center gap-4">
          <span>Chromatic Multi-Channel WebGL &middot; {reducedMotion ? 'Static' : 'Live'}</span>
          <label className="flex items-center gap-2 px-2.5 py-1 rounded border border-white/20 bg-[#160c24]/80 text-[#fff8e7]">
            <span>Z-Axis</span>
            <input
              type="range"
              min={0}
              max={4}
              step={0.05}
              value={zDepthScale}
              onChange={(e) => setZDepthScale(parseFloat(e.target.value))}
              aria-label="Z-axis relief displacement depth"
              className="w-20 accent-[#ff006e] cursor-pointer"
            />
            <span className="min-w-[4.2rem] text-right text-[#ffbe0b]">
              {Math.round(zDepthScale * 100)}%{zDepthScale >= 3.2 ? ' ABS' : ''}
            </span>
          </label>
          <label className="flex items-center gap-2 px-2.5 py-1 rounded border border-white/20 bg-[#160c24]/80 text-[#fff8e7]">
            <span>Aberr</span>
            <input
              type="range"
              min={0}
              max={4}
              step={0.05}
              value={aberrScale}
              onChange={(e) => setAberrScale(parseFloat(e.target.value))}
              aria-label="Chromatic aberration intensity"
              className="w-24 accent-[#00f5d4] cursor-pointer"
            />
            <span className="min-w-[4.5rem] text-right text-[#00f5d4]">
              {Math.round(aberrScale * 100)}%{aberrScale >= 3.2 ? ' ABS' : ''}
            </span>
          </label>
        </div>
        <div className="flex items-center gap-2">
          {(['idle', 'loading', 'empty', 'error'] as const).map((st, idx) => (
            <button
              key={st}
              type="button"
              onClick={() => setState(st)}
              className={`px-2 py-0.5 rounded border text-[10px] uppercase transition-colors cursor-pointer ${
                state === st
                  ? 'border-[#ffbe0b] text-[#ffbe0b] font-bold'
                  : 'border-white/20 hover:text-white'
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

export default COMP047Maximalist;
