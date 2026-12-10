/* COMP-110 · 07-buttons · Spatial and 3D interfaces — "Orbital Core" CTA
 *
 * Visual identity: a Three.js-rendered rotating wireframe sphere sitting inside
 * a glassy circular surface. On hover the core pulses, the orbit ring tilts, and
 * a focal lens flare glows. Clicking emits a radial burst of particles.
 * States: idle / hover / active / loading (orbit accelerates) / error (red core)
 * / empty (frozen dim). Full keyboard support, prefers-reduced-motion safe.
 */
import { useRef, useState, useCallback, useEffect } from 'react';
import * as THREE from 'three';
import { AlertCircle, Loader2, Zap } from 'lucide-react';

export interface Comp110Props {
  label?: string;
  onClick?: () => void;
  disabled?: boolean;
  loading?: boolean;
  error?: boolean;
  empty?: boolean;
  className?: string;
}

type PreviewMode = 'prop' | 'idle' | 'loading' | 'error' | 'empty';

// <----INSERT YOUR BUTTON / CTA DESIGN----->
export function Comp110OrbitalCoreButton({
  label = 'ENTER CORE',
  onClick,
  disabled = false,
  loading: loadingProp = false,
  error: errorProp = false,
  empty: emptyProp = false,
  className = '',
}: Comp110Props) {
  const stageRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [previewMode, setPreviewMode] = useState<PreviewMode>('prop');
  const [burstCount, setBurstCount] = useState(0);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    setPreviewMode('prop');
  }, [loadingProp, errorProp, emptyProp]);

  const loading = previewMode === 'prop' ? loadingProp : previewMode === 'loading';
  const error = previewMode === 'prop' ? errorProp : previewMode === 'error';
  const empty = previewMode === 'prop' ? emptyProp : previewMode === 'empty';

  const state = loading ? 'loading' : error ? 'error' : empty ? 'empty' : active ? 'active' : 'idle';
  const isReducedMotion =
    typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  const hoverRef = useRef(false);
  hoverRef.current = hovered || focused;
  const stateRef = useRef({ loading, error, empty, state });
  stateRef.current = { loading, error, empty, state };
  const burstTriggerRef = useRef(false);
  const pointerRef = useRef({ x: 0, y: 0 });
  const targetPointerRef = useRef({ x: 0, y: 0 });

  // Three.js full-stage orbital core scene (initialized once per reduced-motion flag)
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    let disposed = false;
    const w = Math.max(1, stage.clientWidth);
    const h = Math.max(1, stage.clientHeight);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 100);
    camera.position.z = 5.4;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);

    // Outer wireframe orbital sphere
    // <----3D-DESIGN OF YOUR CHOICE----->
    const coreGeo = new THREE.IcosahedronGeometry(1.45, 2);
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0x00f2ff,
      wireframe: true,
      transparent: true,
      opacity: 0.42,
    });
    const core = new THREE.Mesh(coreGeo, coreMat);
    scene.add(core);

    // Inner glowing nucleus
    // <----3D-DESIGN OF YOUR CHOICE----->
    const innerGeo = new THREE.IcosahedronGeometry(0.62, 1);
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0x00f2ff,
      wireframe: true,
      transparent: true,
      opacity: 0.72,
    });
    const inner = new THREE.Mesh(innerGeo, innerMat);
    scene.add(inner);

    // Tilted orbital rings
    // <----3D-DESIGN OF YOUR CHOICE----->
    const ringGeo = new THREE.RingGeometry(1.88, 1.96, 72);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x00f2ff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.32,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2.4;
    ring.rotation.y = 0.35;
    scene.add(ring);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const ring2Geo = new THREE.RingGeometry(2.22, 2.26, 72);
    const ring2Mat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.2,
    });
    const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
    ring2.rotation.x = -Math.PI / 2.7;
    ring2.rotation.y = -0.4;
    scene.add(ring2);

    // Radial burst particles
    const particlesCount = 56;
    // <----3D-DESIGN OF YOUR CHOICE----->
    const particlesGeo = new THREE.BufferGeometry();
    const pos = new Float32Array(particlesCount * 3);
    const vel = new Float32Array(particlesCount * 3);
    for (let i = 0; i < particlesCount; i++) {
      const theta = (i / particlesCount) * Math.PI * 2;
      const phi = Math.acos(2 * ((i % 7) / 6) - 1);
      pos[i * 3] = 0;
      pos[i * 3 + 1] = 0;
      pos[i * 3 + 2] = 0;
      vel[i * 3] = Math.sin(phi) * Math.cos(theta) * 0.055;
      vel[i * 3 + 1] = Math.sin(phi) * Math.sin(theta) * 0.055;
      vel[i * 3 + 2] = Math.cos(phi) * 0.055;
    }
    particlesGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    // <----3D-DESIGN OF YOUR CHOICE----->
    const particlesMat = new THREE.PointsMaterial({
      color: 0x00f2ff,
      size: 0.075,
      transparent: true,
      opacity: 0,
    });
    const particles = new THREE.Points(particlesGeo, particlesMat);
    scene.add(particles);

    let burstLife = 0;
    let bursting = false;
    const posAttr = particlesGeo.attributes.position as THREE.BufferAttribute;
    const start = performance.now();
    let last = start;

    const tick = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = (now - start) * 0.001;
      const st = stateRef.current;
      const isHover = hoverRef.current;

      pointerRef.current.x += (targetPointerRef.current.x - pointerRef.current.x) * 0.18;
      pointerRef.current.y += (targetPointerRef.current.y - pointerRef.current.y) * 0.18;

      if (burstTriggerRef.current) {
        burstTriggerRef.current = false;
        bursting = true;
        burstLife = 1;
        for (let i = 0; i < particlesCount * 3; i++) {
          pos[i] = 0;
        }
        posAttr.needsUpdate = true;
      }

      const speed = st.empty ? 0 : st.loading ? 1.8 : isHover ? 1.15 : 0.42;
      const frameScale = dt * 60;
      if (!isReducedMotion && !st.empty) {
        core.rotation.x += 0.006 * speed * frameScale;
        core.rotation.y += 0.009 * speed * frameScale;
        inner.rotation.x -= 0.01 * speed * frameScale;
        inner.rotation.y += 0.012 * speed * frameScale;
        ring.rotation.z += 0.008 * speed * frameScale;
        ring2.rotation.z -= 0.006 * speed * frameScale;
        const pulse = 1 + Math.sin(t * 2.6) * 0.06 + (isHover ? 0.06 : 0);
        inner.scale.setScalar(pulse);
        camera.position.x = pointerRef.current.x * 0.45;
        camera.position.y = pointerRef.current.y * 0.35;
        camera.lookAt(0, 0, 0);
      }

      ringMat.opacity = st.loading ? 0.3 + Math.sin(t * 5) * 0.18 : isHover ? 0.5 : 0.28;
      coreMat.opacity = st.empty ? 0.16 : isHover ? 0.62 : 0.42;

      if (bursting) {
        burstLife -= 0.025 * frameScale;
        particlesMat.opacity = Math.max(0, burstLife);
        for (let i = 0; i < particlesCount * 3; i++) {
          pos[i] += vel[i] * frameScale;
        }
        posAttr.needsUpdate = true;
        if (burstLife <= 0) bursting = false;
      }

      const coreHex = st.error ? 0xff4d4f : st.empty ? 0x64748b : 0x00f2ff;
      if (coreMat.color.getHex() !== coreHex) {
        coreMat.color.setHex(coreHex);
        innerMat.color.setHex(coreHex);
        ringMat.color.setHex(coreHex);
        particlesMat.color.setHex(coreHex);
      }

      renderer.render(scene, camera);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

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
      coreGeo.dispose();
      coreMat.dispose();
      innerGeo.dispose();
      innerMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      ring2Geo.dispose();
      ring2Mat.dispose();
      particlesGeo.dispose();
      particlesMat.dispose();
      renderer.dispose();
    };
  }, [isReducedMotion]);

  const dim = disabled || loading || empty;

  const fireBurstAndClick = useCallback(() => {
    if (dim) return;
    burstTriggerRef.current = true;
    setBurstCount((c) => c + 1);
    onClick?.();
  }, [dim, onClick]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if ((e.key === 'Enter' || e.key === ' ') && !dim) {
        e.preventDefault();
        setActive(true);
      }
    },
    [dim]
  );

  const handleKeyUp = useCallback(
    (e: React.KeyboardEvent) => {
      if ((e.key === 'Enter' || e.key === ' ') && !dim) {
        setActive(false);
        fireBurstAndClick();
      }
    },
    [dim, fireBurstAndClick]
  );

  const accent = error ? '#ff4d4f' : empty ? '#94a3b8' : '#00f2ff';

  const cx =
    'relative inline-flex items-center justify-center overflow-hidden rounded-full border-2 ' +
    'px-9 md:px-12 py-4 md:py-5 text-xs md:text-sm font-mono tracking-[0.22em] uppercase ' +
    'transition-all duration-300 ease-out select-none bg-[#060a14]/75 backdrop-blur-md text-white ' +
    'focus:outline-none focus:ring-2 focus:ring-[#00f2ff] ' +
    (dim ? 'opacity-65 cursor-not-allowed ' : 'cursor-pointer ') +
    className;

  const handleStagePointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    targetPointerRef.current = {
      x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
      y: -(((e.clientY - rect.top) / rect.height) * 2 - 1),
    };
  }, []);

  return (
    <section
      ref={stageRef}
      onPointerMove={handleStagePointerMove}
      className="relative w-full min-h-[680px] bg-[#05070e] text-[#ecfeff] flex flex-col items-center justify-between overflow-hidden px-6 py-10"
      role="region"
      aria-label="Orbital core 3D CTA stage"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 w-full h-full pointer-events-none block"
        aria-hidden="true"
      />

      {/* Top HUD */}
      <header className="relative z-10 w-full max-w-4xl flex flex-wrap items-center justify-between gap-4 text-[11px] font-mono uppercase tracking-[0.22em]">
        <div className="flex items-center gap-2.5" style={{ color: accent }}>
          <Zap className="w-4 h-4" aria-hidden="true" />
          <span>ORBITAL CORE · ICOSAHEDRAL CONTAINMENT</span>
        </div>
        <div className="flex items-center gap-3 text-[#94a3b8]">
          <span>STATUS: {state}</span>
          <span className="px-2 py-0.5 border border-cyan-400/30 text-white">
            BURSTS: {burstCount}
          </span>
        </div>
      </header>

      {/* Center Trigger over Orbital Core */}
      <div className="relative z-10 my-auto flex flex-col items-center gap-4">
        <button
          type="button"
          aria-disabled={dim ? true : undefined}
          aria-busy={loading || undefined}
          aria-label={label}
          disabled={dim}
          onKeyDown={handleKeyDown}
          onKeyUp={handleKeyUp}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onMouseEnter={() => !dim && setHovered(true)}
          onMouseLeave={() => {
            setHovered(false);
            setActive(false);
          }}
          onMouseDown={() => !dim && setActive(true)}
          onMouseUp={() => setActive(false)}
          onClick={fireBurstAndClick}
          className={cx}
          data-state={state}
          data-focus={focused ? 'true' : 'false'}
          style={{
            borderColor: accent,
            transition: isReducedMotion ? 'none' : undefined,
            boxShadow:
              hovered || state === 'active' || focused || loading
                ? `0 0 42px ${error ? 'rgba(255,77,79,0.55)' : 'rgba(0,242,255,0.55)'}, inset 0 0 20px rgba(0,242,255,0.2)`
                : `0 0 22px rgba(0,242,255,0.22)`,
          }}
        >
          <span className="relative z-10 flex items-center gap-3">
            {!loading && !error ? (
              <Zap className="w-4 h-4 md:w-5 md:h-5" style={{ color: accent }} aria-hidden="true" />
            ) : loading ? (
              <Loader2 className="w-4 h-4 md:w-5 md:h-5 animate-spin text-[#00f2ff]" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-4 h-4 md:w-5 md:h-5 text-[#ff4d4f]" aria-hidden="true" />
            )}
            <span className={!loading && !error ? 'font-bold text-white' : 'font-medium text-white'}>
              {loading ? 'CHARGING…' : error ? 'CORE FAULT' : empty ? 'DORMANT' : label}
            </span>
          </span>
        </button>
      </div>

      {/* Bottom Interactive State Preview & Hints */}
      <footer className="relative z-10 w-full max-w-4xl flex flex-wrap items-center justify-between gap-4 border-t border-cyan-400/15 pt-5">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Orbital state preview">
          {(['idle', 'loading', 'error', 'empty'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setPreviewMode(st)}
              aria-pressed={state === st}
              className={`px-3 py-1 text-[10px] font-mono uppercase tracking-[0.18em] border transition-colors focus:outline-none focus:ring-2 focus:ring-[#00f2ff] ${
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
          Click or press Enter / Space to emit particle burst
        </span>
      </footer>
    </section>
  );
}
