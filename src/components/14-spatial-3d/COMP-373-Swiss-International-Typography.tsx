import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RotateCcw } from 'lucide-react';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-201 — Swiss International Typography (God-Level)
 * -----------------------------------------------------
 * Awwwards-caliber spatial 3D typography experience.
 *
 * Techniques:
 *   • Three.js 3D architectural glyph blocks with custom vertex/fragment shaders
 *   • Pointer-reactive rotational springs (ref-driven uniforms, single WebGL context)
 *   • Asymmetric Swiss grid composition (Helvetic / Akzidenz-Grotesk spirit)
 *   • Interactive Grid & Kinetic typography toggles + vertical non-overlapping word stage
 *   • Real prefers-reduced-motion support, keyboard support & zero-prop standalone mounting
 */

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const LINES = [
  { text: 'INTL.', lang: 'en', size: 0.85 },
  { text: 'TYPOGRAPHY', lang: 'en', size: 1.0 },
  { text: 'SWISS', lang: 'de', size: 0.9 },
  { text: 'INTERNATIONAL', lang: 'fr', size: 1.05 },
  { text: 'STYLE', lang: 'en', size: 0.75 },
] as const;

function useSpring(target: number, { stiffness = 0.18, damping = 0.88 } = {}) {
  const [value, setValue] = useState(target);
  const ref = useRef({ value: target, velocity: 0 });
  useEffect(() => {
    let disposed = false;
    let raf = 0;
    const loop = () => {
      if (disposed) return;
      const force = (target - ref.current.value) * stiffness;
      ref.current.velocity = (ref.current.velocity + force) * damping;
      ref.current.value += ref.current.velocity;
      setValue(ref.current.value);
      if (Math.abs(ref.current.velocity) > 0.001 || Math.abs(target - ref.current.value) > 0.001) {
        raf = requestAnimationFrame(loop);
      }
    };
    loop();
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
    };
  }, [target, stiffness, damping]);
  return value;
}

