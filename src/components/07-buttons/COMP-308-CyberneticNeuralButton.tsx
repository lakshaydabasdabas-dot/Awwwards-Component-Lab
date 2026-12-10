import { injectKeyframes } from '../../motion/keyframes';
import { useRef, useCallback, useEffect, useState } from 'react';
import * as THREE from 'three';
import { AlertCircle, Zap, Loader2 } from 'lucide-react';

injectKeyframes(
  'comp116-cybernetic',
  `
@keyframes comp116-pulse {
  0%, 100% { opacity: 0.35; transform: scale(1); }
  50% { opacity: 0.85; transform: scale(1.06); }
}
@keyframes comp116-scan {
  0% { transform: translateY(-120%); }
  100% { transform: translateY(120%); }
}
@keyframes comp116-neural-fire {
  0% { opacity: 0; transform: translateX(-6px) scale(0.6); }
  40% { opacity: 0.9; transform: translateX(2px) scale(1.1); }
  100% { opacity: 0; transform: translateX(10px) scale(0.4); }
}
@keyframes comp116-error-shake {
  0%, 100% { transform: translateX(0); }
  20%, 60% { transform: translateX(-4px); }
  40%, 80% { transform: translateX(4px); }
}
@keyframes comp116-loading-rotate {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
`
);

type State = 'idle' | 'active' | 'loading' | 'error' | 'empty';

interface CyberneticNeuralButtonProps {
  label?: string;
  onClick?: () => void;
  disabled?: boolean;
  variant?: 'cyan' | 'magenta' | 'amber';
  size?: 'sm' | 'md' | 'lg';
}

