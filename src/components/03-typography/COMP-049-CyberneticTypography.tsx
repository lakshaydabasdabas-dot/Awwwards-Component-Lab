/**
 * COMP-049 — CyberneticTypography
 * Tier-2 Creative Technologist & Senior UI Engineer `sub_3_w3` (Expressive Type & Grid Architect)
 *
 * Cybernetic interfaces — Obsidian Indigo `#06070A` / Mercury `#6366F1`.
 * Three.js custom GLSL shader: vertex displacement + iridescent fresnel rim +
 * volumetric grain texture, reactive to pointer movement and mode switches.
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

type CyberMode = "fresnel" | "wireframe" | "pulse";

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP_049_CyberneticTypography({
  className = "",
  text = "CYBERNETIC",
}: Props): ReactElement {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<CyberMode>("fresnel");
  const modeRef = useRef<CyberMode>("fresnel");

  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mql.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  const vertexShader = /* glsl */ `
    uniform float uTime;
    uniform vec2 uMouse;
    uniform float uReducedMotion;
    uniform float uPulseAmp;
    varying vec2 vUv;
    varying vec3 vNormalView;
    varying vec3 vViewPos;
    varying float vDisplacement;

    float waveDisp(vec3 p, float time, vec2 mouse, float amp) {
      float waveA = sin(p.x * 3.4 + time) * cos(p.y * 3.1 - time * 0.8);
      float waveB = sin((p.y + p.z) * 4.2 + time * 1.25);
      float disp = (waveA * 0.11 + waveB * 0.065) * amp;

      vec2 screenPos = p.xy * 0.45 + 0.5;
      float dMouse = length(screenPos - mouse);
      float ripple = smoothstep(0.45, 0.0, dMouse) * 0.12;
      disp += ripple * cos(dMouse * 14.0 - time * 3.5);
      return disp;
    }

    void main() {
      vUv = uv;
      float time = uReducedMotion > 0.5 ? 0.0 : uTime * 0.85;
      float disp = waveDisp(position, time, uMouse, uPulseAmp);

      // Finite-difference normal perturbation so displaced ridges catch specular/fresnel light cleanly
      float eps = 0.02;
      float dx = waveDisp(position + vec3(eps, 0.0, 0.0), time, uMouse, uPulseAmp) - disp;
      float dy = waveDisp(position + vec3(0.0, eps, 0.0), time, uMouse, uPulseAmp) - disp;
      float dz = waveDisp(position + vec3(0.0, 0.0, eps), time, uMouse, uPulseAmp) - disp;
      vec3 perturbedNormal = normalize(normal - vec3(dx, dy, dz) / eps * 0.45);

      vec3 displaced = position + normal * disp;
      vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);

      vNormalView = normalize(normalMatrix * perturbedNormal);
      vViewPos = -mvPos.xyz;
      vDisplacement = disp;

      gl_Position = projectionMatrix * mvPos;
    }
  `;

  const fragmentShader = /* glsl */ `
    precision highp float;
    uniform float uTime;
    uniform float uReducedMotion;
    uniform vec3 uColorA;
    uniform vec3 uColorB;
    uniform vec3 uColorC;
    varying vec2 vUv;
    varying vec3 vNormalView;
    varying vec3 vViewPos;
    varying float vDisplacement;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
    }

    void main() {
      vec3 N = normalize(vNormalView);
      vec3 V = normalize(vViewPos);
      float ndotv = clamp(dot(N, V), 0.0, 1.0);
      float fresnel = pow(1.0 - ndotv, 2.2);

      float t = uReducedMotion > 0.5 ? 0.0 : uTime;
      float band = smoothstep(-0.12, 0.16, vDisplacement);

      // Cybernetic key light + mercury specular ridge highlights
      vec3 lightDir = normalize(vec3(0.45, 0.75, 0.85));
      float diff = clamp(dot(N, lightDir), 0.0, 1.0);
      float spec = pow(clamp(dot(reflect(-lightDir, N), V), 0.0, 1.0), 22.0);
      float contour = smoothstep(0.02, 0.0, abs(fract(vDisplacement * 14.0) - 0.5)) * 0.22;

      vec3 core = mix(uColorA, uColorB * 0.65, band * 0.55 + diff * 0.45);
      vec3 rimCol = mix(uColorB, uColorC, 0.5 + 0.5 * sin(t + vUv.x * 6.28));
      vec3 color = core + rimCol * fresnel * 1.35 + uColorC * spec * 0.55 + uColorC * contour;

      float grain = (hash(vUv * 400.0 + fract(t) * 50.0) - 0.5) * 0.035;
      color += grain;

      gl_FragColor = vec4(max(color, 0.0), 1.0);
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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x06070a, 1);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 100);
    camera.position.set(0, 0, 3.65);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.IcosahedronGeometry(0.95, 24);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uColorA: { value: new THREE.Color(0x090b16) },
        uColorB: { value: new THREE.Color(0x6366f1) },
        uColorC: { value: new THREE.Color(0x0ea5e9) },
        uReducedMotion: { value: reducedMotion ? 1 : 0 },
        uPulseAmp: { value: 1.0 },
      },
      vertexShader,
      fragmentShader,
      wireframe: false,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const resize = () => {
      if (disposed) return;
      const w = canvas.clientWidth || 1;
      const h = canvas.clientHeight || 1;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };

    resize();
    window.addEventListener("resize", resize);

    const mouse = new THREE.Vector2(0.5, 0.5);
    const targetMouse = new THREE.Vector2(0.5, 0.5);

    const onPointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      targetMouse.set(
        (event.clientX - rect.left) / (rect.width || 1),
        1.0 - (event.clientY - rect.top) / (rect.height || 1)
      );
    };

    const section = sectionRef.current;
    section?.addEventListener("pointermove", onPointerMove, { passive: true });

    const startTime = performance.now();

    const animate = (time: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;

      const elapsed = (time - startTime) / 1000;
      if (!reducedMotion) {
        mouse.lerp(targetMouse, 0.08);
        mesh.rotation.y = elapsed * 0.22 + (mouse.x - 0.5) * 0.6;
        mesh.rotation.x = (mouse.y - 0.5) * 0.45;
      }

      material.wireframe = modeRef.current === "wireframe";
      material.uniforms.uPulseAmp.value = modeRef.current === "pulse" ? 1.65 : 1.0;
      material.uniforms.uTime.value = elapsed;
      material.uniforms.uMouse.value.copy(mouse);
      material.uniforms.uReducedMotion.value = reducedMotion ? 1 : 0;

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
        "relative w-full min-h-[680px] flex flex-col justify-between overflow-hidden bg-[#06070a] text-white",
        className,
      ]
        .join(" ")
        .trim()}
      role="region"
      aria-label="Cybernetic typographic interface — animated GLSL displacement text"
      tabIndex={0}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full z-0 block"
        aria-hidden="true"
      />

      {/* Top HUD */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 px-6 sm:px-10 pt-8 pointer-events-none">
        <span className="px-4 py-1.5 rounded-full border border-[#6366f1]/40 bg-[#06070a]/75 backdrop-blur-sm text-xs font-mono tracking-widest uppercase text-[#a5b4fc]">
          SYS.049 // CYBERNETIC CORE
        </span>

        <div className="flex items-center gap-2 pointer-events-auto">
          {(["fresnel", "wireframe", "pulse"] as CyberMode[]).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setMode(item)}
              aria-pressed={mode === item}
              className={`px-3.5 py-1.5 rounded-full text-xs font-mono uppercase tracking-wider border transition-colors cursor-pointer ${
                mode === item
                  ? "bg-[#6366f1] text-white border-[#6366f1]"
                  : "bg-[#06070a]/80 text-[#a5b4fc] border-[#6366f1]/35 hover:border-[#6366f1]"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {/* Center hero typography */}
      <div className="relative z-10 flex flex-col items-center justify-center px-6 text-center pointer-events-none">
        <h1
          className="text-transparent bg-clip-text text-[clamp(3rem,10vw,7rem)] font-black tracking-tighter leading-none bg-gradient-to-r from-[#c7d2fe] via-[#818cf8] to-[#38bdf8] drop-shadow-[0_4px_24px_rgba(6,7,10,0.9)]"
          aria-live="polite"
        >
          {text}
        </h1>
        <p className="mt-4 max-w-lg text-xs sm:text-sm font-mono uppercase tracking-[0.26em] text-[#e0e7ff]/90 drop-shadow-[0_2px_10px_rgba(6,7,10,0.95)]">
          Interactive Fresnel Displacement · Pointer Ripple Field
        </p>
      </div>

      {/* Bottom telemetry bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 px-6 sm:px-10 pb-8 border-t border-white/10 pt-4 text-xs font-mono text-[#a5b4fc]/80 uppercase tracking-widest pointer-events-none">
        <span>WebGL · GLSL Displacement · Fresnel Rim · Volumetric Grain</span>
        <span>Shader: {mode.toUpperCase()}</span>
      </div>
    </section>
  );
}

export default COMP_049_CyberneticTypography;
