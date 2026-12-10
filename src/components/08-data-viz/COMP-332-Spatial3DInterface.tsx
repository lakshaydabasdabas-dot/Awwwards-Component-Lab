import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  Group,
  Line,
  LineBasicMaterial,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

/**
 * COMP-130 · 08-data-viz · Spatial and 3D interfaces
 *
 * A 3D spatial data visualisation built with Three.js. Floating data nodes
 * arranged in 3D space, each representing a metric, connected by lines whose
 * presence encodes relationships. Users can orbit/zoom and select nodes to
 * inspect detail.
 *
 * Features:
 *  - Three.js 3D scene with OrbitControls
 *  - Coloured box nodes; connector lines between related metrics
 *  - Node selection (click / keyboard) shows a detail panel
 *  - Loading / empty / error states
 *  - Keyboard support (arrow keys cycle nodes)
 *  - Responsive renderer on window resize
 *  - prefers-reduced-motion support (disables auto-float animation)
 */

type MetricNode = {
  id: string;
  label: string;
  value: number;
  color: number;
  position: [number, number, number];
};

// <----INSERT YOUR CHART DATA----->
const NODES: MetricNode[] = [
  { id: 'a', label: 'Throughput', value: 82, color: 0x22d3ee, position: [-2, 1, 0] },
  { id: 'b', label: 'Latency', value: 45, color: 0xa855f7, position: [2, 0.5, -1] },
  { id: 'c', label: 'Errors', value: 12, color: 0xfb7185, position: [-1.5, -1, 1] },
  { id: 'd', label: 'Users', value: 91, color: 0x34d399, position: [1, -0.5, 1] },
  { id: 'e', label: 'Cache', value: 67, color: 0xfbbf24, position: [0, 1.5, -2] },
];

// <----INSERT YOUR NAV LINKS----->
const LINKS = [
  ['a', 'b'],
  ['a', 'c'],
  ['b', 'd'],
  ['c', 'e'],
  ['d', 'e'],
  ['a', 'e'],
];

