import * as React from "react";
import { useRef, useEffect, useState, useCallback } from "react";
import * as THREE from "three";

/**
 * COMP-065 — CinematicDarkCard
 * World: Cinematic dark interfaces — Obsidian Indigo #06070A / Mercury #6366F1 / Luminous Ice #E0E7FF
 * Mechanics: Three.js volumetric aurora & caustic glow GLSL shader with cursor light tracking,
 * world-space fresnel rim, sequence mode controls, full keyboard ARIA, prefers-reduced-motion.
 *
 * Zero-prop standalone mounting — rich defaults, instant interactive visuals at frame 0.
 */

const INDIGO = "#06070A";
const MERCURY = "#6366F1";
const SERIF_FONT = 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif';

// <----3D-DESIGN OF YOUR CHOICE----->
const CINEMATIC_VS = `
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying vec2 vUv;
  uniform float uTime;
  uniform float uHover;
  void main() {
    vUv = uv;
    vec3 pos = position;
    float amp = 0.08 + uHover * 0.16;
    float wave = sin(uv.x * 4.5 + uTime * 0.9) * cos(uv.y * 3.2 - uTime * 0.65) * amp;
    pos.z += wave;
    float dx = cos(uv.x * 4.5 + uTime * 0.9) * cos(uv.y * 3.2 - uTime * 0.65) * 4.5 * amp * 0.14;
    float dy = -sin(uv.x * 4.5 + uTime * 0.9) * sin(uv.y * 3.2 - uTime * 0.65) * 3.2 * amp * 0.14;
    vNormal = normalize(normalMatrix * normalize(vec3(-dx, -dy, 1.0)));
    vWorldPos = (modelMatrix * vec4(pos, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

// <----3D-DESIGN OF YOUR CHOICE----->
const CINEMATIC_FS = `
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying vec2 vUv;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec2 uPointer;
  uniform float uTime;
  uniform float uHover;
  uniform float uSequence;
  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);

    // Volumetric horizon & caustic light stream
    vec2 lightCenter = vec2(0.72 + uPointer.x * 0.25, 0.48 - uPointer.y * 0.25);
    float dist = length((vUv - lightCenter) * vec2(1.1, 1.6));
    float beam = exp(-dist * (2.4 - uHover * 0.7));

    float caustic = sin(vUv.x * (6.0 + uSequence * 2.5) + uTime * 0.8 + sin(vUv.y * 5.0 - uTime * 0.6));
    float ribbon = smoothstep(-0.2, 0.9, caustic) * 0.45 + 0.55;
    float anamorphic = exp(-abs(vUv.y - lightCenter.y) * (10.0 - uSequence * 2.5)) * (0.2 + 0.15 * uSequence);

    vec3 iceGlow = vec3(0.78, 0.84, 1.0);
    vec3 base = mix(uColorA, uColorB, beam * ribbon * 0.92);
    base += beam * iceGlow * (0.35 + uHover * 0.35);
    base += anamorphic * mix(uColorB, iceGlow, 0.5) * (0.45 + uHover * 0.5);
    base += fresnel * iceGlow * (0.45 + uHover * 0.55);

    // Subtle film vignette keeping left editorial copy crisp
    float leftFade = smoothstep(0.0, 0.55, vUv.x);
    base = mix(uColorA * 1.15, base, 0.45 + leftFade * 0.55);

    float grain = fract(sin(dot(vUv * 160.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    base += grain * 0.018;
    gl_FragColor = vec4(base, 1.0);
  }
`;

// <----INSERT YOUR CARD DESIGN----->
const SEQUENCES = ["VOLUMETRIC", "CAUSTIC", "ANAMORPHIC"];

interface COMP_065_Props {
  className?: string;
  title?: string;
  subtitle?: string;
  body?: string;
  hoverIntensity?: number;
  disabled?: boolean;
  reducedMotion?: boolean;
}

// <----INSERT YOUR CARD DESIGN----->
export function COMP_065_CinematicDarkCard({
  className = "",
  title = "Nocturne Sequence",
  subtitle = "Cinematic Dark Interface",
  body = "A deep obsidian-indigo void pierced by mercury volumetric light. Raymarched glow and kinetic fresnel edges create a cinematic surface that reacts to the cursor.",
  hoverIntensity = 1,
  disabled = false,
  reducedMotion = false,
}: COMP_065_Props) {
  const cardRef = useRef<HTMLElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const [seqIndex, setSeqIndex] = useState(0);
  const [apertureBoost, setApertureBoost] = useState(false);
  const [prefersReduced, setPrefersReduced] = useState(false);

  const hoverTargetRef = useRef(0.25);
  const hoverCurrentRef = useRef(0.25);
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerCurrentRef = useRef({ x: 0, y: 0 });
  const seqRef = useRef(0);
  const boostRef = useRef(false);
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
    seqRef.current = seqIndex;
    renderOnceRef.current?.();
  }, [seqIndex]);

  useEffect(() => {
    boostRef.current = apertureBoost;
    renderOnceRef.current?.();
  }, [apertureBoost]);

  const reduced = reducedMotion || disabled || prefersReduced;

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (reduced || !cardRef.current) return;
      const rect = cardRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      pointerTargetRef.current = { x: nx, y: ny };
      hoverTargetRef.current = Math.min(0.25 + Math.hypot(nx, ny) * 1.5 * hoverIntensity, 1);
    },
    [reduced, hoverIntensity]
  );

  const handlePointerLeave = useCallback(() => {
    pointerTargetRef.current = { x: 0, y: 0 };
    hoverTargetRef.current = 0.25;
  }, []);

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    let disposed = false;
    let rafId = 0;

    const w = host.clientWidth || 720;
    const h = host.clientHeight || 460;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
    camera.position.z = 2.4;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.setClearColor(0x06070a, 1);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    host.appendChild(renderer.domElement);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.PlaneGeometry(4.2, 2.6, 96, 64);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uHover: { value: 0.25 },
        uSequence: { value: 0 },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uColorA: { value: new THREE.Color(INDIGO) },
        uColorB: { value: new THREE.Color(MERCURY) },
      },
      vertexShader: CINEMATIC_VS,
      fragmentShader: CINEMATIC_FS,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const clock = new THREE.Clock();

    const renderFrame = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const elapsed = reduced ? 0.8 : clock.getElapsedTime();
      const targetH = boostRef.current ? 1 : hoverTargetRef.current;
      hoverCurrentRef.current += (targetH - hoverCurrentRef.current) * (reduced ? 1 : 0.1);

      pointerCurrentRef.current.x += (pointerTargetRef.current.x - pointerCurrentRef.current.x) * 0.1;
      pointerCurrentRef.current.y += (pointerTargetRef.current.y - pointerCurrentRef.current.y) * 0.1;

      material.uniforms.uTime.value = elapsed;
      material.uniforms.uHover.value = hoverCurrentRef.current;
      material.uniforms.uSequence.value += (seqRef.current - material.uniforms.uSequence.value) * (reduced ? 1 : 0.1);
      (material.uniforms.uPointer.value as THREE.Vector2).set(
        pointerCurrentRef.current.x,
        pointerCurrentRef.current.y
      );

      if (!reduced) {
        mesh.rotation.x = -pointerCurrentRef.current.y * 0.26;
        mesh.rotation.y = pointerCurrentRef.current.x * 0.31;
      }

      renderer.render(scene, camera);
    };

    renderOnceRef.current = renderFrame;

    const syncSize = () => {
      if (disposed || !host) return;
      const cw = host.clientWidth;
      const ch = host.clientHeight;
      if (cw <= 0 || ch <= 0) return;
      renderer.setSize(cw, ch);
      camera.aspect = cw / ch;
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

  return (
    <div className="relative min-h-[680px] md:min-h-screen w-full flex items-center justify-center bg-[#040509] p-4 sm:p-8 md:p-12 overflow-hidden">
      <section
        ref={cardRef}
        role="region"
        aria-label={title}
        tabIndex={0}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onFocus={() => {
          hoverTargetRef.current = 0.6;
        }}
        onBlur={() => {
          hoverTargetRef.current = 0.25;
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (!disabled) setApertureBoost((b) => !b);
          }
        }}
        className={`
          relative w-full max-w-[780px] min-h-[460px] flex flex-col justify-between p-7 sm:p-10
          rounded-[2rem] border border-[#818CF8]/35 bg-transparent
          shadow-[0_36px_110px_-20px_rgba(99,102,241,0.35)]
          overflow-hidden transition-shadow duration-300
          focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818CF8] focus-visible:ring-offset-4 focus-visible:ring-offset-[#040509]
          ${className}
        `}
      >
        {/* Full-bleed WebGL volumetric aurora */}
        <div ref={canvasHostRef} className="absolute inset-0 z-0" aria-hidden="true" />

        {/* Subtle inner glass bezel */}
        <div
          className="absolute inset-3 rounded-[1.5rem] border border-[#9BA3FF]/20 pointer-events-none z-0"
          aria-hidden="true"
        />

        {/* Foreground high-contrast content */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-[#818CF8] shadow-[0_0_12px_#6366F1]" aria-hidden="true" />
            <span className="text-[0.72rem] font-semibold tracking-[0.42em] uppercase text-[#C7CEFF]">
              NOCTURNE · 05
            </span>
          </div>
          <span className="px-2.5 py-1 rounded-full border border-[#818CF8]/35 bg-[#0A0D1A]/75 text-[0.65rem] font-mono tracking-[0.2em] uppercase text-[#E0E7FF]">
            {SEQUENCES[seqIndex]} · f/{apertureBoost ? "1.4" : "2.8"}
          </span>
        </div>

        <div className="relative z-10 my-8 max-w-[500px]">
          <h2
            className="text-[clamp(2rem,1.5rem+2.2vw,3.2rem)] font-[800] leading-[1.03] tracking-[-0.02em] mb-2.5 text-[#F8FAFC]"
            style={{ fontFamily: SERIF_FONT }}
          >
            {title}
          </h2>
          <h3
            className="text-[clamp(1rem,0.88rem+0.6vw,1.28rem)] font-medium tracking-[0.08em] mb-5 text-[#A5B4FC] italic"
            style={{ fontFamily: SERIF_FONT }}
          >
            {subtitle}
          </h3>
          <p
            className="text-[clamp(0.9rem,0.84rem+0.4vw,1.06rem)] leading-[1.7] max-w-[44ch] text-[#E2E8F0]"
            style={{ fontFamily: SERIF_FONT }}
          >
            {body}
          </p>
        </div>

        <div className="relative z-10 pt-5 border-t border-[#818CF8]/25 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Lighting sequence mode">
            {SEQUENCES.map((seq, idx) => {
              const active = idx === seqIndex;
              return (
                <button
                  key={seq}
                  type="button"
                  disabled={disabled}
                  aria-pressed={active}
                  onClick={() => setSeqIndex(idx)}
                  className={`px-3 py-1.5 text-[0.65rem] font-semibold tracking-[0.18em] uppercase rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E0E7FF] ${
                    active
                      ? "bg-[#6366F1] text-white border-[#818CF8]"
                      : "bg-[#0A0D1A]/75 text-[#C7CEFF] border-[#818CF8]/30 hover:border-[#C7CEFF]"
                  }`}
                >
                  0{idx + 1} · {seq}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={disabled}
            aria-pressed={apertureBoost}
            onClick={() => setApertureBoost((b) => !b)}
            className={`px-3 py-1.5 text-[0.66rem] font-mono tracking-[0.18em] uppercase rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E0E7FF] ${
              apertureBoost
                ? "bg-[#E0E7FF] text-[#06070A] border-[#E0E7FF]"
                : "bg-[#0A0D1A]/80 text-[#A5B4FC] border-[#818CF8]/40 hover:text-white"
            }`}
          >
            {apertureBoost ? "FLARE: MAX" : "BOOST FLARE"}
          </button>
        </div>
      </section>
    </div>
  );
}

export default COMP_065_CinematicDarkCard;
