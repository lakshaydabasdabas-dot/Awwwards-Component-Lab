import { useRef, useEffect, type RefObject } from 'react';
import * as THREE from 'three';

export interface COMP215Props {
  className?: string;
  ariaLabel?: string;
}

/**
 * COMP-215 — Generative Flux
 * Mineral Stone #EAE8E3 + Terracotta #C85A32 + Sage #4F7D5B
 * Earthy generative visuals: full-viewport raymarched metaballs via GLSL,
 * volumetric grain, procedural fluid motion, and magnetic pointer attraction.
 * Zero props required; mounts generative at frame 0.
 */
// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function COMP_215_GenerativeFlux({
  className = '',
  ariaLabel = 'Generative procedural spatial visuals',
}: COMP215Props): React.ReactElement {
  const canvasRef: RefObject<HTMLDivElement | null> = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const mouseRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });
  const timeRef = useRef(0);

  useEffect(() => {
    const container = canvasRef.current;
    if (!container) return undefined;

    let disposed = false;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const width = container.clientWidth || 800;
    const height = container.clientHeight || 700;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.inset = '0';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.zIndex = '0';
    renderer.domElement.style.pointerEvents = 'none';
    container.appendChild(renderer.domElement);

    // ---- Full-stage raymarched metaball GLSL shader ----
    const metaballVert = `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `;

    const metaballFrag = `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uAspect;
      uniform vec2 uMouse;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform vec3 uColorC;

      float sdSphere(vec3 p, float s) {
        return length(p) - s;
      }

      float smin(float a, float b, float k) {
        float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
        return mix(b, a, h) - k * h * (1.0 - h);
      }

      float map(vec3 p) {
        vec3 m1 = vec3(sin(uTime * 0.65) * 1.85, cos(uTime * 0.48) * 1.15, sin(uTime * 0.35) * 1.1);
        vec3 m2 = vec3(cos(uTime * 0.45) * 1.95, sin(uTime * 0.62) * 1.1, cos(uTime * 0.28) * 1.2);
        vec3 m3 = vec3(sin(uTime * 0.82) * 1.1, cos(uTime * 0.72) * 1.45, sin(uTime * 0.45) * 0.9);
        vec3 m4 = vec3(uMouse.x * uAspect * 2.1, uMouse.y * 1.75, 0.3);

        float a = sdSphere(p - m1, 1.15);
        float b = sdSphere(p - m2, 1.05);
        float c = sdSphere(p - m3, 0.95);
        float m = sdSphere(p - m4, 0.75);

        float d = smin(a, b, 0.75);
        d = smin(d, c, 0.75);
        d = smin(d, m, 0.85);
        d += 0.05 * sin(p.x * 2.4 + uTime) * cos(p.y * 2.2 - uTime * 0.8);
        return d;
      }

      void main() {
        vec2 uv = vUv * 2.0 - 1.0;
        uv.x *= uAspect;
        vec3 ro = vec3(0.0, 0.0, -5.8);
        vec3 rd = normalize(vec3(uv, 1.55));

        float t = 0.0;
        bool hit = false;
        for (int i = 0; i < 72; i++) {
          vec3 p = ro + rd * t;
          float d = map(p);
          if (d < 0.002) {
            hit = true;
            break;
          }
          t += d;
          if (t > 16.0) break;
        }

        if (!hit) {
          gl_FragColor = vec4(0.0, 0.0, 0.0, 0.0);
          return;
        }

        vec3 p = ro + rd * t;
        vec2 eps = vec2(0.002, 0.0);
        vec3 normal = normalize(vec3(
          map(p + eps.xyy) - map(p - eps.xyy),
          map(p + eps.yxy) - map(p - eps.yxy),
          map(p + eps.yyx) - map(p - eps.yyx)
        ));

        vec3 viewDir = normalize(ro - p);
        vec3 keyDir = normalize(vec3(0.65, 0.85, -0.9));
        vec3 rimDir = normalize(vec3(-0.7, -0.4, -0.5));

        float diff = max(dot(normal, keyDir), 0.0);
        float fill = max(dot(normal, rimDir), 0.0);
        vec3 halfDir = normalize(keyDir + viewDir);
        float spec = pow(max(dot(normal, halfDir), 0.0), 36.0);
        float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 2.4);

        vec3 col = mix(uColorB, uColorA, 0.35 + 0.45 * diff);
        col = mix(col, uColorC, 0.28 + 0.28 * sin(p.x * 0.9 + uTime * 0.45));
        col *= 0.48 + 0.72 * diff + 0.25 * fill;
        col += vec3(0.98, 0.92, 0.84) * spec * 0.55;
        col += uColorA * fresnel * 0.35;

        float grain = fract(sin(dot(vUv, vec2(12.9898, 78.233))) * 43758.5453);
        col += (grain - 0.5) * 0.03;

        gl_FragColor = vec4(col, 0.97);
      }
    `;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const metaballMat = new THREE.ShaderMaterial({
      vertexShader: metaballVert,
      fragmentShader: metaballFrag,
      uniforms: {
        uTime: { value: 0 },
        uAspect: { value: width / Math.max(height, 1) },
        uMouse: { value: new THREE.Vector2(0, 0) },
        uColorA: { value: new THREE.Color(0xe07a5f) },
        uColorB: { value: new THREE.Color(0xc85a32) },
        uColorC: { value: new THREE.Color(0x4f7d5b) },
      },
      transparent: true,
      depthWrite: false,
    });

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const planeGeo = new THREE.PlaneGeometry(2, 2);
    // <----3D-DESIGN OF YOUR CHOICE----->
    const plane = new THREE.Mesh(planeGeo, metaballMat);
    scene.add(plane);

    // ---- Interaction ----
    const onPointerMove = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      mouseRef.current.targetX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouseRef.current.targetY = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    };

    container.addEventListener('pointermove', onPointerMove);

    const onResize = () => {
      if (disposed || !container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 700;
      metaballMat.uniforms.uAspect.value = w / Math.max(h, 1);
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', onResize);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(container);

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      if (!reducedMotion) {
        rafRef.current = requestAnimationFrame(animate);
        timeRef.current += 0.015;
        mouseRef.current.x += (mouseRef.current.targetX - mouseRef.current.x) * 0.18;
        mouseRef.current.y += (mouseRef.current.targetY - mouseRef.current.y) * 0.18;
        metaballMat.uniforms.uTime.value = timeRef.current;
        metaballMat.uniforms.uMouse.value.set(mouseRef.current.x, mouseRef.current.y);
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      container.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
      planeGeo.dispose();
      metaballMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={canvasRef}
      className={[
        'relative w-full min-h-[700px] bg-[#eae8e3] overflow-hidden rounded-2xl border border-orange-900/20 shadow-2xl',
        className,
      ].filter(Boolean).join(' ')}
      aria-label={ariaLabel}
      role="region"
      tabIndex={0}
    >
      <div className="relative z-10 min-h-[700px] pointer-events-none flex flex-col justify-between p-6">
        <div className="flex items-center justify-between gap-4">
          <div className="text-[#141413]/85 font-mono text-sm tracking-[0.2em] uppercase">
            COMP-215 · Generative Flux
          </div>
          <div className="text-[#9e401e] font-mono text-xs tracking-[0.25em] uppercase">
            SDF Metaball Raymarcher
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <h1
            className="text-[#141413] font-serif text-[clamp(2.5rem,9vw,6rem)] tracking-tighter leading-none italic text-center"
            style={{ fontVariationSettings: `'wght' 300` }}
            aria-hidden="true"
          >
            FLUX
          </h1>
          <div className="text-[#141413]/75 text-xs font-mono tracking-widest">
            Mineral Stone / Terracotta · Earthy Generative
          </div>
        </div>
      </div>
    </div>
  );
}

export default COMP_215_GenerativeFlux;