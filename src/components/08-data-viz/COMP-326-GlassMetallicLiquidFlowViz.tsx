import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

/**
 * COMP-120 — Glass Metallic Liquid DataViz (God-Level)
 *
 * Awwwards-caliber material treatments:
 *  • Three.js WebGL sphere with morphing GLSL shaders: glass, metallic, liquid
 *  • Real-time surface deformation (audio-like displacement)
 *  • Material switching with smooth uniform morph transitions (single WebGLRenderer lifecycle)
 *  • Interactive: mouse attracts/repels surface vertices
 *  • Keyboard: 1=glass, 2=metallic, 3=liquid; Space=auto-cycle
 *  • prefers-reduced-motion: disables auto-rotation & deformation
 *  • Zero props — mounts standalone
 */

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const VERTEX_SHADER = `
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vViewPos;
varying vec3 vLocalPos;

uniform float uTime;
uniform float uDisplace;
uniform float uMorph;
uniform vec2 uMouse;

float waveDisp(vec3 p, float t) {
  float w1 = sin(p.x * 2.4 + t * 1.1) * cos(p.z * 2.4 - t * 0.9);
  float w2 = sin(p.y * 3.1 - t * 1.4) * 0.5;
  return (w1 + w2) * 0.085;
}

void main() {
  vUv = uv;
  vLocalPos = position;

  float baseDisp = waveDisp(position, uTime);
  float d = distance(position.xy, uMouse * 1.2);
  float ripple = exp(-d * 2.2) * sin(d * 8.0 - uTime * 4.0) * uDisplace * 0.14;
  float total = (baseDisp + ripple) * uMorph;

  vec3 displaced = position + normal * total;

  // Approximate perturbed normal in view space for crisp specular & fresnel contours
  vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
  vViewPos = -mvPos.xyz;
  vNormal = normalize(normalMatrix * normalize(normal + displaced * total * 0.6));

  gl_Position = projectionMatrix * mvPos;
}
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const FRAGMENT_SHADER = `
uniform float uTime;
uniform float uMorph;
uniform float uSpecPower;
uniform vec3 uColorA;
uniform vec3 uColorB;

varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vViewPos;
varying vec3 vLocalPos;

