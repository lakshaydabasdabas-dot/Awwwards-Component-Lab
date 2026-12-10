/**
 * src/components/03-typography/COMP-253-MinimalistLuxury.tsx
 *
 * COMP-253 — Minimalist Luxury Typography
 * High-fashion editorial restraint in warm ivory linen, espresso ink,
 * and oxblood burgundy. Features a local Three.js WebGL optical serif
 * shader canvas (zero innerHTML DOM collision), interactive atelier
 * capsules, and generous asymmetric grid breathing room.
 */

import * as React from 'react';
import * as THREE from 'three';

type State = 'idle' | 'loading' | 'empty' | 'error';

interface COMP044MinimalistLuxuryProps {
  className?: string;
  initialState?: State;
}

const HEADLINE = 'MAISON';
const SUBHEAD = 'House of quiet detail.';
const BODY =
  'Luxury is not shouted. It is whispered in the space between letters, in the weight of a serif, ' +
  'and in the poise of a page that refuses to rush. This composition studies restraint — refined leading, ' +
  'optical kerning, and a single magnetic focal point.';

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const CAPSULES = ['atelier', 'archive', 'silhouette', 'objet', 'silence'];

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const LUXURY_VERTEX = `
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uPointer;
  uniform float uReduced;

  void main() {
    vUv = uv;
    vec3 pos = position;
    if (uReduced < 0.5) {
      float breathe = sin(uTime * 0.9 + uv.x * 2.5) * 0.015;
      float tilt = (uPointer.x * (uv.x - 0.5) + uPointer.y * (uv.y - 0.5)) * 0.04;
      pos.z += breathe + tilt;
    }
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const LUXURY_FRAGMENT = `
  varying vec2 vUv;
  uniform sampler2D uMap;
  uniform float uTime;
  uniform vec2 uPointer;
  uniform vec3 uAccent;
  uniform float uReduced;

  void main() {
    vec2 uv = vUv;
    vec4 tex = texture2D(uMap, uv);
    float t = uReduced > 0.5 ? 0.0 : uTime;
    vec2 sheenCenter = vec2(0.5 + sin(t * 0.6) * 0.18 + uPointer.x * 0.2, 0.5 + uPointer.y * 0.12);
    float sheen = exp(-length(uv - sheenCenter) * 2.2);

    vec3 inkCol = mix(tex.rgb, uAccent, sheen * 0.35);
    float wash = sheen * 0.08;
    vec3 col = mix(uAccent, inkCol, tex.a);
    float alpha = clamp(tex.a + wash, 0.0, 1.0);
    gl_FragColor = vec4(col, alpha);
  }
