import * as React from "react";
import { useRef, useEffect, useState, useCallback } from "react";
import * as THREE from "three";

/**
 * COMP-064 — MinimalistLuxuryCard
 * World: Minimalist luxury — Bauhaus Cream #FFFDF7 / Cobalt #2563EB / Gold #B8860B
 * Mechanics: Three.js iridescent sapphire-and-gold fresnel shader, gold corner hairlines,
 * high-contrast serif clamp typography, atelier finish selector, full keyboard ARIA,
 * prefers-reduced-motion support.
 *
 * Zero-prop standalone mounting — rich defaults, instant interactive visuals at frame 0.
 */

const CREAM = "#FFFDF7";
const COBALT = "#2563EB";
const GOLD = "#B8860B";
const SERIF_FONT = 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif';

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const LUXURY_VS = `
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying vec2 vUv;
  uniform float uTime;
  uniform float uHover;
  void main() {
    vUv = uv;
    vec3 pos = position;
    float amp = 0.08 + uHover * 0.14;
    float wave = sin((uv.x * 1.4 + uv.y * 0.8) * 4.2 + uTime * 0.75) * amp;
    pos.z += wave;
    float d = cos((uv.x * 1.4 + uv.y * 0.8) * 4.2 + uTime * 0.75) * 4.2 * amp * 0.12;
    vNormal = normalize(normalMatrix * normalize(vec3(-d * 1.4, -d * 0.8, 1.0)));
    vWorldPos = (modelMatrix * vec4(pos, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const LUXURY_FS = `
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying vec2 vUv;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uGold;
  uniform float uTime;
  uniform float uHover;
  uniform float uTone;
  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);

    float fold = sin(vUv.y * 4.2 + sin(vUv.x * 2.8 + uTime * 0.45) * 0.95 + uTone);
    float silk = smoothstep(-0.4, 0.75, fold + fresnel * 0.45);
    float glint = pow(max(0.0, sin((vUv.x + vUv.y) * 5.5 - uTime * 0.55)), 5.0);
    float goldVein = smoothstep(0.94, 0.995, abs(sin((vUv.x * 0.7 + vUv.y * 1.3 + fold * 0.12) * 6.0)));

    vec3 deepCobalt = vec3(0.06, 0.16, 0.52);
    vec3 base = mix(uColorA, uColorB, silk * 0.88);
    base = mix(base, deepCobalt, smoothstep(0.55, 1.0, silk) * 0.35);
    base += fresnel * uGold * (0.65 + uHover * 0.65);
    base += glint * vec3(1.0, 0.96, 0.85) * 0.38;
    base = mix(base, uGold * 1.35, goldVein * 0.32);

    float grain = fract(sin(dot(vUv * 120.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    base += grain * 0.014;
    gl_FragColor = vec4(base, 1.0);
  }
`;

// <----INSERT YOUR FORM INPUTS----->
const FINISHES = [
  { id: "SAPPHIRE", label: "Sapphire Silk", color: "#2563EB" },
  { id: "ROYAL", label: "Deep Lapis", color: "#1D4ED8" },
  { id: "GILDED", label: "Gilded Pearl", color: "#9A6F04" },
];
const FINISH_COLORS = FINISHES.map((f) => new THREE.Color(f.color));

interface COMP_064_Props {
  className?: string;
  title?: string;
  subtitle?: string;
  body?: string;
  hoverIntensity?: number;
  disabled?: boolean;
  reducedMotion?: boolean;
}

// <----INSERT YOUR CARD DESIGN----->
export function COMP_064_MinimalistLuxuryCard({
  className = "",
  title = "Maison de Luxe",
  subtitle = "Minimalist Luxury",
  body = "Quiet confidence in every detail. Gold hairlines, a restrained cream-and-cobalt palette, and an iridescent fresnel surface speak without shouting.",
  hoverIntensity = 1,
  disabled = false,
  reducedMotion = false,
}: COMP_064_Props) {
  const cardRef = useRef<HTMLElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const [finishIdx, setFinishIdx] = useState(0);
  const [lockedAngle, setLockedAngle] = useState(false);
  const [prefersReduced, setPrefersReduced] = useState(false);

  const hoverTargetRef = useRef(0);
  const hoverCurrentRef = useRef(0);
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerCurrentRef = useRef({ x: 0, y: 0 });
  const finishRef = useRef(0);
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
    finishRef.current = finishIdx;
    renderOnceRef.current?.();
  }, [finishIdx]);

  const reduced = reducedMotion || disabled || prefersReduced;

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (reduced || lockedAngle || !cardRef.current) return;
      const rect = cardRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      pointerTargetRef.current = { x: nx, y: ny };
      hoverTargetRef.current = Math.min(Math.hypot(nx, ny) * 1.6 * hoverIntensity, 1);
    },
    [reduced, lockedAngle, hoverIntensity]
  );

  const handlePointerLeave = useCallback(() => {
    if (lockedAngle) return;
    pointerTargetRef.current = { x: 0, y: 0 };
    hoverTargetRef.current = 0;
  }, [lockedAngle]);

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    let disposed = false;
    let rafId = 0;

    const w = host.clientWidth || 280;
    const h = host.clientHeight || 380;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 100);
    camera.position.z = 2.55;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.setClearColor(0xfffdf7, 1);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    host.appendChild(renderer.domElement);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.PlaneGeometry(2.8, 2.8, 84, 84);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uHover: { value: 0 },
        uTone: { value: 0 },
        uColorA: { value: new THREE.Color(CREAM) },
        uColorB: { value: new THREE.Color(COBALT) },
        uGold: { value: new THREE.Color(GOLD) },
      },
      vertexShader: LUXURY_VS,
      fragmentShader: LUXURY_FS,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const clock = new THREE.Clock();

    const renderFrame = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const elapsed = reduced ? 0.6 : clock.getElapsedTime();
      hoverCurrentRef.current += (hoverTargetRef.current - hoverCurrentRef.current) * 0.1;
      pointerCurrentRef.current.x += (pointerTargetRef.current.x - pointerCurrentRef.current.x) * 0.1;
      pointerCurrentRef.current.y += (pointerTargetRef.current.y - pointerCurrentRef.current.y) * 0.1;

      const targetColor = FINISH_COLORS[finishRef.current] || FINISH_COLORS[0];
      material.uniforms.uColorB.value.lerp(targetColor, reduced ? 1 : 0.08);
      material.uniforms.uTime.value = elapsed;
      material.uniforms.uHover.value = hoverCurrentRef.current;
      material.uniforms.uTone.value += (finishRef.current * 0.9 - material.uniforms.uTone.value) * (reduced ? 1 : 0.08);

      if (!reduced) {
        mesh.rotation.x = -pointerCurrentRef.current.y * 0.2;
        mesh.rotation.y = pointerCurrentRef.current.x * 0.22;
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
    <div className="relative min-h-[680px] md:min-h-screen w-full flex items-center justify-center bg-[#F3EDE0] p-4 sm:p-8 md:p-12 overflow-hidden">
      <section
        ref={cardRef}
        role="region"
        aria-label={title}
        tabIndex={0}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onFocus={() => {
          hoverTargetRef.current = 0.35;
        }}
        onBlur={() => {
          if (!lockedAngle) hoverTargetRef.current = 0;
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (!disabled) setLockedAngle((v) => !v);
          }
        }}
        className={`
          relative w-full max-w-[780px] min-h-[460px] grid grid-cols-1 md:grid-cols-12 gap-6 p-7 sm:p-10
          rounded-[2.25rem] border border-[#B8860B]/30 bg-[#FFFDF7]
          shadow-[0_34px_90px_-18px_rgba(22,20,16,0.12)]
          overflow-hidden transition-shadow duration-300
          focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8860B] focus-visible:ring-offset-4 focus-visible:ring-offset-[#F3EDE0]
          ${className}
        `}
      >
        {/* Clean corner gold hairlines (positioned inside card margin, never touching typography) */}
        <div className="absolute inset-4 pointer-events-none" aria-hidden="true">
          <div className="absolute top-0 left-0 w-10 h-px bg-[#B8860B]/60" />
          <div className="absolute top-0 left-0 w-px h-10 bg-[#B8860B]/60" />
          <div className="absolute bottom-0 right-0 w-10 h-px bg-[#B8860B]/60" />
          <div className="absolute bottom-0 right-0 w-px h-10 bg-[#B8860B]/60" />
        </div>

        {/* Left typography column */}
        <div className="relative z-10 md:col-span-7 flex flex-col justify-between py-1">
          <div>
            <div className="flex items-center gap-2.5 mb-5">
              <div className="w-1.5 h-3.5 bg-[#B8860B] rounded-full" aria-hidden="true" />
              <span className="text-[0.72rem] font-semibold tracking-[0.42em] uppercase text-[#9A6F04]">
                LIMITED EDITION
              </span>
            </div>

            <h2
              className="text-[clamp(1.95rem,1.5rem+2vw,3rem)] font-[800] leading-[1.04] tracking-[-0.02em] mb-2.5 text-[#161410]"
              style={{ fontFamily: SERIF_FONT }}
            >
              {title}
            </h2>
            <h3
              className="text-[clamp(1rem,0.88rem+0.6vw,1.25rem)] font-medium tracking-[0.08em] mb-5 text-[#2563EB] italic"
              style={{ fontFamily: SERIF_FONT }}
            >
              {subtitle}
            </h3>
            <p
              className="text-[clamp(0.9rem,0.84rem+0.35vw,1.05rem)] leading-[1.72] max-w-[40ch] text-[#161410]/78"
              style={{ fontFamily: SERIF_FONT }}
            >
              {body}
            </p>
          </div>

          <div className="mt-8 pt-5 border-t border-[#B8860B]/25 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Surface refraction finish">
              {FINISHES.map((item, idx) => {
                const active = idx === finishIdx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={disabled}
                    aria-pressed={active}
                    onClick={() => setFinishIdx(idx)}
                    className={`px-2.5 py-1 text-[0.65rem] font-semibold tracking-[0.18em] uppercase rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8860B] ${
                      active
                        ? "bg-[#161410] text-[#FFFDF7] border-[#161410]"
                        : "bg-transparent text-[#161410]/70 border-[#B8860B]/35 hover:border-[#2563EB]"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={disabled}
              aria-pressed={lockedAngle}
              onClick={() => setLockedAngle((v) => !v)}
              className="text-[0.65rem] font-mono tracking-[0.18em] uppercase text-[#9A6F04] hover:text-[#2563EB] underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8860B]"
            >
              {lockedAngle ? "UNLOCK ANGLE" : "LOCK ANGLE"}
            </button>
          </div>
        </div>

        {/* Right framed Three.js iridescent sapphire & gold surface */}
        <div className="relative z-10 md:col-span-5 min-h-[240px] md:min-h-full rounded-[1.5rem] border border-[#B8860B]/35 overflow-hidden bg-transparent shadow-inner">
          <div ref={canvasHostRef} className="absolute inset-0 z-0" aria-hidden="true" />
          <div className="relative z-10 h-full p-5 flex flex-col justify-between pointer-events-none">
            <span className="w-fit px-2.5 py-1 rounded-full bg-[#FFFDF7]/90 border border-[#B8860B]/35 text-[0.6rem] font-mono tracking-[0.2em] uppercase text-[#161410]">
              N° 064 · ATELIER
            </span>
            <div className="bg-[#FFFDF7]/92 backdrop-blur-sm border border-[#B8860B]/30 rounded-xl px-3.5 py-2.5">
              <span className="block text-[0.6rem] font-mono tracking-[0.22em] text-[#9A6F04] uppercase">
                REFRACTION INDEX
              </span>
              <span className="block text-sm font-bold text-[#161410]" style={{ fontFamily: SERIF_FONT }}>
                {FINISHES[finishIdx].label} · 1.54 η
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default COMP_064_MinimalistLuxuryCard;
