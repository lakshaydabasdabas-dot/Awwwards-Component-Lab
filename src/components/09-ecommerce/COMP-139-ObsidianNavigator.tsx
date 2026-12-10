import * as React from "react";
import * as THREE from "three";
import { useInteractionMode, useScrollProgress } from "../../lib/interaction/modeContext";

/**
 * COMP-139 — Obsidian Navigator
 * Experimental navigation for luxury e-commerce.
 * Obsidian Indigo (#06070A) / Mercury (#6366F1) world.
 *
 * Features:
 * - Three.js custom GLSL displacement planes & particle field (single canvas, full cleanup)
 * - Kinetic navigation cards with active index telemetry & arrow/Enter/Space keyboard nav
 * - Pointer-ripple displacement uniform driven by pointer position
 * - prefers-reduced-motion support & zero-prop standalone mount
 */

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const VERTEX_SHADER = `
varying vec2 vUv;
varying vec3 vNormal;
uniform float uTime;
uniform float uDisplace;
uniform vec2 uMouse;
uniform float uRipple;

void main() {
  vUv = uv;
  float wave = sin(position.x * 2.2 + uTime * 1.6) * 0.14
             + cos(position.y * 2.0 + uTime * 1.2) * 0.11;
  float dist = distance(uv, uMouse * 0.5 + 0.5);
  float ripple = exp(-dist * 3.5) * uRipple * 0.35;
  float disp = (wave + ripple) * uDisplace;

  vec3 newPosition = position + normal * disp;
  vNormal = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(newPosition, 1.0);
}
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const FRAGMENT_SHADER = `
varying vec2 vUv;
varying vec3 vNormal;
uniform float uTime;
uniform float uGrain;
uniform vec3 uColorA;
uniform vec3 uColorB;