`;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
function LuxurySerifCanvas({
  text,
  reducedMotion,
  pointerRef,
}: {
  text: string;
  reducedMotion: boolean;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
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
      const fontSize = Math.max(36, Math.min(92, (w * 0.72) / Math.max(text.length * 0.7, 1)));
      tCtx.font = `600 ${fontSize}px "Crimson Text", Georgia, ui-serif, serif`;
      tCtx.textAlign = 'center';
      tCtx.textBaseline = 'middle';
      tCtx.fillStyle = '#1a1715';
      tCtx.fillText(text.split('').join(' '), w / 2, h / 2);
      texture.needsUpdate = true;
    };

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: texture },
        uTime: { value: 0 },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uAccent: { value: new THREE.Color('#8b2635') },
        uReduced: { value: reducedRef.current ? 1 : 0 },
      },
      vertexShader: LUXURY_VERTEX,
      fragmentShader: LUXURY_FRAGMENT,
      transparent: true,
      depthWrite: false,
    });

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const geometry = new THREE.PlaneGeometry(2, 2, 24, 12);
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
      material.uniforms.uPointer.value.set(pointerRef.current.x, -pointerRef.current.y);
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
export function COMP044MinimalistLuxury({
  className = '',
  initialState = 'idle',
}: COMP044MinimalistLuxuryProps) {
  const [state, setState] = React.useState<State>(initialState);
  const [activeCapsule, setActiveCapsule] = React.useState(0);
  const [scramble, setScramble] = React.useState(false);
  const [reducedMotion, setReducedMotion] = React.useState(false);

  const sectionRef = React.useRef<HTMLElement | null>(null);
  const pointerRef = React.useRef({ x: 0, y: 0 });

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
      className={`relative w-full min-h-[680px] bg-[#f6f1e7] text-[#1a1715] overflow-hidden select-none flex flex-col justify-between ${className}`}
      aria-label="Minimalist luxury kinetic typography"
      role="region"
      tabIndex={0}
    >
      {/* Subtle parchment radial warmth */}
      <div
        className="absolute inset-0 pointer-events-none z-0"
        style={{
          background:
            'radial-gradient(circle at 50% 38%, rgba(139, 38, 53, 0.06) 0%, transparent 62%)',
        }}
      />

      {/* Top couture header */}
      <header className="relative z-10 flex items-center justify-between px-6 md:px-14 pt-7 pb-4 border-b border-[#1a1715]/12 font-mono text-[10px] tracking-[0.3em] uppercase text-[#6b625a]">
        <span>COLLECTION // IV</span>
        <button
          type="button"
          onClick={() => setScramble((s) => !s)}
          className="px-3 py-1 rounded-full border border-[#1a1715]/20 text-[#1a1715] hover:border-[#8b2635] hover:text-[#8b2635] transition-colors cursor-pointer"
        >
          {scramble ? 'Restore Title' : 'Monogram [Space]'}
        </button>
      </header>

      {/* Main editorial centerpiece */}
      <div className="relative z-10 flex-1 max-w-5xl w-full mx-auto px-6 md:px-14 py-10 flex flex-col justify-center">
        <LuxurySerifCanvas
          text={displayHeadline}
          reducedMotion={reducedMotion}
          pointerRef={pointerRef}
        />

        {/* Interactive capsule metadata pills */}
        <div className="mt-6 flex flex-wrap justify-center gap-3 mb-14">
          {CAPSULES.map((word, i) => {
            const active = i === activeCapsule;
            return (
              <button
                key={word}
                type="button"
                onClick={() => setActiveCapsule(i)}
                aria-pressed={active}
                className={`px-4 py-1.5 rounded-full border text-[11px] font-mono uppercase tracking-[0.22em] transition-all duration-300 cursor-pointer ${
                  active
                    ? 'border-[#8b2635] bg-[#8b2635] text-[#f6f1e7]'
                    : 'border-[#1a1715]/20 bg-white/50 text-[#6b625a] hover:border-[#1a1715]/50 hover:text-[#1a1715]'
                }`}
              >
                {word}
              </button>
            );
          })}
        </div>

        {/* Asymmetric editorial balance */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-end border-t border-[#1a1715]/15 pt-10">
          <div className="md:col-span-7">
            <p className="text-base md:text-lg leading-relaxed text-[#1a1715]/90 font-serif italic tracking-[0.03em]">
              {BODY}
            </p>
          </div>
          <div className="md:col-span-5 text-left md:text-right">
            <p className="font-mono text-[10px] tracking-[0.35em] uppercase text-[#8b2635] mb-2">
              {CAPSULES[activeCapsule]} &middot; Study 0{activeCapsule + 1}
            </p>
            <p className="text-xs md:text-sm tracking-[0.38em] uppercase text-[#6b625a]">
              {SUBHEAD}
            </p>
          </div>
        </div>
      </div>

      {/* State overlays */}
      {state === 'loading' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#f6f1e7]/90 text-[#6b625a]">
          <div className="w-8 h-8 border-2 border-[#8b2635] border-t-transparent rounded-full animate-spin mb-3" />
          <p className="font-mono text-[11px] tracking-[0.3em] uppercase">Setting type…</p>
          <button
            type="button"
            onClick={() => setState('idle')}
            className="mt-4 px-3 py-1 border border-[#1a1715]/25 font-mono text-[10px] uppercase tracking-widest text-[#1a1715]"
          >
            Return
          </button>
        </div>
      )}
      {state === 'empty' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#f6f1e7]/92 text-[#6b625a]">
          <p className="font-mono text-xs tracking-[0.5em] uppercase">void</p>
          <button
            type="button"
            onClick={() => setState('idle')}
            className="mt-4 px-3 py-1 border border-[#8b2635] text-[#8b2635] font-mono text-[10px] uppercase tracking-widest"
          >
            Restore
          </button>
        </div>
      )}
      {state === 'error' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#f6f1e7]/92 text-[#8b2635]">
          <p className="font-mono text-xs tracking-widest uppercase">Composition unset</p>
          <button
            type="button"
            onClick={() => setState('idle')}
            className="mt-4 px-4 py-1.5 bg-[#8b2635] text-[#f6f1e7] font-mono text-[10px] uppercase tracking-widest"
          >
            Reset
          </button>
        </div>
      )}

      {/* Footer hints */}
      <footer className="relative z-10 flex flex-wrap items-center justify-between gap-4 px-6 md:px-14 py-4 border-t border-[#1a1715]/12 font-mono text-[10px] tracking-[0.22em] uppercase text-[#6b625a]">
        <span>Ivory Serif WebGL &middot; {reducedMotion ? 'Static' : 'Lustre Active'}</span>
        <div className="flex items-center gap-2">
          {(['idle', 'loading', 'empty', 'error'] as const).map((st, idx) => (
            <button
              key={st}
              type="button"
              onClick={() => setState(st)}
              className={`px-2 py-0.5 rounded border text-[10px] uppercase transition-colors cursor-pointer ${
                state === st
                  ? 'border-[#8b2635] text-[#8b2635] font-semibold'
                  : 'border-[#1a1715]/15 hover:text-[#1a1715]'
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

export default COMP044MinimalistLuxury;
