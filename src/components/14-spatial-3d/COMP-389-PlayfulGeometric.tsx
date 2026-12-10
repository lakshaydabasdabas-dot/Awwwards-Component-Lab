import { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';

/**
 * COMP-389 (COMP-214) — Playful Geometric Interfaces (14-spatial-3d)
 *
 * A bouncy, colorful Memphis-meets-3D geometric playground. Low-poly shapes
 * drift and react to pointer proximity; clicking any shape triggers a spring
 * pop animation inside the single main render loop.
 */

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const SHAPE_COLORS = [0xff6b35, 0x00d2d3, 0xff4d8d, 0xffc83d, 0x9b5de5, 0x2ee59d];

interface Props {
  className?: string;
  height?: string;
}

interface ShapeItem {
  mesh: THREE.Mesh;
  baseScale: number;
  speed: number;
  offset: number;
  baseX: number;
  baseY: number;
  vx: number;
  vy: number;
  pop: number;
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export default function Comp214PlayfulGeometric({
  className = '',
  height = '680px',
}: Props) {
  const containerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [paused, setPaused] = useState(false);
  const [popCount, setPopCount] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const pausedRef = useRef(false);
  const reducedRef = useRef(false);
  const pointerRef = useRef(new THREE.Vector2(0, 0));
  const shapesRef = useRef<ShapeItem[]>([]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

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

  const recolorShapes = useCallback(() => {
    shapesRef.current.forEach((s, idx) => {
      const mat = s.mesh.material as THREE.MeshStandardMaterial;
      mat.color.setHex(SHAPE_COLORS[(idx + Math.floor(Math.random() * SHAPE_COLORS.length)) % SHAPE_COLORS.length]);
    });
  }, []);

  const reshuffleShapes = useCallback(() => {
    shapesRef.current.forEach((s) => {
      const x = (Math.random() - 0.5) * 14;
      const y = (Math.random() - 0.5) * 8.5;
      s.baseX = x;
      s.baseY = y;
      s.vx = 0;
      s.vy = 0;
      s.mesh.position.set(
        x,
        y,
        (Math.random() - 0.5) * 8
      );
      s.pop = 1;
    });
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
    scene.background = new THREE.Color(0x120d1e);

    const camera = new THREE.PerspectiveCamera(48, width / heightPx, 0.1, 100);
    camera.position.set(0, 0, 12.5);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, heightPx, false);

    const ambient = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambient);

    const light = new THREE.DirectionalLight(0xffffff, 1.7);
    light.position.set(5, 10, 8);
    scene.add(light);

    const rim = new THREE.PointLight(0xff4d8d, 14, 28);
    rim.position.set(-6, -4, 6);
    scene.add(rim);

    const geometries = [
      // <----3D-DESIGN OF YOUR CHOICE----->
      () => new THREE.BoxGeometry(1, 1, 1),
      () => new THREE.SphereGeometry(0.68, 18, 18),
      () => new THREE.IcosahedronGeometry(0.76, 0),
      () => new THREE.OctahedronGeometry(0.82, 0),
      () => new THREE.TetrahedronGeometry(0.88, 0),
    ];

    const shapes: ShapeItem[] = [];
    for (let i = 0; i < 32; i++) {
      const geo = geometries[i % geometries.length]();
      const color = SHAPE_COLORS[i % SHAPE_COLORS.length];
      // <----3D-DESIGN OF YOUR CHOICE----->
      const mat = new THREE.MeshStandardMaterial({
        color,
        roughness: 0.35,
        metalness: 0.15,
      });
      const mesh = new THREE.Mesh(geo, mat);
      const baseX = (Math.random() - 0.5) * 14;
      const baseY = (Math.random() - 0.5) * 8.5;
      mesh.position.set(
        baseX,
        baseY,
        (Math.random() - 0.5) * 7
      );
      mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
      const baseScale = 0.55 + Math.random() * 0.65;
      mesh.scale.setScalar(baseScale);
      scene.add(mesh);

      shapes.push({
        mesh,
        baseScale,
        speed: 0.6 + Math.random() * 1.2,
        offset: Math.random() * Math.PI * 2,
        baseX,
        baseY,
        vx: 0,
        vy: 0,
        pop: 0,
      });
    }
    shapesRef.current = shapes;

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

    const raycaster = new THREE.Raycaster();
    const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const hitPoint = new THREE.Vector3();
    let activeDrag: {
      item: ShapeItem;
      offsetX: number;
      offsetY: number;
      lastX: number;
      lastY: number;
      moved: boolean;
    } | null = null;

    const clientToRay = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      const ndc = new THREE.Vector2(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
      pointerRef.current.copy(ndc);
      raycaster.setFromCamera(ndc, camera);
      return raycaster;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const rc = clientToRay(e.clientX, e.clientY);
      if (!rc) return;
      const hits = rc.intersectObjects(shapes.map((s) => s.mesh));
      if (hits.length === 0) return;
      const hitMesh = hits[0].object as THREE.Mesh;
      const found = shapes.find((s) => s.mesh === hitMesh);
      if (!found) return;
      dragPlane.constant = -found.mesh.position.z;
      rc.ray.intersectPlane(dragPlane, hitPoint);
      found.pop = 0.55;
      found.vx = 0;
      found.vy = 0;
      activeDrag = {
        item: found,
        offsetX: found.baseX - hitPoint.x,
        offsetY: found.baseY - hitPoint.y,
        lastX: found.baseX,
        lastY: found.baseY,
        moved: false,
      };
      setDragging(true);
      try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    };

    const onPointerMove = (e: PointerEvent) => {
      const rc = clientToRay(e.clientX, e.clientY);
      if (!rc || !activeDrag) return;
      if (!rc.ray.intersectPlane(dragPlane, hitPoint)) return;
      const nextX = Math.max(-7.8, Math.min(7.8, hitPoint.x + activeDrag.offsetX));
      const nextY = Math.max(-4.6, Math.min(4.6, hitPoint.y + activeDrag.offsetY));
      const dx = nextX - activeDrag.lastX;
      const dy = nextY - activeDrag.lastY;
      if (Math.hypot(dx, dy) > 0.04) activeDrag.moved = true;
      const item = activeDrag.item;
      item.baseX = nextX;
      item.baseY = nextY;
      item.vx = Math.max(-0.9, Math.min(0.9, dx * 0.75));
      item.vy = Math.max(-0.9, Math.min(0.9, dy * 0.75));
      activeDrag.lastX = nextX;
      activeDrag.lastY = nextY;

      // Pushing other 3D shapes away when held shape collides with them
      for (const other of shapes) {
        if (other === item) continue;
        const ox = other.baseX - item.baseX;
        const oy = other.baseY - item.baseY;
        const dist = Math.hypot(ox, oy);
        const minDist = (item.baseScale + other.baseScale) * 1.15;
        if (dist > 0.001 && dist < minDist) {
          const push = (minDist - dist) * 0.35;
          other.vx += (ox / dist) * push + dx * 0.25;
          other.vy += (oy / dist) * push + dy * 0.25;
          other.pop = Math.max(other.pop, 0.35);
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!activeDrag) return;
      if (!activeDrag.moved) {
        activeDrag.item.pop = 1;
        setPopCount((c) => c + 1);
      }
      activeDrag = null;
      setDragging(false);
      try { canvas.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    const t0 = performance.now();
    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      raf = requestAnimationFrame(animate);

      const t = (performance.now() - t0) * 0.001;
      const activeMotion = !reducedRef.current && !pausedRef.current;

      shapes.forEach((s) => {
        const isHeld = activeDrag?.item === s;
        if (!isHeld && (Math.abs(s.vx) > 0.0005 || Math.abs(s.vy) > 0.0005)) {
          s.baseX += s.vx;
          s.baseY += s.vy;
          if (s.baseX > 7.8 || s.baseX < -7.8) {
            s.baseX = Math.max(-7.8, Math.min(7.8, s.baseX));
            s.vx *= -0.65;
          }
          if (s.baseY > 4.6 || s.baseY < -4.6) {
            s.baseY = Math.max(-4.6, Math.min(4.6, s.baseY));
            s.vy *= -0.65;
          }
          s.vx *= 0.93;
          s.vy *= 0.93;
        }
        if (activeMotion) {
          s.mesh.rotation.x += 0.009 * s.speed;
          s.mesh.rotation.y += 0.013 * s.speed;
          s.mesh.position.x = s.baseX;
          s.mesh.position.y = s.baseY + (isHeld ? 0 : Math.sin(t * s.speed + s.offset) * 0.25);
        } else {
          s.mesh.position.x = s.baseX;
          s.mesh.position.y = s.baseY;
        }

        const dx = s.mesh.position.x - pointerRef.current.x * 7.0;
        const dy = s.mesh.position.y - pointerRef.current.y * 4.5;
        const proximity = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / 4.2);

        if (s.pop > 0.01) {
          s.pop *= 0.9;
        } else {
          s.pop = 0;
        }

        const popScale = Math.sin(s.pop * Math.PI) * 0.65;
        s.mesh.scale.setScalar(s.baseScale + proximity * 0.35 + popScale + (isHeld ? 0.16 : 0));
      });

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      shapes.forEach((s) => {
        s.mesh.geometry.dispose();
        (s.mesh.material as THREE.Material).dispose();
      });
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'p') setPaused((p) => !p);
      else if (e.key.toLowerCase() === 'c') recolorShapes();
      else if (e.key.toLowerCase() === 'r') reshuffleShapes();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [recolorShapes, reshuffleShapes]);

  return (
    <section
      ref={containerRef}
      role="region"
      aria-label="Playful geometric 3D interface"
      onMouseMove={(e) => {
        const rect = containerRef.current?.getBoundingClientRect();
        if (!rect || !rect.width || !rect.height) return;
        pointerRef.current.set(
          ((e.clientX - rect.left) / rect.width - 0.5) * 2,
          -((e.clientY - rect.top) / rect.height - 0.5) * 2
        );
      }}
      style={{ width: '100%', minHeight: height }}
      className={`relative overflow-hidden bg-[#120d1e] text-white ${className}`}
    >
      <div className="absolute inset-0 z-0">
        <canvas
          ref={canvasRef}
          className={`w-full h-full block touch-none ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        />
      </div>

      <div className="relative z-10 flex min-h-[680px] flex-col justify-between p-6 md:p-10 pointer-events-none">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-mono tracking-[0.35em] uppercase text-[#ffc83d]">
              GEOMETRY LAB · COMP-389
            </p>
            <h2 className="mt-1.5 text-4xl md:text-6xl font-bold tracking-tight text-white">
              Playground
            </h2>
            <p className="mt-1.5 text-xs text-slate-300 max-w-sm">
              Hold and drag any 3D shape to push it across the screen, or tap to pop.
            </p>
          </div>

          <div className="pointer-events-auto flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="rounded-full border border-white/20 bg-[#1a132c]/80 px-3.5 py-1.5 text-[10px] font-mono uppercase tracking-widest text-white hover:border-[#00d2d3]"
            >
              [P] {paused ? 'Resume' : 'Pause'}
            </button>
            <button
              type="button"
              onClick={recolorShapes}
              className="rounded-full border border-white/20 bg-[#1a132c]/80 px-3.5 py-1.5 text-[10px] font-mono uppercase tracking-widest text-[#ffc83d] hover:border-[#ffc83d]"
            >
              [C] Recolor
            </button>
            <button
              type="button"
              onClick={reshuffleShapes}
              className="rounded-full border border-white/20 bg-[#1a132c]/80 px-3.5 py-1.5 text-[10px] font-mono uppercase tracking-widest text-[#ff6b35] hover:border-[#ff6b35]"
            >
              [R] Reshuffle
            </button>
          </div>
        </header>

        <footer className="flex flex-wrap items-center justify-between gap-4 text-[10px] font-mono uppercase tracking-[0.25em] text-slate-300">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#1a132c]/75 px-3.5 py-1.5">
            <span className="h-2 w-2 rounded-full bg-[#2ee59d]" />
            {reducedMotion ? 'STATIC' : paused ? 'PAUSED' : 'DRIFTING'} · POPS: {popCount}
          </div>
          <span>HOLD &amp; DRAG SHAPE TO PUSH · TAP TO POP · [P] [C] [R]</span>
        </footer>
      </div>
    </section>
  );
}
