import React, { useRef, useEffect, useCallback, useState } from 'react';
import * as THREE from 'three';

/**
 * COMP-170 — Spatial 3D Form Interface
 * World: Obsidian Indigo — bg #06070a, ink #f4f4f0, accent #6366f1
 *
 * A spatial form where input fields float inside a custom Three.js GLSL ES 3.0
 * orbital field: iridescent Fresnel icosahedral core, orbiting wireframe
 * octahedrons, and soft radial particle motes driven by pointer parallax.
 * Mounts at frame 0 with no loading wrapper.
 */

interface COMP170Props {
  className?: string;
  onSubmit?: (data: Record<string, string>) => void;
}

const OBS_DIM = '#11142a';

// Iridescent Fresnel solid shader (GLSL ES 3.0) for 3D spatial core
// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const SPATIAL_VERTEX = `
  precision highp float;
  out vec3 vNormal;
  out vec3 vViewPos;
  out vec2 vUv;
  uniform float uTime;
  void main() {
    vUv = uv;
    vec3 pos = position;
    float pulse = sin(pos.x * 1.8 + uTime * 1.1) * cos(pos.y * 1.8 + uTime * 0.9) * 0.22;
    pos += normal * pulse;
    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vViewPos = -mvPos.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const SPATIAL_FRAGMENT = `
  precision highp float;
  in vec3 vNormal;
  in vec3 vViewPos;
  in vec2 vUv;
  uniform float uTime;
  uniform vec3 uColor;
  uniform vec3 uGlow;
  out vec4 fragColor;
  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewPos);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.5);
    vec3 iridescent = mix(uColor, uGlow, fresnel * 0.9);
    float contour = smoothstep(0.92, 0.99, abs(sin(vUv.y * 28.0 + uTime * 1.5)));
    iridescent += contour * 0.28 * uGlow;
    fragColor = vec4(iridescent, 0.35 + fresnel * 0.55);
  }
`;

// Soft radial-glow starfield particle shader (GLSL ES 3.0)
// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const POINTS_VERTEX = `
  precision highp float;
  uniform float uTime;
  out float vAlpha;
  void main() {
    vec3 pos = position;
    pos.y += sin(uTime + pos.x * 0.6) * 0.35;
    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = clamp(155.0 / max(1.0, -mvPos.z), 3.5, 16.0);
    vAlpha = 0.45 + 0.35 * sin(uTime * 1.5 + pos.z);
    gl_Position = projectionMatrix * mvPos;
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const POINTS_FRAGMENT = `
  precision highp float;
  in float vAlpha;
  uniform vec3 uGlow;
  out vec4 fragColor;
  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float soft = pow(1.0 - d * 2.0, 1.8);
    fragColor = vec4(uGlow, soft * vAlpha);
  }
`;

// <----INSERT YOUR FORM INPUTS----->
export function COMP_170_Spatial3DFormInterface({ className, onSubmit }: COMP170Props = {}) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);

  const [values, setValues] = useState<Record<string, string>>({ identity: '', clearance: '', intent: '' });
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;

    let disposed = false;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const initW = Math.max(1, section.clientWidth);
    const initH = Math.max(1, section.clientHeight);
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(48, initW / initH, 0.1, 200);
    camera.position.set(0, 0, 11.5);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch {
      return;
    }
    renderer.setSize(initW, initH, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    // 1) Central iridescent Fresnel spatial core
    // <----3D-DESIGN OF YOUR CHOICE----->
    const coreGeo = new THREE.IcosahedronGeometry(4.2, 4);
    const coreMat = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(OBS_DIM) },
        uGlow: { value: new THREE.Color(0x6366f1) },
      },
      vertexShader: SPATIAL_VERTEX,
      fragmentShader: SPATIAL_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    scene.add(coreMesh);

    // 2) Soft radial particle motes
    const moteCount = 90;
    const positions = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 18;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 12;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 10;
    }
    // <----3D-DESIGN OF YOUR CHOICE----->
    const pointsGeo = new THREE.BufferGeometry();
    pointsGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const pointsMat = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      uniforms: {
        uTime: { value: 0 },
        uGlow: { value: new THREE.Color(0x818cf8) },
      },
      vertexShader: POINTS_VERTEX,
      fragmentShader: POINTS_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const motes = new THREE.Points(pointsGeo, pointsMat);
    scene.add(motes);

    // 3) Orbiting wireframe spatial nodes
    // <----3D-DESIGN OF YOUR CHOICE----->
    const shardGeo = new THREE.OctahedronGeometry(0.85, 0);
    const shardMat = new THREE.MeshBasicMaterial({
      color: 0x818cf8,
      wireframe: true,
      transparent: true,
      opacity: 0.52,
    });
    const shards: THREE.Mesh<THREE.OctahedronGeometry, THREE.MeshBasicMaterial>[] = [];
    for (let i = 0; i < 6; i++) {
      // <----3D-DESIGN OF YOUR CHOICE----->
      const m = new THREE.Mesh(shardGeo, shardMat);
      scene.add(m);
      shards.push(m);
    }

    let targetX = 0;
    let targetY = 0;
    const onPointer = (e: PointerEvent) => {
      const rect = section.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      targetX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      targetY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };
    section.addEventListener('pointermove', onPointer);

    const handleResize = () => {
      if (disposed) return;
      const w = Math.max(1, section.clientWidth);
      const h = Math.max(1, section.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    ro?.observe(section);
    window.addEventListener('resize', handleResize);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      disposed = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);

    let currentX = 0;
    let currentY = 0;

    const tick = (time: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = time * 0.001;
      currentX += (targetX - currentX) * 0.18;
      currentY += (targetY - currentY) * 0.18;
      camera.position.x = currentX * 2.5;
      camera.position.y = currentY * 2.0;
      camera.lookAt(0, 0, 0);

      coreMat.uniforms.uTime.value = t;
      coreMesh.rotation.y = t * 0.22;
      coreMesh.rotation.x = Math.sin(t * 0.35) * 0.25;

      pointsMat.uniforms.uTime.value = t;
      motes.rotation.y = t * 0.06;

      shards.forEach((s, i) => {
        const angle = t * 0.35 + (i * Math.PI * 2) / shards.length;
        s.position.set(Math.cos(angle) * 6.4, Math.sin(angle * 1.4) * 3.1, Math.sin(angle) * 3.0);
        s.rotation.x = t * 0.6 + i;
        s.rotation.y = t * 0.4 + i;
      });

      renderer.render(scene, camera);
      if (!prefersReduced) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    if (prefersReduced) {
      shards.forEach((s, i) => {
        const angle = (i * Math.PI * 2) / shards.length;
        s.position.set(Math.cos(angle) * 6.4, Math.sin(angle * 1.4) * 3.1, Math.sin(angle) * 3.0);
      });
      renderer.render(scene, camera);
    } else {
      rafRef.current = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      ro?.disconnect();
      window.removeEventListener('resize', handleResize);
      section.removeEventListener('pointermove', onPointer);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      coreGeo.dispose();
      coreMat.dispose();
      pointsGeo.dispose();
      pointsMat.dispose();
      shardGeo.dispose();
      shardMat.dispose();
      renderer.dispose();
    };
  }, []);

  const handleChange = useCallback((field: string, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setEntered(false);
  }, []);

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      setEntered(true);
      onSubmit?.(values);
    },
    [values, onSubmit]
  );

  return (
    <section
      ref={sectionRef}
      className={`
        relative w-full min-h-screen flex items-center justify-center px-4 sm:px-6 py-12
        bg-[var(--world-obsidian-bg,#06070a)] text-[var(--world-obsidian-ink,#f4f4f0)] overflow-hidden ${className ?? ''}
      `}
      aria-label="Spatial 3D identity form"
    >
      <div className="absolute inset-0 z-0">
        <canvas className="w-full h-full block" ref={canvasRef} aria-hidden="true" />
      </div>

      {/* Depth gradient overlay for spatial feel */}
      <div
        className="absolute inset-0 z-10 pointer-events-none"
        style={{
          background: `radial-gradient(circle at 50% 45%, rgba(99,102,241,0.14), transparent 62%),
                       linear-gradient(180deg, rgba(6,7,10,0.2), rgba(6,7,10,0.55))`,
        }}
        aria-hidden="true"
      />

      <form
        onSubmit={handleSubmit}
        className="relative z-20 w-full max-w-[500px] p-8 sm:p-10 bg-[var(--world-obsidian-bg,#06070a)]/72 backdrop-blur-lg border border-[var(--world-obsidian-accent,#6366f1)]/35 rounded-[2rem] shadow-[0_0_70px_rgba(99,102,241,0.22)]"
      >
        <div className="mb-8">
          <span className="inline-block px-3 py-1 rounded-full border border-[var(--world-obsidian-accent,#6366f1)]/40 bg-[var(--world-obsidian-accent,#6366f1)]/12 text-[#a5b4fc] text-[10px] font-mono uppercase tracking-[0.2em] mb-4">
            Orbital Vector // Depth 03
          </span>
          <h2
            className="text-[2.4rem] sm:text-[2.85rem] font-black tracking-[-0.04em] text-[var(--world-obsidian-ink,#f4f4f0)] drop-shadow-[0_0_16px_rgba(99,102,241,0.45)] leading-tight"
            style={{ fontVariationSettings: '"wght" 950' }}
          >
            Spatial Identity
          </h2>
          <p className="mt-3 text-sm text-[var(--world-obsidian-ink,#f4f4f0)]/75 tracking-wide">
            Configure your presence in the indigo void
          </p>
        </div>

        <div className="space-y-5">
          {['identity', 'clearance', 'intent'].map((field) => (
            <div key={field} className="group relative">
              <label
                className="block text-[11px] font-semibold uppercase tracking-widest text-[#a5b4fc] mb-2 transition-colors group-focus-within:text-[var(--world-obsidian-ink,#f4f4f0)]"
                htmlFor={`spatial-${field}`}
              >
                {field.toUpperCase()}
              </label>
              <div className="relative">
                <input
                  id={`spatial-${field}`}
                  type="text"
                  value={values[field]}
                  onChange={(e) => handleChange(field, e.target.value)}
                  className="w-full px-4 py-3.5 bg-[#11142a]/70 border border-[var(--world-obsidian-accent,#6366f1)]/35 rounded-xl text-[var(--world-obsidian-ink,#f4f4f0)] font-medium outline-none focus:border-[var(--world-obsidian-accent,#6366f1)] focus:ring-1 focus:ring-[var(--world-obsidian-accent,#6366f1)]/60 transition-all placeholder-[var(--world-obsidian-ink,#f4f4f0)]/45"
                  placeholder={`Enter ${field}…`}
                  autoComplete="off"
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-[var(--world-obsidian-accent,#6366f1)] opacity-0 group-focus-within:opacity-100 transition-opacity" />
              </div>
            </div>
          ))}

          <button
            type="submit"
            className="w-full py-4 mt-2 bg-[var(--world-obsidian-accent,#6366f1)] text-[#ffffff] font-black text-sm uppercase tracking-widest rounded-xl shadow-[0_0_26px_rgba(99,102,241,0.55)] hover:shadow-[0_0_40px_rgba(99,102,241,0.8)] hover:scale-[1.015] active:scale-[0.985] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f4f4f0]"
          >
            {entered ? 'Void Coordinates Locked ✓' : 'Enter Void'}
          </button>
        </div>

        {entered ? (
          <div className="mt-5 p-3.5 rounded-xl border border-[#818cf8]/40 bg-[#6366f1]/12 flex items-center justify-between gap-3 text-xs font-mono">
            <span className="text-[#f4f4f0]">
              Identity: {values.identity.trim() || 'Nomad'} [{values.clearance.trim() || 'Tier-01'}]
            </span>
            <button
              type="button"
              onClick={() => {
                setValues({ identity: '', clearance: '', intent: '' });
                setEntered(false);
              }}
              className="text-[#a5b4fc] underline uppercase text-[10px]"
            >
              Clear
            </button>
          </div>
        ) : (
          <p className="mt-7 text-[10px] text-[var(--world-obsidian-ink,#f4f4f0)]/60 tracking-widest text-center uppercase">
            Spatial handshake • Depth-authenticated
          </p>
        )}
      </form>
    </section>
  );
}

export default COMP_170_Spatial3DFormInterface;
