import * as React from "react";
import { useRef, useEffect, useCallback, useMemo, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

/**
 * COMP-190 — Spatial & 3D Interface
 * World: Botanical Deep Green #0B1712 / Sage #8FD694
 *
 * Spatial 3D interface built on Three.js:
 *  - Custom GLSL harmonic displacement sphere with crisp contour isolines
 *  - Luminous orbiting spatial telemetry cards
 *  - OrbitControls navigation + interactive surface mode & speed controls
 *  - Instant mount at frame 0 with WebGL context-loss guards
 */

export interface COMP_190_Spatial3DInterfaceProps {
  className?: string;
  cardCount?: number;
  rotationSpeed?: number;
}

type MouseState = { x: number; y: number };

export function COMP_190_Spatial3DInterface(
  props: COMP_190_Spatial3DInterfaceProps = {}
) {
  // <----INSERT YOUR CUSTOM CONTENT / INPUT----->
  const { className = "", cardCount = 10, rotationSpeed = 1 } = props;

  const stageRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const mouseRef = useRef<MouseState>({ x: 0, y: 0 });
  const timeRef = useRef(0);

  const [wireframe, setWireframe] = useState(false);
  const wireframeRef = useRef(false);
  const [orbitPaused, setOrbitPaused] = useState(false);
  const pausedRef = useRef(false);

  wireframeRef.current = wireframe;
  pausedRef.current = orbitPaused;

  const vertexShader = useMemo(
    () => `
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying float vElevation;
      uniform float uTime;
      uniform float uDisplace;
      void main() {
        vec3 pos = position;
        float wave = sin(pos.x * 1.9 + uTime * 0.85) * cos(pos.y * 1.7 - uTime * 0.65)
                   + sin(pos.z * 2.3 + uTime * 0.75) * 0.5;
        vElevation = wave * 0.66;
        pos += normal * vElevation * uDisplace * 0.34;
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
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying float vElevation;
      uniform float uTime;
      uniform vec3 uBaseColor;
      uniform vec3 uAccentColor;
      uniform vec3 uDepthColor;
      void main() {
        vec3 n = normalize(vNormal);
        vec3 v = normalize(vViewPos);
        float ndotv = max(dot(n, v), 0.0);
        float fresnel = pow(1.0 - ndotv, 2.8);
        vec3 lightDir = normalize(vec3(0.5, 0.9, 0.6));
        float diff = max(dot(n, lightDir), 0.0);

        // Crisp glowing botanical contour isolines instead of coarse dots
        float isoline = 1.0 - smoothstep(0.0, 0.07, abs(fract(vElevation * 4.5 + uTime * 0.06) - 0.5));
        vec3 base = mix(uDepthColor, uBaseColor * 2.2, diff * 0.7 + 0.25);
        vec3 color = base + uAccentColor * (fresnel * 0.85 + isoline * 0.42);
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
    scene.fog = new THREE.FogExp2(0x0b1712, 0.055);

    const camera = new THREE.PerspectiveCamera(46, initial.w / initial.h, 0.1, 100);
    camera.position.set(0, 0.4, 8.6);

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
    controls.autoRotateSpeed = 0.75;

    const ambient = new THREE.AmbientLight(0xe8efea, 0.65);
    scene.add(ambient);
    const dirLight = new THREE.DirectionalLight(0x8fd694, 1.8);
    dirLight.position.set(5, 10, 7);
    scene.add(dirLight);
    const rimLight = new THREE.DirectionalLight(0xffffff, 0.8);
    rimLight.position.set(-5, -6, 6);
    scene.add(rimLight);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const sphereGeo = new THREE.IcosahedronGeometry(2.05, 28);
    const sphereMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uDisplace: { value: 0.7 },
        uBaseColor: { value: new THREE.Color(0x163829) },
        uAccentColor: { value: new THREE.Color(0x8fd694) },
        uDepthColor: { value: new THREE.Color(0x08120e) },
      },
      vertexShader,
      fragmentShader,
      wireframe: false,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const terrain = new THREE.Mesh(sphereGeo, sphereMat);
    scene.add(terrain);

    // Orbiting spatial data slabs with crisp sage edge frames
    // <----INSERT YOUR CARD DESIGN----->
    const cardGeo = new THREE.BoxGeometry(0.55, 0.78, 0.05);
    // <----3D-DESIGN OF YOUR CHOICE----->
    const edgeGeo = new THREE.EdgesGeometry(cardGeo);
    // <----INSERT YOUR CARD DESIGN----->
    const cardMat = new THREE.MeshStandardMaterial({
      color: 0x132b21,
      emissive: 0x8fd694,
      emissiveIntensity: 0.22,
      roughness: 0.3,
      metalness: 0.65,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x8fd694, transparent: true, opacity: 0.75 });

    // <----INSERT YOUR CARD DESIGN----->
    const cards: THREE.Group[] = [];
    for (let i = 0; i < cardCount; i++) {
      const angle = (i / Math.max(1, cardCount)) * Math.PI * 2;
      const group = new THREE.Group();
      group.add(new THREE.Mesh(cardGeo, cardMat));
      // <----3D-DESIGN OF YOUR CHOICE----->
      group.add(new THREE.LineSegments(edgeGeo, edgeMat));
      group.position.set(
        Math.cos(angle) * 4.0,
        Math.sin(angle) * 1.8,
        Math.sin(angle * 2) * 1.6
      );
      group.lookAt(0, 0, 0);
      group.userData = { baseAngle: angle };
      scene.add(group);
      cards.push(group);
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
      sphereMat.wireframe = wireframeRef.current;

      if (!pausedRef.current && !motionReduced) {
        timeRef.current += 0.016 * rotationSpeed;
        terrain.rotation.x += 0.004 * rotationSpeed;
        terrain.rotation.y += 0.007 * rotationSpeed;
      }

      sphereMat.uniforms.uTime.value = timeRef.current;
      terrain.position.x += (mouseRef.current.x * 0.4 - terrain.position.x) * 0.33;
      terrain.position.y += (mouseRef.current.y * -0.4 - terrain.position.y) * 0.33;

      cards.forEach((card) => {
        const baseAngle = (card.userData as { baseAngle: number }).baseAngle;
        const a = baseAngle + timeRef.current * 0.28;
        card.position.x = Math.cos(a) * 4.1 + mouseRef.current.x * 0.5;
        card.position.y = Math.sin(a) * 1.7 + mouseRef.current.y * -0.4;
        card.position.z = Math.sin(a * 2) * 1.7;
        card.lookAt(terrain.position);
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
      edgeGeo.dispose();
      cardMat.dispose();
      edgeMat.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, [cardCount, rotationSpeed, vertexShader, fragmentShader, handlePointerMove]);

  return (
    <section
      ref={stageRef}
      className={`relative w-full min-h-[680px] bg-[#0b1712] text-[#e8efea] overflow-hidden flex flex-col justify-between ${className}`}
      style={{ touchAction: "none" }}
      aria-label="Spatial 3D interface"
    >
      <div ref={containerRef} className="absolute inset-0 z-0" aria-hidden="true" />

      <header className="relative z-10 flex flex-wrap items-start justify-between gap-4 p-6 md:p-8 pointer-events-none">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-[#8fd694] mb-2">
            Botanical Deep · Isoline Sphere
          </p>
          <h1
            className="text-4xl sm:text-6xl font-black tracking-tight uppercase leading-none"
            style={{ color: "#8fd694" }}
          >
            SPATIAL
          </h1>
        </div>

        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={() => setWireframe((w) => !w)}
            className={`px-3 py-1.5 text-[11px] font-mono uppercase tracking-[0.14em] border cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fd694] ${
              wireframe
                ? "bg-[#8fd694] text-[#0b1712] border-[#8fd694]"
                : "bg-[#0b1712]/80 text-[#e8efea] border-[#8fd694]/40 hover:border-[#8fd694]"
            }`}
          >
            {wireframe ? "Mesh: Wire" : "Mesh: Solid"}
          </button>
          <button
            type="button"
            onClick={() => setOrbitPaused((p) => !p)}
            className="px-3 py-1.5 text-[11px] font-mono uppercase tracking-[0.14em] border border-[#8fd694]/40 bg-[#0b1712]/80 text-[#8fd694] hover:bg-[#8fd694] hover:text-[#0b1712] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fd694]"
          >
            {orbitPaused ? "Resume" : "Pause"}
          </button>
        </div>
      </header>

      <footer className="relative z-10 p-6 md:p-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#8fd694]/20 bg-[#0b1712]/70 backdrop-blur-xs pointer-events-none">
        <div className="flex flex-wrap gap-4 text-[11px] uppercase tracking-[0.16em] font-mono text-[#c8d8cd]">
          <span>GLSL Contours</span>
          <span className="text-[#8fd694]">•</span>
          <span>Depth Fog</span>
          <span className="text-[#8fd694]">•</span>
          <span>{cardCount} Spatial Cards</span>
        </div>
        <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#9eb9a6]">
          Drag canvas to orbit · Botanical Deep / Sage
        </span>
      </footer>
    </section>
  );
}

export default COMP_190_Spatial3DInterface;
