/**
 * COMP-195 — Generative & Procedural Visuals
 * Category: 13-experimental
 * Palette: Botanical Deep Green (#0B1712) / Sage (#8FD694) / Frost (#E8EFEA)
 * Visual world: Igloo / Active Theory — Three.js point-shader particle field,
 * additive blending, procedural noise displacement, pointer-reactive vortex & flow modes.
 * Zero required props; mounts fully interactive at frame 0.
 */

import * as React from "react";
import { useRef, useEffect, useState } from "react";
import * as THREE from "three";

type COMP195Props = {
  className?: string;
  style?: React.CSSProperties;
};

type FieldMode = "drift" | "vortex";

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
function COMP195_GenerativeProceduralVisuals({ className = "", style }: COMP195Props = {}) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);

  const [mode, setMode] = useState<FieldMode>("drift");
  const modeRef = useRef<FieldMode>("drift");
  const pointerRef = useRef({ x: 0, y: 0 });

  modeRef.current = mode;

  useEffect(() => {
    const section = sectionRef.current;
    const mount = canvasMountRef.current;
    if (!section || !mount) return;

    let disposed = false;
    const motionReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const getSize = () => ({
      w: Math.max(1, section.clientWidth || 720),
      h: Math.max(1, section.clientHeight || 680),
    });

    const initial = getSize();
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(55, initial.w / initial.h, 0.1, 100);
    camera.position.set(0, 0, 4.6);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initial.w, initial.h, false);
    renderer.setClearColor(new THREE.Color("#0b1712"), 1);

    const canvas = renderer.domElement;
    canvas.style.position = "absolute";
    canvas.style.inset = "0";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    canvas.setAttribute("aria-hidden", "true");
    mount.appendChild(canvas);

    // Procedural point cloud — 6000 particles with size & color attributes
    const count = 6000;
    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const offsets = new Float32Array(count);
    const sizes = new Float32Array(count);
    const colors = new Float32Array(count * 3);

    const colorA = new THREE.Color("#8fd694");
    const colorB = new THREE.Color("#e8efea");

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = 1.1 + Math.random() * 2.5;
      positions[i3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.85;
      positions[i3 + 2] = r * Math.cos(phi);
      offsets[i] = Math.random() * Math.PI * 2;
      sizes[i] = 10.0 + Math.random() * 18.0;
      const mixT = Math.random();
      colors[i3] = colorA.r * (1 - mixT) + colorB.r * mixT;
      colors[i3 + 1] = colorA.g * (1 - mixT) + colorB.g * mixT;
      colors[i3 + 2] = colorA.b * (1 - mixT) + colorB.b * mixT;
    }

    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("aOffset", new THREE.BufferAttribute(offsets, 1));
    geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));

    const vertexShader = `
      attribute float aOffset;
      attribute float aSize;
      attribute vec3 aColor;
      varying vec3 vColor;
      varying float vDepth;
      uniform float uTime;
      uniform vec2 uPointer;
      uniform float uVortex;
      void main() {
        vec3 pos = position;
        float noise = sin(pos.x * 1.4 + uTime * 0.7 + aOffset)
                    * cos(pos.y * 1.4 + uTime * 0.5 + aOffset * 1.2)
                    * sin(pos.z * 1.2 + uTime * 0.4);
        pos += normalize(pos) * (noise * 0.45);

        if (uVortex > 0.5) {
          float angle = uTime * 0.4 + length(pos.xy) * 0.65;
          float c = cos(angle);
          float s = sin(angle);
          pos.xy = mat2(c, -s, s, c) * pos.xy;
        }

        // Pointer radial wake
        float pd = length(pos.xy - uPointer * 2.4);
        pos.z += exp(-pd * 1.2) * 0.85;

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        vColor = aColor;
        vDepth = clamp((-mvPosition.z) / 8.0, 0.25, 1.0);
        gl_PointSize = clamp(aSize * (1.0 / max(0.8, -mvPosition.z)), 1.5, 9.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `;

    const fragmentShader = `
      varying vec3 vColor;
      varying float vDepth;
      void main() {
        float r = length(gl_PointCoord - vec2(0.5));
        if (r > 0.5) discard;
        float alpha = smoothstep(0.5, 0.05, r) * 0.72 * vDepth;
        gl_FragColor = vec4(vColor, alpha);
      }
    `;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uVortex: { value: modeRef.current === "vortex" ? 1 : 0 },
      },
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const points = new THREE.Points(geometry, material);
    scene.add(points);

    const onPointerMove = (e: PointerEvent) => {
      const rect = section.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerRef.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerRef.current.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    };
    section.addEventListener("pointermove", onPointerMove);

    const onResize = () => {
      if (disposed) return;
      const { w, h } = getSize();
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
    };

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onResize) : null;
    ro?.observe(section);
    window.addEventListener("resize", onResize);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(rafRef.current);
    };
    canvas.addEventListener("webglcontextlost", onContextLost);

    let time = 0;

    const renderFrame = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      if (!motionReduced) time += 0.012;
      material.uniforms.uTime.value = time;
      material.uniforms.uPointer.value.x += (pointerRef.current.x - material.uniforms.uPointer.value.x) * 0.18;
      material.uniforms.uPointer.value.y += (pointerRef.current.y - material.uniforms.uPointer.value.y) * 0.18;
      material.uniforms.uVortex.value = modeRef.current === "vortex" ? 1 : 0;
      points.rotation.y = Math.sin(time * 0.35) * 0.25;
      points.rotation.x = Math.cos(time * 0.25) * 0.14;
      renderer.render(scene, camera);
    };

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      renderFrame();
      if (!motionReduced) {
        rafRef.current = requestAnimationFrame(animate);
      }
    };

    renderFrame();
    if (!motionReduced) {
      rafRef.current = requestAnimationFrame(animate);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      section.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      ro?.disconnect();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      data-preview-ready="true"
      className={`relative w-full min-h-[680px] overflow-hidden bg-[#0b1712] text-[#e8efea] flex flex-col justify-between p-6 md:p-8 ${className}`}
      style={style}
      role="region"
      aria-label="Generative procedural visuals showcase"
    >
      <div ref={canvasMountRef} className="absolute inset-0 z-0" aria-hidden="true" />

      <header className="relative z-10 flex flex-wrap items-center justify-between gap-4">
        <span className="inline-block rounded-full bg-[#8fd694]/20 border border-[#8fd694]/35 text-[#8fd694] px-4 py-1.5 text-[11px] font-mono font-bold uppercase tracking-[0.2em]">
          Procedural Particle Field · 6,000 pts
        </span>
        <button
          type="button"
          onClick={() => setMode((m) => (m === "drift" ? "vortex" : "drift"))}
          className="px-4 py-1.5 text-[11px] font-mono uppercase tracking-[0.14em] border border-[#8fd694]/45 bg-[#0b1712]/80 text-[#8fd694] hover:bg-[#8fd694] hover:text-[#0b1712] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fd694]"
        >
          Field: {mode === "drift" ? "Harmonic Drift" : "Orbital Vortex"}
        </button>
      </header>

      <div className="relative z-10 pointer-events-none flex flex-col items-center justify-center text-center my-auto px-4">
        <h2 className="text-[clamp(2.5rem,7vw,5rem)] font-[ui-serif,Georgia,serif] font-bold leading-[0.9] tracking-tighter text-[#e8efea] mb-6 italic">
          Noise in
          <br />
          <span className="text-[#8fd694]">three dimensions</span>
        </h2>
        <p className="text-sm md:text-base leading-relaxed text-[#c9d8cd] max-w-[40ch] text-center bg-[#0b1712]/45 px-4 py-2 rounded">
          Six thousand procedural points drift through a noise-displaced volume,
          rendered with a custom additive Three.js point shader.
        </p>
      </div>

      <footer className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#8fd694]/20 pt-4 text-[11px] font-mono uppercase tracking-[0.18em] text-[#9ec0a8] pointer-events-none">
        <span>Additive WebGL Shader</span>
        <span>Move pointer to perturb Z-depth</span>
      </footer>
    </section>
  );
}

export { COMP195_GenerativeProceduralVisuals };
export default COMP195_GenerativeProceduralVisuals;
