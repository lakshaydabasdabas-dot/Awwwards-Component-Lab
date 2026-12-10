import * as React from 'react';
import * as THREE from 'three';

/**
 * COMP-009 CyberneticInterface
 * Palette: Obsidian Indigo (#06070A) / Mercury (#6366F1) / Cyan (#22D3EE)
 * Techniques: Three.js dynamic synaptic link network, custom GLSL Fresnel orbs,
 * volumetric grain atmosphere shader, pointer-reactive parallax camera,
 * full keyboard ARIA, prefers-reduced-motion.
 * Zero-prop standalone mount — full interactive visuals at frame 0.
 */

export interface COMP_009_CyberneticInterfaceProps {
  heading?: string;
  subheading?: string;
  ctaLabel?: string;
  reducedMotion?: boolean;
}

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const BG_VERTEX = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const BG_FRAGMENT = `
varying vec2 vUv;
uniform float uTime;
uniform float uPulse;
uniform vec2 uMouse;
uniform vec3 uColorA;
uniform vec3 uColorB;
float rand(vec2 co) {
  return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453);
}
void main() {
  vec2 centered = vUv - vec2(0.5);
  float distMouse = length(vUv - (uMouse * 0.5 + 0.5));
  float wave = sin(vUv.x * 5.0 + uTime * 0.6) * cos(vUv.y * 4.0 - uTime * 0.45) * 0.5 + 0.5;
  float halo = exp(-distMouse * 3.2) * (0.35 + uPulse * 0.2);
  float vignette = smoothstep(0.95, 0.15, length(centered));
  vec3 base = mix(uColorA, uColorB * 0.42, (wave * 0.32 + halo) * vignette);
  float grain = (rand(vUv * 320.0 + fract(uTime) * 19.3) - 0.5) * 0.038;
  gl_FragColor = vec4(base + grain, 1.0);
}
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const ORB_VERTEX = `
varying vec3 vNormal;
varying vec3 vViewDir;
uniform float uTime;
uniform float uDisplace;
void main() {
  float ripple = sin(position.x * 4.0 + uTime * 2.0) * cos(position.y * 4.0 - uTime * 1.5) * uDisplace;
  vec3 pos = position + normal * ripple;
  vNormal = normalize(normalMatrix * normal);
  vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
  vViewDir = normalize(-mvPos.xyz);
  gl_Position = projectionMatrix * mvPos;
}
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const ORB_FRAGMENT = `
varying vec3 vNormal;
varying vec3 vViewDir;
uniform vec3 uCoreColor;
uniform vec3 uRimColor;
uniform float uPulse;
void main() {
  vec3 n = normalize(vNormal);
  vec3 v = normalize(vViewDir);
  float fresnel = pow(1.0 - max(dot(n, v), 0.0), 2.4);
  vec3 col = mix(uCoreColor, uRimColor, clamp(fresnel + uPulse * 0.18, 0.0, 1.0));
  gl_FragColor = vec4(col, 0.35 + fresnel * 0.6);
}
`;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP_009_CyberneticInterface({
  heading = 'CYBERNETIC CORE',
  subheading = 'Neural interface bridging consciousness and machine. Navigate the synaptic field.',
  ctaLabel = 'Initialize Interface',
  reducedMotion = false,
}: COMP_009_CyberneticInterfaceProps = {}) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const containerRef = React.useRef<HTMLElement>(null);
  const [active, setActive] = React.useState(false);
  const pulseTargetRef = React.useRef(0);
  const mouseRef = React.useRef({ x: 0, y: 0 });

  const isReducedMotion = React.useMemo(
    () =>
      reducedMotion ||
      (typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches),
    [reducedMotion]
  );

  React.useEffect(() => {
    pulseTargetRef.current = active ? 1.0 : 0.0;
  }, [active]);

  React.useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    let disposed = false;
    let rafId = 0;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: false,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return undefined;
    }

    const initW = container.clientWidth || 1280;
    const initH = container.clientHeight || 720;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(52, initW / initH, 0.1, 100);
    camera.position.z = 7.4;

    renderer.setSize(initW, initH, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x06070a, 1);

    // Full-screen atmospheric volumetric grain backdrop
    // <----3D-DESIGN OF YOUR CHOICE----->
    const bgScene = new THREE.Scene();
    const bgCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const bgGeo = new THREE.PlaneGeometry(2, 2);
    // <----3D-DESIGN OF YOUR CHOICE----->
    const bgMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPulse: { value: 0 },
        uMouse: { value: new THREE.Vector2(0, 0) },
        uColorA: { value: new THREE.Color('#06070A') },
        uColorB: { value: new THREE.Color('#4F46E5') },
      },
      vertexShader: BG_VERTEX,
      fragmentShader: BG_FRAGMENT,
      depthWrite: false,
      depthTest: false,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const bgQuad = new THREE.Mesh(bgGeo, bgMat);
    bgScene.add(bgQuad);
    renderer.autoClear = false;

    const ambient = new THREE.AmbientLight(0x6366f1, 0.7);
    scene.add(ambient);
    const keyLight = new THREE.PointLight(0x818cf8, 2.2, 20);
    keyLight.position.set(4, 4, 5);
    scene.add(keyLight);

    // Neural nodes distributed in a balanced 3D constellation
    interface NodeMeta {
      mesh: THREE.Mesh;
      basePos: THREE.Vector3;
      phase: number;
      speed: number;
    }
    const nodeCount = 28;
    const nodes: NodeMeta[] = [];
    // <----3D-DESIGN OF YOUR CHOICE----->
    const nodeGeometry = new THREE.IcosahedronGeometry(0.11, 1);
    const nodeMaterial = new THREE.MeshStandardMaterial({
      color: 0xa5b4fc,
      emissive: 0x4f46e5,
      emissiveIntensity: 1.4,
      roughness: 0.2,
      metalness: 0.7,
    });

    for (let i = 0; i < nodeCount; i++) {
      const theta = (i / nodeCount) * Math.PI * 2;
      const ring = 2.6 + (i % 3) * 1.15;
      // <----3D-DESIGN OF YOUR CHOICE----->
      const mesh = new THREE.Mesh(nodeGeometry, nodeMaterial);
      mesh.position.set(
        Math.cos(theta) * ring * 1.35,
        Math.sin(theta) * ring * 0.78,
        ((i % 5) - 2) * 0.9
      );
      scene.add(mesh);
      nodes.push({
        mesh,
        basePos: mesh.position.clone(),
        phase: theta * 1.7,
        speed: 0.65 + (i % 4) * 0.2,
      });
    }

    // Dynamic nearest-neighbor synaptic segments (pre-allocated buffer, zero GC)
    const maxSegments = (nodeCount * (nodeCount - 1)) / 2;
    const linePositions = new Float32Array(maxSegments * 6);
    // <----3D-DESIGN OF YOUR CHOICE----->
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x818cf8,
      transparent: true,
      opacity: 0.42,
    });
    const synapticLines = new THREE.LineSegments(lineGeo, lineMat);
    scene.add(synapticLines);

    // Fresnel energy orbs orbiting the periphery
    interface OrbMeta {
      mesh: THREE.Mesh;
      speed: number;
      offset: number;
      radiusX: number;
      radiusY: number;
    }
    // <----3D-DESIGN OF YOUR CHOICE----->
    const orbGeo = new THREE.SphereGeometry(0.42, 32, 32);
    const orbMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uDisplace: { value: 0.04 },
        uCoreColor: { value: new THREE.Color('#1E1B4B') },
        uRimColor: { value: new THREE.Color('#22D3EE') },
        uPulse: { value: 0 },
      },
      vertexShader: ORB_VERTEX,
      fragmentShader: ORB_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const orbs: OrbMeta[] = [];
    for (let i = 0; i < 6; i++) {
      // <----3D-DESIGN OF YOUR CHOICE----->
      const m = new THREE.Mesh(orbGeo, orbMat);
      scene.add(m);
      orbs.push({
        mesh: m,
        speed: 0.38 + i * 0.09,
        offset: (i / 6) * Math.PI * 2,
        radiusX: 3.1 + (i % 2) * 0.9,
        radiusY: 1.85 + (i % 3) * 0.4,
      });
    }

    const onResize = () => {
      if (disposed) return;
      const w = container.clientWidth || 1;
      const h = container.clientHeight || 1;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    window.addEventListener('resize', onResize);

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      mouseRef.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouseRef.current.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };
    container.addEventListener('pointermove', onPointerMove, { passive: true });

    let time = 0;
    let pulse = 0;
    const start = performance.now();

    const renderFrame = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const elapsed = isReducedMotion ? 0 : (performance.now() - start) * 0.001;
      pulse += (pulseTargetRef.current - pulse) * 0.08;
      time = elapsed * (1 + pulse * 0.9);

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.mesh.position.x = n.basePos.x + Math.sin(time * n.speed + n.phase) * 0.25;
        n.mesh.position.y = n.basePos.y + Math.cos(time * n.speed * 0.8 + n.phase) * 0.22;
        n.mesh.position.z = n.basePos.z + Math.sin(time * 0.6 + n.phase) * 0.3;
        const s = 1 + Math.sin(time * 2.2 + n.phase) * 0.14 + pulse * 0.25;
        n.mesh.scale.setScalar(s);
      }

      // Connect nearby nodes cleanly (threshold 3.6)
      let segIdx = 0;
      const maxDistSq = (3.5 + pulse * 0.7) ** 2;
      for (let i = 0; i < nodeCount; i++) {
        const p1 = nodes[i].mesh.position;
        for (let j = i + 1; j < nodeCount; j++) {
          const p2 = nodes[j].mesh.position;
          const dx = p1.x - p2.x;
          const dy = p1.y - p2.y;
          const dz = p1.z - p2.z;
          if (dx * dx + dy * dy + dz * dz < maxDistSq) {
            const base = segIdx * 6;
            linePositions[base] = p1.x;
            linePositions[base + 1] = p1.y;
            linePositions[base + 2] = p1.z;
            linePositions[base + 3] = p2.x;
            linePositions[base + 4] = p2.y;
            linePositions[base + 5] = p2.z;
            segIdx++;
          }
        }
      }
      lineGeo.setDrawRange(0, segIdx * 2);
      (lineGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      lineMat.opacity = 0.28 + pulse * 0.24;

      for (const orb of orbs) {
        const angle = time * orb.speed + orb.offset;
        orb.mesh.position.set(
          Math.cos(angle) * orb.radiusX,
          Math.sin(angle * 0.8) * orb.radiusY,
          Math.sin(angle * 0.6) * 1.4
        );
      }

      camera.position.x += (mouseRef.current.x * 1.15 - camera.position.x) * 0.33;
      camera.position.y += (mouseRef.current.y * 0.85 - camera.position.y) * 0.33;
      camera.lookAt(0, 0, 0);

      bgMat.uniforms.uTime.value = time;
      bgMat.uniforms.uPulse.value = pulse;
      bgMat.uniforms.uMouse.value.lerp(
        new THREE.Vector2(mouseRef.current.x, mouseRef.current.y),
        0.08
      );
      orbMat.uniforms.uTime.value = time;
      orbMat.uniforms.uPulse.value = pulse;

      renderer.clear();
      renderer.render(bgScene, bgCam);
      renderer.clearDepth();
      renderer.render(scene, camera);
    };

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      renderFrame();
      if (!isReducedMotion) {
        rafId = requestAnimationFrame(animate);
      }
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      container.removeEventListener('pointermove', onPointerMove);
      bgGeo.dispose();
      bgMat.dispose();
      nodeGeometry.dispose();
      nodeMaterial.dispose();
      lineGeo.dispose();
      lineMat.dispose();
      orbGeo.dispose();
      orbMat.dispose();
      renderer.dispose();
    };
  }, [isReducedMotion]);

  return (
    <section
      ref={containerRef}
      className="relative isolate w-full min-h-screen bg-[#06070A] text-white overflow-hidden flex items-center"
      role="region"
      aria-label="Cybernetic neural interface hero"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 block w-full h-full pointer-events-none"
        aria-hidden="true"
      />

      {/* Soft central contrast halo so foreground typography pops */}
      <div
        className="absolute inset-0 z-[1] pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(6, 7, 10, 0.72) 0%, rgba(6, 7, 10, 0.25) 48%, rgba(6, 7, 10, 0) 78%)',
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full mx-auto max-w-4xl px-6 py-20 flex flex-col items-center text-center pointer-events-none">
        <span className="pointer-events-auto inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#0B0D18]/85 border border-[#818CF8]/45 text-[#C7D2FE] text-xs font-mono tracking-widest uppercase mb-6 backdrop-blur-sm">
          <span
            className={`w-2 h-2 rounded-full ${active ? 'bg-[#22D3EE]' : 'bg-[#818CF8]'}`}
            aria-hidden="true"
          />
          {active ? 'Synaptic Link · Active' : 'Neural Interface v2.4'}
        </span>

        <h1
          className="pointer-events-auto font-black tracking-tighter mb-5 leading-none bg-gradient-to-r from-[#A5B4FC] via-[#67E8F9] to-[#818CF8] bg-clip-text text-transparent"
          style={{ fontSize: 'clamp(2.6rem, 7vw, 5.75rem)', lineHeight: 0.96 }}
        >
          {heading}
        </h1>

        <p
          className="pointer-events-auto text-[#E0E7FF]/90 max-w-xl mx-auto mb-9 font-light leading-relaxed"
          style={{ fontSize: 'clamp(1rem, 1.5vw, 1.25rem)' }}
        >
          {subheading}
        </p>

        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => setActive((prev) => !prev)}
            aria-pressed={active}
            className="inline-flex items-center justify-center gap-2.5 px-8 py-4 bg-[#6366F1] text-white font-mono text-sm uppercase tracking-widest font-bold rounded-lg hover:bg-[#4F46E5] transition-all duration-300 shadow-[0_0_24px_rgba(99,102,241,0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
            aria-label={ctaLabel}
          >
            <span>{active ? 'Suspend Synaptic Link' : ctaLabel}</span>
            <span aria-hidden="true">▸</span>
          </button>
          <span className="px-4 py-3.5 rounded-lg border border-[#818CF8]/30 bg-[#0B0D18]/80 text-xs font-mono uppercase tracking-widest text-[#C7D2FE]">
            {active ? '28 NODES · OVERDRIVE SYNC' : '28 NODES · STANDBY'}
          </span>
        </div>

        <div className="mt-14 pointer-events-none">
          <div className="w-10 h-px bg-[#818CF8]/60 mx-auto" />
          <p className="text-xs text-[#A5B4FC]/90 font-mono mt-2.5 tracking-[0.25em] uppercase">
            {active ? 'SYNAPTIC FIELD LOCKED' : 'SYSTEM READY'}
          </p>
        </div>
      </div>
    </section>
  );
}

export default COMP_009_CyberneticInterface;
