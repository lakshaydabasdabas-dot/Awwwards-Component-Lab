import * as React from "react";
import { useRef, useEffect, useState, useCallback } from "react";
import * as THREE from "three";

interface COMP070Props {
  title?: string;
  body?: string;
  accent?: string;
  className?: string;
}

/**
 * COMP-070 SpatialCard — Botanical Deep Green / Moss (#0B1712 / #8FD694)
 * Spatial & 3D interfaces: Three.js WebGL custom GLSL shaders — continuous surface
 * wave displacement, world-space iridescent fresnel rim, volumetric grain, orbiting
 * spatial ring — interactive 3D card responding to cursor in real time.
 */
// <----INSERT YOUR CARD DESIGN----->
export function COMP070SpatialCard({
  title = "SPATIAL INTERFACE",
  body = "Botanical deep green with moss iridescence: a custom GLSL-displaced 3D card with fresnel rim light and volumetric grain responds to cursor in real time.",
  accent = "#8FD694",
  className = "",
}: COMP070Props): React.ReactElement {
  const cardRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);

  const [isReduced, setIsReduced] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [wireframe, setWireframe] = useState(false);
  const [depthBoost, setDepthBoost] = useState(false);

  const hoveredRef = useRef(false);
  const pointerRef = useRef({ x: 0, y: 0 });
  const wireframeRef = useRef(false);
  const depthBoostRef = useRef(false);
  const accentRef = useRef(accent);
  const renderOnceRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    setIsReduced(mql.matches);
    const handler = () => setIsReduced(mql.matches);
    mql.addEventListener("change", handler);
    return () => mql.removeEventListener("change", handler);
  }, []);

  useEffect(() => {
    hoveredRef.current = hovered;
  }, [hovered]);

  useEffect(() => {
    wireframeRef.current = wireframe;
    renderOnceRef.current?.();
  }, [wireframe]);

  useEffect(() => {
    depthBoostRef.current = depthBoost;
    renderOnceRef.current?.();
  }, [depthBoost]);

  useEffect(() => {
    accentRef.current = accent;
    renderOnceRef.current?.();
  }, [accent]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (isReduced || !cardRef.current) return;
      const rect = cardRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerRef.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerRef.current.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    },
    [isReduced]
  );

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    let disposed = false;
    let rafId = 0;

    const width = host.clientWidth || 640;
    const height = host.clientHeight || 440;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.z = 2.9;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();

    const vertexShader = `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vWorldPos;
      uniform float uTime;
      uniform float uDisplace;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float w1 = sin(pos.x * 3.2 + uTime * 1.1) * cos(pos.y * 2.8 - uTime * 0.8);
        float w2 = cos((pos.x - pos.y) * 4.5 + uTime * 0.6) * 0.4;
        float disp = (w1 + w2) * 0.12 * uDisplace;
        pos.z += disp;

        float dx = cos(pos.x * 3.2 + uTime * 1.1) * cos(pos.y * 2.8 - uTime * 0.8) * 3.2 * 0.12 * uDisplace;
        float dy = -sin(pos.x * 3.2 + uTime * 1.1) * sin(pos.y * 2.8 - uTime * 0.8) * 2.8 * 0.12 * uDisplace;
        vNormal = normalize(normalMatrix * normalize(vec3(-dx, -dy, 1.0)));
        vWorldPos = (modelMatrix * vec4(pos, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `;

    const fragmentShader = `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vWorldPos;
      uniform float uTime;
      uniform vec3 uAccent;
      uniform float uFresnel;
      uniform float uGrain;
      float rand(vec2 co) {
        return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453);
      }
      void main() {
        vec3 deep = vec3(0.043, 0.09, 0.071);
        vec3 emerald = vec3(0.16, 0.42, 0.30);
        vec3 N = normalize(vNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.4) * uFresnel;

        float contour = sin(vUv.x * 8.0 + vUv.y * 5.0 - uTime * 0.9) * 0.5 + 0.5;
        vec3 base = mix(deep, emerald, vUv.y * 0.55 + contour * 0.25);
        base += uAccent * fresnel * 0.95;

        // Subtle spatial edge highlight
        float edge = smoothstep(0.42, 0.5, max(abs(vUv.x - 0.5), abs(vUv.y - 0.5)));
        base += uAccent * edge * 0.45;

        float grain = (rand(vUv * 120.0 + uTime * 0.2) - 0.5) * uGrain;
        gl_FragColor = vec4(base + grain, 0.92);
      }
    `;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.PlaneGeometry(2.8, 1.95, 84, 60);
    const uniforms = {
      uTime: { value: 0 },
      uDisplace: { value: 0.45 },
      uAccent: { value: new THREE.Color(accentRef.current) },
      uFresnel: { value: 1.4 },
      uGrain: { value: 0.045 },
    };
    // <----3D-DESIGN OF YOUR CHOICE----->
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      transparent: true,
      side: THREE.DoubleSide,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const ringGeo = new THREE.TorusGeometry(1.28, 0.014, 12, 96);
    const ringMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(accentRef.current),
      transparent: true,
      opacity: 0.5,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI * 0.38;
    scene.add(ring);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    host.appendChild(renderer.domElement);

    let lastAccent = accentRef.current;
    const startTime = performance.now();

    const renderFrame = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = isReduced ? 0.5 : (performance.now() - startTime) / 1000;
      const targetDisp = (hoveredRef.current ? 1.15 : 0.45) * (depthBoostRef.current ? 1.6 : 1);
      uniforms.uTime.value = t;
      uniforms.uDisplace.value += (targetDisp - uniforms.uDisplace.value) * (isReduced ? 1 : 0.1);
      if (lastAccent !== accentRef.current) {
        lastAccent = accentRef.current;
        uniforms.uAccent.value.set(lastAccent);
        ringMat.color.set(lastAccent);
      }
      material.wireframe = wireframeRef.current;

      if (!isReduced) {
        const tx = pointerRef.current.y * 0.35;
        const ty = pointerRef.current.x * 0.42;
        mesh.rotation.x += (tx - mesh.rotation.x) * 0.08;
        mesh.rotation.y += (ty - mesh.rotation.y) * 0.08;
        mesh.rotation.z = Math.sin(t * 0.5) * 0.05;
        ring.rotation.z = t * 0.25;
        ring.rotation.y = mesh.rotation.y * 0.6;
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
      if (isReduced) renderFrame();
    };

    const ro = new ResizeObserver(syncSize);
    ro.observe(host);

    const loop = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      renderFrame();
      if (!isReduced) {
        rafId = requestAnimationFrame(loop);
      }
    };

    loop();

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
      ringGeo.dispose();
      ringMat.dispose();
      renderer.dispose();
    };
  }, [isReduced]);

  return (
    <section
      className={
        "relative min-h-[680px] md:min-h-screen w-full flex flex-col items-center justify-center bg-[#0B1712] p-4 sm:p-8 md:p-12 overflow-hidden " +
        className
      }
      role="region"
      aria-label="Spatial 3D interface card"
    >
      {/* Deep green ambient field */}
      <div
        className="absolute -top-44 -left-44 w-[680px] h-[680px] rounded-full blur-[170px] pointer-events-none z-0"
        style={{ backgroundColor: accent, opacity: 0.32 }}
        aria-hidden="true"
      />
      <div
        className="absolute -bottom-44 -right-44 w-[680px] h-[680px] rounded-full blur-[170px] pointer-events-none z-0"
        style={{ backgroundColor: "#1B4332", opacity: 0.4 }}
        aria-hidden="true"
      />

      {/* Interactive 3D Spatial Card */}
      <div
        ref={cardRef}
        onPointerEnter={() => setHovered(true)}
        onPointerMove={handlePointerMove}
        onPointerLeave={() => {
          setHovered(false);
          pointerRef.current = { x: 0, y: 0 };
        }}
        onKeyDown={(e: React.KeyboardEvent<HTMLDivElement>) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setDepthBoost((d) => !d);
          }
        }}
        tabIndex={0}
        role="group"
        aria-label="Interactive 3D spatial card"
        className="relative z-10 w-full max-w-[680px] min-h-[450px] rounded-[28px] border border-[#8FD694]/40 bg-[#0D1C16]/25 overflow-hidden flex flex-col justify-between p-7 sm:p-9 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8FD694] focus-visible:ring-offset-4 focus-visible:ring-offset-[#0B1712]"
      >
        {/* Dedicated WebGL host (never holds React text children!) */}
        <div ref={canvasHostRef} className="absolute inset-0 z-0" aria-hidden="true" />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pointer-events-none">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0B1712]/75 border border-[#8FD694]/40 text-[0.68rem] font-mono font-bold tracking-[0.22em] uppercase text-[#8FD694]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#8FD694]" aria-hidden="true" />
            04 · CARDS · SPATIAL & 3D
          </span>
          <span className="text-[0.68rem] font-mono tracking-[0.2em] uppercase text-[#D8F3DC]/80 bg-[#0B1712]/70 px-2.5 py-1 rounded-full border border-[#8FD694]/25">
            {wireframe ? "MESH: WIRE" : "MESH: SHADED"}
          </span>
        </div>

        <div className="relative z-10 my-auto py-8 text-center flex flex-col items-center pointer-events-none">
          <h2
            className="font-black tracking-tight text-[#ECFDF5] drop-shadow-[0_2px_14px_rgba(11,23,18,0.85)]"
            style={{ fontSize: "clamp(1.9rem, 4.5vw + 0.8rem, 3.1rem)", lineHeight: 1.04 }}
          >
            {title}
          </h2>
          <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#D8F3DC] max-w-[46ch] bg-[#0B1712]/55 backdrop-blur-sm px-4 py-2.5 rounded-2xl border border-[#8FD694]/20">
            {body}
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            aria-pressed={depthBoost}
            onClick={() => setDepthBoost((d) => !d)}
            className={`px-3.5 py-1.5 rounded-full text-[0.7rem] font-bold tracking-[0.18em] uppercase border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECFDF5] ${
              depthBoost
                ? "bg-[#8FD694] text-[#0B1712] border-[#8FD694]"
                : "bg-[#0B1712]/80 text-[#8FD694] border-[#8FD694]/45 hover:border-[#8FD694]"
            }`}
          >
            {depthBoost ? "DEPTH: AMPLIFIED" : "AMPLIFY DEPTH"}
          </button>
          <button
            type="button"
            aria-pressed={wireframe}
            onClick={() => setWireframe((w) => !w)}
            className={`px-3.5 py-1.5 rounded-full text-[0.7rem] font-bold tracking-[0.18em] uppercase border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECFDF5] ${
              wireframe
                ? "bg-[#ECFDF5] text-[#0B1712] border-[#ECFDF5]"
                : "bg-[#0B1712]/80 text-[#D8F3DC] border-[#8FD694]/35 hover:border-[#8FD694]"
            }`}
          >
            {wireframe ? "WIREFRAME: ON" : "WIREFRAME: OFF"}
          </button>
        </div>
      </div>
    </section>
  );
}

export default COMP070SpatialCard;
