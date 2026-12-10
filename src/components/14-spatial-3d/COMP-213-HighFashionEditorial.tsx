import { useRef, useEffect, type RefObject } from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

export interface COMP213Props {
  className?: string;
  ariaLabel?: string;
}

/**
 * COMP-213 — High Fashion Editorial
 * Editorial Bone #F6F1E7 + Burgundy #8B2635 + Velvet Espresso #2B1217
 * Warm high-fashion editorial canvas: sweeping sculptural silk ribbons with
 * GLSL wave displacement, specular satin sheen, volumetric grain, and editorial
 * serif typography. Zero props required; mounts interactive at frame 0.
 */
// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function COMP_213_HighFashionEditorial({
  className = '',
  ariaLabel = 'High fashion editorial spatial canvas',
}: COMP213Props): React.ReactElement {
  const canvasRef: RefObject<HTMLDivElement | null> = useRef<HTMLDivElement>(null);
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const mouseRef = useRef({ x: 0, y: 0 });
  const timeRef = useRef(0);

  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  useEffect(() => {
    if (!isScrollMode) return;
    const angle = scrollProgress * Math.PI * 2;
    mouseRef.current = {
      x: Math.cos(angle) * 0.95,
      y: (scrollProgress - 0.5) * 1.4,
    };
  }, [isScrollMode, scrollProgress]);

  useEffect(() => {
    const container = canvasRef.current;
    if (!container) return undefined;

    let disposed = false;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const width = container.clientWidth || 800;
    const height = container.clientHeight || 700;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(48, width / Math.max(height, 1), 0.1, 100);
    camera.position.set(0, 0.4, 7.2);
    camera.lookAt(0, 0, 0);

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

    // ---- Silk ribbon shader with rich burgundy-to-oxblood satin shading ----
    const ribbonVert = `
      varying vec3 vNormal;
      varying vec2 vUv;
      varying vec3 vViewPos;
      uniform float uTime;
      uniform float uWave;
      uniform float uPhase;
      void main() {
        vUv = uv;
        vec3 p = position;
        float wave = sin(uv.x * 5.2 + uTime + uPhase) * uWave;
        float twist = cos(uv.x * 2.6 - uTime * 0.7 + uPhase) * 0.35;
        p.z += wave;
        p.y += twist * (uv.y - 0.5) * 1.4;
        vec3 bentNormal = normalize(normal + vec3(0.0, twist * 0.35, cos(uv.x * 5.2 + uTime + uPhase) * 0.45));
        vNormal = normalize(normalMatrix * bentNormal);
        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `;

    const ribbonFrag = `
      varying vec3 vNormal;
      varying vec2 vUv;
      varying vec3 vViewPos;
      uniform vec3 uPrimary;
      uniform vec3 uDeep;
      uniform vec3 uHighlight;
      void main() {
        vec3 n = normalize(vNormal);
        if (!gl_FrontFacing) n = -n;
        vec3 v = normalize(vViewPos);
        vec3 lightDir = normalize(vec3(0.6, 0.9, 0.8));
        float diff = max(dot(n, lightDir), 0.0);
        vec3 halfDir = normalize(lightDir + v);
        float spec = pow(max(dot(n, halfDir), 0.0), 28.0);
        float fresnel = pow(1.0 - max(dot(n, v), 0.0), 2.2);

        vec3 silk = mix(uDeep, uPrimary, 0.35 + diff * 0.65);
        silk = mix(silk, uHighlight, fresnel * 0.55 + spec * 0.45);
        float edgeShade = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
        silk *= mix(0.75, 1.0, edgeShade);
        float grain = fract(sin(dot(vUv, vec2(12.9898, 78.233))) * 43758.5453);
        silk += (grain - 0.5) * 0.025;
        gl_FragColor = vec4(silk, 0.96);
      }
    `;

    const paletteVariants = [
      { primary: 0x8b2635, deep: 0x2f0b12, highlight: 0xf0c9c0 },
      { primary: 0x5c1622, deep: 0x1d0b0e, highlight: 0xd9a79c },
      { primary: 0xa44a3f, deep: 0x3b1318, highlight: 0xf6e6d9 },
    ];

    const materials = paletteVariants.map(
      (v, idx) =>
        // <----3D-DESIGN OF YOUR CHOICE----->
        new THREE.ShaderMaterial({
          vertexShader: ribbonVert,
          fragmentShader: ribbonFrag,
          uniforms: {
            uTime: { value: 0 },
            uWave: { value: 0.42 },
            uPhase: { value: idx * 1.6 },
            uPrimary: { value: new THREE.Color(v.primary) },
            uDeep: { value: new THREE.Color(v.deep) },
            uHighlight: { value: new THREE.Color(v.highlight) },
          },
          side: THREE.DoubleSide,
          transparent: true,
          depthWrite: true,
        })
    );

    // ---- Sweeping sculpted fabric ribbons framed around editorial center ----
    const ribbons: { mesh: THREE.Mesh; baseY: number; speed: number; rotAxis: number }[] = [];
    const ribbonConfigs = [
      { w: 6.8, h: 1.05, x: -0.6, y: 1.45, z: -0.4, rx: 0.45, ry: -0.25, rz: -0.22 },
      { w: 6.2, h: 0.9, x: 0.9, y: 0.35, z: 0.5, rx: -0.3, ry: 0.35, rz: 0.28 },
      { w: 5.4, h: 0.85, x: -1.6, y: -0.55, z: 0.2, rx: 0.55, ry: 0.4, rz: -0.35 },
      { w: 4.8, h: 0.72, x: 2.1, y: 1.75, z: -1.1, rx: -0.4, ry: -0.5, rz: 0.42 },
      { w: 5.8, h: 0.78, x: 0.1, y: -1.15, z: -1.2, rx: 0.32, ry: 0.2, rz: 0.15 },
      { w: 4.4, h: 0.65, x: -2.4, y: 0.75, z: -1.5, rx: -0.5, ry: 0.6, rz: -0.45 },
    ];

    ribbonConfigs.forEach((cfg, i) => {
      // <----3D-DESIGN OF YOUR CHOICE----->
      const geo = new THREE.PlaneGeometry(cfg.w, cfg.h, 48, 10);
      const mesh = new THREE.Mesh(geo, materials[i % materials.length]);
      mesh.position.set(cfg.x, cfg.y, cfg.z);
      mesh.rotation.set(cfg.rx, cfg.ry, cfg.rz);
      scene.add(mesh);
      ribbons.push({ mesh, baseY: cfg.y, speed: 0.45 + i * 0.08, rotAxis: i % 2 === 0 ? 1 : -1 });
    });

    // ---- Interaction ----
    const onPointerMove = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      mouseRef.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouseRef.current.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    };

    container.addEventListener('pointermove', onPointerMove);

    const onResize = () => {
      if (disposed || !container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 700;
      camera.aspect = w / Math.max(h, 1);
      camera.updateProjectionMatrix();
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

        const targetX = mouseRef.current.x * 1.8;
        const targetY = 0.4 + mouseRef.current.y * 0.9;
        camera.position.x += (targetX - camera.position.x) * 0.14;
        camera.position.y += (targetY - camera.position.y) * 0.14;
        camera.lookAt(0, 0.2, 0);

        const waveAmp = 0.42 + Math.sin(timeRef.current * 0.65) * 0.14;
        materials.forEach((mat) => {
          mat.uniforms.uTime.value = timeRef.current;
          mat.uniforms.uWave.value = waveAmp;
        });

        ribbons.forEach(({ mesh, baseY, speed, rotAxis }, i) => {
          mesh.rotation.y += 0.003 * speed * rotAxis;
          mesh.rotation.z += 0.0015 * speed;
          mesh.position.y = baseY + Math.sin(timeRef.current * speed + i) * 0.28;
        });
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
      ribbons.forEach(({ mesh }) => mesh.geometry.dispose());
      materials.forEach((mat) => mat.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative min-h-[250vh] w-full overflow-x-clip bg-[#f6f1e7]' : 'relative w-full'}
    >
      <div
        ref={canvasRef}
        className={[
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px]'
            : 'relative min-h-[700px]',
          'w-full bg-[#f6f1e7] overflow-hidden rounded-2xl border border-[#8b2635]/20 shadow-2xl',
          className,
        ].filter(Boolean).join(' ')}
        aria-label={ariaLabel}
        role="region"
        tabIndex={0}
      >
        <div
          className={`relative z-10 pointer-events-none flex flex-col justify-between p-6 ${
            isScrollMode ? 'h-full' : 'min-h-[700px]'
          }`}
        >
        <div className="flex items-center justify-between gap-4">
          <div className="text-[#1a1715]/85 font-mono text-sm tracking-[0.2em] uppercase">
            COMP-213 · High Fashion Editorial
          </div>
          <div className="text-[#8b2635] font-mono text-xs tracking-[0.25em] uppercase">
            Atelier 04 · Silk Drape
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <h1
            className="text-[#1a1715] font-serif text-[clamp(2.5rem,9vw,7rem)] tracking-tighter leading-none italic text-center"
            style={{ fontVariationSettings: `'wght' 400` }}
            aria-hidden="true"
          >
            EDITORIAL
          </h1>
          <div className="text-[#1a1715]/75 text-xs font-mono tracking-widest">
            Editorial Bone / Burgundy · Warm Editorial
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}

export default COMP_213_HighFashionEditorial;