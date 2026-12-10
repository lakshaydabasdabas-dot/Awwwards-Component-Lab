import { injectKeyframes } from '../../motion/keyframes';
import { useRef, useCallback, useEffect, useState } from 'react';
import * as THREE from 'three';
import { BookOpen, Loader2, AlertCircle } from 'lucide-react';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

injectKeyframes(
  'comp119-storytelling',
  `
@keyframes comp119-page-turn {
  0% { transform: rotateY(0deg) scale(1); opacity: 1; }
  50% { transform: rotateY(45deg) scale(0.95); opacity: 0.85; }
  100% { transform: rotateY(0deg) scale(1); opacity: 1; }
}
@keyframes comp119-scan {
  0% { transform: translateY(-120%); }
  100% { transform: translateY(120%); }
}
@keyframes comp119-quill-write {
  0% { stroke-dashoffset: 1000; }
  100% { stroke-dashoffset: 0; }
}
@keyframes comp119-error-shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-6px); }
  75% { transform: translateX(6px); }
}
@keyframes comp119-loading-spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
`
);

type StoryState = 'idle' | 'active' | 'loading' | 'error' | 'empty';

interface InteractiveStorytellingCTAProps {
  label?: string;
  onClick?: () => void;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

// <----INSERT YOUR BUTTON / CTA DESIGN----->
export default function InteractiveStorytellingCTA({
  label,
  onClick,
  disabled = false,
  size = 'md',
}: InteractiveStorytellingCTAProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const cursorRef = useRef({ x: 0, y: 0 });
  const activeRef = useRef(false);
  const chapterRef = useRef(0);

  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);
  const isScrollModeRef = useRef(isScrollMode);
  const scrollProgressRef = useRef(0);

  const [state, setState] = useState<StoryState>('idle');
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [chapterIdx, setChapterIdx] = useState(0);

  // <----INSERT YOUR CARD DESIGN----->
  const chapters = [
    {
      roman: 'I',
      title: 'Prologue · Ink & Aperture',
      folio: 'Folio 01 / 04',
      narrative: 'Every sequence begins with a margin open — light enters the manuscript.',
      cta: 'ENTER THRESHOLD →',
      nextTitle: 'Threshold',
      accent: '#f5c451',
    },
    {
      roman: 'II',
      title: 'Threshold · Paper Curvature',
      folio: 'Folio 02 / 04',
      narrative: 'Folios hinge smoothly in sequence as parchment leaves bend across space.',
      cta: 'TRACE CADENCE →',
      nextTitle: 'Cadence',
      accent: '#fbbf24',
    },
    {
      roman: 'III',
      title: 'Cadence · Golden Leaf',
      folio: 'Folio 03 / 04',
      narrative: 'Suspended gold pigment bridges Beat II straight into illuminated symmetry.',
      cta: 'SEAL ARCHIVE →',
      nextTitle: 'Epilogue',
      accent: '#f59e0b',
    },
    {
      roman: 'IV',
      title: 'Epilogue · Archive Seal',
      folio: 'Folio 04 / 04',
      narrative: 'All four sequences lock together into one continuous bound codex.',
      cta: 'REOPEN PROLOGUE ↺',
      nextTitle: 'Prologue',
      accent: '#fde68a',
    },
  ];

  chapterRef.current = chapterIdx;
  const loading = state === 'loading';
  const error = state === 'error';
  const empty = state === 'empty';
  activeRef.current = state === 'active' || hovered || focused;

  useEffect(() => {
    isScrollModeRef.current = isScrollMode;
    scrollProgressRef.current = scrollProgress;
    if (!isScrollMode) return;
    if (state !== 'idle' && state !== 'active') setState('idle');
    const nextIdx = Math.min(chapters.length - 1, Math.floor(scrollProgress * chapters.length));
    setChapterIdx(nextIdx);
    const angle = scrollProgress * Math.PI * 2;
    cursorRef.current = {
      x: Math.cos(angle) * 0.72,
      y: Math.sin(angle * 0.85) * 0.56,
    };
  }, [isScrollMode, scrollProgress, chapters.length, state]);