void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(vViewPos);
  float ndotv = clamp(dot(N, V), 0.0, 1.0);

  // Fresnel rim
  float fresnel = pow(max(1.0 - ndotv, 0.0001), 2.8);

  // Multi-directional key & fill lights for sculptural 3D depth
  vec3 keyDir = normalize(vec3(0.6, 0.8, 0.7));
  vec3 fillDir = normalize(vec3(-0.7, -0.3, 0.5));
  float diffKey = max(dot(N, keyDir), 0.0);
  float diffFill = max(dot(N, fillDir), 0.0) * 0.35;

  vec3 halfVec = normalize(keyDir + V);
  float spec = pow(max(dot(N, halfVec), 0.0001), uSpecPower);

  // Surface fluid bands
  float bands = 0.5 + 0.5 * sin(vLocalPos.y * 5.0 + vLocalPos.x * 3.0 + uTime * 1.5);
  vec3 base = mix(uColorA, uColorB, bands * 0.55 + diffKey * 0.45);

  vec3 color = base * (0.28 + diffKey * 0.72 + diffFill);
  color += fresnel * mix(uColorB, vec3(0.9, 0.96, 1.0), 0.5) * 0.85;
  color += vec3(1.0) * spec * 0.75;

  gl_FragColor = vec4(clamp(color, 0.0, 1.0), 0.96);
}
`;

interface MaterialVizProps {
  className?: string;
}

type MaterialKind = 'glass' | 'metallic' | 'liquid';

const MATERIAL_CONFIG: Record<
  MaterialKind,
  { colorA: THREE.Color; colorB: THREE.Color; morph: number; specPower: number; label: string }
> = {
  glass: {
    colorA: new THREE.Color(0x06203d),
    colorB: new THREE.Color(0x38bdf8),
    morph: 0.45,
    specPower: 48,
    label: 'GLASS — refractive, clear, cool',
  },
  metallic: {
    colorA: new THREE.Color(0x16181f),
    colorB: new THREE.Color(0xb4c0d0),
    morph: 0.25,
    specPower: 72,
    label: 'METALLIC — brushed, monochrome, dense',
  },
  liquid: {
    colorA: new THREE.Color(0x0a2e5c),
    colorB: new THREE.Color(0x2dd4bf),
    morph: 1.0,
    specPower: 32,
    label: 'LIQUID — fluid, cyan, morphing',
  },
};

// <----INSERT YOUR CHART DATA----->
const GlassMetallicLiquidViz: React.FC<MaterialVizProps> = ({ className = '' }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const mouseRef = useRef({ x: 0, y: 0 });
  const materialRef = useRef<MaterialKind>('glass');

  const [material, setMaterial] = useState<MaterialKind>('glass');
  const [auto, setAuto] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  materialRef.current = material;

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Initialize Three.js WebGLRenderer ONCE (never recreated on material switches)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
    camera.position.z = 4.1;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.IcosahedronGeometry(1.32, 28);
    const initialCfg = MATERIAL_CONFIG[materialRef.current];

    const uniforms = {
      uTime: { value: 0 },
      uMorph: { value: initialCfg.morph },
      uDisplace: { value: 0.6 },
      uSpecPower: { value: initialCfg.specPower },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uColorA: { value: initialCfg.colorA.clone() },
      uColorB: { value: initialCfg.colorB.clone() },
    };

    // <----3D-DESIGN OF YOUR CHOICE----->
    const shaderMat = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms,
      transparent: true,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const mesh = new THREE.Mesh(geometry, shaderMat);
    scene.add(mesh);

    const start = performance.now();

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = (performance.now() - start) / 1000;
      const cfg = MATERIAL_CONFIG[materialRef.current];

      uniforms.uTime.value = reducedMotion ? 1.1 : t;
      uniforms.uColorA.value.lerp(cfg.colorA, 0.08);
      uniforms.uColorB.value.lerp(cfg.colorB, 0.08);
      uniforms.uMorph.value += (cfg.morph - uniforms.uMorph.value) * 0.08;
      uniforms.uSpecPower.value += (cfg.specPower - uniforms.uSpecPower.value) * 0.08;
      uniforms.uDisplace.value = 0.55 + 0.25 * Math.sin(t * 1.2);
      uniforms.uMouse.value.set(
        (mouseRef.current.x / Math.max(window.innerWidth, 1)) * 2 - 1,
        1 - (mouseRef.current.y / Math.max(window.innerHeight, 1)) * 2
      );

      if (!reducedMotion) {
        mesh.rotation.x = t * 0.22;
        mesh.rotation.y = t * 0.34;
      }

      renderer.render(scene, camera);
      if (!reducedMotion) {
        rafRef.current = requestAnimationFrame(animate);
      }
    };

    animate();

    const onResize = () => {
      if (disposed) return;
      const cw = Math.max(1, container.clientWidth);
      const ch = Math.max(1, container.clientHeight);
      camera.aspect = cw / ch;
      camera.updateProjectionMatrix();
      renderer.setSize(cw, ch);
    };
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', onResize);
      geometry.dispose();
      shaderMat.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [reducedMotion]);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      mouseRef.current = { x: e.clientX, y: e.clientY };
    };
    window.addEventListener('mousemove', onMove);
    return () => window.removeEventListener('mousemove', onMove);
  }, []);

  // Auto-cycle materials
  useEffect(() => {
    if (reducedMotion || !auto) return;
    const t = setInterval(() => {
      setMaterial((m) => (m === 'glass' ? 'metallic' : m === 'metallic' ? 'liquid' : 'glass'));
    }, 3500);
    return () => clearInterval(t);
  }, [auto, reducedMotion]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === '1') {
      setAuto(false);
      setMaterial('glass');
    } else if (e.key === '2') {
      setAuto(false);
      setMaterial('metallic');
    } else if (e.key === '3') {
      setAuto(false);
      setMaterial('liquid');
    } else if (e.key === ' ') {
      e.preventDefault();
      setAuto((a) => !a);
    }
  };

  return (
    <section
      className={`relative w-full min-h-[680px] flex flex-col items-center justify-center overflow-hidden bg-[#03050a] p-6 ${className}`}
      role="region"
      aria-label="Glass metallic liquid material data viz"
      onKeyDown={handleKeyDown}
      tabIndex={-1}
    >
      <div className="relative w-[560px] h-[560px] max-w-[90vw] max-h-[75vh] border border-white/15 bg-[#060913]/80 shadow-2xl overflow-hidden">
        <div ref={containerRef} className="w-full h-full z-0" />

        {/* Material selector + status overlay */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-3 z-10 w-full px-4">
          <div className="flex gap-1.5">
            {(['glass', 'metallic', 'liquid'] as const).map((m) => (
              <button
                key={m}
                onClick={() => {
                  setAuto(false);
                  setMaterial(m);
                }}
                type="button"
                aria-pressed={material === m}
                className={`px-3 py-1.5 border text-[10px] font-bold tracking-widest uppercase transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-400 ${
                  material === m
                    ? 'border-white bg-white text-black'
                    : 'border-white/25 bg-[#0a0f1d]/80 text-white/80 hover:border-white/60 hover:text-white'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
          <p
            className={`text-[11px] font-mono tracking-widest uppercase text-center ${
              material === 'glass'
                ? 'text-sky-300'
                : material === 'metallic'
                ? 'text-slate-200'
                : 'text-teal-300'
            }`}
          >
            {MATERIAL_CONFIG[material].label}
          </p>
          <p className="text-[10px] tracking-widest text-white/50 uppercase">
            1=glass 2=metallic 3=liquid &nbsp;•&nbsp; space=auto ({auto ? 'on' : 'paused'})
          </p>
        </div>
      </div>
    </section>
  );
};

export default GlassMetallicLiquidViz;
