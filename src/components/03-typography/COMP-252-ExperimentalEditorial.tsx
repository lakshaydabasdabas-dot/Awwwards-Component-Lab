/**
 * src/components/03-typography/COMP-252-ExperimentalEditorial.tsx
 *
 * COMP-252 — Experimental Editorial Typography
 * Kinetic editorial composition powered by a local Three.js WebGL shader
 * headline (zero DOM innerHTML mutation), asymmetric editorial columns,
 * vermilion & newsprint charcoal palette, and keyboard/click controls.
 */

import * as React from 'react';
import * as THREE from 'three';

type State = 'idle' | 'loading' | 'empty' | 'error';

interface COMP043ExperimentalEditorialProps {
  className?: string;
  initialState?: State;
}

const HEADLINE = 'THE EDITORIAL';
const SUBHEAD = 'A kinetic composition of type, space, and tension.';
const PULL_QUOTE =
  'Experimental typography treats the page as a canvas rather than a container. ' +
  'Letters overlap, columns diverge, and meaning emerges from the interplay of form and counter-form.';
const BODY =
  'Asymmetric hierarchy, staggered reveals, and editorial rhythm through motion. ' +
  'Each glyph is a geometry; each column, a trajectory.';

// <----INSERT YOUR FOOTER CONTENT----->
const COLUMN_LEFT = ['FORM', 'counter-form', 'tension', 'asymmetry', 'rhythm'];
const COLUMN_RIGHT = ['DISRUPT', 'the grid', 'redefine', 'structure', 'read'];

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const EDITORIAL_VERTEX = `
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uPointer;
  uniform float uReduced;
  uniform float uZDepth;

  void main() {
    vUv = uv;
    vec3 pos = position;
    if (uReduced < 0.5) {
      float wave = sin(uTime * 1.8 + uv.x * 5.0) * 0.14 + cos(uTime * 1.3 + uv.y * 4.0) * 0.09;
      float pull = clamp(1.0 - length(uPointer - (uv * 2.0 - 1.0)), 0.0, 1.0) * 0.36;
      float pitch = (uv.y - 0.5) * uPointer.y * 0.42;
      pos.z += (wave + pull + pitch) * uZDepth;
    }
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const EDITORIAL_FRAGMENT = `
  varying vec2 vUv;
  uniform sampler2D uMap;
  uniform float uTime;
  uniform vec2 uPointer;
  uniform vec3 uGlowColor;
  uniform float uReduced;
  uniform float uAberr;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
  }

  void main() {
    vec2 uv = vUv;
    float t = uReduced > 0.5 ? 0.0 : uTime;
    float ptrProx = clamp(1.0 - length((uv * 2.0 - 1.0) - uPointer) * 0.7, 0.0, 1.0);
    vec2 dir = normalize(uPointer + vec2(0.85, 0.25));
    vec2 shift = dir * (0.012 + 0.015 * ptrProx + 0.005 * sin(t * 1.8 + uv.y * 5.0)) * uAberr * (uReduced > 0.5 ? 0.35 : 1.0);

    vec4 rTex = texture2D(uMap, clamp(uv + shift, 0.002, 0.998));
    vec4 gTex = texture2D(uMap, clamp(uv + shift * 0.14, 0.002, 0.998));
    vec4 bTex = texture2D(uMap, clamp(uv - shift, 0.002, 0.998));

    float mask = clamp(max(max(rTex.a, gTex.a), bTex.a), 0.0, 1.0);
    vec3 rgb = vec3(rTex.r, gTex.g, bTex.b);
    float glow = exp(-length(uv - 0.5) * 3.2);
    float grain = (hash(uv * 50.0 + t) - 0.5) * 0.06;

    vec3 color = mix(uGlowColor * glow * 0.22, rgb + uGlowColor * 0.14 * glow, mask) + grain * mask;
    float alpha = clamp(mask + glow * 0.16, 0.0, 1.0);
    gl_FragColor = vec4(color, alpha);
  }