// <----INSERT YOUR BUTTON / CTA DESIGN----->
export default function CyberneticNeuralButton({
  label = 'NEURAL LINK',
  onClick,
  disabled = false,
  variant = 'cyan',
  size = 'md',
}: CyberneticNeuralButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const stageRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const cursorRef = useRef({ x: 0, y: 0 });
  const activeRef = useRef(false);

  const [activeVariant, setActiveVariant] = useState<'cyan' | 'magenta' | 'amber'>(variant);
  const [state, setState] = useState<State>('idle');
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [linkPulses, setLinkPulses] = useState(0);

  useEffect(() => {
    setActiveVariant(variant);
  }, [variant]);

  const isReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const loading = state === 'loading';
  const error = state === 'error';
  const empty = state === 'empty';

  const colors: Record<'cyan' | 'magenta' | 'amber', { main: string; glow: string; hex: number }> = {
    cyan: { main: '#00f2ff', glow: '0,242,255', hex: 0x00f2ff },
    magenta: { main: '#e879f9', glow: '232,121,249', hex: 0xe879f9 },
    amber: { main: '#ffb800', glow: '255,184,0', hex: 0xffb800 },
  };
  const c = colors[activeVariant];
  const colorHexRef = useRef(c.hex);
  colorHexRef.current = c.hex;

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      if (disabled || loading || empty) return;
      e.preventDefault();
      setLinkPulses((p) => p + 1);
      onClick?.();
    },
    [disabled, loading, empty, onClick]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if ((e.key === 'Enter' || e.key === ' ') && !disabled && !loading && !empty) {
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
        setLinkPulses((p) => p + 1);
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
    cursorRef.current = {
      x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
      y: -(((e.clientY - rect.top) / rect.height) * 2 - 1),
    };
  }, []);

  activeRef.current = state === 'active' || hovered || focused;

  // Three.js full-stage neural circuit field
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    let disposed = false;
    const w = Math.max(1, stage.clientWidth);
    const h = Math.max(1, stage.clientHeight);
    const aspect = w / h;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-aspect, aspect, 1, -1, 0.1, 10);
    camera.position.z = 2;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);

    // Deterministic neural lattice nodes
    const nodeCount = 36;
    const positions = new Float32Array(nodeCount * 3);
    const offsets = new Float32Array(nodeCount);
    const scales = new Float32Array(nodeCount);
    const nodeCoords: Array<[number, number]> = [];

    for (let i = 0; i < nodeCount; i++) {
      const col = i % 6;
      const row = Math.floor(i / 6);
      const x = ((col / 5) * 2 - 1) * aspect * 0.78 + Math.sin(i * 1.7) * 0.12;
      const y = ((row / 5) * 2 - 1) * 0.75 + Math.cos(i * 2.3) * 0.1;
      nodeCoords.push([x, y]);
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = 0;
      offsets[i] = i * 0.45;
      scales[i] = 0.7 + (i % 4) * 0.25;
    }

    const linePositions: number[] = [];
    for (let i = 0; i < nodeCount; i++) {
      for (let j = i + 1; j < nodeCount; j++) {
        const dx = nodeCoords[i][0] - nodeCoords[j][0];
        const dy = nodeCoords[i][1] - nodeCoords[j][1];
        if (Math.hypot(dx, dy) < 0.72) {
          linePositions.push(nodeCoords[i][0], nodeCoords[i][1], -0.05, nodeCoords[j][0], nodeCoords[j][1], -0.05);
        }
      }
    }

    // <----3D-DESIGN OF YOUR CHOICE----->
    const lineGeometry = new THREE.BufferGeometry();
    lineGeometry.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
    const lineMaterial = new THREE.LineBasicMaterial({
      color: colorHexRef.current,
      transparent: true,
      opacity: 0.22,
    });
    const lines = new THREE.LineSegments(lineGeometry, lineMaterial);
    scene.add(lines);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aOffset', new THREE.BufferAttribute(offsets, 1));
    geometry.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));

    // <----3D-DESIGN OF YOUR CHOICE----->
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(colorHexRef.current) },
        uCursor: { value: new THREE.Vector2(0, 0) },
        uActive: { value: 0 },
        uAspect: { value: aspect },
      },
      vertexShader: `
        attribute float aOffset;
        attribute float aScale;
        uniform float uTime;
        uniform vec2 uCursor;
        uniform float uActive;
        uniform float uAspect;
        varying float vDist;
        varying float vPulse;
        void main() {
          vec3 pos = position;
          float pulse = sin(uTime * 2.2 + aOffset) * 0.5 + 0.5;
          vPulse = pulse;
          vec2 cursorWorld = vec2(uCursor.x * uAspect, uCursor.y);
          vDist = distance(pos.xy, cursorWorld);
          float boost = exp(-vDist * 2.2) * 0.65 + uActive * 0.35;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
          gl_PointSize = aScale * (12.0 + pulse * 6.0 + boost * 10.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying float vDist;
        varying float vPulse;
        void main() {
          float r = length(gl_PointCoord - vec2(0.5));
          float core = 1.0 - smoothstep(0.05, 0.5, r);
          float halo = exp(-r * 6.0) * 0.7;
          float glow = exp(-vDist * 2.5) * 0.5;
          float alpha = clamp((core * (0.45 + vPulse * 0.55) + halo * 0.4) + glow * 0.4, 0.0, 1.0);
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const particles = new THREE.Points(geometry, material);
    scene.add(particles);

    const targetColor = new THREE.Color(colorHexRef.current);
    const start = performance.now();
    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = isReducedMotion ? 0 : (performance.now() - start) * 0.001;
      targetColor.setHex(colorHexRef.current);
      (material.uniforms.uColor.value as THREE.Color).lerp(targetColor, 0.14);
      lineMaterial.color.lerp(targetColor, 0.14);
      material.uniforms.uTime.value = t;
      material.uniforms.uCursor.value.set(cursorRef.current.x, cursorRef.current.y);
      material.uniforms.uActive.value += ((activeRef.current ? 1 : 0) - material.uniforms.uActive.value) * 0.12;
      lineMaterial.opacity = activeRef.current ? 0.42 : 0.2;
      renderer.render(scene, camera);
      rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);

    const onResize = () => {
      if (disposed) return;
      const rw = Math.max(1, stage.clientWidth);
      const rh = Math.max(1, stage.clientHeight);
      const nextAspect = rw / rh;
      camera.left = -nextAspect;
      camera.right = nextAspect;
      camera.updateProjectionMatrix();
      material.uniforms.uAspect.value = nextAspect;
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
      lineGeometry.dispose();
      lineMaterial.dispose();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, [isReducedMotion]);

  const isLoadingOrError = loading || error;
  const activeComputed = state === 'active' || hovered || focused || loading;

  const sizeClass =
    size === 'sm'
      ? 'px-6 py-3 text-[11px]'
      : size === 'lg'
      ? 'px-12 py-5 text-sm'
      : 'px-9 py-4 text-xs';

  return (
    <section
      ref={stageRef}
      onPointerMove={handleStagePointerMove}
      className="relative w-full min-h-[680px] bg-[#050811] text-[#f8fafc] flex flex-col items-center justify-between overflow-hidden px-6 py-10"
      role="region"
      aria-label="Cybernetic neural link interface"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 w-full h-full pointer-events-none block"
        aria-hidden="true"
      />

      {/* Top Stage Telemetry */}
      <header className="relative z-10 w-full max-w-4xl flex flex-wrap items-center justify-between gap-4 text-[11px] font-mono uppercase tracking-[0.22em]">
        <div className="flex items-center gap-2.5" style={{ color: c.main }}>
          <Zap className="w-3.5 h-3.5" aria-hidden="true" />
          <span>CYBERNETIC NEURAL MATRIX</span>
        </div>
        <div className="flex items-center gap-3 text-[#94a3b8]">
          <span>SYNAPSES: 36</span>
          <span className="px-2 py-0.5 border border-white/15 text-white">
            PULSES: {linkPulses}
          </span>
        </div>
      </header>

      {/* Center Interactive Cybernetic Button */}
      <div className="relative z-10 flex flex-col items-center gap-5 my-auto">
        <button
          ref={ref}
          type="button"
          aria-disabled={disabled || loading || empty ? true : undefined}
          aria-busy={loading || undefined}
          aria-label={label}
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
            'relative inline-flex items-center justify-center overflow-hidden rounded-none border',
            'font-mono tracking-[0.22em] uppercase select-none focus:outline-none focus:ring-2 focus:ring-cyan-400',
            'bg-[#070d19]/85 backdrop-blur-md transition-all duration-200 ease-out',
            disabled || loading || empty ? 'opacity-65 cursor-not-allowed' : 'cursor-pointer',
            sizeClass,
          ].join(' ')}
          data-state={state}
          data-focus={focused ? 'true' : 'false'}
          style={{
            color: error ? '#ff4d4f' : c.main,
            borderColor: error ? '#ff4d4f' : activeComputed ? c.main : `rgba(${c.glow},0.45)`,
            transition: isReducedMotion ? 'none' : undefined,
            boxShadow: activeComputed
              ? `0 0 32px rgba(${c.glow},0.45), inset 0 0 18px rgba(${c.glow},0.16)`
              : `0 0 14px rgba(${c.glow},0.18)`,
          }}
        >
          {/* Circuit trace SVG */}
          <span className="absolute inset-0 z-0 opacity-45 pointer-events-none" aria-hidden="true">
            <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
              <defs>
                <pattern id="comp116-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                  <path d="M 20 0 L 0 0 0 20" fill="none" stroke="currentColor" strokeWidth="0.6" />
                </pattern>
              </defs>
              <rect width="100" height="100" fill="url(#comp116-grid)" />
              <path
                d="M 8 50 L 35 50 L 35 85 L 65 85 L 65 15 L 92 15"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeDasharray="4 6"
              />
            </svg>
          </span>

          {/* Scanline overlay */}
          <span className="absolute inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
            <span
              className="block h-[2px] w-full bg-current"
              style={
                isReducedMotion
                  ? { opacity: 0.15 }
                  : {
                      animation: !isLoadingOrError ? 'comp116-scan 3.6s linear infinite' : 'none',
                      opacity: isLoadingOrError ? 0.35 : 0.25,
                    }
              }
            />
          </span>

          <span className="relative z-10 flex items-center gap-3">
            {isLoadingOrError ? (
              error ? (
                <AlertCircle className="w-4 h-4 md:w-5 md:h-5 text-[#ff4d4f]" aria-hidden="true" />
              ) : (
                <Loader2 className="w-4 h-4 md:w-5 md:h-5 animate-spin" aria-hidden="true" />
              )
            ) : (
              <Zap className="w-4 h-4 md:w-5 md:h-5" aria-hidden="true" />
            )}
            <span className={!isLoadingOrError ? 'font-bold text-white' : 'font-medium text-white'}>
              {loading ? 'SYNCING…' : error ? 'LINK FAULT' : empty ? 'OFFLINE' : label}
            </span>
          </span>
        </button>

        <div className="flex items-center gap-2" role="group" aria-label="Neural spectrum variant">
          {(['cyan', 'magenta', 'amber'] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setActiveVariant(v)}
              aria-pressed={activeVariant === v}
              className={`px-3 py-1 text-[10px] font-mono uppercase tracking-[0.2em] border transition-colors focus:outline-none focus:ring-2 focus:ring-white/60 ${
                activeVariant === v
                  ? 'bg-white/15 border-white/50 text-white'
                  : 'bg-white/[0.03] border-white/15 text-[#94a3b8] hover:text-white'
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {/* Bottom State Controls & Keyboard Hints */}
      <footer className="relative z-10 w-full max-w-4xl flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Button state preview">
          {(['idle', 'loading', 'error', 'empty'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setState(st)}
              aria-pressed={state === st}
              className={`px-3 py-1 text-[10px] font-mono uppercase tracking-[0.18em] border transition-colors focus:outline-none focus:ring-2 focus:ring-white/60 ${
                state === st
                  ? 'bg-white/15 border-white/50 text-white'
                  : 'bg-white/[0.03] border-white/15 text-[#94a3b8] hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#94a3b8]">
          Enter / Space to fire · Hover to energise circuit
        </span>
      </footer>
    </section>
  );
}
