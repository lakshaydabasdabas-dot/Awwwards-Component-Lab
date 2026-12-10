import { injectKeyframes } from '../../motion/keyframes';
import { useRef, useCallback, useEffect, useState } from 'react';
import * as THREE from 'three';
import { Compass, ArrowRight, Loader2, AlertCircle } from 'lucide-react';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

injectKeyframes(
  'comp117-spatial',
  `
@keyframes comp117-drift {
  0% { transform: translate3d(0, 0, 0) rotateX(0) rotateY(0); }
  33% { transform: translate3d(6px, -4px, 0) rotateX(2deg) rotateY(-2deg); }
  66% { transform: translate3d(-4px, 6px, 0) rotateX(-1deg) rotateY(3deg); }
  100% { transform: translate3d(0, 0, 0) rotateX(0) rotateY(0); }
}
@keyframes comp117-scan {
  0% { transform: translateY(-120%); }
  100% { transform: translateY(120%); }
}
@keyframes comp117-float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-8px); }
}
@keyframes comp117-error-shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-6px); }
  75% { transform: translateX(6px); }
}
@keyframes comp117-loading-rotate {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
`
);

type SpatialState = 'idle' | 'active' | 'loading' | 'error' | 'empty';

interface CorridorSequence {
  code: string;
  title: string;
  sublabel: string;
  bridgeNote: string;
  cta: string;
  color: string;
  camZ: number;
}

// <----INSERT YOUR BUTTON / CTA DESIGN----->
const CORRIDOR_SEQUENCES: CorridorSequence[] = [
  {
    code: 'SEQ 01',
    title: 'ENTRY APERTURE',
    sublabel: 'DATUM PLANE I–II · CORRIDOR MOUTH',
    bridgeNote: 'Aligning spatial grid coordinates before entering laminar strata.',
    cta: 'ENTER DEPTH CORRIDOR',
    color: '#22d3ee',
    camZ: 5.6,
  },
  {
    code: 'SEQ 02',
    title: 'LAMINAR STRATA',
    sublabel: 'REFRACTIVE DECKS III–IV · PARALLAX SHIFT',
    bridgeNote: 'Passing through suspended mesh horizons as vectors link ahead.',
    cta: 'ADVANCE TO NEXUS',
    color: '#38bdf8',
    camZ: 3.1,
  },
  {
    code: 'SEQ 03',
    title: 'ORBITAL NEXUS',
    sublabel: 'CONVERGENCE PLANES V–VI · CORE LOCK',
    bridgeNote: 'Dual axis planes harmonize depth trajectories into the beacon.',
    cta: 'ENGAGE TELEMETRY',
    color: '#818cf8',
    camZ: 0.6,
  },
  {
    code: 'SEQ 04',
    title: 'SINGULARITY SEAL',
    sublabel: 'DEEP FIELD PLANE VII–VIII · EMERGENCE',
    bridgeNote: 'Full sequence corridor linked end-to-end — cycle to replay.',
    cta: 'REPLAY CORRIDOR',
    color: '#34d399',
    camZ: -1.8,
  },
];

interface Spatial3DInterfacesHeroProps {
  label?: string;
  sublabel?: string;
  onClick?: () => void;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

// <----INSERT YOUR BUTTON / CTA DESIGN----->
export default function Spatial3DInterfacesHero({
  label,
  sublabel,
  onClick,
  disabled = false,
  size = 'md',
}: Spatial3DInterfacesHeroProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const cursorRef = useRef({ x: 0, y: 0 });
  const isActiveRef = useRef(false);

  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);
  const isScrollModeRef = useRef(isScrollMode);
  const scrollProgressRef = useRef(0);