  const isReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const advanceChapter = useCallback(() => {
    setChapterIdx((idx) => (idx + 1) % chapters.length);
  }, [chapters.length]);

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      if (disabled || loading || empty) return;
      e.preventDefault();
      advanceChapter();
      onClick?.();
    },
    [disabled, loading, empty, advanceChapter, onClick]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        setChapterIdx((idx) => (idx + 1) % chapters.length);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setChapterIdx((idx) => (idx - 1 + chapters.length) % chapters.length);
      } else if ((e.key === 'Enter' || e.key === ' ') && !disabled && !loading && !empty) {
        e.preventDefault();
        setState('active');
      }
    },
    [chapters.length, disabled, loading, empty]
  );

  const handleKeyUp = useCallback(
    (e: React.KeyboardEvent) => {
      if ((e.key === 'Enter' || e.key === ' ') && !disabled && !loading && !empty) {
        setState('idle');
        advanceChapter();
        onClick?.();
      }
    },
    [disabled, loading, empty, advanceChapter, onClick]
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

  // Three.js interactive storybook folios with curved gold-leaf shaders
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    let disposed = false;
    const w = Math.max(1, stage.clientWidth);
    const h = Math.max(1, stage.clientHeight);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(46, w / h, 0.1, 50);
    camera.position.set(0, 0, 4.6);
    camera.lookAt(0, 0, 0);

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
    const pageCount = 8;
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.ShaderMaterial[] = [];
    const pages: THREE.Mesh[] = [];
    const goldTarget = new THREE.Color(0xf5c451);

    for (let i = 0; i < pageCount; i++) {
      const z = 1.6 - i * 0.65;
      // <----3D-DESIGN OF YOUR CHOICE----->
      const geometry = new THREE.PlaneGeometry(3.3, 2.35, 24, 16);
      const positions = geometry.attributes.position.array as Float32Array;
      for (let v = 0; v < positions.length; v += 3) {
        const px = positions[v];
        positions[v + 2] += Math.sin((px / 1.65) * Math.PI * 0.5) * 0.18;
      }
      geometry.attributes.position.needsUpdate = true;
      geometries.push(geometry);

      // <----3D-DESIGN OF YOUR CHOICE----->
      const material = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uPage: { value: i },
          uCursor: { value: new THREE.Vector2(0, 0) },
          uColor: { value: new THREE.Color(0xf5c451) },
          uActive: { value: 0 },
          uOpacity: { value: 0.16 + (i % 4) * 0.08 },
        },
        vertexShader: `
          uniform float uTime;
          uniform float uPage;
          uniform vec2 uCursor;
          uniform float uActive;
          varying vec2 vUv;
          varying float vZ;
          void main() {
            vUv = uv;
            vZ = uPage;
            vec3 pos = position;
            vec2 centeredUv = uv * 2.0 - 1.0;
            float pageWave = sin(uv.x * 3.0 + uTime * 1.1 + uPage * 0.8) * 0.06;
            float cursorRipple = exp(-distance(centeredUv, uCursor) * 2.4) * 0.14 * (0.35 + uActive * 0.65);
            pos.z += pageWave + cursorRipple;
            pos.x += uCursor.x * 0.08 * (uPage - 2.0);
            pos.y += uCursor.y * 0.06 * (uPage - 2.0);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          uniform float uTime;
          uniform float uOpacity;
          varying vec2 vUv;
          varying float vZ;
          void main() {
            float line = step(0.96, fract(vUv.y * 14.0));
            float border = step(0.985, abs(vUv.x * 2.0 - 1.0)) + step(0.985, abs(vUv.y * 2.0 - 1.0));
            float pulse = 0.55 + 0.45 * sin(uTime * 1.6 + vZ * 2.2);
            float alpha = uOpacity * (0.28 + line * 0.38 + border * 0.75) * pulse;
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
      mesh.position.z = z;
      mesh.rotation.y = (i - 2) * 0.07;
      group.add(mesh);
      pages.push(mesh);
    }
    // Spine filament linking every folio along Z
    const spinePoints: THREE.Vector3[] = [];
    for (let s = 0; s <= 40; s++) {
      const frac = s / 40;
      const sz = 1.9 - frac * 5.2;
      spinePoints.push(new THREE.Vector3(Math.sin(frac * Math.PI * 2) * 0.35, -0.95, sz));
    }
    // <----3D-DESIGN OF YOUR CHOICE----->
    const spineGeo = new THREE.BufferGeometry().setFromPoints(spinePoints);
    const spineMat = new THREE.LineBasicMaterial({ color: 0xf5c451, transparent: true, opacity: 0.45 });
    const spineLine = new THREE.Line(spineGeo, spineMat);
    group.add(spineLine);
    scene.add(group);

    let smoothedTurn = 0;
    let smoothCamZ = 4.9;
    const start = performance.now();

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = isReducedMotion ? 0 : (performance.now() - start) * 0.001;
      const continuousChapter = isScrollModeRef.current
        ? scrollProgressRef.current * 3.0
        : chapterRef.current;
      const targetTurn = continuousChapter * 0.65;
      smoothedTurn += (targetTurn - smoothedTurn) * 0.19;

      const targetCamZ = 4.9 - (continuousChapter / 3.0) * 3.8;
      smoothCamZ += (targetCamZ - smoothCamZ) * 0.18;
      camera.position.z = smoothCamZ;
      camera.position.x = cursorRef.current.x * 0.38;
      camera.position.y = cursorRef.current.y * 0.25;
      camera.lookAt(0, 0, smoothCamZ - 3.6);

      goldTarget.setHSL(0.11 - continuousChapter * 0.012, 0.88, 0.64);
      spineMat.color.lerp(goldTarget, 0.08);

      for (let i = 0; i < materials.length; i++) {
        const mat = materials[i];
        mat.uniforms.uTime.value = t;
        (mat.uniforms.uCursor.value as THREE.Vector2).set(cursorRef.current.x, cursorRef.current.y);
        mat.uniforms.uActive.value += ((activeRef.current ? 1 : 0) - mat.uniforms.uActive.value) * 0.12;
        (mat.uniforms.uColor.value as THREE.Color).lerp(goldTarget, 0.08);
        if (!isReducedMotion) {
          pages[i].rotation.y = (i - 3.5) * 0.06 + Math.sin(smoothedTurn + i * 0.45) * 0.28;
        } else {
          pages[i].rotation.y = (i - 3.5) * 0.06 + Math.sin(targetTurn + i * 0.45) * 0.28;
        }
      }

      if (!isReducedMotion) {
        group.rotation.y = Math.sin(t * 0.4) * 0.07 + cursorRef.current.x * 0.12;
        group.rotation.x = Math.cos(t * 0.35) * 0.04 - cursorRef.current.y * 0.09;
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
      spineGeo.dispose();
      spineMat.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
    };
  }, [isReducedMotion]);

  const isLoadingOrError = loading || error;
  const activeComputed = state === 'active' || hovered || focused || loading;
  const activeChapter = chapters[chapterIdx];
  const resolvedLabel = label ?? activeChapter.cta;
  const storyPct = isScrollMode
    ? Math.round(scrollProgress * 100)
    : Math.round((chapterIdx / Math.max(1, chapters.length - 1)) * 100);

  const sizeClasses = {
    sm: 'px-6 py-3 text-xs',
    md: 'px-10 py-4 text-sm',
    lg: 'px-12 py-5 text-base',
  }[size];

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative min-h-[260vh] w-full overflow-x-clip bg-[#0c0a07]' : 'relative w-full'}
    >
      <section
        ref={stageRef}
        onPointerMove={handleStagePointerMove}
        className={`${
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] py-6'
            : 'relative min-h-[680px] py-10'
        } w-full bg-[#0c0a07] text-[#faf3e0] flex flex-col items-center justify-between overflow-hidden px-6`}
        role="region"
        aria-label="Interactive storytelling CTA stage"
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 z-0 w-full h-full pointer-events-none block"
          aria-hidden="true"
        />

        {/* Top Manuscript Folio Header */}
        <header className="relative z-10 w-full max-w-4xl flex flex-wrap items-center justify-between gap-4 text-[11px] font-mono uppercase tracking-[0.22em]">
          <div className="flex items-center gap-2.5 text-[#f5c451]">
            <BookOpen className="w-4 h-4" aria-hidden="true" />
            <span>{activeChapter.title}</span>
          </div>
          <span className="text-[#e7dec8]/75">{activeChapter.folio} · {storyPct}% LINKED</span>
        </header>

        {/* Center Connected Storytelling World + Button */}
        <div className="relative z-10 w-full max-w-3xl flex flex-col items-center gap-5 my-auto text-center">
          <div className="w-full rounded border border-[#f5c451]/25 bg-[#14100a]/75 backdrop-blur-md px-5 py-3.5 text-left">
            <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-[0.2em] text-[#f5c451]">
              <span>CONNECTED FOLIO CHAPTER {activeChapter.roman}</span>
              <span className="text-[#e7dec8]/75">NEXT BEAT → {activeChapter.nextTitle}</span>
            </div>
            <p className="mt-1.5 text-sm sm:text-base font-serif italic text-[#faf3e0]">
              “{activeChapter.narrative}”
            </p>
            <div className="mt-2.5 h-[2px] w-full bg-white/10 overflow-hidden" aria-hidden="true">
              <div
                className="h-full bg-[#f5c451] transition-all duration-200"
                style={{ width: `${Math.max(8, storyPct)}%` }}
              />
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
            'relative inline-flex items-center justify-center overflow-hidden rounded-none border',
            'bg-[#14100a]/85 backdrop-blur-md text-[#faf3e0]',
            'transition-all duration-200 ease-out select-none focus:outline-none focus:ring-2 focus:ring-[#f5c451]',
            disabled || loading || empty ? 'opacity-65 cursor-not-allowed' : 'cursor-pointer hover:border-[#f5c451]',
            sizeClasses,
          ].join(' ')}
          data-state={state}
          data-focus={focused ? 'true' : 'false'}
          style={{
            borderColor: error ? '#fb7185' : activeComputed ? '#f5c451' : 'rgba(245,196,81,0.45)',
            transition: isReducedMotion ? 'none' : undefined,
            boxShadow: activeComputed
              ? '0 0 42px rgba(245,196,81,0.35), inset 0 0 20px rgba(245,196,81,0.14)'
              : '0 0 18px rgba(245,196,81,0.14)',
            transform: isReducedMotion ? 'none' : (hovered || state === 'active' ? 'translateY(-2px)' : 'none'),
          }}
        >
          {/* Vintage storybook page SVG */}
          <span className="absolute inset-0 z-0 opacity-45 pointer-events-none text-[#f5c451]" aria-hidden="true">
            <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
              <defs>
                <pattern id="comp119-page" width="20" height="20" patternUnits="userSpaceOnUse">
                  <path d="M 20 0 L 0 0 0 20" fill="none" stroke="currentColor" strokeWidth="0.5" opacity="0.45" />
                </pattern>
              </defs>
              <rect width="100" height="100" fill="url(#comp119-page)" />
              <path
                d="M 14 82 Q 50 18 86 82"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeDasharray="6 6"
              />
            </svg>
          </span>

          <span className="absolute inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
            <span
              className="block h-[2px] bg-[#f5c451] w-full"
              style={
                isReducedMotion
                  ? { opacity: 0.14 }
                  : {
                      animation: !isLoadingOrError ? 'comp119-scan 4.5s linear infinite' : 'none',
                      opacity: isLoadingOrError ? 0.3 : 0.22,
                    }
              }
            />
          </span>

          <span className="relative z-10 flex items-center gap-3">
            {loading ? (
              <Loader2 className="w-4 h-4 md:w-5 md:h-5 animate-spin text-[#f5c451]" aria-hidden="true" />
            ) : error ? (
              <AlertCircle className="w-4 h-4 md:w-5 md:h-5 text-[#fb7185]" aria-hidden="true" />
            ) : (
              <BookOpen className="w-4 h-4 md:w-5 md:h-5 text-[#f5c451]" aria-hidden="true" />
            )}
            <span className="font-mono font-bold tracking-[0.22em] uppercase text-[#faf3e0]">
              {loading ? 'TURNING…' : error ? 'FOLIO TORN' : empty ? 'BLANK LEAF' : resolvedLabel}
            </span>
          </span>
        </button>

        {/* Chapter scrubber */}
        <div className="flex items-center gap-2" role="group" aria-label="Chapter folio">
          {chapters.map((ch, idx) => (
            <button
              key={ch.roman}
              type="button"
              onClick={() => setChapterIdx(idx)}
              aria-pressed={chapterIdx === idx}
              className={`px-3 py-1 text-[10px] font-mono uppercase tracking-[0.18em] border transition-colors focus:outline-none focus:ring-2 focus:ring-[#f5c451] ${
                chapterIdx === idx
                  ? 'bg-[#f5c451]/20 border-[#f5c451] text-[#faf3e0]'
                  : 'bg-white/[0.03] border-white/15 text-[#d6ccb4] hover:text-white'
              }`}
            >
              Ch. {ch.roman}
            </button>
          ))}
        </div>
      </div>

      {/* Bottom Controls & Hint */}
      <footer className="relative z-10 w-full max-w-4xl flex flex-wrap items-center justify-between gap-4 border-t border-[#f5c451]/20 pt-5">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="State preview">
          {(['idle', 'loading', 'error', 'empty'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setState(st)}
              aria-pressed={state === st}
              className={`px-3 py-1 text-[10px] font-mono uppercase tracking-[0.18em] border transition-colors focus:outline-none focus:ring-2 focus:ring-[#f5c451] ${
                state === st
                  ? 'bg-[#f5c451]/20 border-[#f5c451] text-[#faf3e0]'
                  : 'bg-white/[0.03] border-white/15 text-[#a89f8d] hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#d6ccb4]">
          {isScrollMode
            ? 'Scroll to glide through connected manuscript folios'
            : 'Click / Arrows advance folios · Move pointer to tilt manuscript'}
        </span>
      </footer>
      </section>
    </div>
  );
}