`;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
function EditorialShaderHeadline({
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
      const fontSize = Math.max(28, Math.min(78, (w * 0.86) / Math.max(text.length * 0.62, 1)));
      tCtx.font = `900 ${fontSize}px Inter, ui-sans-serif, system-ui, sans-serif`;
      tCtx.textAlign = 'center';
      tCtx.textBaseline = 'middle';
      tCtx.fillStyle = '#f5f1e8';
      tCtx.fillText(text, w / 2, h / 2);
      texture.needsUpdate = true;
    };

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: texture },
        uTime: { value: 0 },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uGlowColor: { value: new THREE.Color('#ff4d2e') },
        uReduced: { value: reducedRef.current ? 1 : 0 },
        uAberr: { value: aberrRef.current },
        uZDepth: { value: zDepthRef.current },
      },
      vertexShader: EDITORIAL_VERTEX,
      fragmentShader: EDITORIAL_FRAGMENT,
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
export function COMP043ExperimentalEditorial({
  className = '',
  initialState = 'idle',
}: COMP043ExperimentalEditorialProps) {
  const [state, setState] = React.useState<State>(initialState);
  const [scramble, setScramble] = React.useState(false);
  const [reducedMotion, setReducedMotion] = React.useState(false);
  const [aberrScale, setAberrScale] = React.useState(1.25);
  const [zDepthScale, setZDepthScale] = React.useState(1.75);
  const pointerRef = React.useRef({ x: 0, y: 0 });
  const aberrRef = React.useRef(aberrScale);
  aberrRef.current = aberrScale;
  const zDepthRef = React.useRef(zDepthScale);
  zDepthRef.current = zDepthScale;
  const sectionRef = React.useRef<HTMLElement | null>(null);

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
      .map((ch) => (ch === ' ' ? ' ' : String.fromCharCode(65 + Math.floor(Math.random() * 26))))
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
      className={`relative w-full min-h-[680px] bg-[#141312] text-[#f5f1e8] overflow-hidden select-none flex flex-col justify-between ${className}`}
      aria-label="Experimental editorial kinetic typography"
      role="region"
      tabIndex={0}
    >
      {/* Editorial radial glow */}
      <div
        className="absolute inset-0 pointer-events-none z-0"
        style={{
          background:
            'radial-gradient(circle at 22% 28%, rgba(255, 77, 46, 0.12) 0%, transparent 48%), radial-gradient(circle at 82% 76%, rgba(245, 241, 232, 0.05) 0%, transparent 42%)',
        }}
      />

      {/* Top masthead */}
      <header className="relative z-10 flex items-center justify-between px-6 md:px-12 pt-6 pb-4 border-b border-[#f5f1e8]/12 font-mono text-[11px] tracking-[0.26em] uppercase">
        <span className="text-[#ff4d2e]">FOLIO NO. 043 // EXPERIMENTAL TYPE</span>
        <button
          type="button"
          onClick={() => setScramble((s) => !s)}
          className="px-3 py-1 rounded border border-[#f5f1e8]/20 text-[#f5f1e8] hover:border-[#ff4d2e] hover:text-[#ff4d2e] transition-colors cursor-pointer"
        >
          {scramble ? 'Restore Type' : 'Scramble [Space]'}
        </button>
      </header>

      {/* Main editorial composition */}
      <div className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-6 md:px-12 py-8 flex flex-col justify-center">
        <EditorialShaderHeadline
          text={displayHeadline}
          reducedMotion={reducedMotion}
          pointerRef={pointerRef}
          aberrRef={aberrRef}
          aberrScale={aberrScale}
          zDepthRef={zDepthRef}
          zDepthScale={zDepthScale}
        />

        {/* Asymmetric editorial 3-column spread */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-3 flex flex-row md:flex-col flex-wrap gap-3 md:text-right font-serif italic text-lg text-[#a8a29e]">
            {COLUMN_LEFT.map((word, idx) => (
              <span
                key={word}
                className={idx === 0 ? 'text-[#ff4d2e] font-bold not-italic font-sans tracking-widest text-sm' : ''}
              >
                {word}
              </span>
            ))}
          </div>

          <div className="md:col-span-6 border-l-2 border-[#ff4d2e] pl-6 md:pl-8">
            <blockquote className="text-2xl md:text-4xl font-serif italic leading-tight text-[#f5f1e8] mb-5">
              &ldquo;{PULL_QUOTE}&rdquo;
            </blockquote>
            <p className="text-sm md:text-base text-[#a8a29e] leading-relaxed">{BODY}</p>
          </div>

          <div className="md:col-span-3 flex flex-row md:flex-col flex-wrap gap-3 font-serif italic text-lg text-[#a8a29e]">
            {COLUMN_RIGHT.map((word, idx) => (
              <span
                key={word}
                className={idx === 0 ? 'text-[#f5f1e8] font-bold not-italic font-sans tracking-widest text-sm' : ''}
              >
                {word}
              </span>
            ))}
          </div>
        </div>

        <p className="mt-10 text-center font-mono text-xs md:text-sm tracking-[0.3em] uppercase text-[#a8a29e]">
          {SUBHEAD}
        </p>
      </div>

      {/* State overlays */}
      {state === 'loading' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#141312]/88 backdrop-blur-sm text-[#f5f1e8]">
          <div className="w-10 h-10 border-2 border-[#ff4d2e] border-t-transparent rounded-full animate-spin" />
          <p className="mt-4 font-mono text-xs tracking-widest uppercase">Compiling editorial…</p>
          <button
            type="button"
            onClick={() => setState('idle')}
            className="mt-4 px-3 py-1 border border-[#f5f1e8]/25 font-mono text-[10px] uppercase tracking-widest"
          >
            Return
          </button>
        </div>
      )}
      {state === 'empty' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#141312]/90 text-[#a8a29e]">
          <div className="text-2xl tracking-[0.5em]">—</div>
          <p className="mt-2 font-mono text-xs uppercase tracking-widest">No composition</p>
          <button
            type="button"
            onClick={() => setState('idle')}
            className="mt-4 px-3 py-1 border border-[#ff4d2e] text-[#ff4d2e] font-mono text-[10px] uppercase tracking-widest"
          >
            Restore
          </button>
        </div>
      )}
      {state === 'error' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#141312]/92 text-[#ff6b6b]">
          <div className="text-2xl font-mono">ERROR_043</div>
          <p className="mt-2 font-mono text-xs uppercase tracking-widest">Typographic kernel fault</p>
          <button
            type="button"
            onClick={() => setState('idle')}
            className="mt-4 px-4 py-1.5 bg-[#ff4d2e] text-[#141312] font-mono text-[10px] font-bold uppercase tracking-widest"
          >
            Reset
          </button>
        </div>
      )}

      {/* Footer state bar */}
      <footer className="relative z-10 flex flex-wrap items-center justify-between gap-4 px-6 md:px-12 py-4 border-t border-[#f5f1e8]/12 font-mono text-[10px] tracking-[0.22em] uppercase text-[#a8a29e]">
        <div className="flex flex-wrap items-center gap-4">
          <span>WebGL Chromatic Editorial &middot; {reducedMotion ? 'Static' : 'Live'}</span>
          <label className="flex items-center gap-2 px-2.5 py-1 rounded border border-[#f5f1e8]/15 bg-[#141312]/80 text-[#f5f1e8]">
            <span>Z-Axis</span>
            <input
              type="range"
              min={0}
              max={4}
              step={0.05}
              value={zDepthScale}
              onChange={(e) => setZDepthScale(parseFloat(e.target.value))}
              aria-label="Z-axis relief displacement depth"
              className="w-20 accent-[#f5f1e8] cursor-pointer"
            />
            <span className="min-w-[4.2rem] text-right text-[#f5f1e8]">
              {Math.round(zDepthScale * 100)}%{zDepthScale >= 3.2 ? ' ABS' : ''}
            </span>
          </label>
          <label className="flex items-center gap-2 px-2.5 py-1 rounded border border-[#f5f1e8]/15 bg-[#141312]/80 text-[#f5f1e8]">
            <span>Aberr</span>
            <input
              type="range"
              min={0}
              max={4}
              step={0.05}
              value={aberrScale}
              onChange={(e) => setAberrScale(parseFloat(e.target.value))}
              aria-label="Chromatic aberration intensity"
              className="w-24 accent-[#ff4d2e] cursor-pointer"
            />
            <span className="min-w-[4.5rem] text-right text-[#ff4d2e]">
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
                  ? 'border-[#ff4d2e] text-[#ff4d2e]'
                  : 'border-[#f5f1e8]/15 hover:text-[#f5f1e8]'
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

export default COMP043ExperimentalEditorial;
