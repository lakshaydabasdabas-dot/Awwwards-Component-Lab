import { useState, useRef, useEffect, useCallback } from 'react';
import * as THREE from 'three';

/**
 * Spatial Scroll — God-Level Edition
 *
 * A scroll-driven Three.js spatial composition featuring:
 *  • Three.js WebGL scene with rotating metallic & gold cubes in 3D space
 *  • Scroll-progress driven camera choreography
 *  • Asymmetric cube grid with magnetic pointer attraction
 *  • Optical typography overlaid on 3D geometry
 *  • prefers-reduced-motion support
 *  • Keyboard navigation (arrows, j/k, space, Escape)
 *  • Zero-prop standalone mounting
 */

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

function resolveScrollHost(el: HTMLElement | null): HTMLElement | null {
  if (!el || typeof window === 'undefined') return null;
  const stage = el.closest('[data-showcase-scroll-stage="true"]');
  if (stage instanceof HTMLElement) return stage;
  let cur: HTMLElement | null = el.parentElement;
  while (cur) {
    const oy = window.getComputedStyle(cur).overflowY;
    if (oy === 'auto' || oy === 'scroll' || oy === 'overlay') return cur;
    cur = cur.parentElement;
  }
  return null;
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const SPATIAL_MODULES = [
  {
    code: 'M-01',
    title: 'ORBITAL ANCHOR',
    coords: 'X: 0.42 · Y: 1.18 · Z: -2.40',
    desc: 'A Three.js WebGL composition responding to scroll progress and pointer position with spring-damped camera choreography.',
  },
  {
    code: 'M-02',
    title: 'PARALLAX FIELD',
    coords: 'X: -1.10 · Y: 0.36 · Z: -1.85',
    desc: 'Asymmetric metallic cubes orbit across layered depth planes while subtle pointer attraction bends the camera axis.',
  },
  {
    code: 'M-03',
    title: 'GOLD HARMONIC',
    coords: 'X: 0.88 · Y: -0.64 · Z: 0.72',
    desc: 'Warm directional rim lighting separates brushed gold volumes from deep obsidian fog across scroll milestones.',
  },
  {
    code: 'M-04',
    title: 'VECTOR LOCK',
    coords: 'X: -0.52 · Y: -1.24 · Z: 1.40',
    desc: 'Keyboard navigation via arrow keys, J/K, or Space snaps focal perspective cleanly between spatial clusters.',
  },
  {
    code: 'M-05',
    title: 'HORIZON SYNC',
    coords: 'X: 0.00 · Y: 0.00 · Z: 0.00',
    desc: 'Reduced-motion preferences freeze oscillatory drift while preserving crisp 3D depth framing and interactive focus.',
  },
];

export function SpatialScroll() {
  const containerRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);

  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeIdx, setActiveIdx] = useState(0);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  const scrollProgressRef = useRef(scrollProgress);
  scrollProgressRef.current = scrollProgress;
  const activeIdxRef = useRef(activeIdx);
  activeIdxRef.current = activeIdx;
  const pointerRef = useRef({ x: 0.5, y: 0.5 });
  const targetPointerRef = useRef({ x: 0.5, y: 0.5 });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const focusModule = useCallback(
    (idx: number) => {
      const clamped = clamp(idx, 0, SPATIAL_MODULES.length - 1);
      setActiveIdx(clamped);
      const outer = containerRef.current;
      if (!outer) return;
      const host = resolveScrollHost(outer);
      const targetProgress =
        SPATIAL_MODULES.length > 1 ? clamped / (SPATIAL_MODULES.length - 1) : 0;
      const behavior: ScrollBehavior = reducedMotion ? 'auto' : 'smooth';
      if (host && host.scrollHeight - host.clientHeight > 1) {
        host.scrollTo({
          top: targetProgress * (host.scrollHeight - host.clientHeight),
          behavior,
        });
      } else {
        const doc = document.documentElement;
        const winMax = doc.scrollHeight - window.innerHeight;
        if (winMax > 1) {
          window.scrollTo({ top: targetProgress * winMax, behavior });
        }
      }
    },
    [reducedMotion]
  );

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    const rect = stageRef.current?.getBoundingClientRect() ?? containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    targetPointerRef.current = {
      x: clamp((e.clientX - rect.left) / rect.width, 0, 1),
      y: clamp((e.clientY - rect.top) / rect.height, 0, 1),
    };
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLElement>) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === 'j') {
        e.preventDefault();
        focusModule((activeIdxRef.current + 1) % SPATIAL_MODULES.length);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft' || e.key === 'k') {
        e.preventDefault();
        focusModule(
          (activeIdxRef.current - 1 + SPATIAL_MODULES.length) % SPATIAL_MODULES.length
        );
      } else if (e.key === ' ') {
        e.preventDefault();
        focusModule((activeIdxRef.current + 1) % SPATIAL_MODULES.length);
      } else if (e.key === 'Escape') {
        focusModule(0);
      }
    },
    [focusModule]
  );

  // Three.js scene
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    let disposed = false;
    const width = Math.max(1, stage.clientWidth, canvas.clientWidth);
    const height = Math.max(1, stage.clientHeight, canvas.clientHeight);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050507, 0.042);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(0, 0, 8.2);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;

    const ambient = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.9);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);

    const fillLight = new THREE.PointLight(0xd4af37, 2.8, 24);
    fillLight.position.set(-3, -2, 3);
    scene.add(fillLight);

    const rimLight = new THREE.PointLight(0x60a5fa, 1.5, 24);
    rimLight.position.set(3, 3, -3);
    scene.add(rimLight);

    // Asymmetric deterministic cube constellation
    const cubes: THREE.Mesh[] = [];
    const basePositions: THREE.Vector3[] = [];
    const materials: THREE.MeshStandardMaterial[] = [];
    // <----3D-DESIGN OF YOUR CHOICE----->
    const geo = new THREE.BoxGeometry(0.88, 0.88, 0.88);
    const edgeGeo = new THREE.EdgesGeometry(geo);
    const edgeMat = new THREE.LineBasicMaterial({ color: 0xd4af37, transparent: true, opacity: 0.34 });

    const count = 14;
    for (let i = 0; i < count; i++) {
      // <----3D-DESIGN OF YOUR CHOICE----->
      const mat = new THREE.MeshStandardMaterial({
        color: i % 3 === 0 ? 0xd4af37 : i % 3 === 1 ? 0xe5e7eb : 0x64748b,
        metalness: 0.58,
        roughness: 0.24,
      });
      materials.push(mat);

      // <----3D-DESIGN OF YOUR CHOICE----->
      const mesh = new THREE.Mesh(geo, mat);
      if (i % 3 === 0) {
        mesh.add(new THREE.LineSegments(edgeGeo, edgeMat));
      }

      const angle = (i / count) * Math.PI * 2;
      const radius = 2.4 + (i % 3) * 0.95;
      const bx = Math.cos(angle) * radius;
      const by = Math.sin(angle * 1.5) * 1.9;
      const bz = Math.sin(angle) * 2.2 - 0.5;
      basePositions.push(new THREE.Vector3(bx, by, bz));

      mesh.position.set(bx, by, bz);
      mesh.rotation.set(i * 0.5, i * 0.8, 0);
      scene.add(mesh);
      cubes.push(mesh);
    }

    // Orbital particle ring amplifying spatial vortex on scroll
    const ringCount = 320;
    // <----3D-DESIGN OF YOUR CHOICE----->
    const ringGeo = new THREE.BufferGeometry();
    const ringPos = new Float32Array(ringCount * 3);
    const ringSeed = new Float32Array(ringCount);
    for (let i = 0; i < ringCount; i++) {
      const ang = (i / ringCount) * Math.PI * 2;
      const rad = 2.2 + Math.random() * 5.2;
      ringPos[i * 3] = Math.cos(ang) * rad;
      ringPos[i * 3 + 1] = (Math.random() - 0.5) * 4.8;
      ringPos[i * 3 + 2] = Math.sin(ang) * rad;
      ringSeed[i] = Math.random();
    }
    ringGeo.setAttribute('position', new THREE.BufferAttribute(ringPos, 3));
    ringGeo.setAttribute('aSeed', new THREE.BufferAttribute(ringSeed, 1));
    // <----3D-DESIGN OF YOUR CHOICE----->
    const ringMat = new THREE.ShaderMaterial({
      vertexShader: `
        uniform float uTime;
        uniform float uScroll;
        attribute float aSeed;
        varying float vSeed;
        void main() {
          vSeed = aSeed;
          vec3 pos = position;
          float ang = uScroll * (2.5 + aSeed * 2.5) + uTime * (0.2 + uScroll * 0.85);
          float c = cos(ang);
          float s = sin(ang);
          pos.xz = mat2(c, -s, s, c) * pos.xz * (0.85 + uScroll * 0.7);
          pos.y += sin(uTime * 0.8 + aSeed * 12.0 + uScroll * 6.28) * (0.2 + uScroll * 0.7);
          vec4 mv = modelViewMatrix * vec4(pos, 1.0);
          gl_PointSize = clamp((14.0 + uScroll * 16.0) / max(-mv.z, 1.0), 2.0, 8.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uScroll;
        varying float vSeed;
        void main() {
          float d = distance(gl_PointCoord, vec2(0.5));
          if (d > 0.5) discard;
          float soft = 1.0 - smoothstep(0.08, 0.5, d);
          vec3 gold = vec3(0.83, 0.69, 0.22);
          vec3 ice = vec3(0.58, 0.75, 0.98);
          vec3 color = mix(gold, ice, fract(vSeed * 4.7));
          gl_FragColor = vec4(color, soft * (0.38 + uScroll * 0.45));
        }
      `,
      uniforms: {
        uTime: { value: 0 },
        uScroll: { value: scrollProgressRef.current },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const particleRing = new THREE.Points(ringGeo, ringMat);
    scene.add(particleRing);

    const start = performance.now();
    const animate = (now: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const time = (now - start) * 0.001;
      const p = scrollProgressRef.current;
      const activeMod = activeIdxRef.current;
      const focusBias = activeMod * 0.45;

      pointerRef.current.x = lerp(pointerRef.current.x, targetPointerRef.current.x, 0.08);
      pointerRef.current.y = lerp(pointerRef.current.y, targetPointerRef.current.y, 0.08);

      const px = pointerRef.current.x - 0.5;
      const py = pointerRef.current.y - 0.5;

      ringMat.uniforms.uTime.value = reducedMotion ? 0 : time;
      ringMat.uniforms.uScroll.value = p;

      const orbitAngle = (reducedMotion ? 0 : time * 0.22) + p * Math.PI * 1.9 + focusBias;
      const radius = reducedMotion ? 7.6 : 8.4 - Math.sin(p * Math.PI) * 3.0 - p * 1.0;
      camera.position.x = Math.sin(orbitAngle) * radius * 0.78 + px * 1.9;
      camera.position.y = (reducedMotion ? 0 : (p - 0.5) * 3.4 + Math.cos(time * 0.35) * 0.45) - py * 1.4;
      camera.position.z = Math.cos(orbitAngle) * radius * 0.65 + 3.2;
      camera.lookAt(0, 0, 0);

      fillLight.position.x = Math.cos(orbitAngle) * 4.5;
      fillLight.position.z = Math.sin(orbitAngle) * 4.5;

      const twist = reducedMotion ? 0 : p * 1.55;
      const ct = Math.cos(twist);
      const st = Math.sin(twist);
      const expansion = reducedMotion ? 1 : 1 + Math.sin(p * Math.PI) * 0.58;

      cubes.forEach((cube, i) => {
        const base = basePositions[i];
        const isFocusCluster = i % SPATIAL_MODULES.length === activeMod;
        if (!reducedMotion) {
          cube.rotation.x = i * 0.5 + time * (0.28 + (i % 4) * 0.08) + p * Math.PI * 2.2;
          cube.rotation.y = i * 0.8 + time * (0.34 + (i % 3) * 0.1) - p * Math.PI * 1.8;
          const tx = (base.x * ct - base.z * st) * expansion;
          const tz = (base.x * st + base.z * ct) * expansion;
          cube.position.x = tx + px * 0.9;
          cube.position.y = base.y * expansion + Math.sin(time * 0.9 + i) * 0.28 - py * 0.7;
          cube.position.z = tz + Math.cos(time * 0.7 + i) * 0.35;
          cube.scale.setScalar(isFocusCluster ? 1.34 : 0.92);
        } else {
          cube.position.copy(base);
          cube.scale.setScalar(isFocusCluster ? 1.25 : 0.95);
        }
      });

      renderer.render(scene, camera);
      if (!reducedMotion) {
        rafRef.current = requestAnimationFrame(animate);
      }
    };
    rafRef.current = requestAnimationFrame(animate);

    const onResize = () => {
      if (disposed) return;
      const w = Math.max(1, stage.clientWidth, canvas.clientWidth);
      const h = Math.max(1, stage.clientHeight, canvas.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      if (reducedMotion) renderer.render(scene, camera);
    };
    window.addEventListener('resize', onResize);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(stage);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
      geo.dispose();
      edgeGeo.dispose();
      edgeMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      materials.forEach((m) => m.dispose());
      renderer.dispose();
    };
  }, [reducedMotion]);

  // Scroll progress (works in both [data-showcase-scroll-stage="true"] and window)
  useEffect(() => {
    const outer = containerRef.current;
    if (!outer) return;

    let lastQuantized = -1;
    let rafMeasure = 0;

    const measure = () => {
      const host = resolveScrollHost(outer);
      let p = 0;
      if (host && host.scrollHeight - host.clientHeight > 1) {
        p = clamp(host.scrollTop / Math.max(1, host.scrollHeight - host.clientHeight), 0, 1);
      } else {
        const doc = document.documentElement;
        const winTop = window.scrollY || doc.scrollTop || 0;
        const winMax = doc.scrollHeight - window.innerHeight;
        if (winMax > 1 && outer.offsetHeight >= doc.scrollHeight * 0.6) {
          p = clamp(winTop / Math.max(1, winMax), 0, 1);
        } else {
          const rect = outer.getBoundingClientRect();
          const vh = window.innerHeight || 800;
          p = clamp(-rect.top / Math.max(1, rect.height - vh), 0, 1);
        }
      }

      scrollProgressRef.current = p;
      const quantized = Math.round(p * 250);
      if (quantized !== lastQuantized) {
        lastQuantized = quantized;
        setScrollProgress(p);
        const nextIdx = clamp(
          Math.round(p * (SPATIAL_MODULES.length - 1)),
          0,
          SPATIAL_MODULES.length - 1
        );
        setActiveIdx((prev) => (prev === nextIdx ? prev : nextIdx));
      }
    };

    const scheduleMeasure = () => {
      measure();
      cancelAnimationFrame(rafMeasure);
      rafMeasure = requestAnimationFrame(measure);
    };

    const host = resolveScrollHost(outer);
    measure();
    host?.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('scroll', measure, { passive: true, capture: true });
    window.addEventListener('wheel', scheduleMeasure, { passive: true, capture: true });
    window.addEventListener('resize', measure, { passive: true });
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(outer);
    if (host) ro?.observe(host);

    return () => {
      cancelAnimationFrame(rafMeasure);
      host?.removeEventListener('scroll', measure);
      window.removeEventListener('scroll', measure, true);
      window.removeEventListener('wheel', scheduleMeasure, true);
      window.removeEventListener('resize', measure);
      ro?.disconnect();
    };
  }, []);

  const scrollPct = Math.round(scrollProgress * 100);
  const currentModule = SPATIAL_MODULES[activeIdx] ?? SPATIAL_MODULES[0];

  return (
    <section
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="region"
      aria-label="Spatial scroll 3D composition"
      className="relative w-full overflow-x-clip bg-[#050507] text-white min-h-[260vh] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af37]"
    >
      {/* Sticky Three.js canvas stage + pinned Spatial HUD */}
      <div
        ref={stageRef}
        className="sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip z-10 flex flex-col justify-between"
      >
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block pointer-events-none z-0" aria-hidden="true" />

        <div className="relative z-10 w-full max-w-[1200px] mx-auto px-6 sm:px-10 md:px-14 pt-6 md:pt-8 pb-5 flex-1 flex flex-col justify-between pointer-events-none">
          <div className="flex flex-wrap justify-between items-start gap-4">
            <div className="pointer-events-auto">
              <span className="text-[11px] font-bold uppercase tracking-[0.45em] text-[#d4af37] block mb-1.5">
                SPATIAL SCROLL
              </span>
              <h2
                className="text-4xl sm:text-5xl md:text-7xl font-black leading-none tracking-tighter text-white origin-left"
                style={
                  reducedMotion
                    ? undefined
                    : {
                        transform: `translate3d(${((scrollProgress - 0.5) * -32).toFixed(1)}px, ${((0.5 - scrollProgress) * 14).toFixed(1)}px, 0) skewX(${((scrollProgress - 0.5) * -9).toFixed(2)}deg)`,
                      }
                }
              >
                SCROLL SPACE
              </h2>
            </div>

            <div className="pointer-events-auto flex flex-col items-end gap-2">
              <div className="flex items-center gap-3">
                <span className="text-[11px] font-mono tracking-widest text-white/65">
                  SCROLL {String(scrollPct).padStart(2, '0')}%
                </span>
                <span className="text-xl md:text-2xl font-extrabold font-mono text-[#d4af37]">
                  {currentModule.code}
                </span>
              </div>
              <div className="w-44 sm:w-56 h-2 bg-white/10 border border-[#d4af37]/35 overflow-hidden">
                <div
                  className="h-full bg-[#d4af37]"
                  style={{
                    width: `${Math.max(4, scrollPct)}%`,
                    transition: reducedMotion ? 'none' : 'width 120ms linear',
                  }}
                />
              </div>
              <div className="flex flex-wrap gap-1.5 justify-end">
                {SPATIAL_MODULES.map((mod, idx) => (
                  <button
                    key={mod.code}
                    type="button"
                    onClick={() => focusModule(idx)}
                    aria-pressed={activeIdx === idx}
                    className={`px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider border transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#d4af37] ${
                      activeIdx === idx
                        ? 'border-[#d4af37] bg-[#d4af37]/20 text-[#d4af37]'
                        : 'border-white/20 bg-black/50 text-white/70 hover:border-white/45'
                    }`}
                  >
                    {mod.code}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-3 border-t border-white/12 pt-3 text-[11px] font-mono">
            <span className="text-white/80">
              {currentModule.code} · {currentModule.title} · {currentModule.coords}
            </span>
            <span className="text-[#d4af37]">
              SCROLL {scrollPct}% · ARROWS / J-K / SPACE
            </span>
          </div>
        </div>
      </div>

      {/* Scrolled spatial checkpoint chapters */}
      <div className="relative z-20 -mt-[220px] md:-mt-[360px] px-6 sm:px-10 md:px-14 max-w-[1200px] mx-auto pb-28 space-y-[22vh] pointer-events-none">
        {SPATIAL_MODULES.map((mod, i) => {
          const isSelected = activeIdx === i;
          const targetP = SPATIAL_MODULES.length > 1 ? i / (SPATIAL_MODULES.length - 1) : 0;
          const delta = scrollProgress - targetP;
          const highlighted = isSelected || Math.abs(delta) < 0.25;

          return (
            <div
              key={mod.code}
              style={
                reducedMotion
                  ? undefined
                  : {
                      transform: `translate3d(0, ${(delta * -24).toFixed(1)}px, 0)`,
                    }
              }
              className={
                'flex flex-col md:flex-row gap-6 md:gap-10 items-center transition-opacity duration-300 ' +
                (i % 2 === 0 ? 'md:flex-row-reverse' : '') +
                (highlighted ? ' opacity-100' : ' opacity-75')
              }
            >
              <div className="w-full md:w-1/2 pointer-events-auto bg-black/55 backdrop-blur-sm border border-white/10 p-5 rounded-sm">
                <div className="text-[11px] font-mono uppercase tracking-[0.3em] text-[#d4af37] mb-2">
                  {mod.code} · {mod.title} · {Math.round(targetP * 100)}%
                </div>
                <h3 className="text-2xl md:text-4xl font-black tracking-tight text-white mb-2.5">
                  SPATIAL MODULE {i + 1}
                </h3>
                <p className="text-white/80 text-sm md:text-base leading-relaxed max-w-[46ch]">
                  {mod.desc}
                </p>
              </div>

              <button
                type="button"
                aria-pressed={isSelected}
                onClick={() => focusModule(i)}
                className={`pointer-events-auto w-full md:w-1/2 h-40 md:h-48 border rounded-sm p-6 flex flex-col justify-between text-left backdrop-blur-md transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#d4af37] ${
                  isSelected
                    ? 'border-[#d4af37]/80 bg-[#d4af37]/[0.1] shadow-[0_0_32px_rgba(212,175,55,0.24)]'
                    : 'border-white/20 bg-black/55 hover:border-white/45'
                }`}
              >
                <div className="flex items-center justify-between w-full text-[11px] font-mono uppercase tracking-[0.22em]">
                  <span className="text-white/65">CAMERA VECTOR</span>
                  <span className={isSelected ? 'text-[#d4af37]' : 'text-white/80'}>
                    {isSelected ? 'LOCKED' : 'FOCUS →'}
                  </span>
                </div>
                <div className="font-mono text-xs md:text-sm text-white/90 tracking-wider">
                  {mod.coords}
                </div>
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default SpatialScroll;
