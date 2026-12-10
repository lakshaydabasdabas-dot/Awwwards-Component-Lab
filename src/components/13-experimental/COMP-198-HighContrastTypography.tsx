/**
 * COMP-198 — High-Contrast Typography
 * Category: 13-experimental
 * Palette: Bauhaus Cream (#FFFDF7) / Cobalt (#2563EB) / Onyx (#141414)
 * Visual world: Active Theory / Lusion — Three.js GLSL box displacement,
 * high-contrast variable typography, optical sizing via clamp, kinetic 3D cards.
 * Zero required props; mounts fully interactive at frame 0.
 */

import * as React from "react";
import { useRef, useEffect, useCallback } from "react";
import * as THREE from "three";

type COMP198Props = {
  className?: string;
  style?: React.CSSProperties;
};

const BG = "#fffdf7";

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
function COMP198_HighContrastTypography({ className = "", style }: COMP198Props = {}) {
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
    let width = container.clientWidth || 800;
    let height = container.clientHeight || 640;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(0, 0, 5);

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

    // High-contrast box displacement — 12x12 grid of boxes, GLSL displacement
    const res = 12;
    const spacing = 0.42;
    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.BoxGeometry(0.35, 0.35, 0.35, 4, 4, 4);
    const instancedCount = res * res;
    const dummy = new THREE.Object3D();
    const matrices = new Float32Array(instancedCount * 16);
    const displacements = new Float32Array(instancedCount);

    for (let i = 0; i < instancedCount; i++) {
      const cx = (i % res) - (res - 1) / 2;
      const cy = Math.floor(i / res) - (res - 1) / 2;
      dummy.position.set(cx * spacing, cy * spacing, 0);
      dummy.updateMatrix();
      matrices.set(dummy.matrix.elements, i * 16);
      displacements[i] = 0;
    }

    const instancedGeometry = new THREE.InstancedBufferGeometry();
    instancedGeometry.setAttribute("position", geometry.attributes.position);
    instancedGeometry.setAttribute("normal", geometry.attributes.normal);
    instancedGeometry.setAttribute("uv", geometry.attributes.uv);
    if (geometry.index) instancedGeometry.setIndex(geometry.index);
    instancedGeometry.setAttribute("matrix", new THREE.InstancedBufferAttribute(matrices, 16));
    instancedGeometry.setAttribute("aDisp", new THREE.InstancedBufferAttribute(displacements, 1));

    const vertexShader = `
      attribute mat4 matrix;
      attribute float aDisp;
      uniform float uTime;
      varying float vDisp;
      void main() {
        vec4 pos = matrix * vec4(position, 1.0);
        float wave = sin(pos.x * 3.0 + uTime) * cos(pos.y * 3.0 + uTime * 0.7) * 0.6;
        pos.z += (wave + aDisp) * 0.5;
        vDisp = wave + aDisp;
        gl_Position = projectionMatrix * modelViewMatrix * pos;
      }
    `;

    const fragmentShader = `
      varying float vDisp;
      void main() {
        float t = clamp((vDisp + 1.2) / 2.4, 0.0, 1.0);
        vec3 color = mix(vec3(0.0784, 0.0784, 0.0784), vec3(0.1451, 0.3882, 0.9176), t);
        gl_FragColor = vec4(color, 1.0);
      }
    `;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uTime: { value: 0 },
      },
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const mesh = new THREE.InstancedMesh(instancedGeometry, material, instancedCount);
    scene.add(mesh);

    let time = 0;
    let pointerX = 0;
    let pointerY = 0;

    const updateDisplacement = () => {
      const dispAttr = instancedGeometry.getAttribute("aDisp") as THREE.InstancedBufferAttribute;
      for (let i = 0; i < instancedCount; i++) {
        const cx = (i % res) - (res - 1) / 2;
        const cy = Math.floor(i / res) - (res - 1) / 2;
        const dx = pointerX - cx / (res / 2);
        const dy = pointerY - cy / (res / 2);
        const dist = Math.hypot(dx, dy);
        const force = Math.max(0, 1 - dist / 1.5);
        dispAttr.setX(i, force * 1.4);
      }
      dispAttr.needsUpdate = true;
    };

    const onMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointerX = (e.clientX - rect.left - width / 2) / (width / 2);
      pointerY = (-(e.clientY - rect.top - height / 2)) / (height / 2);
      if (isReduced) {
        updateDisplacement();
        renderer.render(scene, camera);
      }
    };

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      time += 0.02;
      material.uniforms.uTime.value = time;
      updateDisplacement();
      mesh.rotation.y = Math.sin(time * 0.5) * 0.12;
      mesh.rotation.x = Math.cos(time * 0.3) * 0.08;
      renderer.render(scene, camera);
      rafRef.current = requestAnimationFrame(animate);
    };

    const onResize = () => {
      width = container.clientWidth || 800;
      height = container.clientHeight || 640;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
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
      instancedGeometry.dispose();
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
      className={`relative w-full min-h-[640px] overflow-hidden bg-[#fffdf7] text-[#141414] flex items-center justify-center ${className}`}
      style={style}
      role="region"
      aria-label="High-contrast typography showcase"
      aria-roledescription="experimental WebGL typography component"
    >
      <div className="relative z-10 pointer-events-none flex flex-col items-center justify-center px-6 py-12">
        <div className="bg-[#fffdf7]/92 backdrop-blur-md border-2 border-[#141414] px-7 py-7 md:px-12 md:py-9 shadow-[10px_10px_0px_#2563eb] text-center max-w-[42rem]">
          <span className="inline-block rounded-full bg-[#2563eb] text-[#fffdf7] px-4 py-1.5 text-[0.72rem] font-[ui-sans-serif,system-ui,sans-serif] font-bold uppercase tracking-widest mb-5">
            High-Contrast Box Displacement
          </span>
          <h2
            className="text-[clamp(2.5rem,7.5vw,5.5rem)] font-[ui-serif,Georgia,serif] font-black leading-[0.88] tracking-tighter text-[#141414] mb-5 italic uppercase"
          >
            CONTRAST
          </h2>
          <p className="text-[clamp(0.82rem,1.4vw,1.02rem)] leading-relaxed text-[#141414]/90 max-w-[40ch] mx-auto uppercase tracking-widest font-[ui-sans-serif,system-ui,sans-serif] font-semibold">
            High-contrast variable typography meets Three.js GLSL box displacement.
            Optical sizing via clamp, kinetic 3D blocks, zero assets.
          </p>
        </div>
      </div>
    </section>
  );
}

export { COMP198_HighContrastTypography };
export default COMP198_HighContrastTypography;
