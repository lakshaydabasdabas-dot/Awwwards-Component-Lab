import * as React from "react";
import { useRef, useEffect, useState, useCallback } from "react";
import * as THREE from "three";

/**
 * COMP-061 — SwissTypoCard
 * World: Swiss international typography — Ivory #F5F3EE / Vermilion #FF3B00 / Ink #1A1A1A
 * Mechanics: Three.js custom GLSL optical wave ribbon + world-space fresnel shader,
 * asymmetrical Swiss grid, clamp() optical typography, interactive grid-mode switcher,
 * keyboard ARIA, prefers-reduced-motion support.
 *
 * Zero-prop standalone mounting — rich defaults, instant interactive visuals at frame 0.
 */

const SWISS_IVORY = "#F5F3EE";
const VERMILION = "#FF3B00";

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const DISPLACEMENT_VS = `
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying vec2 vUv;
  uniform float uTime;
  uniform float uHover;
  uniform float uMode;
  void main() {
    vUv = uv;
    vec3 pos = position;
    float freq = 2.6 + uMode * 1.4;
    float amp = 0.16 + uHover * 0.22;
    float n1 = sin(uv.x * freq * 3.14159 + uTime * 1.15) * cos(uv.y * 4.0 - uTime * 0.8);
    float n2 = sin((uv.x * 0.7 - uv.y * 0.5) * 9.0 + uTime * 1.6) * 0.45;
    float disp = (n1 + n2) * amp;
    pos.z += disp;

    float dx = (cos(uv.x * freq * 3.14159 + uTime * 1.15) * cos(uv.y * 4.0 - uTime * 0.8) * freq * 3.14159) * amp * 0.08;
    float dy = (-sin(uv.x * freq * 3.14159 + uTime * 1.15) * sin(uv.y * 4.0 - uTime * 0.8) * 4.0) * amp * 0.08;
    vec3 localNormal = normalize(vec3(-dx, -dy, 1.0));
    vNormal = normalize(normalMatrix * localNormal);
    vec4 world = modelMatrix * vec4(pos, 1.0);
    vWorldPos = world.xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const DISPLACEMENT_FS = `
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying vec2 vUv;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uTime;
  uniform float uHover;
  uniform float uMode;
  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.8);

    // Sculpted Swiss architectural bands (no blurry checkerboard)
    float flow = sin(vUv.x * 5.0 + vUv.y * 2.5 - uTime * 0.75 + uMode * 1.2);
    float band = smoothstep(-0.35, 0.55, flow + fresnel * 0.45);
    float hairline = smoothstep(0.94, 0.99, abs(sin((vUv.y * 8.0 + flow * 0.35) * 3.14159)));

    vec3 warmWhite = vec3(0.985, 0.975, 0.955);
    vec3 deepRed = vec3(0.76, 0.14, 0.02);
    vec3 base = mix(uColorA, uColorB, band * 0.88);
    base = mix(base, deepRed, smoothstep(0.55, 1.0, band) * 0.32);
    base += fresnel * warmWhite * (0.35 + uHover * 0.45);
    base = mix(base, warmWhite, hairline * 0.35);

    float grain = fract(sin(dot(vUv * 120.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    base += grain * 0.018;
    gl_FragColor = vec4(base, 1.0);
  }
`;

type GridMode = "ASYMMETRIC" | "MODULAR" | "RADIAL";
// <----INSERT YOUR CARD DESIGN----->
const GRID_MODES: GridMode[] = ["ASYMMETRIC", "MODULAR", "RADIAL"];

interface COMP_061_Props {
  className?: string;
  title?: string;
  subtitle?: string;
  body?: string;
  hoverIntensity?: number;
  disabled?: boolean;
  reducedMotion?: boolean;
}

// <----INSERT YOUR CARD DESIGN----->
export function COMP_061_SwissTypoCard({
  className = "",
  title = "Neue Haas Grotesk",
  subtitle = "Swiss International Typography",
  body = "A disciplined grid anchors the composition. Asymmetrical balance, objective typography, and a restrained palette of ivory and vermilion communicate clarity and precision at every scale.",
  hoverIntensity = 1,
  disabled = false,
  reducedMotion = false,
}: COMP_061_Props) {
  const cardRef = useRef<HTMLElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const [modeIndex, setModeIndex] = useState(0);
  const [pulseCount, setPulseCount] = useState(0);
  const [prefersReduced, setPrefersReduced] = useState(false);

  const hoverTargetRef = useRef(0);
  const hoverCurrentRef = useRef(0);
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerCurrentRef = useRef({ x: 0, y: 0 });
  const modeRef = useRef(0);
  const pulseImpulseRef = useRef(0);
  const renderOnceRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReduced(mql.matches);
    const onChange = () => setPrefersReduced(mql.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    modeRef.current = modeIndex;
    renderOnceRef.current?.();
  }, [modeIndex]);

  const reduced = reducedMotion || disabled || prefersReduced;

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (reduced || !cardRef.current) return;
      const rect = cardRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      pointerTargetRef.current = { x: nx, y: ny };
      hoverTargetRef.current = Math.min(Math.hypot(nx, ny) * 1.8 * hoverIntensity, 1);
    },
    [reduced, hoverIntensity]
  );

  const handlePointerLeave = useCallback(() => {
    pointerTargetRef.current = { x: 0, y: 0 };
    hoverTargetRef.current = 0;
  }, []);

  const triggerPulse = useCallback(() => {
    if (disabled) return;
    pulseImpulseRef.current = 1;
    setPulseCount((c) => c + 1);
    setModeIndex((i) => (i + 1) % GRID_MODES.length);
  }, [disabled]);

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    let disposed = false;
    let rafId = 0;

    const width = host.clientWidth || 320;
    const height = host.clientHeight || 420;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.z = 2.65;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0xf5f3ee, 1);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    host.appendChild(renderer.domElement);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.PlaneGeometry(3.2, 2.8, 96, 96);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uHover: { value: 0 },
        uMode: { value: 0 },
        uColorA: { value: new THREE.Color(SWISS_IVORY) },
        uColorB: { value: new THREE.Color(VERMILION) },
      },
      vertexShader: DISPLACEMENT_VS,
      fragmentShader: DISPLACEMENT_FS,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const mesh = new THREE.Mesh(geometry, material);
    mesh.rotation.z = -0.14;
    scene.add(mesh);

    const clock = new THREE.Clock();

    const renderFrame = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const elapsed = reduced ? 0.35 : clock.getElapsedTime();
      pulseImpulseRef.current *= 0.92;
      const targetH = reduced ? 0.15 : Math.min(1, hoverTargetRef.current + pulseImpulseRef.current * 0.7);
      hoverCurrentRef.current += (targetH - hoverCurrentRef.current) * (reduced ? 1 : 0.12);

      pointerCurrentRef.current.x += (pointerTargetRef.current.x - pointerCurrentRef.current.x) * 0.12;
      pointerCurrentRef.current.y += (pointerTargetRef.current.y - pointerCurrentRef.current.y) * 0.12;

      material.uniforms.uTime.value = elapsed;
      material.uniforms.uHover.value = hoverCurrentRef.current;
      material.uniforms.uMode.value += (modeRef.current - material.uniforms.uMode.value) * (reduced ? 1 : 0.1);

      if (!reduced) {
        mesh.rotation.x = -pointerCurrentRef.current.y * 0.24;
        mesh.rotation.y = pointerCurrentRef.current.x * 0.28;
        mesh.position.x = pointerCurrentRef.current.x * 0.31;
        mesh.position.y = -pointerCurrentRef.current.y * 0.31;
      }

      renderer.render(scene, camera);
    };

    renderOnceRef.current = renderFrame;

    const syncSize = () => {
      if (disposed || !host) return;
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (w <= 0 || h <= 0) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (reduced) renderFrame();
    };

    const ro = new ResizeObserver(syncSize);
    ro.observe(host);

    const tick = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      renderFrame();
      if (!reduced) {
        rafId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      renderOnceRef.current = null;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, [reduced]);

  const currentMode = GRID_MODES[modeIndex];

  return (
    <div className="relative min-h-[680px] md:min-h-screen w-full flex items-center justify-center bg-[#EBE7DE] p-4 sm:p-8 md:p-12 overflow-hidden">
      {/* Swiss architectural registration backdrop */}
      <div className="absolute inset-0 pointer-events-none opacity-45" aria-hidden="true">
        <div className="absolute inset-y-0 left-[12%] w-px bg-[#FF3B00]/20" />
        <div className="absolute inset-y-0 right-[12%] w-px bg-[#1A1A1A]/10" />
        <div className="absolute inset-x-0 top-[18%] h-px bg-[#1A1A1A]/10" />
        <div className="absolute inset-x-0 bottom-[18%] h-px bg-[#FF3B00]/20" />
      </div>

      <section
        ref={cardRef}
        role="region"
        aria-label={title}
        tabIndex={0}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onFocus={() => {
          hoverTargetRef.current = 0.45;
        }}
        onBlur={() => {
          hoverTargetRef.current = 0;
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            triggerPulse();
          }
        }}
        className={`
          relative w-full max-w-[780px] min-h-[460px] grid grid-cols-1 md:grid-cols-12
          rounded-[1.5rem] border border-[#1A1A1A]/15 bg-transparent
          shadow-[0_32px_85px_-16px_rgba(26,26,26,0.16)]
          overflow-hidden transition-shadow duration-300
          focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B00] focus-visible:ring-offset-4 focus-visible:ring-offset-[#EBE7DE]
          ${className}
        `}
      >
        {/* Left Swiss typographic grid column */}
        <div className="relative z-10 md:col-span-7 p-7 sm:p-9 md:p-10 flex flex-col justify-between bg-[#F5F3EE] border-b md:border-b-0 md:border-r border-[#1A1A1A]/12">
          <div>
            <div className="flex items-center justify-between gap-3 mb-6">
              <span className="inline-flex w-fit items-center gap-2 px-2.5 py-1 text-[0.7rem] font-bold tracking-[0.28em] uppercase text-[#D12E00] border border-[#FF3B00]/45 bg-[#FF3B00]/10 rounded-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FF3B00]" aria-hidden="true" />
                SECTION 01 · GRID
              </span>
              <span className="text-[0.68rem] font-mono font-semibold tracking-[0.2em] text-[#1A1A1A]/55">
                {currentMode}
              </span>
            </div>

            <h2
              className={`text-[clamp(2rem,1.4rem+2.5vw,3.1rem)] font-[800] leading-[0.98] tracking-[-0.03em] mb-2.5 text-[#1A1A1A] ${
                reduced ? "opacity-85" : "opacity-100"
              }`}
            >
              {title}
            </h2>
            <h3 className="text-[clamp(0.95rem,0.85rem+0.6vw,1.2rem)] font-semibold leading-[1.3] tracking-[0.02em] mb-5 text-[#D12E00]">
              {subtitle}
            </h3>
            <p className="text-[clamp(0.88rem,0.82rem+0.35vw,1rem)] leading-[1.68] max-w-[44ch] text-[#1A1A1A]/80">
              {body}
            </p>
          </div>

          {/* Interactive grid-mode controls */}
          <div className="mt-8 pt-5 border-t border-[#1A1A1A]/12 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5" role="group" aria-label="Grid discipline mode">
              {GRID_MODES.map((mode, idx) => {
                const active = idx === modeIndex;
                return (
                  <button
                    key={mode}
                    type="button"
                    disabled={disabled}
                    aria-pressed={active}
                    aria-label={`Grid mode 0${idx + 1}: ${mode}`}
                    onClick={() => setModeIndex(idx)}
                    className={`px-2.5 py-1.5 text-[0.65rem] font-bold tracking-[0.16em] uppercase rounded-sm border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B00] ${
                      active
                        ? "bg-[#1A1A1A] text-[#F5F3EE] border-[#1A1A1A]"
                        : "bg-transparent text-[#1A1A1A]/70 border-[#1A1A1A]/20 hover:border-[#FF3B00] hover:text-[#D12E00]"
                    }`}
                  >
                    0{idx + 1}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={disabled}
              onClick={triggerPulse}
              className="inline-flex items-center gap-2 px-3 py-1.5 text-[0.68rem] font-bold tracking-[0.2em] uppercase text-[#F5F3EE] bg-[#FF3B00] hover:bg-[#D93200] rounded-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1A1A1A]"
            >
              CYCLE SPECIMEN
              <span className="font-mono text-[0.65rem] opacity-90">#{pulseCount}</span>
            </button>
          </div>
        </div>

        {/* Right Three.js GLSL optical specimen viewport */}
        <div className="relative md:col-span-5 min-h-[240px] md:min-h-full bg-transparent overflow-hidden">
          <div ref={canvasHostRef} className="absolute inset-0 z-0" aria-hidden="true" />
          <div className="relative z-10 h-full p-6 flex flex-col justify-between pointer-events-none">
            <div className="flex items-center justify-between text-[0.65rem] font-mono tracking-[0.2em] uppercase text-[#1A1A1A] bg-[#F5F3EE]/85 backdrop-blur-sm px-2.5 py-1 border border-[#1A1A1A]/15 w-fit">
              GLSL · FRESNEL WAVE
            </div>
            <div className="self-end text-right bg-[#F5F3EE]/90 backdrop-blur-sm px-3 py-2 border border-[#1A1A1A]/15">
              <span className="block text-[0.6rem] font-mono tracking-[0.25em] text-[#D12E00] uppercase">
                OPTICAL RATIO
              </span>
              <span className="block text-sm font-black tracking-tight text-[#1A1A1A]">
                1 : 1.618 · 60FPS
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default COMP_061_SwissTypoCard;
