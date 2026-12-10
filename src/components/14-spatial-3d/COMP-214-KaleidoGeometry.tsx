import { useRef, useEffect, type RefObject } from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

export interface COMP214Props {
  className?: string;
  ariaLabel?: string;
}

/**
 * COMP-214 — Kaleido Geometry
 * Bauhaus Cream #FFFDF7 + Cobalt #2563EB + Primary Bauhaus Accents
 * Playful geometric interface: magnetic bokeh particles, spring-choreographed
 * camera, and kinetic 3D Bauhaus planes/prisms orbiting over a crisp grid.
 * Zero props required; mounts at frame 0.
 */
// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function COMP_214_KaleidoGeometry({
  className = '',
  ariaLabel = 'Playful geometric spatial interface',
}: COMP214Props): React.ReactElement {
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
      x: Math.cos(angle) * 0.9,
      y: Math.sin(angle * 0.85) * 0.8,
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
    camera.position.set(0, 0.5, 11.5);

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

    // ---- Magnetic bokeh particle system ----
    const particleCount = 180;
    const positions = new Float32Array(particleCount * 3);
    const hues = new Float32Array(particleCount);
    const sizes = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 18;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 14;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 12;
      hues[i] = Math.random();
      sizes[i] = Math.random() * 0.22 + 0.08;
    }

    // <----3D-DESIGN OF YOUR CHOICE----->
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particleGeo.setAttribute('aHue', new THREE.BufferAttribute(hues, 1));
    particleGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    // <----3D-DESIGN OF YOUR CHOICE----->
    const particleMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(0, 0) },
        uColorA: { value: new THREE.Color(0x2563eb) },
        uColorB: { value: new THREE.Color(0xe11d48) },
      },
      vertexShader: `
        attribute float aHue;
        attribute float aSize;
        varying float vHue;
        uniform float uTime;
        uniform vec2 uMouse;
        void main() {
          vHue = aHue;
          vec3 p = position;
          p.x += sin(uTime + aHue * 6.0) * 0.12;
          p.y += cos(uTime * 0.7 + aHue * 4.0) * 0.12;
          vec2 dist = p.xy - uMouse * 7.0;
          float d = length(dist);
          if (d < 3.8 && d > 0.001) {
            p.xy += normalize(dist) * (3.8 - d) * 0.25;
          }
          gl_PointSize = aSize * 64.0;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        varying float vHue;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float alpha = smoothstep(0.5, 0.15, d) * 0.7;
          vec3 color = mix(uColorA, uColorB, step(0.75, vHue));
          gl_FragColor = vec4(color, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // ---- Kinetic Bauhaus 3D card & prism clusters ----
    // <----INSERT YOUR CARD DESIGN----->
    const cardGeo = new THREE.BoxGeometry(0.95, 1.35, 0.08);
    // <----3D-DESIGN OF YOUR CHOICE----->
    const discGeo = new THREE.CylinderGeometry(0.58, 0.58, 0.1, 28);
    const triGeo = new THREE.ConeGeometry(0.65, 1.15, 3);

    const mats = [
      // <----3D-DESIGN OF YOUR CHOICE----->
      new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.28, metalness: 0.15 }),
      new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.35, metalness: 0.2 }),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3, metalness: 0.1 }),
      new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.32, metalness: 0.12 }),
    ];

    // <----INSERT YOUR CUSTOM CONTENT / INPUT----->
    const items: { mesh: THREE.Mesh; baseY: number; speed: number }[] = [];
    const geos = [cardGeo, discGeo, triGeo];
    const itemCount = 15;

    for (let i = 0; i < itemCount; i++) {
      const geo = geos[i % geos.length];
      const mat = mats[i === 0 ? 0 : i % mats.length];
      // <----INSERT YOUR CARD DESIGN----->
      const mesh = new THREE.Mesh(geo, mat);
      const angle = (i / itemCount) * Math.PI * 2;
      const radius = 2.8 + (i % 3) * 1.45;
      const y = ((i % 5) - 2) * 0.85 + 0.4;
      mesh.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius * 0.65);
      mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, (Math.random() - 0.5) * 0.6);
      scene.add(mesh);
      items.push({ mesh, baseY: y, speed: 0.6 + (i % 4) * 0.15 });
    }

    // ---- Crisp Bauhaus architectural grid floor ----
    // <----3D-DESIGN OF YOUR CHOICE----->
    const grid = new THREE.GridHelper(28, 22, 0x2563eb, 0xd4d4d8);
    grid.position.y = -3.8;
    scene.add(grid);

    // ---- Luminous studio lighting ----
    const hemi = new THREE.HemisphereLight(0xfffdf7, 0xdbeafe, 1.35);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.2);
    keyLight.position.set(6, 10, 8);
    scene.add(keyLight);

    const accentLight = new THREE.PointLight(0x2563eb, 1.4, 24);
    accentLight.position.set(-6, 3, 6);
    scene.add(accentLight);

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
        timeRef.current += 0.016;

        const targetX = mouseRef.current.x * 3.5;
        const targetY = 0.5 + mouseRef.current.y * 2.2;
        const targetZ = 11.5 + Math.abs(mouseRef.current.y) * 1.5;
        camera.position.x += (targetX - camera.position.x) * 0.15;
        camera.position.y += (targetY - camera.position.y) * 0.15;
        camera.position.z += (targetZ - camera.position.z) * 0.15;
        camera.lookAt(0, 0, 0);

        particleMat.uniforms.uTime.value = timeRef.current;
        particleMat.uniforms.uMouse.value.set(mouseRef.current.x, mouseRef.current.y);

        items.forEach(({ mesh, baseY, speed }, i) => {
          mesh.rotation.y += 0.008 * speed;
          mesh.rotation.x += 0.005 * speed;
          mesh.position.y = baseY + Math.sin(timeRef.current * speed + i) * 0.3;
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
      particleGeo.dispose();
      particleMat.dispose();
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      grid.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative min-h-[250vh] w-full overflow-x-clip bg-[#fffdf7]' : 'relative w-full'}
    >
      <div
        ref={canvasRef}
        className={[
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px]'
            : 'relative min-h-[700px]',
          'w-full bg-[#fffdf7] overflow-hidden rounded-2xl border border-blue-900/20 shadow-2xl',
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
          <div className="text-[#141414]/85 font-mono text-sm tracking-[0.2em] uppercase">
            COMP-214 · Kaleido Geometry
          </div>
          <div className="text-[#2563eb] font-mono text-xs tracking-[0.25em] uppercase">
            Bauhaus Kinetic Study
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <h1
            className="text-[#141414] font-sans text-[clamp(2.5rem,10vw,6.5rem)] font-black tracking-tighter leading-none uppercase text-center"
            style={{ fontVariationSettings: `'wght' 900` }}
            aria-hidden="true"
          >
            KALEIDO
          </h1>
          <div className="text-[#141414]/75 text-xs font-mono tracking-widest">
            Bauhaus Cream / Cobalt · Playful Geometric
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}

export default COMP_214_KaleidoGeometry;