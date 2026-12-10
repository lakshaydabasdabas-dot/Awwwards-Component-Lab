import { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';

/**
 * COMP-388 (COMP-213) — High-Fashion Editorial (14-spatial-3d)
 *
 * A refined Parisian haute couture 3D lookbook stage. A sculptural metallic silk
 * torus knot rotates beneath pointer-reactive warm champagne rim lighting,
 * framed by dual tilted gold orbital rings.
 */

interface Props {
  className?: string;
  height?: string;
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export default function Comp213HighFashionEditorial({
  className = '',
  height = '680px',
}: Props) {
  const containerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [spinning, setSpinning] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  const spinningRef = useRef(true);
  const reducedRef = useRef(false);
  const rotationRef = useRef({ x: 0.15, y: 0 });
  const pointerRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    spinningRef.current = spinning;
  }, [spinning]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setReducedMotion(mq.matches);
      reducedRef.current = mq.matches;
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let disposed = false;
    let raf = 0;

    const width = container.clientWidth || 960;
    const heightPx = container.clientHeight || 680;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0c0a0d);

    const camera = new THREE.PerspectiveCamera(38, width / heightPx, 0.1, 100);
    camera.position.set(0, 0, 7.2);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, heightPx, false);

    const ambient = new THREE.AmbientLight(0xf7f3ec, 0.35);
    scene.add(ambient);

    const keyLight = new THREE.SpotLight(0xfff1dc, 42, 28, 0.5, 0.55, 1);
    keyLight.position.set(4, 5.5, 5);
    scene.add(keyLight);

    const roseRim = new THREE.SpotLight(0xd8a7b1, 24, 28, 0.5, 0.6, 1);
    roseRim.position.set(-4.5, -2.5, 3.5);
    scene.add(roseRim);

    const goldRim = new THREE.PointLight(0xc99e67, 14, 18);
    goldRim.position.set(0, 3.5, -3);
    scene.add(goldRim);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geo = new THREE.TorusKnotGeometry(1.18, 0.4, 110, 24);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xe6ceac,
      roughness: 0.24,
      metalness: 0.72,
      flatShading: true,
    });
    const mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);

    // Sculptural tilted orbital halos instead of edge-on flat line
    // <----3D-DESIGN OF YOUR CHOICE----->
    const haloGeo = new THREE.TorusGeometry(2.05, 0.014, 16, 120);
    const haloMat1 = new THREE.MeshBasicMaterial({
      color: 0xc99e67,
      transparent: true,
      opacity: 0.58,
    });
    const halo1 = new THREE.Mesh(haloGeo, haloMat1);
    halo1.rotation.set(Math.PI / 3.1, Math.PI / 6, 0);
    scene.add(halo1);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const haloMat2 = new THREE.MeshBasicMaterial({
      color: 0xd8a7b1,
      transparent: true,
      opacity: 0.35,
    });
    const halo2 = new THREE.Mesh(haloGeo, haloMat2);
    halo2.rotation.set(-Math.PI / 3.6, -Math.PI / 5, 0.4);
    halo2.scale.setScalar(1.12);
    scene.add(halo2);

    const onResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      raf = requestAnimationFrame(animate);

      const speed = !reducedRef.current && spinningRef.current ? 1 : 0;
      rotationRef.current.y += 0.0065 * speed;
      rotationRef.current.x += 0.0025 * speed;

      const tiltX = pointerRef.current.y * 0.28;
      const tiltY = pointerRef.current.x * 0.42;

      mesh.rotation.x = rotationRef.current.x + tiltX;
      mesh.rotation.y = rotationRef.current.y + tiltY;
      halo1.rotation.z += 0.0035 * speed;
      halo2.rotation.z -= 0.0028 * speed;

      keyLight.position.x = 4 + pointerRef.current.x * 3.5;
      keyLight.position.y = 5.5 - pointerRef.current.y * 2.5;
      keyLight.lookAt(0, 0, 0);

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      geo.dispose();
      mat.dispose();
      haloGeo.dispose();
      haloMat1.dispose();
      haloMat2.dispose();
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'r') {
        rotationRef.current = { x: 0.15, y: 0 };
        pointerRef.current = { x: 0, y: 0 };
      } else if (e.key.toLowerCase() === 's') {
        setSpinning((s) => !s);
      } else if (e.key === 'Escape') {
        setSpinning(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <section
      ref={containerRef}
      role="region"
      aria-label="High-fashion editorial 3D canvas"
      onMouseMove={(e) => {
        const rect = containerRef.current?.getBoundingClientRect();
        if (!rect || !rect.width || !rect.height) return;
        pointerRef.current.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        pointerRef.current.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      }}
      onMouseLeave={() => {
        pointerRef.current = { x: 0, y: 0 };
      }}
      style={{ width: '100%', minHeight: height }}
      className={`relative overflow-hidden bg-[#0c0a0d] text-[#f7f3ec] ${className}`}
    >
      <div className="absolute inset-0 z-0 pointer-events-none">
        <canvas ref={canvasRef} className="w-full h-full block" />
      </div>

      <div className="relative z-10 flex min-h-[680px] flex-col justify-between p-6 md:p-12 pointer-events-none">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-mono tracking-[0.38em] uppercase text-[#c99e67]">
              MAISON NOIR · AUTOMNE / HIVER
            </p>
            <h2 className="mt-2 text-4xl md:text-6xl font-light tracking-tight text-[#f7f3ec]">
              Silhouette <span className="italic text-[#e6ceac]">01</span>
            </h2>
            <p className="mt-2 text-xs text-[#b8afa6] max-w-xs tracking-wide">
              Move pointer to sculpt key light · Press [S] to spin or [R] to reset.
            </p>
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSpinning((s) => !s)}
              className="rounded-full border border-[#c99e67]/45 bg-[#141016]/75 px-4 py-1.5 text-[10px] font-mono uppercase tracking-[0.25em] text-[#e6ceac] hover:border-[#e6ceac] transition"
            >
              [S] {spinning ? 'Pause' : 'Spin'}
            </button>
            <button
              type="button"
              onClick={() => {
                rotationRef.current = { x: 0.15, y: 0 };
                pointerRef.current = { x: 0, y: 0 };
              }}
              className="rounded-full border border-white/15 bg-[#141016]/75 px-4 py-1.5 text-[10px] font-mono uppercase tracking-[0.25em] text-[#b8afa6] hover:border-white/40 hover:text-white transition"
            >
              [R] Reset
            </button>
          </div>
        </header>

        <footer className="flex flex-wrap items-end justify-between gap-4 border-t border-white/10 pt-5 text-[10px] font-mono uppercase tracking-[0.28em] text-[#b8afa6]">
          <span>COMP-388 · ATELIER LOOKBOOK STAGE</span>
          <span>{reducedMotion ? 'REDUCED MOTION' : spinning ? 'ROTATING · RIM ACTIVE' : 'PAUSED'}</span>
        </footer>
      </div>
    </section>
  );
}