  const [state, setState] = useState<SpatialState>('idle');
  const [seqIndex, setSeqIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [activeSize, setActiveSize] = useState<'sm' | 'md' | 'lg'>(size);
  const [parallaxReadout, setParallaxReadout] = useState({ x: 0, y: 0 });
  const [activations, setActivations] = useState(0);

  const seqIndexRef = useRef(0);
  seqIndexRef.current = seqIndex;

  useEffect(() => {
    setActiveSize(size);
  }, [size]);

  useEffect(() => {
    isScrollModeRef.current = isScrollMode;
    scrollProgressRef.current = scrollProgress;
    if (!isScrollMode) return;
    if (state !== 'idle' && state !== 'active') setState('idle');
    const nextIdx = Math.min(
      CORRIDOR_SEQUENCES.length - 1,
      Math.floor(scrollProgress * CORRIDOR_SEQUENCES.length)
    );
    setSeqIndex(nextIdx);
    const angle = scrollProgress * Math.PI * 2;
    const vx = Math.cos(angle) * 0.72;
    const vy = Math.sin(angle * 0.85) * 0.58;
    cursorRef.current = { x: vx, y: vy };
    setParallaxReadout({ x: Math.round(vx * 100), y: Math.round(vy * 100) });
  }, [isScrollMode, scrollProgress, state]);

  const isReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const loading = state === 'loading';
  const error = state === 'error';
  const empty = state === 'empty';

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      if (disabled || loading || empty) return;
      e.preventDefault();
      setActivations((n) => n + 1);
      setSeqIndex((prev) => (prev + 1) % CORRIDOR_SEQUENCES.length);
      onClick?.();
    },
    [disabled, loading, empty, onClick]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        setSeqIndex((i) => (i + 1) % CORRIDOR_SEQUENCES.length);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setSeqIndex((i) => (i - 1 + CORRIDOR_SEQUENCES.length) % CORRIDOR_SEQUENCES.length);
      } else if ((e.key === 'Enter' || e.key === ' ') && !disabled && !loading && !empty) {
        e.preventDefault();
        setState('active');
      }
    },
    [disabled, loading, empty]
  );

  const handleKeyUp = useCallback(
    (e: React.KeyboardEvent) => {
      if ((e.key === 'Enter' || e.key === ' ') && !disabled && !loading && !empty) {
        setState('idle');
        setActivations((n) => n + 1);
        setSeqIndex((prev) => (prev + 1) % CORRIDOR_SEQUENCES.length);
        onClick?.();
      }
    },
    [disabled, loading, empty, onClick]
  );

  const handleMouseEnter = useCallback(() => {
    if (!disabled && !loading && !empty) setHovered(true);
  }, [disabled, loading, empty]);

  const handleMouseLeave = useCallback(() => setHovered(false), []);
  const handleFocus = useCallback(() => setFocused(true), []);
  const handleBlur = useCallback(() => setFocused(false), []);

  const handleMouseDown = useCallback(() => {
    if (!disabled && !loading && !empty) setState('active');
  }, [disabled, loading, empty]);

  const handleMouseUp = useCallback(() => {
    setState((prev) => (prev === 'active' ? 'idle' : prev));
  }, []);

  const handleStagePointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    cursorRef.current = { x, y };
    setParallaxReadout({ x: Math.round(x * 100), y: Math.round(y * 100) });
  }, []);

  isActiveRef.current = state === 'active' || hovered || focused;

  // Three.js full-stage spatial depth interface — layered floating architectural slices
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    let disposed = false;
    const w = Math.max(1, stage.clientWidth);
    const h = Math.max(1, stage.clientHeight);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(48, w / h, 0.1, 100);
    camera.position.set(0, 0, 5.2);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const group = new THREE.Group();
    const planeCount = 8;
    const planeSize = 3.2;
    const materials: THREE.ShaderMaterial[] = [];
    const geometries: THREE.PlaneGeometry[] = [];
    const targetColor = new THREE.Color();

    for (let i = 0; i < planeCount; i++) {
      const depth = 3.2 - i * 1.05;
      // <----3D-DESIGN OF YOUR CHOICE----->
      const geometry = new THREE.PlaneGeometry(planeSize * 1.45, planeSize, 16, 16);
      geometries.push(geometry);

      // <----3D-DESIGN OF YOUR CHOICE----->
      const material = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uDepth: { value: depth },
          uCursor: { value: new THREE.Vector2(0, 0) },
          uActive: { value: 0 },
          uColor: { value: new THREE.Color(0x22d3ee) },
          uOpacity: { value: 0.24 + (i % 4) * 0.1 },
        },
        vertexShader: `
          uniform float uTime;
          uniform float uDepth;
          uniform vec2 uCursor;
          uniform float uActive;
          varying vec2 vUv;
          varying float vDepth;
          void main() {
            vUv = uv;
            vDepth = uDepth;
            vec3 pos = position;
            vec2 centeredUv = uv * 2.0 - 1.0;
            float wave = sin(uv.x * 4.0 + uTime * 1.4 + uDepth) * 0.08;
            float cursorWave = exp(-distance(centeredUv, uCursor) * 2.5) * 0.16 * (0.35 + uActive * 0.65);
            pos.z += wave + cursorWave;
            pos.x += uCursor.x * (0.22 + uDepth * 0.14);
            pos.y += uCursor.y * (0.18 + uDepth * 0.12);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          uniform float uTime;
          uniform float uOpacity;
          varying vec2 vUv;
          varying float vDepth;
          void main() {
            float gx = step(0.95, fract(vUv.x * 14.0));
            float gy = step(0.95, fract(vUv.y * 10.0));
            float grid = clamp(gx + gy, 0.0, 1.0);
            float border = step(0.98, abs(vUv.x * 2.0 - 1.0)) + step(0.98, abs(vUv.y * 2.0 - 1.0));
            float pulse = 0.55 + 0.45 * sin(uTime * 1.8 + vDepth * 2.5);
            float edgeMask = smoothstep(0.0, 0.18, vUv.x) * (1.0 - smoothstep(0.82, 1.0, vUv.x)) *
                             smoothstep(0.0, 0.18, vUv.y) * (1.0 - smoothstep(0.82, 1.0, vUv.y));
            float alpha = uOpacity * (grid * 0.45 + border * 0.8 + 0.06) * pulse * (0.35 + 0.65 * edgeMask);
            gl_FragColor = vec4(uColor, clamp(alpha, 0.0, 0.85));
          }
        `,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      materials.push(material);

      // <----3D-DESIGN OF YOUR CHOICE----->
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.z = depth;
      group.add(mesh);
    }
    // Continuous connecting rail lines along Z-axis linking sequence decks
    const railGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-2.1, -1.5, 4.0),
      new THREE.Vector3(-2.1, -1.5, -5.0),
      new THREE.Vector3(2.1, -1.5, 4.0),
      new THREE.Vector3(2.1, -1.5, -5.0),
      new THREE.Vector3(-2.1, 1.5, 4.0),
      new THREE.Vector3(-2.1, 1.5, -5.0),
      new THREE.Vector3(2.1, 1.5, 4.0),
      new THREE.Vector3(2.1, 1.5, -5.0),
    ]);
    // <----3D-DESIGN OF YOUR CHOICE----->
    const railMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.36,
    });
    const corridorRails = new THREE.LineSegments(railGeo, railMat);
    group.add(corridorRails);
    scene.add(group);

    let smoothCamZ = 5.6;
    const start = performance.now();
    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = isReducedMotion ? 0 : (performance.now() - start) * 0.001;

      const sp = isScrollModeRef.current
        ? scrollProgressRef.current
        : seqIndexRef.current / Math.max(1, CORRIDOR_SEQUENCES.length - 1);
      const targetCamZ = 5.6 - sp * 7.4;
      smoothCamZ += (targetCamZ - smoothCamZ) * 0.19;
      camera.position.z = smoothCamZ;
      camera.position.x = cursorRef.current.x * 0.42;
      camera.position.y = cursorRef.current.y * 0.32;
      camera.lookAt(0, 0, smoothCamZ - 4.0);

      const seq = CORRIDOR_SEQUENCES[seqIndexRef.current] ?? CORRIDOR_SEQUENCES[0];
      targetColor.set(seq.color);
      railMat.color.lerp(targetColor, 0.08);

      for (const mat of materials) {
        mat.uniforms.uTime.value = t;
        (mat.uniforms.uCursor.value as THREE.Vector2).set(cursorRef.current.x, cursorRef.current.y);
        mat.uniforms.uActive.value += ((isActiveRef.current ? 1 : 0) - mat.uniforms.uActive.value) * 0.12;
        (mat.uniforms.uColor.value as THREE.Color).lerp(targetColor, 0.08);
      }

      if (!isReducedMotion) {
        group.rotation.x = Math.sin(t * 0.45) * 0.06 - cursorRef.current.y * 0.1;
        group.rotation.y = Math.cos(t * 0.32) * 0.08 + cursorRef.current.x * 0.12;
      }

      renderer.render(scene, camera);
      rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);

    const onResize = () => {
      if (disposed) return;
      const rw = Math.max(1, stage.clientWidth);
      const rh = Math.max(1, stage.clientHeight);
      camera.aspect = rw / rh;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(rw, rh, false);
    };
    window.addEventListener('resize', onResize);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(stage);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
      railGeo.dispose();
      railMat.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
    };
  }, [isReducedMotion]);

  const isLoadingOrError = loading || error;
  const activeComputed = state === 'active' || hovered || focused || loading;
  const activeSeq = CORRIDOR_SEQUENCES[seqIndex] ?? CORRIDOR_SEQUENCES[0];
  const nextSeq = CORRIDOR_SEQUENCES[(seqIndex + 1) % CORRIDOR_SEQUENCES.length];
  const corridorPct = isScrollMode
    ? Math.round(scrollProgress * 100)
    : Math.round((seqIndex / Math.max(1, CORRIDOR_SEQUENCES.length - 1)) * 100);
  const resolvedLabel = label ?? activeSeq.cta;
  const resolvedSublabel = sublabel ?? activeSeq.sublabel;

  const sizeClasses = {
    sm: 'px-6 py-3 text-xs',
    md: 'px-9 py-4 text-sm',
    lg: 'px-12 py-5 text-base',
  }[activeSize];

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative min-h-[260vh] w-full overflow-x-clip bg-[#050a14]' : 'relative w-full'}
    >
      <section
        ref={stageRef}
        onPointerMove={handleStagePointerMove}
        className={`${
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] py-6'
            : 'relative min-h-[680px] py-10'
        } w-full bg-[#050a14] text-[#ecfeff] flex flex-col items-center justify-between overflow-hidden px-6`}
        role="region"
        aria-label="Spatial 3D interfaces hero button"
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 z-0 w-full h-full pointer-events-none block"
          aria-hidden="true"
        />

        {/* Top Spatial HUD */}
        <header className="relative z-10 w-full max-w-4xl flex flex-wrap items-center justify-between gap-4 text-[11px] font-mono uppercase tracking-[0.22em]">
          <div className="flex items-center gap-2.5 text-[#67e8f9]">
            <Compass className="w-4 h-4" aria-hidden="true" />
            <span>SPATIAL CORRIDOR · 8 CONNECTED PLANES</span>
          </div>
          <div className="flex items-center gap-3 text-[#94a3b8]">
            <span>{activeSeq.code} · {corridorPct}% DEPTH</span>
            <span>PARALLAX ({parallaxReadout.x}, {parallaxReadout.y})</span>
            <span className="px-2 py-0.5 border border-cyan-400/30 text-[#ecfeff]">
              LINKS: {activations}
            </span>
          </div>
        </header>

        {/* Connected Multi-Sequence Corridor Rail */}
        <div className="relative z-10 w-full max-w-4xl my-auto flex flex-col items-center gap-5">
          <div className="w-full rounded border border-cyan-400/20 bg-[#07111f]/75 backdrop-blur-md px-4 py-3">
            <div className="relative flex items-center justify-between gap-2">
              <div className="absolute left-4 right-4 top-1/2 -translate-y-1/2 h-[2px] bg-white/10" aria-hidden="true">
                <div
                  className="h-full transition-all duration-200"
                  style={{ width: `${corridorPct}%`, backgroundColor: activeSeq.color }}
                />
              </div>
              {CORRIDOR_SEQUENCES.map((seq, idx) => {
                const reached = idx <= seqIndex;
                const current = idx === seqIndex;
                return (
                  <button
                    key={seq.code}
                    type="button"
                    onClick={() => setSeqIndex(idx)}
                    aria-pressed={current}
                    className={`relative z-10 px-2.5 py-1.5 border text-[10px] font-mono uppercase tracking-[0.14em] transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-cyan-400 ${
                      current
                        ? 'bg-[#050a14] text-white font-bold shadow-[0_0_16px_rgba(34,211,238,0.35)]'
                        : reached
                          ? 'bg-[#07111f] text-[#67e8f9] border-cyan-400/40'
                          : 'bg-[#050a14] border-white/15 text-[#94a3b8] hover:text-white'
                    }`}
                    style={current ? { borderColor: seq.color, color: seq.color } : undefined}
                  >
                    {seq.code}
                  </button>
                );
              })}
            </div>
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-mono font-bold tracking-[0.16em]" style={{ color: activeSeq.color }}>
                {activeSeq.title} — <span className="font-normal text-[#cbd5e1]">{activeSeq.bridgeNote}</span>
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#94a3b8]">
                NEXT LINK → {nextSeq.code}
              </span>
            </div>
          </div>

          <button
            ref={ref}
            type="button"
            aria-disabled={disabled || loading || empty ? true : undefined}
            aria-busy={loading || undefined}
            aria-label={resolvedLabel}
          disabled={disabled || loading || empty}
          onKeyDown={handleKeyDown}
          onKeyUp={handleKeyUp}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
          onClick={handleClick}
          className={[
            'relative inline-flex flex-col items-center justify-center overflow-hidden rounded-none border',
            'bg-[#07111f]/85 backdrop-blur-md text-[#ecfeff]',
            'transition-all duration-200 ease-out select-none focus:outline-none focus:ring-2 focus:ring-cyan-400',
            disabled || loading || empty ? 'opacity-65 cursor-not-allowed' : 'cursor-pointer hover:border-cyan-300',
            sizeClasses,
          ].join(' ')}
          data-state={state}
          data-focus={focused ? 'true' : 'false'}
          style={{
            borderColor: error ? '#fb7185' : activeComputed ? '#22d3ee' : 'rgba(34,211,238,0.45)',
            transition: isReducedMotion ? 'none' : undefined,
            boxShadow: activeComputed
              ? '0 0 42px rgba(34,211,238,0.4), inset 0 0 22px rgba(34,211,238,0.16)'
              : '0 0 18px rgba(34,211,238,0.18)',
            transform: isReducedMotion ? 'none' : (hovered || state === 'active' ? 'translateY(-2px)' : 'none'),
          }}
        >
          {/* Spatial depth grid SVG */}
          <span className="absolute inset-0 z-0 opacity-45 pointer-events-none text-cyan-300" aria-hidden="true">
            <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
              <defs>
                <pattern id="comp117-depth" width="25" height="25" patternUnits="userSpaceOnUse">
                  <path d="M 25 0 L 0 0 0 25" fill="none" stroke="currentColor" strokeWidth="0.6" opacity="0.45" />
                </pattern>
              </defs>
              <rect width="100" height="100" fill="url(#comp117-depth)" />
              <path
                d="M 16 84 L 16 16 L 84 16 L 84 84"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeDasharray="5 6"
              />
            </svg>
          </span>

          {/* Scanline */}
          <span className="absolute inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
            <span
              className="block h-[2px] bg-cyan-300 w-full"
              style={
                isReducedMotion
                  ? { opacity: 0.14 }
                  : {
                      animation: !isLoadingOrError ? 'comp117-scan 4.5s linear infinite' : 'none',
                      opacity: isLoadingOrError ? 0.3 : 0.22,
                    }
              }
            />
          </span>

          <span className="relative z-10 flex flex-col items-center gap-1.5">
            <span className="flex items-center gap-2.5">
              {loading ? (
                <Loader2 className="w-4 h-4 md:w-5 md:h-5 animate-spin text-cyan-300" aria-hidden="true" />
              ) : error ? (
                <AlertCircle className="w-4 h-4 md:w-5 md:h-5 text-[#fb7185]" aria-hidden="true" />
              ) : (
                <Compass className="w-4 h-4 md:w-5 md:h-5 text-cyan-300" aria-hidden="true" />
              )}
              <span className="font-mono font-bold tracking-[0.22em] uppercase text-white">
                {loading ? 'TRAVERSING…' : error ? 'AXIS LOST' : empty ? 'NO DEPTH' : resolvedLabel}
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-cyan-300/80" aria-hidden="true" />
            </span>
            <span className="text-[10px] text-[#67e8f9] tracking-[0.2em] uppercase font-mono">
              {resolvedSublabel}
            </span>
          </span>
        </button>

        <div className="flex items-center gap-2" role="group" aria-label="Button size">
          {(['sm', 'md', 'lg'] as const).map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => setActiveSize(sz)}
              aria-pressed={activeSize === sz}
              className={`px-3 py-1 text-[10px] font-mono uppercase tracking-[0.18em] border transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-400 ${
                activeSize === sz
                  ? 'bg-cyan-400/20 border-cyan-300 text-white'
                  : 'bg-white/[0.03] border-white/15 text-[#94a3b8] hover:text-white'
              }`}
            >
              {sz}
            </button>
          ))}
        </div>
      </div>

      {/* Bottom Controls & Hint */}
      <footer className="relative z-10 w-full max-w-4xl flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="State preview">
          {(['idle', 'loading', 'error', 'empty'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setState(st)}
              aria-pressed={state === st}
              className={`px-3 py-1 text-[10px] font-mono uppercase tracking-[0.18em] border transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-400 ${
                state === st
                  ? 'bg-cyan-400/20 border-cyan-300 text-white'
                  : 'bg-white/[0.03] border-white/15 text-[#94a3b8] hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#94a3b8]">
          {isScrollMode
            ? 'Scroll through connected corridor sequences'
            : 'Click / Arrows link sequences · Move pointer to tilt'}
        </span>
      </footer>
      </section>
    </div>
  );
}
