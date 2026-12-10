import * as React from "react";
import { useRef, useEffect, useCallback, useMemo, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

/**
 * COMP-187 — Maximalist Visual System
 * World: Swiss Ivory #F5F3EE / Vermilion #FF3B00 / Onyx #111111
 *
 * Sculptural maximalist interface built on Three.js custom GLSL shaders:
 *  - High-contrast displaced obsidian-vermilion core with contour striations
 *  - Orbiting architectural plates with vermilion emissive edges
 *  - Interactive mode controls (Orbital / Tectonic / Wireframe) + Drag Orbit
 *  - Instant mount at frame 0 with clean WebGL lifecycle & context-loss guards
 */

export interface COMP_187_MaximalistVisualSystemProps {
  className?: string;
  intensity?: number;
  speed?: number;
  cardCount?: number;
}

type MouseState = { x: number; y: number };
type SystemMode = "orbital" | "tectonic" | "wireframe";

export function COMP_187_MaximalistVisualSystem(
  props: COMP_187_MaximalistVisualSystemProps = {}
) {
  const {
    className = "",
    intensity = 1,
    speed = 1,
    cardCount = 8,
  } = props;

  const stageRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const mouseRef = useRef<MouseState>({ x: 0, y: 0 });
  const timeRef = useRef(0);

  const [mode, setMode] = useState<SystemMode>("orbital");
  const modeRef = useRef<SystemMode>("orbital");
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);

  modeRef.current = mode;
  pausedRef.current = paused;

  const vertexShader = useMemo(
    () => `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying float vNoise;
      uniform float uTime;
      uniform float uDisplace;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float n1 = sin(pos.x * 2.4 + uTime * 0.9) * cos(pos.y * 2.1 - uTime * 0.7);
        float n2 = sin(pos.z * 3.1 + uTime * 1.1) * 0.5;
        vNoise = (n1 + n2) * 0.66;
        pos += normal * vNoise * uDisplace * 0.28;
        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        vViewPos = -mvPos.xyz;
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    []
  );

  const fragmentShader = useMemo(
    () => `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying float vNoise;
      uniform float uTime;
      uniform float uIntensity;
      uniform vec3 uFresnelColor;
      uniform vec3 uBaseColor;
      void main() {
        vec3 n = normalize(vNormal);
        vec3 v = normalize(vViewPos);
        float ndotv = max(dot(n, v), 0.0);
        float fresnel = pow(1.0 - ndotv, 2.6);
        vec3 keyDir = normalize(vec3(0.7, 0.9, 0.5));
        float diff = max(dot(n, keyDir), 0.0);
        float ridge = 1.0 - smoothstep(0.0, 0.08, abs(fract(vNoise * 5.0 + uTime * 0.08) - 0.5));
        vec3 core = mix(uBaseColor, vec3(0.22, 0.05, 0.02), diff * 0.55);
        vec3 color = core + uFresnelColor * (fresnel * 1.15 * uIntensity + ridge * 0.55);
        float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
        color += (grain - 0.5) * 0.03;
        gl_FragColor = vec4(color, 1.0);
      }
    `,
    []
  );

  const handlePointerMove = useCallback((e: PointerEvent) => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    mouseRef.current.x = (e.clientX - rect.left) / rect.width - 0.5;
    mouseRef.current.y = (e.clientY - rect.top) / rect.height - 0.5;
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    const mount = containerRef.current;
    if (!stage || !mount) return;

    let disposed = false;
    const motionReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const getSize = () => ({
      w: Math.max(1, stage.clientWidth || 720),
      h: Math.max(1, stage.clientHeight || 640),
    });

    const initial = getSize();
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(42, initial.w / initial.h, 0.1, 100);
    camera.position.set(0, 0.2, 8.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initial.w, initial.h, false);
    const canvas = renderer.domElement;
    canvas.style.position = "absolute";
    canvas.style.inset = "0";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    mount.appendChild(canvas);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.rotateSpeed = 0.5;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.autoRotate = !motionReduced;
    controls.autoRotateSpeed = 0.7;

    const ambient = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(ambient);
    const dirLight = new THREE.DirectionalLight(0xff3b00, 2.2);
    dirLight.position.set(5, 8, 6);
    scene.add(dirLight);
    const rimLight = new THREE.DirectionalLight(0xf5f3ee, 1.4);
    rimLight.position.set(-5, -4, 5);
    scene.add(rimLight);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const sphereGeo = new THREE.IcosahedronGeometry(1.75, 24);
    const sphereMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uDisplace: { value: 0.75 },
        uIntensity: { value: intensity },
        uFresnelColor: { value: new THREE.Color(0xff3b00) },
        uBaseColor: { value: new THREE.Color(0x141413) },
      },
      vertexShader,
      fragmentShader,
      wireframe: false,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const sphere = new THREE.Mesh(sphereGeo, sphereMat);
    scene.add(sphere);

    // <----INSERT YOUR CARD DESIGN----->
    const cards: THREE.Mesh[] = [];
    const cardGeo = new THREE.BoxGeometry(0.48, 0.82, 0.05);
    const cardMat = new THREE.MeshStandardMaterial({
      color: 0x111111,
      emissive: 0xff3b00,
      emissiveIntensity: 0.25,
      roughness: 0.25,
      metalness: 0.75,
    });

    for (let i = 0; i < cardCount; i++) {
      const angle = (i / Math.max(1, cardCount)) * Math.PI * 2;
      // <----INSERT YOUR CARD DESIGN----->
      const card = new THREE.Mesh(cardGeo, cardMat);
      card.userData = { angle };
      card.position.set(
        Math.cos(angle) * 3.3,
        Math.sin(angle) * 1.4,
        Math.sin(angle * 2) * 1.3
      );
      card.lookAt(0, 0, 0);
      scene.add(card);
      cards.push(card);
    }

    const onResize = () => {
      if (disposed) return;
      const { w, h } = getSize();
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
    };

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onResize) : null;
    ro?.observe(stage);
    window.addEventListener("resize", onResize);
    stage.addEventListener("pointermove", handlePointerMove);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(rafRef.current);
    };
    canvas.addEventListener("webglcontextlost", onContextLost);

    const renderScene = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const currentMode = modeRef.current;
      sphereMat.wireframe = currentMode === "wireframe";
      sphereMat.uniforms.uDisplace.value = currentMode === "tectonic" ? 1.25 : 0.75;
      sphereMat.uniforms.uTime.value = timeRef.current;

      if (!pausedRef.current && !motionReduced) {
        timeRef.current += 0.016 * speed;
        sphere.rotation.x += 0.004 * speed;
        sphere.rotation.y += 0.008 * speed;
      }

      sphere.position.x += (mouseRef.current.x * 0.45 - sphere.position.x) * 0.16;
      sphere.position.y += (mouseRef.current.y * -0.45 - sphere.position.y) * 0.16;

      cards.forEach((card, i) => {
        const baseAngle = (card.userData as { angle: number }).angle;
        const radius = currentMode === "tectonic" ? 3.8 : 3.25;
        const a = baseAngle + timeRef.current * 0.35;
        card.position.x = Math.cos(a) * radius + mouseRef.current.x * 0.5;
        card.position.y = Math.sin(a * (currentMode === "tectonic" ? 2 : 1)) * 1.45 + mouseRef.current.y * -0.4;
        card.position.z = Math.sin(a * 2) * 1.3;
        card.lookAt(sphere.position);
      });

      controls.autoRotate = !pausedRef.current && !motionReduced;
      controls.update();
      renderer.render(scene, camera);
    };

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      renderScene();
      if (!motionReduced) {
        rafRef.current = requestAnimationFrame(animate);
      }
    };

    renderScene();
    if (!motionReduced) {
      rafRef.current = requestAnimationFrame(animate);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", onResize);
      stage.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      ro?.disconnect();
      controls.dispose();
      sphereGeo.dispose();
      sphereMat.dispose();
      cardGeo.dispose();
      cardMat.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, [intensity, speed, cardCount, vertexShader, fragmentShader, handlePointerMove]);

  return (
    <section
      ref={stageRef}
      data-preview-ready="true"
      className={`relative w-full min-h-[680px] overflow-hidden bg-[#f5f3ee] text-[#111111] flex flex-col justify-between ${className}`}
      style={{ touchAction: "none" }}
      aria-label="Maximalist visual system"
    >
      <div ref={containerRef} className="absolute inset-0 z-0" aria-hidden="true" />

      {/* Subtle architectural paper grain */}
      <svg className="absolute inset-0 z-[1] w-full h-full pointer-events-none opacity-[0.06]" aria-hidden="true">
        <filter id="comp187-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" stitchTiles="stitch" />
        </filter>
        <rect width="100%" height="100%" filter="url(#comp187-grain)" />
      </svg>

      {/* Top editorial bar */}
      <header className="relative z-10 flex flex-wrap items-start justify-between gap-4 p-6 md:p-8 pointer-events-none">
        <div>
          <span className="inline-block px-3 py-1 bg-[#111111] text-[#f5f3ee] text-[10px] font-mono uppercase tracking-[0.22em] mb-3">
            System 13 · Kinetic 3D Field
          </span>
          <h1
            className="text-4xl sm:text-6xl md:text-7xl font-black tracking-tighter italic uppercase leading-[0.88]"
            style={{ color: "#ff3b00" }}
          >
            MAXIMALISM
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 pointer-events-auto">
          {(["orbital", "tectonic", "wireframe"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`px-3 py-1.5 text-[11px] font-mono uppercase tracking-[0.14em] border cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff3b00] ${
                mode === m
                  ? "bg-[#ff3b00] text-[#f5f3ee] border-[#ff3b00]"
                  : "bg-[#f5f3ee]/85 text-[#111111] border-[#111111]/25 hover:border-[#111111]"
              }`}
            >
              {m}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="px-3 py-1.5 text-[11px] font-mono uppercase tracking-[0.14em] border border-[#111111]/25 bg-[#111111] text-[#f5f3ee] cursor-pointer hover:bg-[#ff3b00] hover:border-[#ff3b00] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff3b00]"
          >
            {paused ? "Resume" : "Freeze"}
          </button>
        </div>
      </header>

      {/* Bottom telemetry bar */}
      <footer className="relative z-10 p-6 md:p-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#111111]/12 bg-[#f5f3ee]/70 backdrop-blur-xs pointer-events-none">
        <div className="flex flex-wrap gap-4 text-[11px] font-mono uppercase tracking-[0.16em] text-[#111111]">
          <span>GLSL Displacement</span>
          <span className="text-[#ff3b00]">•</span>
          <span>Contour Fresnel</span>
          <span className="text-[#ff3b00]">•</span>
          <span>{cardCount} Kinetic Slabs</span>
        </div>
        <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#3a3a3a]">
          Drag canvas to orbit · Swiss Ivory / Vermilion
        </span>
      </footer>
    </section>
  );
}

export default COMP_187_MaximalistVisualSystem;
