import { useRef, useEffect, type RefObject } from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

export interface COMP211Props {
  className?: string;
  ariaLabel?: string;
}

/**
 * COMP-211 — Architectural Massing
 * Obsidian Indigo #06070A + Mercury #6366F1
 * Three.js displaced architectural cityscape with GLSL vertex displacement,
 * iridescent fresnel material, volumetric grain, and reactive camera choreography.
 * Zero props required; mounts full-interactive at frame 0.
 */
// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function COMP_211_ArchitecturalMassing({
  className = '',
  ariaLabel = 'Architectural massing spatial interface',
}: COMP211Props): React.ReactElement {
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
      x: Math.sin(angle) * 0.9,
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

    // ---- Scene setup ----
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x06070a, 0.032);

    const camera = new THREE.PerspectiveCamera(45, width / Math.max(height, 1), 0.1, 200);
    camera.position.set(0, 8, 22);
    camera.lookAt(0, 1, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ReinhardToneMapping;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.inset = '0';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.zIndex = '0';
    renderer.domElement.style.pointerEvents = 'none';
    container.appendChild(renderer.domElement);

    // ---- Custom GLSL displacement material ----
    const displacementVertex = `
      varying vec3 vNormal;
      varying vec3 vPosition;
      uniform float uTime;
      uniform float uDisplace;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vPosition = position;
        float disp = sin(position.x * 2.0 + uTime) * cos(position.z * 2.0 + uTime) * 0.45;
        disp += sin(position.y * 3.0 - uTime * 0.5) * 0.3;
        vec3 newPosition = position + normal * disp * uDisplace;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(newPosition, 1.0);
      }
    `;

    const displacementFragment = `
      varying vec3 vNormal;
      varying vec3 vPosition;
      uniform float uTime;
      uniform vec3 uFresnelColor;
      void main() {
        float fresnel = 1.0 - max(dot(normalize(vNormal), vec3(0.0, 0.0, 1.0)), 0.0);
        fresnel = pow(fresnel, 1.8);
        vec3 base = vec3(0.06, 0.06, 0.13);
        vec3 iridescent = mix(base, uFresnelColor, fresnel * 0.9);
        float grain = fract(sin(dot(vPosition.xy + vec2(uTime * 0.01, 0.0), vec2(12.9898, 78.233))) * 43758.5453) * 2.0 - 1.0;
        iridescent += grain * 0.025;
        gl_FragColor = vec4(iridescent, 1.0);
      }
    `;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const material = new THREE.ShaderMaterial({
      vertexShader: displacementVertex,
      fragmentShader: displacementFragment,
      uniforms: {
        uTime: { value: 0 },
        uDisplace: { value: 0.4 },
        uFresnelColor: { value: new THREE.Color(0x6366f1) },
      },
      side: THREE.DoubleSide,
      transparent: false,
      depthWrite: true,
    });

    // ---- Architectural blocks ----
    const blocks: THREE.Mesh[] = [];
    const blockCount = 24;
    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.BoxGeometry(1, 1, 1, 8, 8, 8);

    for (let i = 0; i < blockCount; i++) {
      // <----3D-DESIGN OF YOUR CHOICE----->
      const mesh = new THREE.Mesh(geometry, material);
      const rx = (Math.random() - 0.5) * 26;
      const rz = (Math.random() - 0.5) * 24;
      const ry = Math.random() * Math.PI * 2;
      const scaleX = 0.7 + Math.random() * 1.4;
      const scaleY = 2.4 + Math.random() * 7.5;
      const scaleZ = 0.7 + Math.random() * 1.4;
      mesh.position.set(rx, scaleY / 2, rz);
      mesh.rotation.set(0, ry, 0);
      mesh.scale.set(scaleX, scaleY, scaleZ);
      scene.add(mesh);
      blocks.push(mesh);
    }

    // ---- Ground plane ----
    // <----3D-DESIGN OF YOUR CHOICE----->
    const groundGeo = new THREE.PlaneGeometry(60, 60, 16, 16);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x06070a,
      roughness: 0.9,
      metalness: 0.1,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.5;
    scene.add(ground);

    // ---- Lights ----
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.3);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0x6366f1, 1.5);
    dirLight.position.set(10, 20, 10);
    scene.add(dirLight);

    // ---- Interaction ----
    const onPointerMove = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      mouseRef.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouseRef.current.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    };

    container.addEventListener('pointermove', onPointerMove);

    // ---- Resize handler ----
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

    // ---- Animation loop ----
    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      if (!reducedMotion) {
        rafRef.current = requestAnimationFrame(animate);
        timeRef.current += 0.016;

        const targetX = mouseRef.current.x * 6;
        const targetZ = 22 + mouseRef.current.y * 5;
        camera.position.x += (targetX - camera.position.x) * 0.15;
        camera.position.z += (targetZ - camera.position.z) * 0.15;
        camera.lookAt(0, 1, 0);

        material.uniforms.uTime.value = timeRef.current;
        material.uniforms.uDisplace.value = 0.4 + Math.sin(timeRef.current * 0.5) * 0.25;

        blocks.forEach((block, i) => {
          block.rotation.y += 0.005 + i * 0.0005;
          block.rotation.x += 0.002;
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
      geometry.dispose();
      material.dispose();
      groundGeo.dispose();
      groundMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative min-h-[250vh] w-full overflow-x-clip bg-[#06070a]' : 'relative w-full'}
    >
      <div
        ref={canvasRef}
        className={[
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px]'
            : 'relative min-h-[700px]',
          'w-full bg-[#06070a] overflow-hidden rounded-2xl border border-white/10 shadow-2xl',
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
        <div className="text-[#f4f4f0]/85 font-mono text-sm tracking-[0.2em] uppercase">
          COMP-211 · Architectural Massing
        </div>
        <div className="flex flex-col gap-3">
          <h1
            className="text-[#f4f4f0] font-serif text-[clamp(2.5rem,8vw,6rem)] tracking-tighter italic leading-none text-center"
            aria-hidden="true"
          >
            MASSING
          </h1>
          <div className="text-[#c7d2fe]/80 text-xs font-mono tracking-widest">
            Obsidian Indigo / Mercury · Spatial 3D
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}

export default COMP_211_ArchitecturalMassing;