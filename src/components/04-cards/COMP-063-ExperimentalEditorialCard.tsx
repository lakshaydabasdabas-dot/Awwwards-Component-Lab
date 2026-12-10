import * as React from "react";
import { useRef, useEffect, useState, useCallback } from "react";
import * as THREE from "three";

/**
 * COMP-063 — ExperimentalEditorialCard
 * World: Experimental editorial — Editorial Bone #F6F1E7 / Burgundy #8B2635 / Ink #241A1A
 * Mechanics: clip-path polygonal masks, SVG <feTurbulence> texture layer, custom Three.js
 * GLSL silk-ink displacement surface with world-space fresnel, oblique serif clamp typography,
 * interactive folio presets, full keyboard ARIA, prefers-reduced-motion support.
 *
 * Zero-prop standalone mounting — rich defaults, instant interactive visuals at frame 0.
 */

const BONE = "#F6F1E7";
const BURGUNDY = "#8B2635";
const SERIF_FONT = 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif';

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const EDITORIAL_VS = `
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying vec2 vUv;
  uniform float uTime;
  uniform float uHover;
  uniform float uFolio;
  void main() {
    vUv = uv;
    vec3 pos = position;
    float waveFreq = 3.2 + uFolio * 1.1;
    float amp = 0.14 + uHover * 0.22;
    float fold1 = sin(uv.x * waveFreq * 2.0 + uTime * 0.85) * cos(uv.y * 3.4 - uTime * 0.6);
    float fold2 = sin((uv.x - uv.y) * 7.5 + uTime * 1.15) * 0.4;
    pos.z += (fold1 + fold2) * amp;

    float dx = cos(uv.x * waveFreq * 2.0 + uTime * 0.85) * cos(uv.y * 3.4 - uTime * 0.6) * waveFreq * amp * 0.15;
    float dy = -sin(uv.x * waveFreq * 2.0 + uTime * 0.85) * sin(uv.y * 3.4 - uTime * 0.6) * 3.4 * amp * 0.15;
    vNormal = normalize(normalMatrix * normalize(vec3(-dx, -dy, 1.0)));
    vWorldPos = (modelMatrix * vec4(pos, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const EDITORIAL_FS = `
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying vec2 vUv;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uTime;
  uniform float uHover;
  uniform float uFolio;
  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);

    // Organic silk-marble fold contours with sculpted hairline ridges
    float warp = sin(vUv.y * 5.2 + uTime * 0.4 + uFolio) * 0.38;
    float contour = sin((vUv.x * 1.4 + warp) * 8.5 - uTime * 0.55) * 0.5 + 0.5;
    float inkCrease = smoothstep(0.24, 0.78, contour + fresnel * 0.4);
    float silkRidge = smoothstep(0.92, 0.985, abs(sin((vUv.x * 1.4 + warp) * 8.5 - uTime * 0.55)));

    vec3 deepWine = vec3(0.30, 0.05, 0.10);
    vec3 creamHighlight = vec3(0.99, 0.96, 0.92);
    vec3 base = mix(uColorA, uColorB, inkCrease * 0.92);
    base = mix(base, deepWine, smoothstep(0.62, 1.0, inkCrease) * 0.48);
    base += fresnel * creamHighlight * (0.38 + uHover * 0.48);
    base = mix(base, creamHighlight, silkRidge * 0.28);

    float grain = fract(sin(dot(vUv * 140.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    base += grain * 0.022;
    gl_FragColor = vec4(base, 1.0);
  }
`;

// <----INSERT YOUR CARD DESIGN----->
const FOLIOS = [
  { label: "FOLIO I", note: "OBLIQUE MANIFESTO" },
  { label: "FOLIO II", note: "TORSION FIELD" },
  { label: "FOLIO III", note: "INK DISPLACEMENT" },
];

interface COMP_063_Props {
  className?: string;
  title?: string;
  subtitle?: string;
  body?: string;
  hoverIntensity?: number;
  disabled?: boolean;
  reducedMotion?: boolean;
}

// <----INSERT YOUR CARD DESIGN----->
export function COMP_063_ExperimentalEditorialCard({
  className = "",
  title = "Editorial Oblique",
  subtitle = "Experimental Editorial",
  body = "Asymmetric clipping, displaced textures, and a distorted displacement field create a restless editorial surface. The type leans into the grid like a manifesto set in motion.",
  hoverIntensity = 1,
  disabled = false,
  reducedMotion = false,
}: COMP_063_Props) {
  const cardRef = useRef<HTMLElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const [folioIndex, setFolioIndex] = useState(0);
  const [prefersReduced, setPrefersReduced] = useState(false);

  const hoverTargetRef = useRef(0);
  const hoverCurrentRef = useRef(0);
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerCurrentRef = useRef({ x: 0, y: 0 });
  const folioRef = useRef(0);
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
    folioRef.current = folioIndex;
    renderOnceRef.current?.();
  }, [folioIndex]);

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

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    let disposed = false;
    let rafId = 0;

    const w = host.clientWidth || 300;
    const h = host.clientHeight || 420;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
    camera.position.z = 2.55;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.setClearColor(0xf6f1e7, 1);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    host.appendChild(renderer.domElement);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.PlaneGeometry(3.0, 2.8, 96, 96);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uHover: { value: 0 },
        uFolio: { value: 0 },
        uColorA: { value: new THREE.Color(BONE) },
        uColorB: { value: new THREE.Color(BURGUNDY) },
      },
      vertexShader: EDITORIAL_VS,
      fragmentShader: EDITORIAL_FS,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const clock = new THREE.Clock();

    const renderFrame = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const elapsed = reduced ? 0.5 : clock.getElapsedTime();
      hoverCurrentRef.current += (hoverTargetRef.current - hoverCurrentRef.current) * 0.1;
      pointerCurrentRef.current.x += (pointerTargetRef.current.x - pointerCurrentRef.current.x) * 0.1;
      pointerCurrentRef.current.y += (pointerTargetRef.current.y - pointerCurrentRef.current.y) * 0.1;

      material.uniforms.uTime.value = elapsed;
      material.uniforms.uHover.value = hoverCurrentRef.current;
      material.uniforms.uFolio.value += (folioRef.current - material.uniforms.uFolio.value) * (reduced ? 1 : 0.1);

      if (!reduced) {
        mesh.rotation.x = -pointerCurrentRef.current.y * 0.22;
        mesh.rotation.y = pointerCurrentRef.current.x * 0.24;
        mesh.position.x = pointerCurrentRef.current.x * 0.26;
        mesh.position.y = -pointerCurrentRef.current.y * 0.26;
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
    <div className="relative min-h-[680px] md:min-h-screen w-full flex items-center justify-center bg-[#EAE2D3] p-4 sm:p-8 md:p-12 overflow-hidden">
      <section
        ref={cardRef}
        role="region"
        aria-label={title}
        tabIndex={0}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onFocus={() => {
          hoverTargetRef.current = 0.4;
        }}
        onBlur={() => {
          hoverTargetRef.current = 0;
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (!disabled) setFolioIndex((i) => (i + 1) % FOLIOS.length);
          }
        }}
        className={`
          relative w-full max-w-[780px] min-h-[470px] grid grid-cols-1 md:grid-cols-12
          rounded-[1.75rem] border border-[#8B2635]/35 bg-transparent
          shadow-[0_32px_85px_-16px_rgba(36,26,26,0.16)]
          overflow-hidden transition-shadow duration-300
          focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B2635] focus-visible:ring-offset-4 focus-visible:ring-offset-[#EAE2D3]
          ${className}
        `}
      >
        {/* Editorial paper backdrop strictly under left column + oblique seam */}
        <div
          className="absolute inset-y-0 left-0 w-[68%] bg-[#F6F1E7] pointer-events-none z-0"
          aria-hidden="true"
        />
        {/* Subtle full-card organic paper turbulence pattern (non-occluding) */}
        <svg
          className="absolute inset-0 w-full h-full z-0 pointer-events-none opacity-[0.14]"
          aria-hidden="true"
          preserveAspectRatio="none"
        >
          <defs>
            <filter id="editorialPaper063" x="0%" y="0%" width="100%" height="100%">
              <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="3" result="grain" />
              <feColorMatrix type="saturate" values="0" />
            </filter>
          </defs>
          <rect width="100%" height="100%" filter="url(#editorialPaper063)" />
        </svg>

        {/* Left editorial manifesto column */}
        <div className="relative z-10 md:col-span-7 p-7 sm:p-9 md:p-10 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3 mb-5">
              <span className="inline-flex w-fit items-center px-2.5 py-1 text-[0.68rem] font-bold tracking-[0.35em] uppercase text-[#8B2635] bg-[#EFE9D8] border border-[#8B2635]/45">
                EXPERIMENTAL · 03
              </span>
              <span className="text-[0.66rem] font-mono tracking-[0.2em] uppercase text-[#241A1A]/60">
                {FOLIOS[folioIndex].note}
              </span>
            </div>

            <h2
              className="text-[clamp(1.95rem,1.45rem+2.2vw,3.1rem)] font-[800] leading-[1.02] tracking-[-0.025em] mb-2 text-[#241A1A] italic"
              style={{ fontFamily: SERIF_FONT }}
            >
              {title}
            </h2>
            <h3
              className="text-[clamp(0.95rem,0.85rem+0.6vw,1.25rem)] font-semibold tracking-[0.06em] mb-5 text-[#8B2635]"
              style={{ fontFamily: SERIF_FONT }}
            >
              {subtitle}
            </h3>
            <p
              className="text-[clamp(0.9rem,0.82rem+0.4vw,1.04rem)] leading-[1.72] max-w-[42ch] text-[#241A1A]/85 italic"
              style={{ fontFamily: SERIF_FONT }}
            >
              {body}
            </p>
          </div>

          {/* Folio switcher + editorial rule */}
          <div className="mt-8 pt-5 border-t border-[#8B2635]/20 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2" role="group" aria-label="Manifesto folio selector">
              {FOLIOS.map((folio, idx) => {
                const active = idx === folioIndex;
                return (
                  <button
                    key={folio.label}
                    type="button"
                    disabled={disabled}
                    aria-pressed={active}
                    onClick={() => setFolioIndex(idx)}
                    className={`px-3 py-1 text-[0.68rem] font-bold tracking-[0.18em] uppercase border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B2635] ${
                      active
                        ? "bg-[#8B2635] text-[#F6F1E7] border-[#8B2635]"
                        : "bg-[#EFE9D8]/60 text-[#241A1A]/75 border-[#8B2635]/30 hover:border-[#8B2635]"
                    }`}
                  >
                    {folio.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2" aria-hidden="true">
              <span className="w-2.5 h-2.5 rounded-full bg-[#8B2635]" />
              <span className="w-12 h-px bg-[#8B2635]/50" />
            </div>
          </div>
        </div>

        {/* Right Three.js clipped silk-ink displacement plate */}
        <div
          className="relative z-10 md:col-span-5 min-h-[240px] md:min-h-full overflow-hidden"
          style={{
            clipPath: reduced
              ? "polygon(4% 0%, 100% 0%, 100% 100%, 0% 100%)"
              : "polygon(10% 0%, 100% 0%, 100% 100%, 0% 96%)",
          }}
        >
          <div ref={canvasHostRef} className="absolute inset-0 z-0" aria-hidden="true" />
          <div className="relative z-10 h-full p-6 flex flex-col justify-end pointer-events-none">
            <div className="self-end bg-[#F6F1E7]/90 backdrop-blur-sm border border-[#8B2635]/35 px-3 py-2 text-right">
              <span className="block text-[0.6rem] font-mono tracking-[0.22em] uppercase text-[#8B2635]">
                SILK · DISPLACEMENT
              </span>
              <span className="block text-xs font-bold italic text-[#241A1A]" style={{ fontFamily: SERIF_FONT }}>
                {FOLIOS[folioIndex].label} — PLATE 0{folioIndex + 1}
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default COMP_063_ExperimentalEditorialCard;
