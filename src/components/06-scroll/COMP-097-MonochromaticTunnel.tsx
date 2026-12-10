import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import * as THREE from "three";
import { useReducedMotion } from "../../motion/useReducedMotion";

type COMP_097_MonochromaticTunnelProps = {
  tunnelLength?: number;
  tunnelRadius?: number;
  segmentCount?: number;
  rotationSpeed?: number;
  displacementStrength?: number;
  grainOpacity?: number;
  accentColor?: string;
  baseColor?: string;
  className?: string;
  style?: React.CSSProperties;
};

const DEFAULT_ACCENT = "#6366f1";
const DEFAULT_BASE = "#06070a";

type WarpMode = "drift" | "warp" | "surge";

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const WARP_SPEEDS: Record<WarpMode, number> = {
  drift: 0.75,
  warp: 1.5,
  surge: 2.6,
};

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const TUNNEL_CHECKPOINTS = [
  {
    code: "01",
    title: "Event Horizon",
    scroll: 0,
    note: "Axial lattice stabilizes at entry threshold as luminous torus rings align with the optical axis.",
  },
  {
    code: "02",
    title: "Axial Surge",
    scroll: 0.5,
    note: "Scroll momentum compresses focal FOV and amplifies value-noise radial wall displacement.",
  },
  {
    code: "03",
    title: "Core Singularity",
    scroll: 1,
    note: "Deep chamber traversal pulls high-frequency vortex ribs and concentric portals into close view.",
  },
] as const;

function getScrollHost(outerEl: HTMLElement): HTMLElement | null {
  const modalStage = outerEl.closest<HTMLElement>('[data-showcase-scroll-stage="true"]');
  if (modalStage) return modalStage;
  let cur = outerEl.parentElement;
  while (cur && cur !== document.body && cur !== document.documentElement) {
    const oy = window.getComputedStyle(cur).overflowY;
    if ((oy === "auto" || oy === "scroll" || oy === "overlay") && cur.scrollHeight > cur.clientHeight + 2) {
      return cur;
    }
    cur = cur.parentElement;
  }
  return null;
}

function measureScrollProgress(outerEl: HTMLElement): {
  progress: number | null;
  host: HTMLElement | null;
  scrollable: boolean;
} {
  const host = getScrollHost(outerEl);
  if (host && host.scrollHeight > host.clientHeight + 2) {
    const hostMax = Math.max(1, host.scrollHeight - host.clientHeight);
    if (host.scrollHeight <= outerEl.offsetHeight + 240) {
      return {
        progress: Math.min(1, Math.max(0, host.scrollTop / hostMax)),
        host,
        scrollable: true,
      };
    }
    const hostRect = host.getBoundingClientRect();
    const outerRect = outerEl.getBoundingClientRect();
    const travel = Math.max(1, outerEl.offsetHeight - host.clientHeight);
    return {
      progress: Math.min(1, Math.max(0, (hostRect.top - outerRect.top) / travel)),
      host,
      scrollable: true,
    };
  }

  const docEl = document.documentElement;
  const winMax = docEl.scrollHeight - window.innerHeight;
  if (winMax > 2) {
    if (docEl.scrollHeight <= outerEl.offsetHeight + 240) {
      return {
        progress: Math.min(1, Math.max(0, window.scrollY / Math.max(1, winMax))),
        host: null,
        scrollable: true,
      };
    }
    const outerRect = outerEl.getBoundingClientRect();
    const travel = Math.max(1, outerEl.offsetHeight - window.innerHeight);
    return {
      progress: Math.min(1, Math.max(0, -outerRect.top / travel)),
      host: null,
      scrollable: true,
    };
  }

  return { progress: null, host: null, scrollable: false };
}

/**
 * COMP-097 — Monochromatic Tunnel
 * Visual world: Obsidian Indigo #06070a / Mercury #6366f1 / Ivory #f4f4f0
 * Technique: Three.js Z-aligned axial vortex cylinder with smooth GLSL value-noise
 * radial displacement, concentric luminous torus portal rings, shader depth fog,
 * real scroll/wheel camera traversal, and secondary pointer steering parallax.
 */
