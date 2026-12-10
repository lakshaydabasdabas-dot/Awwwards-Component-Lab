/**
 * COMP-050 — SpatialTypography
 * Tier-2 Creative Technologist & Senior UI Engineer `sub_3_w3` (Expressive Type & Grid Architect)
 *
 * Spatial and 3D interfaces — Botanical Deep Green `#0B1712` / `#8FD694`.
 * Three.js optimized analytical raymarched metaballs floating in volumetric
 * space with pointer-reactive camera orbit and typography depth layering.
 * Zero-prop standalone mount. Full ARIA. prefers-reduced-motion aware.
 */
import {
  useRef,
  useEffect,
  useState,
  type ReactElement,
} from "react";
import * as THREE from "three";

type Props = {
  className?: string;
  text?: string;
};

type SpatialPreset = "orbit" | "cluster" | "sculpt";

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP_050_SpatialTypography({
  className = "",
  text = "SPATIAL",
}: Props): ReactElement {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [preset, setPreset] = useState<SpatialPreset>("orbit");
  const presetRef = useRef<SpatialPreset>("orbit");
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    presetRef.current = preset;
  }, [preset]);

  useEffect(() => {
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mql.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  // --- Optimized smooth SDF metaball raymarcher (fast 36-step bounded march) ---
  const metaballFragment = /* glsl */ `
    precision highp float;
    uniform float uTime;
    uniform vec2 uMouse;
    uniform vec2 uResolution;
    uniform float uReducedMotion;
    uniform float uPreset;

    float sdSphere(vec3 p, float s) {
      return length(p) - s;
    }

    float smin(float a, float b, float k) {
      float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
      return mix(b, a, h) - k * h * (1.0 - h);
    }

    mat2 rot(float a) {
      float c = cos(a), s = sin(a);
      return mat2(c, -s, s, c);
    }

    float mapWorld(vec3 p) {
      float t = uReducedMotion > 0.5 ? 0.0 : uTime * 0.55;
      float spread = uPreset < 0.5 ? 1.15 : (uPreset < 1.5 ? 0.72 : 1.45);

      vec3 c1 = vec3(sin(t * 0.8) * spread, cos(t * 0.6) * 0.7, sin(t * 0.4) * 0.5);
      vec3 c2 = vec3(-cos(t * 0.55) * spread, sin(t * 0.75) * 0.75, cos(t * 0.35) * 0.45);
      vec3 c3 = vec3(sin(t * 0.45) * 0.55, -cos(t * 0.85) * 0.65, sin(t * 0.5) * 0.6);

      float d = smin(sdSphere(p - c1, 0.74), sdSphere(p - c2, 0.68), 0.58);
      d = smin(d, sdSphere(p - c3, 0.64), 0.58);

      // Smooth continuous surface undulation (zero discontinuous noise)
      d += sin(p.x * 2.6 + t) * cos(p.y * 2.4 - t * 0.7) * 0.045;
      return d;
    }

    vec3 calcNormal(vec3 p) {
      vec2 e = vec2(0.004, 0.0);
      return normalize(vec3(
        mapWorld(p + e.xyy) - mapWorld(p - e.xyy),
        mapWorld(p + e.yxy) - mapWorld(p - e.yxy),
        mapWorld(p + e.yyx) - mapWorld(p - e.yyx)
      ));
    }

    void main() {
      vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution) / max(uResolution.y, 1.0);
      vec3 bg = vec3(0.043, 0.090, 0.071); // #0B1712

      // Fast bounding check avoids marching empty outer rays without visible halo cutoff
      if (length(uv) > 1.2) {
        float cornerGlow = exp(-length(uv - uMouse * 0.4) * 3.5) * 0.1;
        gl_FragColor = vec4(bg + vec3(0.25, 0.65, 0.42) * cornerGlow, 1.0);
        return;
      }

      vec3 ro = vec3(0.0, 0.0, 4.2);
      vec3 rd = normalize(vec3(uv * 1.35, -1.0));
      ro.xz *= rot(uMouse.x * 0.55);
      rd.xz *= rot(uMouse.x * 0.55);
      ro.yz *= rot(-uMouse.y * 0.35);
      rd.yz *= rot(-uMouse.y * 0.35);

      float tDist = 0.0;
      bool hit = false;
      for (int i = 0; i < 36; i++) {
        vec3 p = ro + rd * tDist;
        float d = mapWorld(p);
        if (d < 0.004) {
          hit = true;
          break;
        }
        tDist += d;
        if (tDist > 8.5) break;
      }

      vec3 color = bg;
      if (hit) {
        vec3 p = ro + rd * tDist;
        vec3 n = calcNormal(p);
        vec3 lightDir = normalize(vec3(0.6, 0.85, 0.75));
        float diff = clamp(dot(n, lightDir), 0.0, 1.0);
        float fresnel = pow(1.0 - clamp(dot(n, -rd), 0.0, 1.0), 2.5);
        float spec = pow(clamp(dot(reflect(-lightDir, n), -rd), 0.0, 1.0), 28.0);

        vec3 botanicalDark = vec3(0.06, 0.24, 0.16);
        vec3 botanicalMint = vec3(0.561, 0.839, 0.580); // #8FD694
        color = mix(botanicalDark, botanicalMint * 0.85, diff * 0.75);
        color += botanicalMint * fresnel * 0.85;
        color += vec3(0.85, 1.0, 0.9) * spec * 0.45;
      } else {
        float halo = exp(-length(uv) * 2.4) * 0.16;
        color += vec3(0.28, 0.65, 0.44) * halo;
      }

      gl_FragColor = vec4(color, 1.0);
    }
  `;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let disposed = false;
    let rafId = 0;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x0b1712, 1);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const geometry = new THREE.PlaneGeometry(2, 2);
    // <----3D-DESIGN OF YOUR CHOICE----->
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(0, 0) },
        uResolution: { value: new THREE.Vector2(1, 1) },
        uReducedMotion: { value: reducedMotion ? 1 : 0 },
        uPreset: { value: 0 },
      },
      vertexShader: /* glsl */ `
        void main() {
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: metaballFragment,
      depthWrite: false,
      depthTest: false,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const sizeVec = new THREE.Vector2();
    const resize = () => {
      if (disposed) return;
      const w = canvas.clientWidth || 1;
      const h = canvas.clientHeight || 1;
      renderer.setSize(w, h, false);
      renderer.getDrawingBufferSize(sizeVec);
      material.uniforms.uResolution.value.copy(sizeVec);
    };

    resize();
    window.addEventListener("resize", resize);

    const mouse = new THREE.Vector2(0, 0);
    const targetMouse = new THREE.Vector2(0, 0);

    const onPointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      targetMouse.set(
        (event.clientX - rect.left) / (rect.width || 1) - 0.5,
        0.5 - (event.clientY - rect.top) / (rect.height || 1)
      );
    };

    const section = sectionRef.current;
    section?.addEventListener("pointermove", onPointerMove, { passive: true });

    const start = performance.now();
    const animate = (time: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;

      const elapsed = (time - start) / 1000;
      if (!reducedMotion) {
        mouse.lerp(targetMouse, 0.08);
      }

      material.uniforms.uTime.value = elapsed;
      material.uniforms.uMouse.value.copy(mouse);
      material.uniforms.uReducedMotion.value = reducedMotion ? 1 : 0;
      material.uniforms.uPreset.value =
        presetRef.current === "orbit" ? 0 : presetRef.current === "cluster" ? 1 : 2;

      renderer.render(scene, camera);

      if (!reducedMotion) {
        rafId = requestAnimationFrame(animate);
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      section?.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", resize);
      scene.remove(mesh);
      material.dispose();
      geometry.dispose();
      renderer.dispose();
    };
  }, [reducedMotion]);

  return (
    <section
      ref={sectionRef}
      className={[
        "relative w-full min-h-[680px] flex flex-col justify-between overflow-hidden bg-[#0b1712] text-white",
        className,
      ]
        .join(" ")
        .trim()}
      role="region"
      aria-label="Spatial 3D typography — raymarched metaballs floating in volumetric green space"
      tabIndex={0}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full z-0 block"
        aria-hidden="true"
      />

      {/* Top HUD */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 px-6 sm:px-10 pt-8 pointer-events-none">
        <span className="px-4 py-1.5 rounded-full border border-[#8fd694]/35 bg-[#0b1712]/75 backdrop-blur-sm text-xs font-mono uppercase tracking-widest text-[#8fd694]">
          SPATIAL // SDF RAYMARCHER 050
        </span>

        <div className="flex items-center gap-2 pointer-events-auto">
          {(["orbit", "cluster", "sculpt"] as SpatialPreset[]).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setPreset(item)}
              aria-pressed={preset === item}
              className={`px-3.5 py-1.5 rounded-full text-xs font-mono uppercase tracking-wider border transition-colors cursor-pointer ${
                preset === item
                  ? "bg-[#8fd694] text-[#0b1712] border-[#8fd694] font-bold"
                  : "bg-[#0b1712]/80 text-[#cdeacf] border-[#8fd694]/30 hover:border-[#8fd694]"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {/* Center floating 3D-framed headline */}
      <div className="relative z-10 flex flex-col items-center justify-center px-6 text-center pointer-events-none">
        <h1
          className="text-transparent bg-clip-text text-[clamp(3.25rem,12vw,7.5rem)] font-black tracking-[-0.04em] leading-none bg-gradient-to-b from-[#f0fdf4] via-[#9ce4a1] to-[#4ade80] drop-shadow-[0_10px_28px_rgba(7,16,12,0.95)] italic"
          aria-live="polite"
        >
          {text}
        </h1>
        <p className="mt-4 max-w-md text-xs sm:text-sm font-mono uppercase tracking-[0.24em] text-[#e8fbeb] drop-shadow-[0_2px_10px_rgba(7,16,12,0.95)]">
          36-Step Smooth-Min Metaballs · Pointer Camera Orbit
        </p>
      </div>

      {/* Bottom telemetry */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 px-6 sm:px-10 pb-8 border-t border-[#8fd694]/15 pt-4 text-xs font-mono text-[#8fd694]/80 uppercase tracking-widest pointer-events-none">
        <span>GLSL Raymarch · Smooth-Min Blend · Volumetric Space</span>
        <span>Field: {preset.toUpperCase()}</span>
      </div>
    </section>
  );
}

export default COMP_050_SpatialTypography;
