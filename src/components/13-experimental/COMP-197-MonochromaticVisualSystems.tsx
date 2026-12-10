/**
 * COMP-197 — Monochromatic Visual Systems
 * Category: 13-experimental
 * Palette: Mineral Stone (#EAE8E3) / Charcoal (#141413) — pure monochromatic tonal system
 * Visual world: Swiss / Obys — Three.js orthographic displacement plane, GLSL
 * tonal depth, volumetric grain, monochromatic tonal grading.
 * Zero required props; mounts fully interactive at frame 0.
 */

import * as React from "react";
import { useRef, useEffect, useCallback } from "react";
import * as THREE from "three";

type COMP197Props = {
  className?: string;
  style?: React.CSSProperties;
};

const BG = "#eae8e3";

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
function COMP197_MonochromaticVisualSystems({ className = "", style }: COMP197Props = {}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);

  const reducedMotion = useCallback(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  useEffect(() => {
    const container = stageRef.current;
    if (!container) return;

    let disposed = false;
    const isReduced = reducedMotion();
    const width = container.clientWidth || 800;
    const height = container.clientHeight || 640;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(
      width / -2,
      width / 2,
      height / 2,
      height / -2,
      -1000,
      1000
    );

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(new THREE.Color(BG), 1);
    renderer.domElement.style.position = "absolute";
    renderer.domElement.style.inset = "0";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.zIndex = "0";
    renderer.domElement.style.pointerEvents = "none";
    container.appendChild(renderer.domElement);

    // Orthographic displacement plane — 64x64 grid, GLSL tonal depth
    const res = 64;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    let geometry = new THREE.PlaneGeometry(width * 0.94, height * 0.94, res - 1, res - 1);
    const zOffsets = new Float32Array(res * res);
    geometry.setAttribute("aZOffset", new THREE.BufferAttribute(zOffsets, 1));

    const vertexShader = `
      attribute float aZOffset;
      varying float vZ;
      uniform float uTime;
      uniform float uPointerX;
      uniform float uPointerY;
      void main() {
        vec3 pos = position;
        float dx = pos.x - uPointerX;
        float dy = pos.y - uPointerY;
        float dist = sqrt(dx * dx + dy * dy);
        float wave = sin(dist * 0.015 - uTime * 2.0) * 42.0;
        pos.z = aZOffset + wave * exp(-dist * 0.0018);
        vZ = pos.z;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `;

    const fragmentShader = `
      varying float vZ;
      void main() {
        float depth = clamp((vZ + 50.0) / 100.0, 0.0, 1.0);
        float grain = fract(sin(gl_FragCoord.x * 12.9898 + gl_FragCoord.y * 78.233) * 43758.5453);
        float tone = mix(0.26, 0.9176, depth); // charcoal slate to mineral stone
        vec3 color = vec3(tone, tone * 0.995, tone * 0.985);
        color += (grain - 0.5) * 0.035;
        gl_FragColor = vec4(color, 1.0);
      }
    `;

    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      wireframe: false,
      uniforms: {
        uTime: { value: 0 },
        uPointerX: { value: 0 },
        uPointerY: { value: 0 },
      },
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.rotation.x = -Math.PI / 2.6;
    scene.add(mesh);

    let time = 0;
    let pointerX = 0;
    let pointerY = 0;
    let currentWidth = width;
    let currentHeight = height;

    const onMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointerX = (e.clientX - rect.left - currentWidth / 2) * 0.8;
      pointerY = (-(e.clientY - rect.top - currentHeight / 2)) * 0.8;
      if (isReduced) {
        material.uniforms.uPointerX.value = pointerX;
        material.uniforms.uPointerY.value = pointerY;
        renderer.render(scene, camera);
      }
    };

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      time += 0.016;
      material.uniforms.uTime.value = time;
      material.uniforms.uPointerX.value = pointerX;
      material.uniforms.uPointerY.value = pointerY;
      renderer.render(scene, camera);
      rafRef.current = requestAnimationFrame(animate);
    };

    const onResize = () => {
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 640;
      currentWidth = w;
      currentHeight = h;
      camera.left = w / -2;
      camera.right = w / 2;
      camera.top = h / 2;
      camera.bottom = h / -2;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      geometry.dispose();
      // <----INSERT YOUR SHADER / VISUAL EFFECT----->
      geometry = new THREE.PlaneGeometry(w * 0.94, h * 0.94, res - 1, res - 1);
      geometry.setAttribute("aZOffset", new THREE.BufferAttribute(new Float32Array(res * res), 1));
      mesh.geometry = geometry;
      if (isReduced) renderer.render(scene, camera);
    };

    container.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("resize", onResize);

    if (isReduced) {
      renderer.render(scene, camera);
    } else {
      rafRef.current = requestAnimationFrame(animate);
    }

    return () => {
      disposed = true;
      container.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(rafRef.current);
      renderer.dispose();
      geometry.dispose();
      material.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [reducedMotion]);

  return (
    <section
      data-preview-ready="true"
      ref={stageRef}
      className={`relative w-full min-h-[640px] overflow-hidden bg-[#eae8e3] text-[#141413] flex items-center justify-center ${className}`}
      style={style}
      role="region"
      aria-label="Monochromatic visual systems showcase"
      aria-roledescription="experimental WebGL tonal component"
    >
      <div className="relative z-10 pointer-events-none flex flex-col items-center justify-center px-6 py-12 text-center">
        <span className="inline-block rounded-full bg-[#141413] text-[#eae8e3] px-4 py-1.5 text-[0.75rem] font-[ui-sans-serif,system-ui,sans-serif] font-bold uppercase tracking-widest mb-6">
          Monochromatic Displacement Plane
        </span>
        <h2
          className="text-[clamp(2.25rem,7vw,5rem)] font-[ui-serif,Georgia,serif] font-bold leading-[0.92] tracking-tighter text-[#141413] mb-6 italic drop-shadow-[0_1px_12px_rgba(234,232,227,0.75)]"
        >
          Tone in<br />
          <span className="text-[#c85a32]">single register</span>
        </h2>
        <p className="text-[clamp(0.9rem,1.5vw,1.08rem)] leading-relaxed text-[#141413] max-w-[38ch] text-center bg-[#eae8e3]/85 backdrop-blur-sm px-5 py-3.5 rounded-xl border border-[#141413]/10 shadow-sm">
          A pure monochromatic tonal system — charcoal to stone — rendered on a
          Three.js orthographic displacement plane with a custom GLSL shader.
          Volumetric grain and pointer-driven wave interference.
        </p>
      </div>
    </section>
  );
}

export { COMP197_MonochromaticVisualSystems };
export default COMP197_MonochromaticVisualSystems;