function TypographicSpace() {
  const sectionRef = useRef<HTMLElement>(null);
  const threeMountRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  );
  const [activeLine, setActiveLine] = useState(0);
  const [showGrid, setShowGrid] = useState(true);
  const [kineticMode, setKineticMode] = useState(true);
  const [mouse, setMouse] = useState({ x: 0, y: 0 });

  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollProgress = useScrollProgress(sectionRef, isScrollMode);
  const scrollRef = useRef(0);
  const isScrollRef = useRef(isScrollMode);
  scrollRef.current = scrollProgress;
  isScrollRef.current = isScrollMode;

  useEffect(() => {
    if (!isScrollMode) return;
    setActiveLine(Math.min(LINES.length - 1, Math.floor(scrollProgress * (LINES.length - 0.001))));
  }, [isScrollMode, scrollProgress]);

  const rotX = useSpring(
    reducedMotion ? 0 : isScrollMode ? -0.18 + (scrollProgress - 0.5) * 0.52 : -0.18 + mouse.y * 0.35,
    { stiffness: 0.12, damping: 0.85 }
  );
  const rotY = useSpring(
    reducedMotion ? 0 : isScrollMode ? -activeLine * 0.35 + scrollProgress * 0.95 : -activeLine * 0.35 + mouse.x * 0.35,
    { stiffness: 0.12, damping: 0.85 }
  );
  const rotRef = useRef({ x: rotX, y: rotY });
  rotRef.current = { x: rotX, y: rotY };
  const kineticRef = useRef(kineticMode);
  kineticRef.current = kineticMode;
  const reducedRef = useRef(reducedMotion);
  reducedRef.current = reducedMotion;

  useEffect(() => {
    const el = threeMountRef.current;
    if (!el) return;

    const w = Math.max(1, el.clientWidth);
    const h = Math.max(1, el.clientHeight);
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(48, w / h, 0.1, 2000);
    camera.position.set(0, 0, 620);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.inset = '0';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    el.appendChild(renderer.domElement);

    const typeVertexShader = `
      varying vec3 vNormal;
      varying vec3 vPosition;
      varying vec2 vUv;
      uniform float uTime;
      uniform float uDisplace;
      uniform float uRotateX;
      uniform float uRotateY;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vPosition = position;
        vUv = uv;
        vec3 pos = position;
        float wave = sin(pos.x * 0.15 + uTime) * cos(pos.y * 0.15 + uTime) * uDisplace;
        pos += normalize(position) * wave;
        float cx = cos(uRotateX), sx = sin(uRotateX);
        float cy = cos(uRotateY), sy = sin(uRotateY);
        vec3 r = pos;
        r.y = pos.y * cx - pos.z * sx;
        r.z = pos.y * sx + pos.z * cx;
        pos = r;
        r.x = pos.x * cy - pos.z * sy;
        r.z = pos.x * sy + pos.z * cy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(r, 1.0);
      }
    `;

    const typeFragmentShader = `
      varying vec3 vNormal;
      varying vec3 vPosition;
      varying vec2 vUv;
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      void main() {
        vec3 n = normalize(vNormal);
        float fresnel = pow(1.0 - max(0.0, dot(n, vec3(0.0, 0.0, 1.0))), 3.0);
        vec3 color = mix(uColorA, uColorB, vUv.y + sin(uTime * 0.5 + vUv.x) * 0.12);
        color = mix(color, vec3(1.0), fresnel * 0.55);
        float glow = 0.5 + 0.5 * sin(uTime + vPosition.x * 0.08 + vPosition.y * 0.08);
        gl_FragColor = vec4(color * (0.45 + glow * 0.55), 0.72);
      }
    `;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const boxGeo = new THREE.BoxGeometry(20, 28, 12);
    const uniforms: Record<string, THREE.IUniform> = {
      uTime: { value: 0 },
      uDisplace: { value: 0 },
      uRotateX: { value: 0 },
      uRotateY: { value: 0 },
      uColorA: { value: new THREE.Color(0x00ffcc) },
      uColorB: { value: new THREE.Color(0x38bdf8) },
    };

    // <----3D-DESIGN OF YOUR CHOICE----->
    const material = new THREE.ShaderMaterial({
      vertexShader: typeVertexShader,
      fragmentShader: typeFragmentShader,
      uniforms,
      transparent: true,
    });

    const clusterGroups: THREE.Group[] = [];
    LINES.forEach((line, li) => {
      // <----3D-DESIGN OF YOUR CHOICE----->
      const group = new THREE.Group();
      const text = line.text;
      const charW = 34 * line.size;
      const startX = (-(text.length - 1) * charW) / 2;
      text.split('').forEach((_, ci) => {
        const mesh = new THREE.Mesh(boxGeo, material);
        mesh.position.set(startX + ci * charW, 0, -li * 32);
        mesh.scale.setScalar(line.size);
        group.add(mesh);
      });
      group.position.y = (2 - li) * 62;
      scene.add(group);
      clusterGroups.push(group);
    });

    const onResize = () => {
      const rw = Math.max(1, el.clientWidth);
      const rh = Math.max(1, el.clientHeight);
      camera.aspect = rw / rh;
      camera.updateProjectionMatrix();
      renderer.setSize(rw, rh);
    };
    window.addEventListener('resize', onResize);

    let disposed = false;
    let raf = 0;
    const start = performance.now();

    const loop = (now: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = reducedRef.current ? 0 : (now - start) * 0.001;
      const isScroll = isScrollRef.current;
      const sp = scrollRef.current;
      uniforms.uTime.value = t + (isScroll ? sp * 3.0 : 0);
      uniforms.uDisplace.value = kineticRef.current && !reducedRef.current ? Math.sin(t * 1.4 + sp * 4) * 2.2 : 0;
      uniforms.uRotateX.value = rotRef.current.x;
      uniforms.uRotateY.value = rotRef.current.y;
      camera.position.z = isScroll && !reducedRef.current ? 620 - sp * 185 : 620;

      clusterGroups.forEach((group, i) => {
        if (!reducedRef.current) {
          group.rotation.x = Math.sin(t * 0.7 + i) * 0.06;
          group.rotation.y = Math.cos(t * 0.5 + i) * 0.06 + (isScroll ? (sp - 0.5) * 0.35 : 0);
          group.position.z = Math.sin(t * 0.8 + i * 2) * 14 + (isScroll ? sp * (i - 2) * 22 : 0);
        }
      });

      renderer.render(scene, camera);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      clusterGroups.forEach((g) => scene.remove(g));
      boxGeo.dispose();
      material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === el) {
        el.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        setActiveLine((i) => (i + 1) % LINES.length);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        setActiveLine((i) => (i + LINES.length - 1) % LINES.length);
      } else if (e.key === 'Home') {
        setActiveLine(0);
      } else if (e.key === 'End') {
        setActiveLine(LINES.length - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <section
      ref={sectionRef}
      className={`relative w-full bg-[#050507] text-white ${isScrollMode ? 'min-h-[260vh]' : 'min-h-[700px] overflow-hidden'}`}
      aria-label="Swiss International Typography"
      role="region"
      onMouseMove={
        isScrollMode
          ? undefined
          : (e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              setMouse({
                x: (e.clientX - rect.left) / (rect.width || 1) - 0.5,
                y: (e.clientY - rect.top) / (rect.height || 1) - 0.5,
              });
            }
      }
    >
      <div className={`relative w-full flex flex-col justify-between p-6 md:p-10 ${isScrollMode ? 'sticky top-0 min-h-screen overflow-hidden' : 'min-h-[700px]'}`}>
      {/* Swiss modular background grid */}
      {showGrid && (
        <div
          className="absolute inset-0 z-0 pointer-events-none opacity-25"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(0,255,204,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,255,204,0.12) 1px, transparent 1px)',
            backgroundSize: '80px 80px',
          }}
          aria-hidden="true"
        />
      )}

      {/* Three.js 3D block backdrop at z-0 */}
      <div
        ref={threeMountRef}
        className="absolute inset-0 z-0 pointer-events-none opacity-55"
        aria-hidden="true"
      />

      {/* Top row: Swiss masthead & controls (non-overlapping) */}
      <div className="relative z-20 flex flex-col md:flex-row justify-between items-start gap-6">
        <div className="w-64 md:w-80 flex flex-col gap-3 bg-[#050507]/75 backdrop-blur-md p-4 border border-white/10">
          <span className="text-[10px] uppercase tracking-widest text-[#00ffcc] font-mono">
            COMP-201 · SWISS GRID
          </span>
          <h1 className="text-4xl md:text-5xl font-black tracking-tighter leading-none">
            HELVETIC<br />
            <span className="text-[#00ffcc]">GRID</span>
          </h1>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setShowGrid((g) => !g)}
              aria-pressed={showGrid}
              className={`flex-1 py-2 border text-[10px] font-bold uppercase tracking-widest transition-colors ${
                showGrid
                  ? 'border-[#00ffcc] bg-[#00ffcc]/15 text-[#00ffcc]'
                  : 'border-white/20 text-slate-300 hover:bg-white/10'
              }`}
            >
              Grid {showGrid ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={() => setKineticMode((k) => !k)}
              aria-pressed={kineticMode}
              className={`flex-1 py-2 border text-[10px] font-bold uppercase tracking-widest transition-colors ${
                kineticMode
                  ? 'border-[#00ffcc] bg-[#00ffcc]/15 text-[#00ffcc]'
                  : 'border-white/20 text-slate-300 hover:bg-white/10'
              }`}
            >
              Typo {kineticMode ? 'KINETIC' : 'STATIC'}
            </button>
          </div>
          <p className="text-slate-300 text-xs font-mono leading-relaxed">
            Optical 3D type kinetics · asymmetric Swiss layout · WebGL shaders
          </p>
        </div>

        <div className="w-full md:w-72 flex flex-col gap-3 bg-[#050507]/75 backdrop-blur-md p-4 border border-white/10">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              aria-label="Previous typographic line"
              onClick={() => setActiveLine((i) => (i + LINES.length - 1) % LINES.length)}
              className="flex flex-col items-center gap-1 py-2.5 border border-white/15 bg-white/5 text-[10px] font-bold uppercase tracking-widest text-slate-200 hover:bg-white/10 active:scale-95 transition-all"
            >
              <RotateCcw size={14} strokeWidth={2} />
              <span>Prev</span>
            </button>
            <button
              type="button"
              aria-label="Next typographic line"
              onClick={() => setActiveLine((i) => (i + 1) % LINES.length)}
              className="flex flex-col items-center gap-1 py-2.5 border border-white/15 bg-white/5 text-[10px] font-bold uppercase tracking-widest text-slate-200 hover:bg-white/10 active:scale-95 transition-all"
            >
              <RotateCcw size={14} strokeWidth={2} className="-scale-x-100" />
              <span>Next</span>
            </button>
          </div>
          <div className="border-t border-white/10 pt-3 flex items-center justify-between text-[10px] text-slate-300 font-mono">
            <span>{isScrollMode ? `SCROLL ${String(Math.round(scrollProgress * 100)).padStart(2, '0')}% · ` : ''}LINE 0{activeLine + 1} / 0{LINES.length}</span>
            <span className="text-[#00ffcc]">{LINES[activeLine].lang.toUpperCase()} · {Math.round(LINES[activeLine].size * 100)}%</span>
          </div>
        </div>
      </div>

      {/* Center: Vertical kinetic typography stack (spaced vertically so ZERO overlap!) */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center my-6 min-h-[280px]">
        <div className="w-full max-w-4xl flex flex-col items-center gap-2">
          {LINES.map((line, i) => {
            const isActive = i === activeLine;
            return (
              <button
                key={line.text}
                type="button"
                onClick={() => setActiveLine(i)}
                className="group relative select-none text-center focus:outline-none transition-all duration-300"
                style={{
                  transform:
                    kineticMode && !reducedMotion
                      ? `translateX(${isActive ? 0 : (i - activeLine) * 18}px) scale(${isActive ? 1.04 : 0.92})`
                      : 'none',
                  opacity: isActive ? 1 : Math.abs(i - activeLine) === 1 ? 0.55 : 0.28,
                  filter: isActive ? 'drop-shadow(0 0 18px rgba(0,255,204,0.45))' : 'none',
                }}
              >
                <span
                  className={`block tracking-tighter leading-[0.92] transition-all ${
                    isActive
                      ? 'text-4xl sm:text-6xl md:text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-[#a7f3d0] to-[#00ffcc]'
                      : 'text-2xl sm:text-3xl md:text-4xl font-bold text-slate-300 hover:text-white'
                  }`}
                >
                  {line.text}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom footer bar */}
      <div className="relative z-10 border-t border-white/10 pt-3 flex flex-wrap justify-between items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-slate-400">
        <span>{isScrollMode ? 'SCROLL TO STEP LINES · COMP-373' : '↑ ↓ STEP LINES · HOME / END JUMP'}</span>
        <span>COMP-201 · SWISS INTERNATIONAL TYPOGRAPHY</span>
      </div>
      </div>
    </section>
  );
}

export default function COMP201SwissInternationalTypography() {
  return <TypographicSpace />;
}
