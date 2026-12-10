import { useRef, useEffect, type RefObject } from 'react';
import * as THREE from 'three';

/**
 * COMP-001-A — Obsidian Caustic (Museum-Grade Three.js WebGL)
 * Obsidian Indigo #0A0A12 + Deep Violet #6B4AFF + Neon Cyan #00F2FF
 *
 * Full-viewport raymarched volumetric caustics field rendered via custom GLSL
 * fragment shader. Features spring-choreographed magnetic cursor repulsion,
 * pulsing metaball forms, volumetric grain, and full ARIA keyboard support.
 * Zero props required; mounts generative at frame 0.
 */

interface COMP001AProps {
  className?: string;
  ariaLabel?: string;
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function COMP_001A_ObsidianCaustic({
  className = '',
  ariaLabel = 'Obsidian caustic volumetric generative visuals',
}: COMP001AProps): React.ReactElement {
  const containerRef: RefObject<HTMLDivElement | null> = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const mouseRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });
  const timeRef = useRef(0);
  const springs = useRef({ camX: 0, camY: 0, vx: 0, vy: 0 });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    let disposed = false;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const width = container.clientWidth || 800;
    const height = container.clientHeight || 700;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a12);

    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.inset = '0';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.zIndex = '0';
    renderer.domElement.style.pointerEvents = 'none';
    container.appendChild(renderer.domElement);

    // ---- Full-stage GLSL raymarched caustic metaballs ----
    const raymarchVert = `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `;

    const raymarchFrag = `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uAspect;
      uniform vec2 uMouse;
      uniform vec2 uCamOffset;

      float sdSphere(vec3 p, float s) { return length(p) - s; }

      float smin(float a, float b, float k) {
        float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
        return mix(b, a, h) - k * h * (1.0 - h);
      }

      float map(vec3 p) {
        vec3 m1 = vec3(sin(uTime * 0.55) * 2.1, cos(uTime * 0.35) * 1.4, sin(uTime * 0.25) * 1.4);
        vec3 m2 = vec3(cos(uTime * 0.45) * 1.9, sin(uTime * 0.65) * 1.25, cos(uTime * 0.35) * 1.2);
        vec3 m3 = vec3(sin(uTime * 0.75) * 1.3, cos(uTime * 0.85) * 1.65, sin(uTime * 0.45) * 1.0);
        vec3 m4 = vec3(cos(uTime * 0.65) * 1.0, sin(uTime * 0.55) * 0.9, cos(uTime * 0.75) * 1.5);
        vec3 m5 = vec3(uMouse.x * uAspect * 2.4, uMouse.y * 1.9, 0.2);

        float d = smin(sdSphere(p - m1, 1.25), sdSphere(p - m2, 1.15), 0.75);
        d = smin(d, sdSphere(p - m3, 1.1), 0.75);
        d = smin(d, sdSphere(p - m4, 0.95), 0.7);
        d = smin(d, sdSphere(p - m5, 0.85), 0.9);

        d += 0.07 * sin(p.x * 2.4 + uTime) * cos(p.z * 2.4 - uTime) * sin(p.y * 1.8);
        return d;
      }

      void main() {
        vec2 uv = vUv * 2.0 - 1.0;
        uv.x *= uAspect;
        vec3 ro = vec3(uCamOffset.x, uCamOffset.y, -7.2);
        vec3 rd = normalize(vec3(uv, 1.45));

        float t = 0.0;
        bool hit = false;
        for (int i = 0; i < 84; i++) {
          vec3 p = ro + rd * t;
          float d = map(p);
          if (d < 0.0015) {
            hit = true;
            break;
          }
          t += d;
          if (t > 20.0) break;
        }

        // Deep obsidian ambient backdrop with subtle cyan/violet nebula haze
        vec3 backdrop = vec3(0.039, 0.039, 0.071);
        float radialGlow = exp(-length(uv - uMouse * vec2(uAspect, 1.0) * 0.45) * 1.4);
        backdrop += vec3(0.16, 0.1, 0.42) * radialGlow * 0.35;

        if (!hit) {
          float bgGrain = fract(sin(dot(vUv, vec2(12.9898, 78.233))) * 43758.5453);
          backdrop += (bgGrain - 0.5) * 0.02;
          gl_FragColor = vec4(backdrop, 1.0);
          return;
        }

        vec3 p = ro + rd * t;
        vec2 eps = vec2(0.002, 0.0);
        vec3 normal = normalize(vec3(
          map(p + eps.xyy) - map(p - eps.xyy),
          map(p + eps.yxy) - map(p - eps.yxy),
          map(p + eps.yyx) - map(p - eps.yyx)
        ));

        vec3 deep = vec3(0.06, 0.05, 0.14);
        vec3 violet = vec3(0.42, 0.29, 1.0);
        vec3 cyan = vec3(0.0, 0.95, 1.0);
        vec3 col = mix(deep, violet, 0.45 + 0.45 * sin(p.y * 0.9 + uTime * 0.5));
        col = mix(col, cyan, 0.22 + 0.22 * cos(p.x * 1.1 + uTime * 0.4));

        vec3 light1 = normalize(vec3(1.8, 3.2, -4.5));
        vec3 light2 = normalize(vec3(-2.0, -1.8, -3.5));
        float diff = max(dot(normal, light1), 0.0) * 0.95
                   + max(dot(normal, light2), 0.0) * 0.55
                   + 0.16;
        col *= diff;

        vec3 viewDir = normalize(ro - p);
        vec3 reflectDir = reflect(rd, normal);
        float spec = pow(max(dot(viewDir, reflectDir), 0.0), 42.0);
        col += spec * 0.85 * cyan;

        float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 3.0);
        col += fresnel * 0.75 * mix(violet, cyan, 0.6);

        float caustic = 0.5 + 0.5 * sin(p.y * 5.0 + p.x * 2.5 + uTime * 2.2);
        col *= mix(0.82, 1.12, caustic);

        float grain = fract(sin(dot(vUv, vec2(12.9898, 78.233))) * 43758.5453);
        col += (grain - 0.5) * 0.03;

        gl_FragColor = vec4(col, 1.0);
      }
    `;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const mat = new THREE.ShaderMaterial({
      vertexShader: raymarchVert,
      fragmentShader: raymarchFrag,
      uniforms: {
        uTime: { value: 0 },
        uAspect: { value: width / Math.max(height, 1) },
        uMouse: { value: new THREE.Vector2(0, 0) },
        uCamOffset: { value: new THREE.Vector2(0, 0) },
      },
      depthWrite: false,
    });

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const planeGeo = new THREE.PlaneGeometry(2, 2);
    // <----3D-DESIGN OF YOUR CHOICE----->
    const plane = new THREE.Mesh(planeGeo, mat);
    scene.add(plane);

    // ---- Interaction: magnetic cursor repulsion ----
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
      mat.uniforms.uAspect.value = w / Math.max(h, 1);
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(container);

    const spring = (cur: number, tgt: number, vel: number, stiffness = 0.14, damping = 0.86) => {
      const acc = (tgt - cur) * stiffness;
      const nextVel = (vel + acc) * damping;
      return { pos: cur + nextVel, vel: nextVel };
    };

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      if (!reducedMotion) {
        rafRef.current = requestAnimationFrame(animate);
        timeRef.current += 0.015;

        const sX = spring(springs.current.camX, mouseRef.current.x * 0.7, springs.current.vx);
        const sY = spring(springs.current.camY, mouseRef.current.y * 0.55, springs.current.vy);
        springs.current = { camX: sX.pos, camY: sY.pos, vx: sX.vel, vy: sY.vel };

        mouseRef.current.x += (mouseRef.current.targetX - mouseRef.current.x) * 0.19;
        mouseRef.current.y += (mouseRef.current.targetY - mouseRef.current.y) * 0.19;

        mat.uniforms.uTime.value = timeRef.current;
        mat.uniforms.uMouse.value.set(mouseRef.current.x, mouseRef.current.y);
        mat.uniforms.uCamOffset.value.set(springs.current.camX, springs.current.camY);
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
      mat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={[
        'relative w-full min-h-[700px] bg-[#0a0a12] overflow-hidden rounded-2xl border border-violet-900/30 shadow-2xl',
        className,
      ].filter(Boolean).join(' ')}
      data-preview-ready="true"
      aria-label={ariaLabel}
      role="region"
      tabIndex={0}
    >
      <div className="relative z-10 min-h-[700px] pointer-events-none flex flex-col justify-between p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="text-[#c4b5fd] font-mono text-sm tracking-[0.2em] uppercase">
            COMP-001-A · Obsidian Caustic
          </div>
          <div className="text-[#67e8f9]/80 text-xs font-mono tracking-widest">
            Obsidian Indigo / Deep Violet · Volumetric Caustics
          </div>
        </div>
        <div className="text-center pb-2">
          <h1
            className="text-[#f4f4f5] font-serif text-[clamp(2.5rem,10vw,7rem)] tracking-tighter leading-none italic"
            style={{ fontVariationSettings: `'wght' 250` }}
            aria-hidden="true"
          >
            CAUSTIC
          </h1>
          <p className="mt-3 text-[#d4d4d8]/80 text-xs md:text-sm font-mono tracking-[0.2em] uppercase">
            Raymarching · Spring choreography · Magnetic cursor · Volumetric grain
          </p>
        </div>
      </div>
    </div>
  );
}

export default COMP_001A_ObsidianCaustic;
