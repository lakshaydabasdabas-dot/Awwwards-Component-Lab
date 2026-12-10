import React, { useRef, useEffect, useCallback } from 'react';
import * as THREE from 'three';

interface COMP135Props {
  className?: string;
  height?: string;
}

/**
 * COMP-135 — Generative & Procedural Visuals
 * World: Botanical Deep Green (#0B1712 / #8FD694)
 * Technique: Three.js raymarched metaballs GLSL fragment shader + volumetric grain,
 * kinetic 3D forms, magnetic pointer tracking.
 * Mounts at frame 0. Zero required props. Mobile 390px safe.
 */
// <----INSERT YOUR FORM INPUTS----->
export function COMP_135_GenerativeProceduralVisuals({
  className = '',
  height = '90vh',
}: COMP135Props = {}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const pointer = useRef({ x: 0, y: 0 });
  const targetPointer = useRef({ x: 0, y: 0 });

  const handleMove = useCallback((e: MouseEvent) => {
    const rect = containerRef.current!.getBoundingClientRect();
    targetPointer.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    targetPointer.current.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return undefined;

    container.addEventListener('mousemove', handleMove);
    container.addEventListener('pointermove', handleMove);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();

    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.z = 1;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x0b1712, 1);

    // ---- Raymarched metaballs fragment shader ----
    const raymarchVert = `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `;

    const raymarchFrag = `
      varying vec2 vUv;
      uniform vec2 uResolution;
      uniform float uTime;
      uniform vec2 uPointer;

      // signed distance: sphere
      float sdSphere(vec3 p, float s) {
        return length(p) - s;
      }

      // soft-min for metaball blending
      float smin(float a, float b, float k) {
        float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
        return mix(b, a, h) - k * h * (1.0 - h);
      }

      // metaball field: moving organic blobs
      float metaballs(vec3 p) {
        float d = 1e9;
        // three primary metaballs with orbital motion
        d = smin(d, sdSphere(p - vec3(sin(uTime * 0.5) * 1.4, cos(uTime * 0.4) * 1.0, 0.0), 0.95), 0.55);
        d = smin(d, sdSphere(p - vec3(cos(uTime * 0.3 + 2.0) * 1.2, sin(uTime * 0.6 + 1.0) * 0.9, 0.0), 1.1), 0.6);
        d = smin(d, sdSphere(p - vec3(sin(uTime * 0.2 + 4.0) * 1.0, cos(uTime * 0.3 - 2.0) * 1.1, 0.0), 0.85), 0.5);
        // pointer-activated blob
        vec3 ptr = vec3(uPointer.x * 1.6, uPointer.y * 1.2, 0.0);
        d = smin(d, sdSphere(p - ptr, 1.0), 0.7);
        return d;
      }

      float map(vec3 p) {
        return metaballs(p);
      }

      vec3 getNormal(vec3 p) {
        vec2 e = vec2(0.01, 0.0);
        vec3 n = vec3(
          map(p + e.xyy) - map(p - e.xyy),
          map(p + e.yxy) - map(p - e.yxy),
          map(p + e.yyx) - map(p - e.yyx)
        );
        return normalize(n);
      }

      float raymarch(vec3 ro, vec3 rd, out float d) {
        float t = 0.0;
        for (int i = 0; i < 96; i++) {
          vec3 p = ro + rd * t;
          float h = map(p);
          if (h < 0.001) { d = t; return 1.0; }
          t += h;
          if (t > 20.0) break;
        }
        d = t;
        return 0.0;
      }

      void main() {
        vec2 uv = (vUv * 2.0 - 1.0) * vec2(uResolution.x / uResolution.y, 1.0);
        vec3 ro = vec3(0.0, 0.0, 4.0);
        vec3 rd = normalize(vec3(uv, -1.0));

        // camera drift
        ro.xz *= mat2(cos(uTime * 0.15), -sin(uTime * 0.15), sin(uTime * 0.15), cos(uTime * 0.15));
        rd.xy *= mat2(sin(uTime * 0.08), -cos(uTime * 0.08), cos(uTime * 0.08), sin(uTime * 0.08));

        float d;
        float hit = raymarch(ro, rd, d);
        vec3 col = vec3(0.0);

        if (hit > 0.5) {
          vec3 p = ro + rd * d;
          vec3 n = getNormal(p);
          // botanical lighting: deep green base + mint specular
          vec3 lightPos = vec3(sin(uTime * 0.3) * 2.0, 2.0, 4.0);
          vec3 l = normalize(lightPos - p);
          float diff = max(dot(n, l), 0.0);
          float spec = pow(max(dot(reflect(-l, n), vec3(0,0,1)), 0.0), 32.0);
          vec3 deepGreen = vec3(0.043, 0.09, 0.071);   // #0b1712
          vec3 mint = vec3(0.559, 0.839, 0.580);        // #8fd694
          col = deepGreen * 0.35 + mint * diff * 0.9 + mint * spec * 0.6;
          // fresnel rim
          float rim = pow(1.0 - max(dot(n, -rd), 0.0), 4.0);
          col += vec3(0.2, 0.9, 0.6) * rim * 0.5;
        } else {
          // fog gradient background
          col = mix(vec3(0.043, 0.09, 0.071), vec3(0.02, 0.05, 0.035), d * 0.08);
        }

        // volumetric grain
        float grain = fract(sin(dot(vUv, vec2(12.9898, 78.233))) * 43758.5453);
        col += grain * 0.02;

        // subtle vignette
        float vig = 1.0 - length(vUv * 2.0 - 1.0) * 0.35;
        col *= vig;

        gl_FragColor = vec4(col, 1.0);
      }
    `;

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const quadGeo = new THREE.PlaneGeometry(2, 2);
    // <----3D-DESIGN OF YOUR CHOICE----->
    const mat = new THREE.ShaderMaterial({
      vertexShader: raymarchVert,
      fragmentShader: raymarchFrag,
      uniforms: {
        uResolution: { value: new THREE.Vector2(container.clientWidth, container.clientHeight) },
        uTime: { value: 0 },
        uPointer: { value: new THREE.Vector2(0, 0) },
      },
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const mesh = new THREE.Mesh(quadGeo, mat);
    scene.add(mesh);

    const start = performance.now();
    const tick = () => {
      const t = (performance.now() - start) * 0.001;
      mat.uniforms.uTime.value = t;
      // magnetic spring chase
      pointer.current.x += (targetPointer.current.x - pointer.current.x) * 0.1;
      pointer.current.y += (targetPointer.current.y - pointer.current.y) * 0.1;
      mat.uniforms.uPointer.value.set(pointer.current.x, pointer.current.y);
      renderer.render(scene, camera);
      rafRef.current = requestAnimationFrame(tick);
    };
    tick();

    const onResize = () => {
      if (!container) return;
      mat.uniforms.uResolution.value.set(container.clientWidth, container.clientHeight);
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    return () => {
      container.removeEventListener('mousemove', handleMove);
      container.removeEventListener('pointermove', handleMove);
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(rafRef.current);
      renderer.dispose();
      mat.dispose();
      quadGeo.dispose();
    };
  }, [handleMove]);

  return (
    <section
      ref={containerRef}
      data-preview-ready="true"
      className={`relative w-full h-full overflow-hidden bg-[#0b1712] text-[#e8efea] ${className}`}
      style={{ height }}
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />
      {/* Editorial overlay */}
      <div className="absolute inset-0 z-10 flex flex-col items-start justify-start p-8 pointer-events-none">
        <span className="text-[clamp(0.8rem,0.7rem+0.3vw,1rem)] tracking-[0.18em] uppercase text-[#8fd694]/80 font-bold mb-2">
          Generative raymarch · metaballs
        </span>
        <h1
          className="text-[clamp(2.5rem,2rem+2.5vw,5rem)] leading-tight font-serif font-bold tracking-tight text-[#e8efea] mb-4"
        >
          Flora<span style={{ color: '#8fd694' }}>.</span>Form
        </h1>
        <p className="text-[clamp(0.95rem,0.85rem+0.3vw,1.25rem)] leading-relaxed max-w-[45ch] text-[#e8efea]/60 font-light">
          A generative procedural visual built entirely in GLSL: raymarched metaballs
          with volumetric grain, soft-min blending, and a pointer-attracted organic blob.
          No textures, no external assets — pure math.
        </p>
      </div>
      {/* Bottom-left value chip */}
      <div className="absolute inset-0 z-10 flex items-end justify-start p-8 pointer-events-none">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#8fd694]/10 px-3 py-1 border border-[#8fd694]/30 text-[clamp(0.75rem,0.65rem+0.2vw,0.9rem)] text-[#8fd694] font-bold tracking-wide">
          Zero textures
        </div>
      </div>
    </section>
  );
}

export default COMP_135_GenerativeProceduralVisuals;