float rand(vec2 co) {
  return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  float ndotv = clamp(abs(dot(normalize(vNormal), vec3(0.0, 0.0, 1.0))), 0.0, 1.0);
  float fresnel = pow(1.0 - ndotv, 2.8);

  vec3 base = mix(uColorA, uColorB, vUv.y * 0.65 + 0.12);
  vec3 iridescent = mix(base, vec3(0.75, 0.78, 1.0), fresnel * 0.72);

  float edgeX = smoothstep(0.0, 0.03, vUv.x) * smoothstep(1.0, 0.97, vUv.x);
  float edgeY = smoothstep(0.0, 0.03, vUv.y) * smoothstep(1.0, 0.97, vUv.y);
  float rim = 1.0 - edgeX * edgeY;

  float grain = (rand(vUv + uTime * 0.01) - 0.5) * uGrain * 0.12;
  vec3 color = iridescent + uColorB * rim * 0.45 + grain;

  float vignette = 1.0 - length(vUv - 0.5) * 0.45;
  color *= vignette;

  gl_FragColor = vec4(color, 0.85);
}
`;

export interface ObsidianNavItem {
  label: string;
  href: string;
  accent?: string;
  subtitle?: string;
  count?: string;
}

interface ObsidianNavigatorProps {
  items?: ObsidianNavItem[];
  className?: string;
  onNavigate?: (item: ObsidianNavItem, index: number) => void;
}

// <----INSERT YOUR FORM INPUTS----->
const DEFAULT_ITEMS: ObsidianNavItem[] = [
  { label: "Collections", href: "/collections", accent: "#818cf8", subtitle: "Seasonal Editions", count: "24 Objects" },
  { label: "Atelier", href: "/atelier", accent: "#a78bfa", subtitle: "Geneva Workshop", count: "09 Craft" },
  { label: "Archive", href: "/archive", accent: "#c084fc", subtitle: "1972–2025 Folio", count: "48 Plates" },
  { label: "Maison", href: "/maison", accent: "#e879f9", subtitle: "Private Salons", count: "04 Cities" },
  { label: "Object", href: "/object", accent: "#f472b6", subtitle: "Sculptural Study", count: "16 Forms" },
];

// <----INSERT YOUR FORM INPUTS----->
export function COMP_139_ObsidianNavigator({
  items = DEFAULT_ITEMS,
  className = "",
  onNavigate,
}: ObsidianNavigatorProps = {}): React.JSX.Element {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === "scroll";
  const scrollWrapRef = React.useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const containerRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const [activeIdx, setActiveIdx] = React.useState<number>(0);
  const [hoveredIdx, setHoveredIdx] = React.useState<number | null>(null);
  const activeRef = React.useRef<number>(0);
  const hoveredRef = React.useRef<number | null>(null);
  const isScrollRef = React.useRef<boolean>(isScrollMode);
  const scrollProgressRef = React.useRef<number>(0);
  const targetMouse = React.useRef({ x: 0, y: 0 });
  const currentMouse = React.useRef({ x: 0, y: 0 });
  const targetRipple = React.useRef<number>(0);

  isScrollRef.current = isScrollMode;
  scrollProgressRef.current = scrollProgress;

  const [reduced, setReduced] = React.useState<boolean>(() =>
    typeof window !== "undefined" && window.matchMedia
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false
  );

  React.useEffect(() => {
    activeRef.current = activeIdx;
  }, [activeIdx]);

  React.useEffect(() => {
    hoveredRef.current = hoveredIdx;
  }, [hoveredIdx]);

  React.useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const itemsList = React.useMemo(
    () => (items && items.length > 0 ? items : DEFAULT_ITEMS),
    [items]
  );

  React.useEffect(() => {
    if (!isScrollMode || itemsList.length === 0) return;
    const idx = Math.min(itemsList.length - 1, Math.floor(scrollProgress * itemsList.length));
    setActiveIdx(idx);
  }, [isScrollMode, scrollProgress, itemsList.length]);

  React.useEffect(() => {
    const el = containerRef.current;
    const canvas = canvasRef.current;
    if (!el || !canvas) return undefined;

    let disposed = false;
    let rafId = 0;

    const getSize = () => ({
      w: Math.max(1, el.clientWidth || 800),
      h: Math.max(1, el.clientHeight || 600),
    });

    const { w: initW, h: initH } = getSize();
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, initW / initH, 0.1, 100);
    camera.position.set(0, 0, 6.2);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: false,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(initW, initH);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x06070a, 1);

    const uniforms = {
      uTime: { value: 0 },
      uDisplace: { value: 0.7 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uRipple: { value: 0 },
      uGrain: { value: 1.0 },
      uColorA: { value: new THREE.Color("#090b18") },
      uColorB: { value: new THREE.Color("#6366f1") },
    };

    // <----3D-DESIGN OF YOUR CHOICE----->
    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      side: THREE.DoubleSide,
    });

    const meshes: THREE.Mesh[] = [];
    const geos: THREE.BufferGeometry[] = [];
    const count = itemsList.length;

    itemsList.forEach((item, i) => {
      // <----3D-DESIGN OF YOUR CHOICE----->
      const geo = new THREE.PlaneGeometry(1.55, 2.35, 32, 48);
      geos.push(geo);
      const mesh = new THREE.Mesh(geo, material);
      const baseX = (i - (count - 1) / 2) * 1.65;
      const baseY = Math.sin(i * 1.1) * 0.25;
      const baseZ = -0.8 + (i % 2) * 0.45;
      mesh.position.set(baseX, baseY, baseZ);
      mesh.rotation.x = 0.12;
      mesh.rotation.y = (i - (count - 1) / 2) * -0.09;
      mesh.userData = { index: i, baseX, baseY, baseZ, label: item.label };
      meshes.push(mesh);
      scene.add(mesh);
    });

    // Subtle mercury dust field
    const starCount = 180;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 14;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 9;
      starPos[i * 3 + 2] = (Math.random() - 0.5) * 5 - 1;
    }
    // <----3D-DESIGN OF YOUR CHOICE----->
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0x818cf8,
      size: 0.032,
      transparent: true,
      opacity: 0.5,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    const onPointerMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      targetMouse.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      targetMouse.current.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      targetRipple.current = 1.0;
    };
    const onPointerLeave = () => {
      targetMouse.current.x = 0;
      targetMouse.current.y = 0;
      targetRipple.current = 0;
    };
    el.addEventListener("pointermove", onPointerMove);
    el.addEventListener("pointerleave", onPointerLeave);

    const onResize = () => {
      if (disposed || !el) return;
      const { w, h } = getSize();
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onResize) : null;
    ro?.observe(el);
    window.addEventListener("resize", onResize);

    const start = performance.now();
    const tick = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = reduced ? 0 : (performance.now() - start) / 1000;

      const sp = isScrollRef.current ? scrollProgressRef.current : 0;
      const mxGoal = isScrollRef.current ? Math.sin(sp * Math.PI * 2) * 0.65 : targetMouse.current.x;
      const myGoal = isScrollRef.current ? (sp - 0.5) * 0.9 : targetMouse.current.y;
      currentMouse.current.x += (mxGoal - currentMouse.current.x) * 0.18;
      currentMouse.current.y += (myGoal - currentMouse.current.y) * 0.18;
      targetRipple.current = isScrollRef.current ? 0.45 + Math.sin(sp * Math.PI) * 0.45 : targetRipple.current * 0.94;

      uniforms.uTime.value = t;
      uniforms.uMouse.value.set(currentMouse.current.x, currentMouse.current.y);
      uniforms.uRipple.value = targetRipple.current;
      const focusBoost = hoveredRef.current !== null ? 1.05 : 0.7;
      uniforms.uDisplace.value += (focusBoost - uniforms.uDisplace.value) * 0.08;

      meshes.forEach((m) => {
        const ud = m.userData as {
          index: number;
          baseX: number;
          baseY: number;
          baseZ: number;
        };
        const isSel = ud.index === activeRef.current || ud.index === hoveredRef.current;
        const targetX = ud.baseX + currentMouse.current.x * 0.28;
        const targetY =
          ud.baseY + Math.sin(t * 0.8 + ud.index) * 0.12 + currentMouse.current.y * 0.22;
        const targetZ = ud.baseZ + (isSel ? 0.55 : 0);
        m.position.x += (targetX - m.position.x) * 0.18;
        m.position.y += (targetY - m.position.y) * 0.18;
        m.position.z += (targetZ - m.position.z) * 0.18;
        m.rotation.z = Math.sin(t * 0.45 + ud.index) * 0.035;
      });

      stars.rotation.y = t * 0.03;

      renderer.render(scene, camera);
      if (!reduced) {
        rafId = requestAnimationFrame(tick);
      }
    };
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("resize", onResize);
      geos.forEach((g) => g.dispose());
      material.dispose();
      starGeo.dispose();
      starMat.dispose();
      renderer.dispose();
    };
  }, [itemsList, reduced]);

  const handleSelect = (idx: number) => {
    setActiveIdx(idx);
    const chosen = itemsList[idx];
    if (chosen && onNavigate) {
      onNavigate(chosen, idx);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      handleSelect((idx + 1) % itemsList.length);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      handleSelect((idx - 1 + itemsList.length) % itemsList.length);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleSelect(idx);
    }
  };

  const activeItem = itemsList[activeIdx] ?? itemsList[0];

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? "relative w-full min-h-[250vh] overflow-x-clip rounded-3xl bg-[#06070a]" : "relative w-full"}
    >
    <section
      ref={containerRef}
      className={`${
        isScrollMode
          ? "sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full flex flex-col justify-between rounded-3xl overflow-hidden border border-[#6366f1]/25 bg-[#06070a] text-[#f4f4f0] shadow-2xl"
          : "relative w-full min-h-[640px] flex flex-col justify-between rounded-3xl overflow-hidden border border-[#6366f1]/25 bg-[#06070a] text-[#f4f4f0] shadow-2xl"
      } ${className}`}
      aria-label="Obsidian navigation showcase"
      role="region"
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block z-0" />

      <div className="relative z-10 flex-1 flex flex-col justify-between p-6 sm:p-10 pointer-events-none">
        {/* Top Masthead */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <span className="block text-[11px] font-mono uppercase tracking-[0.26em] text-[#818cf8] mb-1.5">
              {isScrollMode
                ? `SCROLL · ${String(Math.round(scrollProgress * 100)).padStart(2, "0")}% · ${activeItem.label.toUpperCase()}`
                : "09 · Obsidian Navigator"}
            </span>
            <h2 className="m-0 font-serif text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Maison Index
            </h2>
          </div>
          <div className="text-right font-mono text-xs text-slate-300">
            <span className="block text-[10px] uppercase tracking-[0.2em] text-[#a5b4fc]">
              Active Route
            </span>
            <span className="text-white font-semibold">{activeItem.href}</span>
          </div>
        </div>

        {/* Navigation Cards */}
        <nav
          className="my-auto py-8 flex flex-wrap items-center justify-center gap-4 sm:gap-5 pointer-events-auto"
          aria-label="Primary destinations"
        >
          {itemsList.map((item, i) => {
            const isActive = i === activeIdx;
            const accent = item.accent ?? "#818cf8";
            return (
              <button
                key={item.href}
                type="button"
                onClick={() => handleSelect(i)}
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
                onKeyDown={(e) => handleKeyDown(e, i)}
                aria-current={isActive ? "page" : undefined}
                aria-label={`${item.label}${item.subtitle ? ` — ${item.subtitle}` : ""}`}
                className="group relative w-[148px] sm:w-[164px] rounded-2xl p-4 flex flex-col items-center text-center transition-all duration-300 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#818cf8]"
                style={{
                  background: isActive
                    ? `linear-gradient(155deg, ${accent}2e 0%, rgba(12,14,28,0.92) 100%)`
                    : "rgba(10, 11, 22, 0.78)",
                  backdropFilter: "blur(14px)",
                  border: isActive
                    ? `1.5px solid ${accent}`
                    : "1px solid rgba(255,255,255,0.14)",
                  transform: isActive ? "translateY(-6px)" : "translateY(0)",
                  boxShadow: isActive
                    ? `0 20px 40px -12px ${accent}55`
                    : "0 10px 24px -12px rgba(0,0,0,0.6)",
                }}
              >
                <div
                  className="w-20 h-28 rounded-xl mb-3.5 flex items-center justify-center font-serif text-3xl font-bold transition-transform duration-300 group-hover:scale-105"
                  style={{
                    background: `linear-gradient(135deg, ${accent}33, ${accent}14)`,
                    border: `1px solid ${accent}66`,
                    color: accent,
                    boxShadow: `0 0 24px ${accent}33`,
                  }}
                >
                  {String.fromCharCode(65 + i)}
                </div>
                <span className="text-sm font-bold tracking-[0.14em] uppercase text-white">
                  {item.label}
                </span>
                {item.subtitle && (
                  <span className="mt-1 text-[11px] text-slate-300/85">
                    {item.subtitle}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Route Preview Telemetry */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4 text-xs font-mono">
          <div className="flex items-center gap-3">
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: activeItem.accent ?? "#818cf8" }}
              aria-hidden="true"
            />
            <span className="uppercase tracking-[0.18em] text-white font-semibold">
              {activeItem.label}
            </span>
            {activeItem.count && (
              <span className="text-slate-400">· {activeItem.count}</span>
            )}
          </div>
          <span className="text-[11px] text-slate-400 uppercase tracking-widest">
            Three.js GLSL Displacement · Arrow keys / Click to select
          </span>
        </div>
      </div>
    </section>
    </div>
  );
}

export default COMP_139_ObsidianNavigator;