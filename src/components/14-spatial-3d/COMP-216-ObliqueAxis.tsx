import { useRef, useEffect, type RefObject } from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

export interface COMP216Props {
  className?: string;
  ariaLabel?: string;
}

/**
 * COMP-216 — Oblique Axis
 * Swiss Ivory #F5F3EE + Vermilion #FF3B00 + Obsidian #161616
 * Asymmetric spatial composition: off-center orbit, skewed geometry, kinetic
 * 3D cards rotating on skewed axes, displaced GLSL planes, and magnetic cursor
 * choreography. Zero props required; mounts interactive at frame 0.
 */
// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function COMP_216_ObliqueAxis({
  className = '',
  ariaLabel = 'Asymmetric spatial composition interface',
}: COMP216Props): React.ReactElement {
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

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(48, width / Math.max(height, 1), 0.1, 100);
    camera.position.set(0.6, 0.4, 11.2);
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

    // ---- Skewed displaced plane (asymmetric vermilion-silk geometry) ----
    const skewVert = `
      varying vec3 vNormal;
      varying vec2 vUv;
      uniform float uTime;
      uniform float uSkew;
      void main() {
        vUv = uv;
        float skew = sin(position.x * 1.8 + uTime) * cos(position.y * 1.8 + uTime) * uSkew;
        vec3 p = position;
        p.x += position.y * uSkew * 0.35;
        p.z += skew;
        vNormal = normalize(normalMatrix * normalize(normal + vec3(cos(position.x * 1.8 + uTime) * 0.4, 0.0, 0.4)));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `;

    const skewFrag = `
      varying vec3 vNormal;
      varying vec2 vUv;
      uniform vec3 uAccent;
      void main() {
        vec3 n = normalize(vNormal);
        if (!gl_FrontFacing) n = -n;
        float diff = max(dot(n, normalize(vec3(0.5, 0.8, 0.6))), 0.0);
        float fresnel = pow(1.0 - max(dot(n, vec3(0.0, 0.0, 1.0)), 0.0), 2.0);
        vec3 base = vec3(0.11, 0.11, 0.12);
        vec3 sheen = mix(base, uAccent, fresnel * 0.78 + diff * 0.25);
        float stripe = smoothstep(0.47, 0.5, abs(fract(vUv.x * 6.0) - 0.5));
        sheen = mix(sheen, vec3(0.96, 0.95, 0.93), stripe * 0.2);
        gl_FragColor = vec4(sheen, 0.94);
      }
    `;

    const skewMat = new THREE.ShaderMaterial({
      vertexShader: skewVert,
      fragmentShader: skewFrag,
      uniforms: {
        uTime: { value: 0 },
        uSkew: { value: 0.65 },
        uAccent: { value: new THREE.Color(0xff3b00) },
      },
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: true,
    });

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const skewGeo = new THREE.PlaneGeometry(4.6, 4.6, 36, 36);
    const skewPlane = new THREE.Mesh(skewGeo, skewMat);
    skewPlane.rotation.set(-0.35, 0.35, 0.32);
    skewPlane.position.set(-1.5, 0.35, -1.2);
    scene.add(skewPlane);

    // ---- Kinetic cards on skewed orbits ----
    const cardCount = 12;
    // <----INSERT YOUR CARD DESIGN----->
    const cards: { mesh: THREE.Mesh; baseY: number }[] = [];
    const cardGeo = new THREE.BoxGeometry(0.85, 1.25, 0.06);
    const vermilionMat = new THREE.MeshStandardMaterial({
      color: 0xff3b00,
      roughness: 0.32,
      metalness: 0.15,
    });
    const inkMat = new THREE.MeshStandardMaterial({
      color: 0x161616,
      roughness: 0.4,
      metalness: 0.25,
    });

    for (let i = 0; i < cardCount; i++) {
      // <----INSERT YOUR CARD DESIGN----->
      const mesh = new THREE.Mesh(cardGeo, i % 3 === 0 ? inkMat : vermilionMat);
      const angle = (i / cardCount) * Math.PI * 2 + 0.65;
      const radius = 2.4 + (i % 3) * 1.45;
      const y = ((i % 4) - 1.5) * 0.95;
      mesh.position.set(Math.cos(angle) * radius + 0.6, y, Math.sin(angle) * radius * 0.7);
      mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, (i / cardCount) * Math.PI);
      scene.add(mesh);
      cards.push({ mesh, baseY: y });
    }

    // ---- Swiss oblique grid axis ----
    const grid = new THREE.GridHelper(26, 20, 0xff3b00, 0xd6d3cd);
    grid.position.y = -3.4;
    grid.rotation.z = -0.06;
    scene.add(grid);

    // ---- Crisp studio lighting ----
    const hemi = new THREE.HemisphereLight(0xf5f3ee, 0xe7e5e4, 1.3);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.3);
    keyLight.position.set(7, 12, 8);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xff3b00, 1.2, 24);
    rimLight.position.set(-7, 4, 6);
    scene.add(rimLight);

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

        const targetX = 0.6 + mouseRef.current.x * 4;
        const targetZ = 11.2 + mouseRef.current.y * 3;
        camera.position.x += (targetX - camera.position.x) * 0.14;
        camera.position.z += (targetZ - camera.position.z) * 0.14;
        camera.lookAt(0, 0, 0);

        skewMat.uniforms.uTime.value = timeRef.current;

        cards.forEach(({ mesh, baseY }, i) => {
          mesh.rotation.y += 0.01 + i * 0.0008;
          mesh.rotation.x += 0.006 + i * 0.0006;
          mesh.position.y = baseY + Math.sin(timeRef.current * 1.1 + i) * 0.3;
        });

        skewPlane.rotation.y += 0.003;
        skewPlane.rotation.z += 0.002;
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
      skewGeo.dispose();
      skewMat.dispose();
      cardGeo.dispose();
      vermilionMat.dispose();
      inkMat.dispose();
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
      className={isScrollMode ? 'relative min-h-[250vh] w-full overflow-x-clip bg-[#f5f3ee]' : 'relative w-full'}
    >
      <div
        ref={canvasRef}
        className={[
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px]'
            : 'relative min-h-[700px]',
          'w-full bg-[#f5f3ee] overflow-hidden rounded-2xl border border-[#ff3b00]/20 shadow-2xl',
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
          <div className="text-[#111111]/85 font-mono text-sm tracking-[0.2em] uppercase">
            COMP-216 · Oblique Axis
          </div>
          <div className="text-[#d93200] font-mono text-xs tracking-[0.25em] uppercase">
            14° Skewed Grid
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <h1
            className="text-[#111111] font-sans text-[clamp(2.5rem,10vw,6.5rem)] font-black tracking-tighter leading-none uppercase italic text-center"
            style={{ fontVariationSettings: `'wght' 900` }}
            aria-hidden="true"
          >
            OBLIQUE
          </h1>
          <div className="text-[#111111]/75 text-xs font-mono tracking-widest">
            Swiss Ivory / Vermilion · Asymmetric Composition
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}

export default COMP_216_ObliqueAxis;