export function Spatial3DInterface() {
  const [state, setState] = useState<'idle' | 'loading' | 'empty' | 'error'>('idle');
  const [selectedId, setSelectedId] = useState<string | null>('a');
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerTargetRef = useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = useRef({ x: 0.5, y: 0.5 });
  const reducedMotion = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  const selectedIdRef = useRef<string | null>(selectedId);
  selectedIdRef.current = selectedId;

  const sceneRef = useRef<Scene | null>(null);
  const cameraRef = useRef<PerspectiveCamera | null>(null);
  const rendererRef = useRef<WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const nodeMeshes = useRef<Map<string, Mesh>>(new Map());
  const rafRef = useRef<number>(0);

  const node = useMemo(() => NODES.find((n) => n.id === selectedId) || NODES[0], [selectedId]);

  const handleKey = useCallback(
    (e: React.KeyboardEvent) => {
      if (state !== 'idle') return;
      const ids = NODES.map((n) => n.id);
      const cur = selectedId ? ids.indexOf(selectedId) : -1;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedId(ids[(cur + 1) % ids.length]);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedId(ids[(cur - 1 + ids.length) % ids.length]);
      }
    },
    [state, selectedId],
  );

  // Three.js setup + render loop
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas || state !== 'idle') return;

    const w = container.clientWidth || 640;
    const h = container.clientHeight || 420;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new Scene();
    scene.background = new Color(0x060911);
    sceneRef.current = scene;

    const camera = new PerspectiveCamera(45, w / h, 0.1, 100);
    camera.position.set(4, 2.8, 6.2);
    cameraRef.current = camera;

    const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(w, h, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    rendererRef.current = renderer;

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controlsRef.current = controls;

    const disposables: Array<{ dispose: () => void }> = [];
    // <----3D-DESIGN OF YOUR CHOICE----->
    const graphGroup = new Group();
    scene.add(graphGroup);

    // Create nodes
    NODES.forEach((n) => {
      const size = 0.34 + (n.value / 100) * 0.42;
      // <----3D-DESIGN OF YOUR CHOICE----->
      const geo = new BoxGeometry(size, size, size);
      const mat = new MeshBasicMaterial({ color: n.color });
      disposables.push(geo, mat);
      const mesh = new Mesh(geo, mat);
      mesh.position.set(...n.position);
      mesh.userData = { id: n.id, baseColor: n.color };
      graphGroup.add(mesh);
      nodeMeshes.current.set(n.id, mesh);
    });

    // Create links between connected nodes
    LINKS.forEach(([a, b]) => {
      const na = NODES.find((n) => n.id === a)!;
      const nb = NODES.find((n) => n.id === b)!;
      // <----3D-DESIGN OF YOUR CHOICE----->
      const lineGeo = new BufferGeometry().setFromPoints([
        new Vector3(...na.position),
        new Vector3(...nb.position),
      ]);
      const lineMat = new LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 });
      disposables.push(lineGeo, lineMat);
      graphGroup.add(new Line(lineGeo, lineMat));
    });

    const applyHighlight = (activeId: string | null) => {
      nodeMeshes.current.forEach((mesh, id) => {
        const mat = mesh.material as MeshBasicMaterial;
        const base = new Color(mesh.userData.baseColor as number);
        if (id === activeId) {
          mat.color.copy(base).lerp(new Color(0xffffff), 0.35);
          mesh.scale.setScalar(1.35);
        } else {
          mat.color.copy(base);
          mesh.scale.setScalar(1);
        }
      });
    };
    applyHighlight(selectedIdRef.current);

    let disposed = false;
    let time = 0;
    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      rafRef.current = requestAnimationFrame(animate);
      time += 0.014;
      if (!reducedMotion) {
        const target = pointerTargetRef.current;
        const smooth = smoothPointerRef.current;
        const tx = target.active ? target.x : 0.5;
        const ty = target.active ? target.y : 0.5;
        smooth.x += (tx - smooth.x) * 0.08;
        smooth.y += (ty - smooth.y) * 0.08;
        const px = smooth.x - 0.5;
        const py = smooth.y - 0.5;

        graphGroup.rotation.y = px * 0.34;
        graphGroup.rotation.x = py * 0.22;

        nodeMeshes.current.forEach((mesh, id) => {
          const n = NODES.find((x) => x.id === id)!;
          mesh.position.y = n.position[1] + Math.sin(time + n.position[0]) * 0.08;
          mesh.rotation.y = time * 0.35 + n.position[0] * 0.3 + px * 0.4;
          mesh.rotation.x = py * 0.35;
        });
      }
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      if (!container || disposed) return;
      const nw = container.clientWidth || 640;
      const nh = container.clientHeight || 420;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh, false);
    };
    window.addEventListener('resize', onResize);

    const onClick = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      const raycaster = new Raycaster();
      raycaster.setFromCamera(new Vector2(x, y), camera);
      const hits = raycaster.intersectObjects(Array.from(nodeMeshes.current.values()));
      if (hits.length > 0) {
        const id = (hits[0].object as Mesh).userData.id as string;
        setSelectedId(id);
      }
    };
    canvas.addEventListener('click', onClick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', onResize);
      canvas.removeEventListener('click', onClick);
      controls.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      sceneRef.current = null;
      cameraRef.current = null;
      rendererRef.current = null;
      controlsRef.current = null;
      nodeMeshes.current.clear();
    };
  }, [state, reducedMotion]);

  // Re-apply selection highlight when selectedId changes without recreating renderer
  useEffect(() => {
    if (state !== 'idle') return;
    nodeMeshes.current.forEach((mesh, id) => {
      const mat = mesh.material as MeshBasicMaterial;
      const base = new Color(mesh.userData.baseColor as number);
      if (id === selectedId) {
        mat.color.copy(base).lerp(new Color(0xffffff), 0.35);
        mesh.scale.setScalar(1.35);
      } else {
        mat.color.copy(base);
        mesh.scale.setScalar(1);
      }
    });
  }, [selectedId, state]);

  if (state === 'loading') {
    return (
      <section className="w-full min-h-[500px] bg-[#060911] flex flex-col items-center justify-center p-8" role="status" aria-live="polite">
        <div className="w-16 h-16 border-4 border-[#22d3ee] rounded-full border-t-transparent animate-[spin_1s_linear_infinite]" />
        <p className="mt-4 text-[#22d3ee] font-mono text-xs tracking-widest animate-pulse">INITIALISING SPATIAL RENDERER</p>
      </section>
    );
  }

  if (state === 'empty') {
    return (
      <section className="w-full min-h-[500px] bg-[#060911] flex flex-col items-center justify-center p-8 text-center" role="status" aria-live="polite">
        <div className="w-16 h-16 border-4 border-[#9ca3af] rounded-full mb-4" />
        <h3 className="text-xl font-bold text-[#fafafa] mb-2">No spatial data</h3>
        <p className="text-[#9ca3af] text-sm max-w-xs">The 3D interface requires metric nodes to visualise.</p>
        <button
          onClick={() => setState('idle')}
          className="mt-6 px-6 py-3 bg-[#22d3ee] text-[#060911] font-bold rounded-xl hover:scale-105 transition-transform"
        >
          LOAD SCENE
        </button>
      </section>
    );
  }

  if (state === 'error') {
    return (
      <section className="w-full min-h-[500px] bg-[#060911] flex flex-col items-center justify-center p-8 text-center" role="alert" aria-live="assertive">
        <div className="w-16 h-16 border-4 border-[#fb7185] rounded-full mb-4" />
        <h3 className="text-xl font-bold text-[#fb7185] mb-2">WebGL unavailable</h3>
        <p className="text-[#9ca3af] text-sm max-w-xs">Three.js spatial interface requires WebGL support.</p>
        <button
          onClick={() => setState('idle')}
          className="mt-6 px-6 py-3 bg-[#22d3ee] text-[#060911] font-bold rounded-xl hover:scale-105 transition-transform"
        >
          RETRY
        </button>
      </section>
    );
  }

  const updatePointer = (clientX: number, clientY: number, el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current = {
      x: Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (clientY - rect.top) / rect.height)),
      active: true,
    };
  };

  return (
    <section
      className="w-full min-h-[600px] bg-[#060911] text-[#f1f5f9] p-6 md:p-12 relative overflow-hidden"
      role="region"
      aria-label="Spatial 3D data interface"
      onKeyDown={handleKey}
      onPointerMove={(e) => updatePointer(e.clientX, e.clientY, e.currentTarget)}
      onMouseMove={(e) => updatePointer(e.clientX, e.clientY, e.currentTarget)}
      onPointerLeave={() => { pointerTargetRef.current.active = false; }}
      onMouseLeave={() => { pointerTargetRef.current.active = false; }}
    >
      <div className="absolute inset-0 z-0 pointer-events-none" aria-hidden="true">
        <div className="absolute top-1/3 left-1/4 w-64 h-64 bg-[#22d3ee]/15 rounded-full blur-[100px] animate-pulse" style={{ animationDuration: '10s' }} />
        <div className="absolute bottom-1/3 right-1/4 w-64 h-64 bg-[#a855f7]/15 rounded-full blur-[100px] animate-pulse" style={{ animationDuration: '12s', animationDelay: '-3s' }} />
      </div>

      <div className="relative z-10 flex flex-col lg:flex-row gap-8 h-full">
        {/* 3D canvas panel */}
        <div
          className="flex-1 min-h-[420px] lg:min-h-[480px] border border-[#22d3ee]/30 bg-[#060911] rounded-2xl relative overflow-hidden"
          ref={containerRef}
          tabIndex={0}
          aria-label="3D scene canvas"
          role="region"
        >
          <canvas ref={canvasRef} className="absolute inset-0 z-0 w-full h-full block" />
          <div className="absolute top-3 left-3 z-20 pointer-events-none flex items-center gap-2 bg-[#060911]/80 border border-white/10 px-2.5 py-1 rounded-lg backdrop-blur">
            <span className="w-2 h-2 rounded-full bg-[#22d3ee]" />
            <span className="text-[10px] font-mono text-[#22d3ee] tracking-widest">SPATIAL VIEW</span>
          </div>
          <div className="absolute bottom-3 left-3 z-20 pointer-events-none text-[10px] text-[#94a3b8] font-mono bg-[#060911]/70 px-2 py-0.5 rounded">
            Orbit to explore • click a node
          </div>
        </div>

        {/* Detail panel */}
        <div className="w-full lg:w-96 flex flex-col gap-4">
          <div className="border border-[#22d3ee]/40 bg-[#0b101b]/90 rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-3 h-3 rounded-full" style={{ background: `#${node.color.toString(16).padStart(6, '0')}` }} />
              <h3 className="text-xl font-bold text-[#f8fafc]">{node.label}</h3>
              <span className="ml-auto text-xs font-mono text-[#22d3ee]">NODE {node.id.toUpperCase()}</span>
            </div>
            <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden mb-4">
              <div className="h-full transition-all duration-300" style={{ width: `${node.value}%`, background: `#${node.color.toString(16).padStart(6, '0')}` }} />
            </div>
            <div className="grid grid-cols-2 gap-4 text-xs font-mono">
              <div>
                <span className="block text-[#94a3b8] mb-1">VALUE</span>
                <span className="text-[#f8fafc] font-bold">{node.value}</span>
              </div>
              <div>
                <span className="block text-[#94a3b8] mb-1">STATUS</span>
                <span className="text-[#34d399] font-bold">{node.value > 70 ? 'OPTIMAL' : 'NOMINAL'}</span>
              </div>
            </div>
            <p className="mt-4 text-[#94a3b8] text-[11px] leading-relaxed">
              Spatial position encodes metric magnitude in three dimensions.
              Orbit the view or click linked nodes to inspect relationships.
            </p>
          </div>

          <div className="border border-[#a855f7]/40 bg-[#0b101b]/90 rounded-2xl p-6">
            <h4 className="text-xs font-mono text-[#c084fc] mb-3 tracking-widest uppercase">linked metrics</h4>
            <ul className="space-y-2">
              {LINKS.filter(([a, b]) => a === node.id || b === node.id).map(([a, b]) => {
                const other = a === node.id ? b : a;
                const n = NODES.find((x) => x.id === other)!;
                return (
                  <li key={other}>
                    <button
                      onClick={() => setSelectedId(n.id)}
                      className="w-full flex items-center justify-between p-2 rounded border border-white/10 hover:border-[#22d3ee]/50 text-xs font-mono transition-colors"
                    >
                      <span className="text-[#cbd5e1]">{n.label}</span>
                      <span className="text-[#f8fafc]">{n.value}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>

      <p className="relative z-10 mt-6 text-[10px] text-[#94a3b8] font-mono tracking-widest uppercase text-center">
        Arrow keys cycle nodes • WebGL spatial render • reduced-motion disables float
      </p>
    </section>
  );
}

export default Spatial3DInterface;