function COMP_097_MonochromaticTunnel(props: COMP_097_MonochromaticTunnelProps = {}) {
  const {
    tunnelLength = 46,
    tunnelRadius = 5.4,
    segmentCount = 72,
    rotationSpeed = 0.25,
    displacementStrength = 0.42,
    grainOpacity = 0.04,
    accentColor = DEFAULT_ACCENT,
    baseColor = DEFAULT_BASE,
    className = "",
    style,
  } = props;

  const uid = useId().replace(/:/g, "");
  const outerRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const timeRef = useRef(0);
  const reducedRef = useRef(false);
  const pausedRef = useRef(false);
  const warpModeRef = useRef<WarpMode>("warp");
  const warpProgressRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0 });
  const propsRef = useRef({
    rotationSpeed,
    displacementStrength,
    grainOpacity,
    accentColor,
    baseColor,
  });

  const reducedMotion = useReducedMotion();
  const [warpMode, setWarpMode] = useState<WarpMode>("warp");
  const [warpPct, setWarpPct] = useState(0);
  const [chapterIdx, setChapterIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    reducedRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    warpModeRef.current = warpMode;
  }, [warpMode]);

  useEffect(() => {
    propsRef.current = {
      rotationSpeed,
      displacementStrength,
      grainOpacity,
      accentColor,
      baseColor,
    };
  }, [rotationSpeed, displacementStrength, grainOpacity, accentColor, baseColor]);

  const updateWarp = useCallback((next: number) => {
    const clamped = Math.min(1, Math.max(0, next));
    warpProgressRef.current = clamped;
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `scaleX(${clamped})`;
    }
    const pct = Math.round(clamped * 100);
    setWarpPct((prev) => (prev === pct ? prev : pct));
    const nextChapter = clamped < 0.34 ? 0 : clamped < 0.72 ? 1 : 2;
    setChapterIdx((prev) => (prev === nextChapter ? prev : nextChapter));
  }, []);

  const scrollToWarp = useCallback(
    (next: number, smooth = true) => {
      const clamped = Math.min(1, Math.max(0, next));
      const outerEl = outerRef.current;
      if (!outerEl) {
        updateWarp(clamped);
        return;
      }
      const info = measureScrollProgress(outerEl);
      if (!info.scrollable) {
        updateWarp(clamped);
        return;
      }
      const behavior: ScrollBehavior = smooth && !reducedRef.current ? "smooth" : "auto";
      if (info.host) {
        const host = info.host;
        const targetTop =
          host.scrollHeight <= outerEl.offsetHeight + 240
            ? clamped * Math.max(0, host.scrollHeight - host.clientHeight)
            : host.scrollTop +
              (outerEl.getBoundingClientRect().top - host.getBoundingClientRect().top) +
              clamped * Math.max(0, outerEl.offsetHeight - host.clientHeight);
        host.scrollTo({ top: targetTop, behavior });
      } else {
        const docEl = document.documentElement;
        const targetTop =
          docEl.scrollHeight <= outerEl.offsetHeight + 240
            ? clamped * Math.max(0, docEl.scrollHeight - window.innerHeight)
            : window.scrollY +
              outerEl.getBoundingClientRect().top +
              clamped * Math.max(0, outerEl.offsetHeight - window.innerHeight);
        window.scrollTo({ top: targetTop, behavior });
      }
      if (behavior === "auto") {
        updateWarp(clamped);
      }
    },
    [updateWarp],
  );

  // Unified scroll & wheel tracking across modal scroll stage, window, and non-scrollable fallback
  useEffect(() => {
    const outerEl = outerRef.current;
    if (!outerEl) return undefined;

    let disposed = false;
    let wheelRafId = 0;
    let pendingWheelDelta = 0;
    let wheelBeforePos: number | null = null;

    const syncFromScroll = () => {
      const info = measureScrollProgress(outerEl);
      if (info.progress !== null) {
        updateWarp(info.progress);
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (e.deltaY === 0) return;
      const info = measureScrollProgress(outerEl);
      const step = e.deltaY * 0.0008;
      if (!info.scrollable) {
        updateWarp(warpProgressRef.current + step);
        return;
      }
      if (wheelBeforePos === null) {
        wheelBeforePos = info.host ? info.host.scrollTop : window.scrollY;
      }
      pendingWheelDelta += step;
      if (wheelRafId) return;
      wheelRafId = requestAnimationFrame(() => {
        wheelRafId = 0;
        const before = wheelBeforePos ?? 0;
        const delta = pendingWheelDelta;
        wheelBeforePos = null;
        pendingWheelDelta = 0;
        if (disposed) return;
        const afterInfo = measureScrollProgress(outerEl);
        const afterPos = afterInfo.host ? afterInfo.host.scrollTop : window.scrollY;
        if (Math.abs(afterPos - before) < 0.5) {
          const maxPos = afterInfo.host
            ? afterInfo.host.scrollHeight - afterInfo.host.clientHeight
            : document.documentElement.scrollHeight - window.innerHeight;
          const atStart = afterPos <= 1 && delta < 0;
          const atEnd = afterPos >= maxPos - 1 && delta > 0;
          if (!atStart && !atEnd) {
            updateWarp(warpProgressRef.current + delta);
          }
        }
      });
    };

    const host = getScrollHost(outerEl);
    syncFromScroll();

    host?.addEventListener("scroll", syncFromScroll, { passive: true });
    window.addEventListener("scroll", syncFromScroll, { passive: true });
    document.addEventListener("scroll", syncFromScroll, { passive: true, capture: true });
    window.addEventListener("resize", syncFromScroll, { passive: true });
    outerEl.addEventListener("wheel", onWheel, { passive: true });

    return () => {
      disposed = true;
      cancelAnimationFrame(wheelRafId);
      host?.removeEventListener("scroll", syncFromScroll);
      window.removeEventListener("scroll", syncFromScroll);
      document.removeEventListener("scroll", syncFromScroll, { capture: true });
      window.removeEventListener("resize", syncFromScroll);
      outerEl.removeEventListener("wheel", onWheel);
    };
  }, [updateWarp]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;

    let disposed = false;
    let smoothWarp = warpProgressRef.current;
    const w0 = Math.max(320, stage.clientWidth);
    const h0 = Math.max(480, stage.clientHeight);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(62, w0 / h0, 0.1, 120);
    camera.position.set(0, 0, tunnelLength * 0.38);
    camera.lookAt(0, 0, -tunnelLength * 0.5);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return undefined;
    }

    renderer.setSize(w0, h0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.domElement.className = "absolute inset-0 w-full h-full block z-0";
    renderer.domElement.setAttribute("aria-hidden", "true");
    stage.appendChild(renderer.domElement);

    // Align cylinder axis along Z so camera looks directly through the portal interior
    // <----3D-DESIGN OF YOUR CHOICE----->
    const tunnelGeo = new THREE.CylinderGeometry(
      tunnelRadius,
      tunnelRadius,
      tunnelLength,
      segmentCount,
      56,
      true
    );
    tunnelGeo.rotateX(Math.PI / 2);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const tunnelMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uDisplacement: { value: propsRef.current.displacementStrength },
        uAccentColor: { value: new THREE.Color(propsRef.current.accentColor) },
        uBaseColor: { value: new THREE.Color(propsRef.current.baseColor) },
        uGrainOpacity: { value: propsRef.current.grainOpacity },
        uTunnelLen: { value: tunnelLength },
      },
      vertexShader: `
        uniform float uTime;
        uniform float uDisplacement;
        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying vec3 vNormalDir;
        varying float vNoise;

        float hash21(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }

        float valueNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash21(i);
          float b = hash21(i + vec2(1.0, 0.0));
          float c = hash21(i + vec2(0.0, 1.0));
          float d = hash21(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        void main() {
          vUv = uv;
          vec3 pos = position;
          float angle = atan(pos.y, pos.x);
          float n = valueNoise(vec2(angle * 2.2, pos.z * 0.18 - uTime * 1.1));
          float ridge = sin(pos.z * 0.75 - uTime * 2.6 + angle * 3.0) * 0.5 + 0.5;
          float disp = (n * 0.7 + ridge * 0.3 - 0.5) * uDisplacement * 1.4;

          vec2 radial = normalize(pos.xy + vec2(0.0001));
          pos.xy += radial * disp;

          vNoise = n * 0.65 + ridge * 0.35;
          vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
          vWorldPos = mvPos.xyz;
          vNormalDir = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uAccentColor;
        uniform vec3 uBaseColor;
        uniform float uTime;
        uniform float uGrainOpacity;
        uniform float uTunnelLen;
        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying vec3 vNormalDir;
        varying float vNoise;

        float hash21(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }

        void main() {
          vec3 N = normalize(vNormalDir);
          vec3 V = normalize(-vWorldPos);
          float rim = pow(clamp(1.0 - abs(dot(N, V)), 0.0, 1.0), 2.1);

          // Crisp axial rib & radial meridian lines inside tunnel
          float ribs = smoothstep(0.92, 0.99, sin(vUv.y * 125.0 - uTime * 4.5));
          float meridians = smoothstep(0.94, 0.995, cos(vUv.x * 62.8318));
          float lattice = max(ribs * 0.7, meridians * 0.45);

          vec3 body = mix(uBaseColor, uAccentColor * 0.58, vNoise * 0.7 + rim * 0.45);
          body += uAccentColor * lattice * 0.85;
          body += vec3(0.9, 0.92, 1.0) * ribs * rim * 0.45;

          // Smooth depth fog fading cleanly into abyssal void at far end
          float dist = length(vWorldPos);
          float fog = 1.0 - smoothstep(6.0, max(7.0, uTunnelLen * 0.88), dist);
          vec3 color = mix(uBaseColor, body, fog);

          float g = (hash21(gl_FragCoord.xy * 0.5 + fract(uTime) * 37.0) - 0.5) * uGrainOpacity;
          color += vec3(g);

          gl_FragColor = vec4(color, 1.0);
        }
      `,
      side: THREE.BackSide,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const tunnel = new THREE.Mesh(tunnelGeo, tunnelMat);
    scene.add(tunnel);

    // Luminous concentric portal rings rushing through tunnel depth
    const ringCount = 14;
    // <----3D-DESIGN OF YOUR CHOICE----->
    const ringGeo = new THREE.TorusGeometry(tunnelRadius * 0.84, 0.032, 10, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(propsRef.current.accentColor),
      transparent: true,
      opacity: 0.45,
    });
    const rings: THREE.Mesh[] = [];
    for (let i = 0; i < ringCount; i++) {
      // <----3D-DESIGN OF YOUR CHOICE----->
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.z = -tunnelLength * 0.5 + (i / ringCount) * tunnelLength;
      rings.push(ring);
      scene.add(ring);
    }

    const onResize = () => {
      if (disposed) return;
      const w = Math.max(320, stage.clientWidth);
      const h = Math.max(480, stage.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onResize) : null;
    ro?.observe(stage);
    window.addEventListener("resize", onResize);

    const accentObj = new THREE.Color();
    const baseObj = new THREE.Color();

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      rafRef.current = requestAnimationFrame(animate);

      const {
        rotationSpeed: rSpeed,
        displacementStrength: disp,
        grainOpacity: grain,
        accentColor: acc,
        baseColor: base,
      } = propsRef.current;

      smoothWarp = reducedRef.current
        ? warpProgressRef.current
        : smoothWarp + (warpProgressRef.current - smoothWarp) * 0.14;

      const modeSpeed = WARP_SPEEDS[warpModeRef.current];
      const depthBoost = 0.65 + smoothWarp * 1.45;

      if (!reducedRef.current && !pausedRef.current) {
        timeRef.current += 0.016 * modeSpeed * depthBoost;
      }

      const travelTime = timeRef.current + smoothWarp * 5.2;

      accentObj.set(acc);
      baseObj.set(base);
      tunnelMat.uniforms.uTime.value = travelTime;
      tunnelMat.uniforms.uDisplacement.value = disp * (0.58 + smoothWarp * 1.15);
      tunnelMat.uniforms.uGrainOpacity.value = grain;
      (tunnelMat.uniforms.uAccentColor.value as THREE.Color).lerp(accentObj, 0.1);
      (tunnelMat.uniforms.uBaseColor.value as THREE.Color).lerp(baseObj, 0.1);
      ringMat.color.lerp(accentObj, 0.1);

      tunnel.rotation.z = timeRef.current * rSpeed + smoothWarp * Math.PI * 0.85;

      // Stream portal rings smoothly toward viewer with scroll-driven progression
      for (let i = 0; i < rings.length; i++) {
        const ring = rings[i];
        const offset = ((i / ringCount) + timeRef.current * 0.065 + smoothWarp * 0.9) % 1;
        ring.position.z = -tunnelLength * 0.5 + offset * tunnelLength;
        ring.rotation.z = travelTime * (i % 2 === 0 ? 0.35 : -0.25);
        const s = 0.88 + Math.sin(offset * Math.PI) * 0.12;
        ring.scale.set(s, s, 1);
      }

      // Primary scroll camera depth + FOV dilation; secondary pointer steering
      const targetFov = 62 + smoothWarp * 16;
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = targetFov;
        camera.updateProjectionMatrix();
      }
      const targetCamX = pointerRef.current.x * 1.05;
      const targetCamY = pointerRef.current.y * 0.78;
      camera.position.x += (targetCamX - camera.position.x) * 0.07;
      camera.position.y += (targetCamY - camera.position.y) * 0.07;
      camera.position.z = tunnelLength * 0.38 - smoothWarp * (tunnelLength * 0.36);
      camera.lookAt(pointerRef.current.x * 0.35, pointerRef.current.y * 0.25, -tunnelLength * 0.5);

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      ro?.disconnect();
      window.removeEventListener("resize", onResize);
      if (stage.contains(renderer.domElement)) {
        stage.removeChild(renderer.domElement);
      }
      tunnelGeo.dispose();
      tunnelMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      renderer.dispose();
    };
  }, [tunnelLength, tunnelRadius, segmentCount]);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    pointerRef.current = {
      x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
      y: -(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1),
    };
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key.toLowerCase() === "p") {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        scrollToWarp(warpProgressRef.current + 0.1, true);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        scrollToWarp(warpProgressRef.current - 0.1, true);
      }
    },
    [scrollToWarp],
  );

  const activeCheckpoint = TUNNEL_CHECKPOINTS[chapterIdx];

  return (
    <section
      ref={outerRef}
      onPointerMove={handlePointerMove}
      onKeyDown={handleKeyDown}
      className={`relative w-full min-h-[250vh] overflow-x-clip text-[#f4f4f0] ${className}`.trim()}
      style={{ backgroundColor: baseColor, ...style }}
      data-preview-ready="true"
      data-component="COMP-097"
      role="region"
      tabIndex={0}
      aria-label="Monochromatic scroll-driven tunnel visual system"
    >
      {/* Sticky WebGL portal tunnel stage */}
      <div
        ref={stageRef}
        className="sticky top-0 z-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-hidden"
      />

      {/* Scrolled portal depth checkpoints */}
      <div className="relative z-10 pointer-events-none px-6 md:px-10 pt-10 pb-36 space-y-[30vh]">
        {TUNNEL_CHECKPOINTS.map((cp, idx) => {
          const isActive = idx === chapterIdx;
          return (
            <article
              key={cp.code}
              className={`max-w-sm bg-[#06070a]/80 backdrop-blur-md border border-white/15 border-l-2 p-5 transition-opacity ${
                idx === 1 ? "md:ml-auto md:mr-4" : "md:ml-4"
              }`}
              style={{
                borderLeftColor: isActive ? accentColor : "rgba(255,255,255,0.25)",
                opacity: isActive ? 1 : 0.72,
              }}
            >
              <div className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-[#818cf8]">
                DEPTH {cp.code} · {Math.round(cp.scroll * 100)}%
              </div>
              <h3 className="mt-1.5 text-xl font-black uppercase tracking-tight text-[#f4f4f0]">
                {cp.title}
              </h3>
              <p className="mt-2 text-sm text-[#cbd5e1] leading-relaxed">
                {cp.note}
              </p>
            </article>
          );
        })}
      </div>

      {/* Pinned Aperture HUD Overlay */}
      <div className="pointer-events-none absolute inset-0 z-20">
        <div className="sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full flex flex-col justify-between p-6 md:p-10">
          {/* Top Aperture Masthead */}
          <header className="flex flex-wrap items-start justify-between gap-4">
            <div className="bg-[#06070a]/78 backdrop-blur-xs border-l-2 border-[#6366f1] px-4 py-2.5">
              <div className="font-mono text-[11px] font-bold uppercase tracking-[0.26em] text-[#818cf8]">
                TUNNEL 097 · INFINITE APERTURE
              </div>
              <h2 className="mt-1 text-[clamp(1.7rem,3.8vw,2.9rem)] font-black uppercase tracking-tight leading-none text-[#f4f4f0]">
                MONOCHROMATIC TUNNEL
              </h2>
            </div>

            <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 bg-[#06070a]/82 border border-white/15 p-1.5 backdrop-blur-xs">
              {(["drift", "warp", "surge"] as WarpMode[]).map((mode) => {
                const active = warpMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setWarpMode(mode)}
                    aria-pressed={active}
                    className="px-3 py-1.5 font-mono text-xs uppercase tracking-wider transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366f1]"
                    style={{
                      backgroundColor: active ? accentColor : "transparent",
                      color: active ? "#ffffff" : "#cbd5e1",
                      fontWeight: active ? 700 : 500,
                    }}
                  >
                    {mode}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-pressed={paused}
                className="px-3 py-1.5 border-l border-white/15 font-mono text-xs uppercase tracking-wider text-[#e2e8f0] hover:text-[#818cf8] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366f1]"
              >
                {paused ? "Resume" : "Pause"}
              </button>
            </div>
          </header>

          {/* Subtle centered architectural optical reticle framing the glowing tunnel core */}
          <div className="my-auto flex items-center justify-center" aria-hidden="true">
            <div
              className="h-24 w-24 rounded-full border border-[#6366f1]/35 flex items-center justify-center transition-transform duration-150"
              style={{ transform: `scale(${1 + warpPct * 0.0035})` }}
            >
              <div className="h-2 w-2 rounded-full bg-[#6366f1]/80" />
            </div>
          </div>

          {/* Bottom Portal Depth Scrubber + Live Scroll Progress Bar */}
          <footer className="pointer-events-auto border border-white/15 bg-[#06070a]/78 backdrop-blur-xs px-4 py-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                {TUNNEL_CHECKPOINTS.map((cp, idx) => (
                  <button
                    key={cp.code}
                    type="button"
                    onClick={() => scrollToWarp(cp.scroll, true)}
                    aria-pressed={chapterIdx === idx}
                    className="px-2 py-0.5 border font-mono text-[11px] uppercase transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366f1]"
                    style={{
                      borderColor: chapterIdx === idx ? accentColor : "rgba(255,255,255,0.2)",
                      backgroundColor: chapterIdx === idx ? accentColor : "transparent",
                      color: chapterIdx === idx ? "#ffffff" : "#cbd5e1",
                    }}
                  >
                    {cp.code}
                  </button>
                ))}
                <span className="font-mono text-xs uppercase tracking-widest text-[#818cf8]">
                  {activeCheckpoint.title}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <span className="hidden md:inline font-mono text-xs uppercase tracking-widest text-[#94a3b8]">
                  {reducedMotion ? "reduced motion active" : "scroll / wheel to dive · press p to pause"}
                </span>
                <label
                  htmlFor={`warp-${uid}`}
                  className="font-mono text-xs uppercase tracking-wider text-[#f4f4f0] tabular-nums"
                >
                  Depth {warpPct}%
                </label>
                <input
                  id={`warp-${uid}`}
                  type="range"
                  min={0}
                  max={100}
                  value={warpPct}
                  onChange={(e) => scrollToWarp(Number(e.target.value) / 100, false)}
                  className="w-24 accent-[#6366f1] cursor-pointer"
                />
              </div>
            </div>
            <div className="h-1.5 w-full bg-white/12 overflow-hidden" aria-hidden="true">
              <div
                ref={progressBarRef}
                className="h-full w-full bg-[#6366f1] origin-left"
                style={{ transform: `scaleX(${warpPct / 100})` }}
              />
            </div>
          </footer>
        </div>
      </div>
    </section>
  );
}

export default COMP_097_MonochromaticTunnel;
