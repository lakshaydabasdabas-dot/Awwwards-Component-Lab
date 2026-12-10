import { injectKeyframes } from '../../motion/keyframes';
import { useRef, useCallback, useEffect, useState } from 'react';
import * as THREE from 'three';
import { Layout, Archive, Loader2, AlertCircle } from 'lucide-react';

injectKeyframes(
  'comp118-architectural',
  `
@keyframes comp118-reveal {
  0% { clip-path: inset(100% 0 100% 0); transform: translateY(12px); opacity: 0; }
  100% { clip-path: inset(0 0 0 0); transform: translateY(0); opacity: 1; }
}
@keyframes comp118-scan {
  0% { transform: translateX(-120%); }
  100% { transform: translateX(120%); }
}
@keyframes comp118-pillar-grow {
  0% { transform: scaleY(0.35); }
  100% { transform: scaleY(1); }
}
@keyframes comp118-error-shake {
  0%, 100% { transform: translateX(0); }
  20%, 60% { transform: translateX(-5px); }
  40%, 80% { transform: translateX(5px); }
}
@keyframes comp118-loading-spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
`
);

type ArchState = 'idle' | 'active' | 'loading' | 'error' | 'empty';

interface ArchitecturalInterfacesNavProps {
  label?: string;
  onClick?: () => void;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

// <----INSERT YOUR BUTTON / CTA DESIGN----->
export default function ArchitecturalInterfacesNav({
  label = 'AXIAL NAV',
  onClick,
  disabled = false,
  size = 'md',
}: ArchitecturalInterfacesNavProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const stageRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const cursorRef = useRef({ x: 0, y: 0 });
  const activeRef = useRef(false);

  const [state, setState] = useState<ArchState>('idle');
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [selectedAxis, setSelectedAxis] = useState(0);
  const selectedAxisRef = useRef(0);
  selectedAxisRef.current = selectedAxis;

  const loading = state === 'loading';
  const error = state === 'error';
  const empty = state === 'empty';

  activeRef.current = state === 'active' || hovered || focused;

  const isReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const axisBays = ['BAY-01 · NAVE', 'BAY-02 · ATRIUM', 'BAY-03 · LOGGIA', 'BAY-04 · PLINTH'];

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      if (disabled || loading || empty) return;
      e.preventDefault();
      setSelectedAxis((idx) => (idx + 1) % axisBays.length);
      onClick?.();
    },
    [disabled, loading, empty, axisBays.length, onClick]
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
        setSelectedAxis((idx) => (idx + 1) % axisBays.length);
        onClick?.();
      }
    },
    [disabled, loading, empty, axisBays.length, onClick]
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

  // Three.js architectural blueprint: depth-sliced colonnade with lintel beams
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
    const camera = new THREE.OrthographicCamera(-aspect * 1.4, aspect * 1.4, 1.4, -1.4, 0.1, 20);
    camera.position.z = 5;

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
    const pillarCount = 11;
    const pillarWidth = 0.14;
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];

    for (let i = 0; i < pillarCount; i++) {
      const x = (i - (pillarCount - 1) / 2) * 0.34;
      const height = 1.15 + Math.sin(i * 0.75) * 0.45;
      // <----INSERT YOUR CARD DESIGN----->
      const geometry = new THREE.BoxGeometry(pillarWidth, height, 0.12);
      geometries.push(geometry);

      // <----INSERT YOUR CARD DESIGN----->
      const material = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uIndex: { value: i },
          uCursor: { value: new THREE.Vector2(0, 0) },
          uColor: { value: new THREE.Color(0x10b981) },
          uActive: { value: 0 },
          uSelected: { value: 0 },
        },
        vertexShader: `
          uniform float uTime;
          uniform float uIndex;
          uniform vec2 uCursor;
          uniform float uActive;
          varying float vHeight;
          varying float vDist;
          void main() {
            vec3 pos = position;
            vec4 worldPos = modelMatrix * vec4(pos, 1.0);
            vHeight = pos.y;
            vDist = distance(worldPos.xy, vec2(uCursor.x * 1.8, uCursor.y * 1.2));
            float sway = sin(uTime * 1.8 + uIndex * 0.6) * 0.04 * (0.3 + uActive * 0.7);
            float cursorPush = exp(-vDist * 1.6) * 0.14 * (0.4 + uActive * 0.6);
            pos.y += sway + cursorPush;
            pos.x += uCursor.x * 0.04 * (1.0 - abs(uIndex - 5.0) * 0.08);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          uniform float uTime;
          uniform float uSelected;
          varying float vHeight;
          varying float vDist;
          void main() {
            float glow = exp(-vDist * 1.3) * 0.45;
            float pulse = 0.5 + 0.5 * sin(uTime * 2.2 + vHeight * 3.5);
            float alpha = clamp(0.18 + pulse * 0.25 + glow + uSelected * 0.28, 0.0, 0.9);
            vec3 col = mix(uColor, vec3(0.65, 0.98, 0.84), uSelected * 0.45);
            gl_FragColor = vec4(col, alpha);
          }
        `,
        transparent: true,
        depthWrite: false,
      });
      materials.push(material);

      // <----3D-DESIGN OF YOUR CHOICE----->
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, 0, (i % 3) * 0.1);

      // <----3D-DESIGN OF YOUR CHOICE----->
      const edgesGeo = new THREE.EdgesGeometry(geometry);
      const edgesMat = new THREE.LineBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.42 });
      geometries.push(edgesGeo);
      materials.push(edgesMat);
      mesh.add(new THREE.LineSegments(edgesGeo, edgesMat));

      group.add(mesh);
    }

    // Upper and lower structural architraves
    // <----INSERT YOUR CARD DESIGN----->
    const beamGeo = new THREE.BoxGeometry(pillarCount * 0.34, 0.04, 0.12);
    // <----3D-DESIGN OF YOUR CHOICE----->
    const beamMat = new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.38 });
    geometries.push(beamGeo);
    materials.push(beamMat);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const topBeam = new THREE.Mesh(beamGeo, beamMat);
    topBeam.position.y = 0.96;
    const bottomBeam = new THREE.Mesh(beamGeo, beamMat);
    bottomBeam.position.y = -0.96;
    group.add(topBeam);
    group.add(bottomBeam);

    scene.add(group);

    const start = performance.now();
    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = isReducedMotion ? 0 : (performance.now() - start) * 0.001;

      let pillarIdx = 0;
      const focusPillar = selectedAxisRef.current * 3 + 1;
      for (const mat of materials) {
        if (mat instanceof THREE.ShaderMaterial) {
          mat.uniforms.uTime.value = t;
          (mat.uniforms.uCursor.value as THREE.Vector2).set(cursorRef.current.x, cursorRef.current.y);
          mat.uniforms.uActive.value += ((activeRef.current ? 1 : 0) - mat.uniforms.uActive.value) * 0.12;
          const distToBay = Math.abs(pillarIdx - focusPillar) <= 1 ? 1 : 0;
          mat.uniforms.uSelected.value += (distToBay - mat.uniforms.uSelected.value) * 0.12;
          pillarIdx++;
        }
      }

      const bayAngle = (selectedAxisRef.current - 1.5) * 0.06;
      if (!isReducedMotion) {
        group.rotation.y = bayAngle + cursorRef.current.x * 0.14 + Math.sin(t * 0.4) * 0.05;
        group.rotation.x = -cursorRef.current.y * 0.08 + Math.cos(t * 0.3) * 0.03;
      } else {
        group.rotation.y = bayAngle;
      }

      renderer.render(scene, camera);
      rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);

    const onResize = () => {
      if (disposed) return;
      const rw = Math.max(1, stage.clientWidth);
      const rh = Math.max(1, stage.clientHeight);
      const nextAspect = rw / rh;
      camera.left = -nextAspect * 1.4;
      camera.right = nextAspect * 1.4;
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
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
    };
  }, [isReducedMotion]);

  const isLoadingOrError = loading || error;
  const activeComputed = state === 'active' || hovered || focused || loading;

  const sizeClasses = {
    sm: 'px-6 py-3 text-xs',
    md: 'px-10 py-4 text-sm',
    lg: 'px-12 py-5 text-base',
  }[size];

  return (
    <section
      ref={stageRef}
      onPointerMove={handleStagePointerMove}
      className="relative w-full min-h-[680px] bg-[#060e0b] text-[#ecfdf5] flex flex-col items-center justify-between overflow-hidden px-6 py-10"
      role="region"
      aria-label="Architectural blueprint navigation interface"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 w-full h-full pointer-events-none block"
        aria-hidden="true"
      />

      {/* Top Architectural Scale Ruler */}
      <header className="relative z-10 w-full max-w-4xl flex flex-wrap items-center justify-between gap-4 text-[11px] font-mono uppercase tracking-[0.22em]">
        <div className="flex items-center gap-2.5 text-[#34d399]">
          <Archive className="w-4 h-4" aria-hidden="true" />
          <span>ELEVATION 01 · COLONNADE GRID</span>
        </div>
        <div className="flex items-center gap-3 text-[#a7f3d0]/75">
          <span>ACTIVE: {axisBays[selectedAxis]}</span>
        </div>
      </header>

      {/* Center Interactive Architectural Nav Button */}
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
            'relative inline-flex flex-col items-center justify-center overflow-hidden rounded-none border',
            'bg-[#071510]/85 backdrop-blur-md text-[#ecfdf5]',
            'transition-all duration-200 ease-out select-none focus:outline-none focus:ring-2 focus:ring-emerald-400',
            disabled || loading || empty ? 'opacity-65 cursor-not-allowed' : 'cursor-pointer hover:border-emerald-300',
            sizeClasses,
          ].join(' ')}
          data-state={state}
          data-focus={focused ? 'true' : 'false'}
          style={{
            borderColor: error ? '#fb7185' : activeComputed ? '#34d399' : 'rgba(52,211,153,0.45)',
            transition: isReducedMotion ? 'none' : undefined,
            boxShadow: activeComputed
              ? '0 0 38px rgba(16,185,129,0.4), inset 0 0 20px rgba(16,185,129,0.16)'
              : '0 0 16px rgba(16,185,129,0.15)',
            transform: isReducedMotion ? 'none' : (hovered || state === 'active' ? 'translateY(-2px)' : 'none'),
          }}
        >
          {/* Architectural blueprint grid SVG */}
          <span className="absolute inset-0 z-0 opacity-45 pointer-events-none text-emerald-300" aria-hidden="true">
            <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
              <defs>
                <pattern id="comp118-grid" width="16" height="16" patternUnits="userSpaceOnUse">
                  <path d="M 16 0 L 0 0 0 16" fill="none" stroke="currentColor" strokeWidth="0.6" opacity="0.5" />
                </pattern>
              </defs>
              <rect width="100" height="100" fill="url(#comp118-grid)" />
              <path
                d="M 10 88 L 10 12 L 90 12 L 90 88 L 10 88"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
              />
            </svg>
          </span>

          <span className="absolute inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
            <span
              className="block w-[2px] h-full bg-emerald-300"
              style={
                isReducedMotion
                  ? { opacity: 0.14 }
                  : {
                      animation: !isLoadingOrError ? 'comp118-scan 4.5s linear infinite' : 'none',
                      opacity: isLoadingOrError ? 0.3 : 0.22,
                    }
              }
            />
          </span>

          <span className="relative z-10 flex items-center gap-3">
            {loading ? (
              <Loader2 className="w-4 h-4 md:w-5 md:h-5 animate-spin text-emerald-300" aria-hidden="true" />
            ) : error ? (
              <AlertCircle className="w-4 h-4 md:w-5 md:h-5 text-[#fb7185]" aria-hidden="true" />
            ) : (
              <Layout className="w-4 h-4 md:w-5 md:h-5 text-emerald-300" aria-hidden="true" />
            )}
            <span className="font-mono font-bold tracking-[0.22em] uppercase text-white">
              {loading ? 'DRAFTING…' : error ? 'SPAN FAULT' : empty ? 'NO PLAN' : label}
            </span>
          </span>
        </button>

        {/* Interactive bay selector */}
        <div className="flex flex-wrap items-center justify-center gap-2" role="group" aria-label="Architectural bay">
          {axisBays.map((bay, idx) => (
            <button
              key={bay}
              type="button"
              onClick={() => setSelectedAxis(idx)}
              aria-pressed={selectedAxis === idx}
              className={`px-3 py-1 text-[10px] font-mono uppercase tracking-[0.16em] border transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-400 ${
                selectedAxis === idx
                  ? 'bg-emerald-400/20 border-emerald-300 text-white'
                  : 'bg-white/[0.03] border-white/15 text-[#a7f3d0]/70 hover:text-white'
              }`}
            >
              {bay}
            </button>
          ))}
        </div>
      </div>

      {/* Bottom Controls & Hint */}
      <footer className="relative z-10 w-full max-w-4xl flex flex-wrap items-center justify-between gap-4 border-t border-emerald-400/15 pt-5">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="State preview">
          {(['idle', 'loading', 'error', 'empty'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setState(st)}
              aria-pressed={state === st}
              className={`px-3 py-1 text-[10px] font-mono uppercase tracking-[0.18em] border transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-400 ${
                state === st
                  ? 'bg-emerald-400/20 border-emerald-300 text-white'
                  : 'bg-white/[0.03] border-white/15 text-[#94a3b8] hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#a7f3d0]/70">
          Click to cycle structural bay · Move pointer to inspect elevation
        </span>
      </footer>
    </section>
  );
}
