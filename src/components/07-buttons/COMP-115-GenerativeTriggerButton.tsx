import * as THREE from "three";
import { type MouseEvent as ReactMouseEvent, useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "../../motion/useReducedMotion";

export interface COMP115GenerativeTriggerButtonProps {
  label?: string;
  onClick?: () => void;
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
}

const IVORY = "#F5F3EE";
const VERMILION = "#FF3B00";
const INK = "#1A1816";

// <----INSERT YOUR BUTTON / CTA DESIGN----->
const SHADER_PALETTES = [
  { id: "vermilion", name: "Swiss Vermilion", a: "#F5F3EE", b: "#FF3B00" },
  { id: "oxblood", name: "Burgundy Ivory", a: "#F6F1E7", b: "#8B2635" },
  { id: "solar", name: "Amber Flare", a: "#FFFBEB", b: "#EA580C" },
];

/**
 * COMP-115 — GenerativeTriggerButton
 * Category: 07-buttons · Generative Three.js WebGL CTA framed in a Swiss Ivory studio.
 * Fixes the dual-canvas DOM duplication and dead particle timer while keeping props optional.
 */
// <----INSERT YOUR BUTTON / CTA DESIGN----->
export function COMP_115_GenerativeTriggerButton({
  label = "GENERATE",
  onClick,
  size = "md",
  disabled = false,
}: COMP115GenerativeTriggerButtonProps = {}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const uniformsRef = useRef<Record<string, THREE.IUniform> | null>(null);
  const particlesRef = useRef<THREE.Points | null>(null);
  const lifeRef = useRef<number>(0);
  const armedRef = useRef<boolean>(false);
  const displaceTargetRef = useRef<number>(0.18);
  const paletteRef = useRef(SHADER_PALETTES[0]);
  const pointerTargetRef = useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = useRef({ x: 0.5, y: 0.5 });
  const reduced = useReducedMotion();
  const reducedRef = useRef(reduced);

  const [pressed, setPressed] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [genCount, setGenCount] = useState(0);
  const [paletteIdx, setPaletteIdx] = useState(0);

  useEffect(() => {
    reducedRef.current = reduced;
  }, [reduced]);

  useEffect(() => {
    paletteRef.current = SHADER_PALETTES[paletteIdx];
    if (uniformsRef.current) {
      uniformsRef.current.uColorA.value.set(paletteRef.current.a);
      uniformsRef.current.uColorB.value.set(paletteRef.current.b);
    }
  }, [paletteIdx]);

  const dims = { sm: 190, md: 250, lg: 320 };
  const d = dims[size];

  // Single Three.js WebGL context attached to JSX <canvas ref={canvasRef}> — never duplicated.
  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    let disposed = false;
    let rafId = 0;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-d / 2, d / 2, d / 2, -d / 2, -500, 500);
    camera.position.z = 100;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(d, d, false);

    const vertex = `
      varying vec2 vUv;
      varying vec3 vNormal;
      uniform float uTime;
      uniform float uDisplace;
      uniform vec2 uPointer;
      void main() {
        vUv = uv;
        vNormal = normal;
        vec3 pos = position;
        vec2 pOff = uPointer - vec2(0.5);
        float noise = sin(pos.x * 0.032 + uTime * 1.4 + pOff.x * 3.2) * cos(pos.y * 0.032 - uTime * 0.9 - pOff.y * 3.2);
        pos.z += noise * uDisplace * 26.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `;
    const fragment = `
      varying vec2 vUv;
      varying vec3 vNormal;
      uniform float uTime;
      uniform float uHover;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform float uGrain;
      uniform vec2 uPointer;
      float random(vec2 st) { return fract(sin(dot(st, vec2(12.9898, 78.233))) * 43758.5453123); }
      void main() {
        vec2 uv = vUv;
        vec2 pOff = uPointer - vec2(0.5);
        float grain = (random(uv * 2.0 + fract(uTime * 0.45)) - 0.5) * uGrain;
        float sweep = smoothstep(0.12, 0.92, uv.x * 0.35 + uv.y * 0.72 + sin(uTime * 0.9) * 0.08 + pOff.x * 0.28 - pOff.y * 0.28);
        vec3 base = mix(uColorA, uColorB, sweep);
        float fresnel = 1.0 - max(dot(normalize(vNormal), vec3(0.0, 0.0, 1.0)), 0.0);
        float ptrGlow = exp(-distance(uv, vec2(uPointer.x, 1.0 - uPointer.y)) * 4.2) * 0.24;
        vec3 irid = base + vec3(0.18, 0.08, 0.04) * (fresnel * uHover + ptrGlow) + vec3(grain);
        gl_FragColor = vec4(irid, 1.0);
      }
    `;

    uniformsRef.current = {
      uTime: { value: 0 },
      uDisplace: { value: 0.18 },
      uHover: { value: 0 },
      uColorA: { value: new THREE.Color(paletteRef.current.a) },
      uColorB: { value: new THREE.Color(paletteRef.current.b) },
      uGrain: { value: reduced ? 0.0 : 0.09 },
      uPointer: { value: new THREE.Vector2(0.5, 0.5) },
    };

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.PlaneGeometry(d, d, 64, 64);
    const material = new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: uniformsRef.current,
    });
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const pCount = 56;
    // <----3D-DESIGN OF YOUR CHOICE----->
    const pGeo = new THREE.BufferGeometry();
    const pPos = new Float32Array(pCount * 3);
    const pVel = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      const ang = (i / pCount) * Math.PI * 2;
      const spd = 2.5 + Math.random() * 6.5;
      pVel[i * 3] = Math.cos(ang) * spd;
      pVel[i * 3 + 1] = Math.sin(ang) * spd;
      pVel[i * 3 + 2] = (Math.random() - 0.5) * 4;
    }
    pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
    // <----3D-DESIGN OF YOUR CHOICE----->
    const pMat = new THREE.PointsMaterial({
      color: "#FFFFFF",
      size: 4,
      transparent: true,
      opacity: 0,
      sizeAttenuation: false,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const points = new THREE.Points(pGeo, pMat);
    points.visible = false;
    scene.add(points);
    particlesRef.current = points;

    const start = performance.now();
    const tick = (now: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = (now - start) * 0.001;
      const pTarget = pointerTargetRef.current;
      const pSmooth = smoothPointerRef.current;
      const tx = pTarget.active ? pTarget.x : 0.5;
      const ty = pTarget.active ? pTarget.y : 0.5;
      const lerp = reducedRef.current ? 1 : 0.12;
      pSmooth.x += (tx - pSmooth.x) * lerp;
      pSmooth.y += (ty - pSmooth.y) * lerp;
      const px = reducedRef.current ? 0 : pSmooth.x - 0.5;
      const py = reducedRef.current ? 0 : pSmooth.y - 0.5;

      if (uniformsRef.current) {
        uniformsRef.current.uTime.value = reducedRef.current ? 0 : t;
        uniformsRef.current.uHover.value +=
          ((armedRef.current ? 1 : 0) - uniformsRef.current.uHover.value) * 0.12;
        uniformsRef.current.uDisplace.value +=
          ((reducedRef.current ? 0 : displaceTargetRef.current) -
            uniformsRef.current.uDisplace.value) *
          0.12;
        (uniformsRef.current.uPointer.value as THREE.Vector2).set(
          reducedRef.current ? 0.5 : pSmooth.x,
          reducedRef.current ? 0.5 : pSmooth.y
        );
      }

      mesh.scale.setScalar(1.06);
      mesh.rotation.y = px * 0.16;
      mesh.rotation.x = py * 0.16;
      points.rotation.y = px * 0.24;
      points.rotation.x = py * 0.24;

      if (lifeRef.current > 0) {
        lifeRef.current = Math.max(0, lifeRef.current - 0.024);
        const attrs = pGeo.attributes.position.array as Float32Array;
        for (let i = 0; i < pCount; i++) {
          attrs[i * 3] += pVel[i * 3] * 0.65;
          attrs[i * 3 + 1] += pVel[i * 3 + 1] * 0.65;
          attrs[i * 3 + 2] += pVel[i * 3 + 2] * 0.65;
        }
        pGeo.attributes.position.needsUpdate = true;
        pMat.opacity = lifeRef.current;
        if (lifeRef.current <= 0) points.visible = false;
      }

      renderer.render(scene, camera);
      if (!reducedRef.current) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      geometry.dispose();
      material.dispose();
      pGeo.dispose();
      pMat.dispose();
      renderer.dispose();
    };
  }, [d, reduced]);

  const burst = useCallback(() => {
    if (!particlesRef.current) return;
    const attrs = particlesRef.current.geometry.attributes.position.array as Float32Array;
    for (let i = 0; i < attrs.length; i++) attrs[i] = 0;
    particlesRef.current.geometry.attributes.position.needsUpdate = true;
    particlesRef.current.visible = !reducedRef.current;
    (particlesRef.current.material as THREE.PointsMaterial).opacity = 1;
    lifeRef.current = reducedRef.current ? 0 : 1;
  }, []);

  const triggerAction = useCallback(() => {
    if (disabled) return;
    setGenCount((c) => c + 1);
    burst();
    onClick?.();
  }, [burst, disabled, onClick]);

  const handlePointerMove = useCallback((e: ReactMouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current.x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    pointerTargetRef.current.y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    pointerTargetRef.current.active = true;
  }, []);

  const handlePointerLeave = useCallback(() => {
    pointerTargetRef.current.active = false;
  }, []);

  return (
    <section
      className="relative w-full min-h-[680px] rounded-[2rem] overflow-hidden border border-[#D8CEBE] bg-[#F5F3EE] text-[#1A1816] px-8 py-10 md:px-14 md:py-12 flex flex-col justify-between"
      data-component="COMP-115"
      role="region"
      aria-label="Generative WebGL trigger button studio"
      onPointerMove={handlePointerMove}
      onMouseMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onMouseLeave={handlePointerLeave}
    >
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b border-[#1A1816]/15 pb-5">
        <div className="flex items-center gap-3">
          <span className="h-2.5 w-2.5 rounded-full bg-[#FF3B00]" aria-hidden="true" />
          <span className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-[#B91C1C]">
            COMP-115 · GENERATIVE SHADER CTA
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {SHADER_PALETTES.map((pal, idx) => (
            <button
              key={pal.id}
              type="button"
              onClick={() => setPaletteIdx(idx)}
              aria-pressed={paletteIdx === idx}
              className="px-3 py-1 rounded-full font-mono text-[11px] font-bold uppercase border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B00]"
              style={{
                borderColor: paletteIdx === idx ? pal.b : "rgba(26,24,22,0.22)",
                backgroundColor: paletteIdx === idx ? pal.b : "#FFFDF9",
                color: paletteIdx === idx ? "#FFFFFF" : INK,
              }}
            >
              {pal.name}
            </button>
          ))}
        </div>
      </header>

      <div className="relative z-10 my-auto flex flex-col items-center gap-6 py-8">
        <div
          ref={wrapRef}
          data-preview-ready="true"
          className="relative overflow-hidden rounded-[22px] border border-[#C8A48A] bg-[#F5F3EE] inline-flex items-center justify-center select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B00]"
          style={{
            width: d,
            height: d,
            cursor: disabled ? "not-allowed" : "pointer",
            transition: reduced ? "none" : "transform 0.14s cubic-bezier(0.2, 0.8, 0.2, 1), box-shadow 0.2s ease",
            transform: pressed ? "scale(0.95)" : hovered ? "scale(1.03)" : "scale(1)",
            boxShadow: pressed
              ? "0 8px 18px -6px rgba(255,59,0,0.35)"
              : "0 24px 48px -12px rgba(255,59,0,0.24)",
          }}
          role="button"
          tabIndex={disabled ? -1 : 0}
          aria-label={label}
          aria-disabled={disabled || undefined}
          aria-pressed={pressed || undefined}
          onPointerEnter={() => {
            armedRef.current = true;
            displaceTargetRef.current = 0.42;
            setHovered(true);
          }}
          onPointerLeave={() => {
            armedRef.current = false;
            displaceTargetRef.current = 0.18;
            setHovered(false);
            setPressed(false);
          }}
          onPointerDown={(e) => {
            e.preventDefault();
            if (disabled) return;
            displaceTargetRef.current = 0.85;
            setPressed(true);
          }}
          onPointerUp={() => {
            setPressed(false);
            displaceTargetRef.current = hovered ? 0.42 : 0.18;
            triggerAction();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              triggerAction();
            }
          }}
        >
          <canvas
            ref={canvasRef}
            width={d}
            height={d}
            className="absolute inset-0 w-full h-full z-0 block"
          />
          <span
            className="relative z-10 pointer-events-none rounded-full bg-[#FFFDF9]/88 px-5 py-2 font-mono text-xs md:text-sm font-bold uppercase shadow-sm"
            style={{
              color: disabled ? "#9A8C80" : INK,
              letterSpacing: reduced ? "0.06em" : "0.18em",
            }}
          >
            {label}
          </span>
        </div>

        <p className="font-mono text-xs text-[#57534E]">
          Click or press ENTER / SPACE to emit WebGL particle burst
        </p>
      </div>

      <footer className="relative z-10 border-t border-[#1A1816]/15 pt-5 flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-[#57534E]">
        <span>Single Three.js ShaderMaterial plane · burst particle ring</span>
        <span className="font-bold text-[#B91C1C] tabular-nums">
          GENERATIONS: #{String(genCount).padStart(3, "0")}
        </span>
      </footer>
    </section>
  );
}

export default COMP_115_GenerativeTriggerButton;
