import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

type NavItem = {
  id: string;
  label: string;
  hint: string;
  loadSpec: string;
  elevation: string;
};

// <----INSERT YOUR NAV LINKS----->
const ITEMS: NavItem[] = [
  { id: 'foundation', label: 'Foundation', hint: 'Load-bearing core systems', loadSpec: '42 MN · PILE MATRIX', elevation: '-14.0m' },
  { id: 'structure', label: 'Structure', hint: 'Beam & column framework', loadSpec: '28 MN · STEEL PORTAL', elevation: '+06.5m' },
  { id: 'envelope', label: 'Envelope', hint: 'Facade & cladding assembly', loadSpec: '1.1 W/m²K · TRIPLE GLAZE', elevation: '+22.0m' },
  { id: 'circulation', label: 'Circulation', hint: 'Vertical & horizontal flow', loadSpec: '4.5 m/s · CORE ATRIUM', elevation: '+34.0m' },
  { id: 'details', label: 'Details', hint: 'Millimetre-precision joints', loadSpec: '±0.5mm · MILLED TITANIUM', elevation: '+48.0m' },
];

// ── Three.js wireframe architectural structure ───────────────────────────
// <----INSERT YOUR NAV LINKS----->
function WireframeStructure({
  activeIndex,
  reduced,
  isScrollMode = false,
  scrollProgress = 0,
}: {
  activeIndex: number;
  reduced: boolean;
  isScrollMode?: boolean;
  scrollProgress?: number;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef<number>(activeIndex);
  const isScrollRef = useRef<boolean>(isScrollMode);
  const scrollRef = useRef<number>(scrollProgress);
  const [webglFallback, setWebglFallback] = useState(false);

  useEffect(() => {
    activeRef.current = activeIndex;
  }, [activeIndex]);

  useEffect(() => {
    isScrollRef.current = isScrollMode;
    scrollRef.current = scrollProgress;
  }, [isScrollMode, scrollProgress]);

  useEffect(() => {
    const el = hostRef.current;
    const canvas = canvasRef.current;
    if (!el || !canvas) return;

    let disposed = false;
    let raf = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];

    const getSize = () => ({
      w: Math.max(1, el.clientWidth || 640),
      h: Math.max(1, el.clientHeight || 340),
    });

    try {
      const { w, h } = getSize();
      // <----3D-DESIGN OF YOUR CHOICE----->
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 100);
      camera.position.set(0, 0.35, 6.2);

      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
      renderer.setSize(w, h, false);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

      // Blueprint floor grid
      // <----3D-DESIGN OF YOUR CHOICE----->
      const grid = new THREE.GridHelper(12, 24, 0x38bdf8, 0x172940);
      grid.position.y = -1.65;
      scene.add(grid);

      const beams: THREE.Mesh<THREE.BoxGeometry, THREE.MeshBasicMaterial>[] = [];
      const nodes: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>[] = [];
      const xOffsets = [-2.8, -1.4, 0, 1.4, 2.8];

      xOffsets.forEach((x, i) => {
        const height = 2.6 + (i % 2) * 0.7;
        // <----3D-DESIGN OF YOUR CHOICE----->
        const geo = new THREE.BoxGeometry(0.56, height, 0.56);
        const mat = new THREE.MeshBasicMaterial({
          color: 0x94a3b8,
          wireframe: true,
          transparent: true,
          opacity: 0.35,
        });
        geometries.push(geo);
        materials.push(mat);

        // <----3D-DESIGN OF YOUR CHOICE----->
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(x, 0, 0);
        mesh.rotation.z = Math.sin(i * 0.65) * 0.06;
        scene.add(mesh);
        beams.push(mesh);

        // <----3D-DESIGN OF YOUR CHOICE----->
        const nodeGeo = new THREE.SphereGeometry(0.08, 12, 12);
        const nodeMat = new THREE.MeshBasicMaterial({
          color: 0xff6b35,
          transparent: true,
          opacity: 0.85,
        });
        geometries.push(nodeGeo);
        materials.push(nodeMat);

        // <----3D-DESIGN OF YOUR CHOICE----->
        const node = new THREE.Mesh(nodeGeo, nodeMat);
        node.position.set(x, height / 2 + 0.18, 0);
        scene.add(node);
        nodes.push(node);
      });

      const pointer = new THREE.Vector2(0, 0);
      const onMove = (e: MouseEvent) => {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return;
        pointer.set(
          ((e.clientX - r.left) / r.width) * 2 - 1,
          -((e.clientY - r.top) / r.height) * 2 + 1
        );
      };
      el.addEventListener('mousemove', onMove);

      const onResize = () => {
        if (disposed || !renderer) return;
        const next = getSize();
        renderer.setSize(next.w, next.h, false);
        camera.aspect = next.w / next.h;
        camera.updateProjectionMatrix();
      };
      window.addEventListener('resize', onResize);

      const start = performance.now();
      const animate = (now: number) => {
        if (disposed || !renderer) return;
        const gl = renderer.getContext();
        if (gl && gl.isContextLost()) return;

        const t = reduced ? 0.4 : (now - start) * 0.001;
        const sp = scrollRef.current;
        const targetCamX = isScrollRef.current ? Math.sin(sp * Math.PI * 2) * 1.45 : pointer.x * 0.6;
        const targetCamY = isScrollRef.current ? 0.35 + (sp - 0.5) * 1.1 : 0.35 + pointer.y * 0.25;
        camera.position.x += (targetCamX - camera.position.x) * 0.18;
        camera.position.y += (targetCamY - camera.position.y) * 0.18;
        camera.position.z = isScrollRef.current ? 6.2 - Math.sin(sp * Math.PI) * 1.15 : 6.2;
        camera.lookAt(0, 0, 0);

        const sel = activeRef.current;
        beams.forEach((m, i) => {
          const isSel = i === sel;
          m.rotation.y = Math.sin(t * 0.6 + i * 0.8) * (isSel ? 0.35 : 0.14);
          m.material.color.setHex(isSel ? 0x38bdf8 : 0x94a3b8);
          m.material.opacity = isSel ? 0.78 : 0.28;
        });
        nodes.forEach((n, i) => {
          const isSel = i === sel;
          const s = isSel ? 1.65 + Math.sin(t * 3) * 0.25 : 0.9;
          n.scale.setScalar(s);
          n.material.color.setHex(isSel ? 0xff6b35 : 0x38bdf8);
          n.material.opacity = isSel ? 1 : 0.45;
        });

        renderer.render(scene, camera);
        if (!reduced) {
          raf = requestAnimationFrame(animate);
        }
      };

      animate(start);

      return () => {
        disposed = true;
        cancelAnimationFrame(raf);
        el.removeEventListener('mousemove', onMove);
        window.removeEventListener('resize', onResize);
        geometries.forEach((g) => g.dispose());
        materials.forEach((m) => m.dispose());
        grid.dispose();
        renderer?.dispose();
      };
    } catch {
      setWebglFallback(true);
      return () => {
        disposed = true;
        cancelAnimationFrame(raf);
      };
    }
  }, [reduced]);

  return (
    <div
      ref={hostRef}
      className="relative w-full h-full bg-[#09121e] rounded-xl border border-[#38bdf8]/20 overflow-hidden"
    >
      <canvas ref={canvasRef} className="w-full h-full block" />
      {webglFallback && (
        <div
          className="absolute inset-0 flex items-center justify-center text-xs font-mono text-[#38bdf8]"
          aria-hidden="true"
        >
          BLUEPRINT WIREFRAME FALLBACK
        </div>
      )}
    </div>
  );
}

export default function ArchitecturalSpatialNav() {
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const [active, setActive] = useState<string>('foundation');
  const [state, setState] = useState<'idle' | 'loading' | 'empty' | 'error'>('idle');
  const [focusIdx, setFocusIdx] = useState<number>(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!isScrollMode) return;
    const nextIdx = Math.min(ITEMS.length - 1, Math.floor(scrollProgress * ITEMS.length));
    setFocusIdx(nextIdx);
    setActive(ITEMS[nextIdx].id);
    if (state !== 'idle') setState('idle');
  }, [isScrollMode, scrollProgress, state]);

  const activeIdx = Math.max(
    0,
    ITEMS.findIndex((i) => i.id === active)
  );
  const currentItem = ITEMS[activeIdx] ?? ITEMS[0];

  const handleKey = useCallback(
    (e: KeyboardEvent<HTMLElement>) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        const next = (focusIdx + 1) % ITEMS.length;
        setFocusIdx(next);
        setActive(ITEMS[next].id);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const prev = (focusIdx - 1 + ITEMS.length) % ITEMS.length;
        setFocusIdx(prev);
        setActive(ITEMS[prev].id);
      } else if (e.key === 'Enter' || e.key === ' ') {
        if ((e.target as HTMLElement)?.tagName !== 'BUTTON' && (e.target as HTMLElement)?.tagName !== 'A') {
          e.preventDefault();
          setActive(ITEMS[focusIdx].id);
        }
      } else if (e.key === 'Escape') {
        setActive('foundation');
        setFocusIdx(0);
        setState('idle');
      }
    },
    [focusIdx]
  );

  const stateLabel = {
    idle: 'IDLE — structural baseline nominal',
    loading: 'LOADING — resolving structural trusses',
    empty: 'EMPTY — awaiting elevation anchors',
    error: 'ERROR — datum alignment drift',
  }[state];

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative min-h-[250vh] w-full overflow-x-clip bg-[#0b1420]' : 'relative w-full'}
    >
      <nav
        aria-label="Architectural spatial navigation"
        onKeyDown={handleKey}
        className={`${
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] py-4 overflow-hidden flex flex-col justify-center'
            : 'relative min-h-screen py-8'
        } w-full bg-[#0b1420] text-[#eef3f8] px-6 sm:px-10`}
      >
        <a
          href="#arch-spatial-detail"
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#ff6b35] focus:text-[#0b1420] focus:font-mono focus:text-xs focus:rounded"
        >
          Skip to structural specification
        </a>

        <div className={`max-w-6xl w-full mx-auto ${isScrollMode ? 'space-y-4' : 'space-y-6'}`}>
          {/* Three.js structure viewport */}
          <div className={`relative w-full ${isScrollMode ? 'h-[220px] sm:h-[245px]' : 'h-[300px] sm:h-[360px]'}`}>
            <WireframeStructure
              activeIndex={activeIdx}
              reduced={reduced}
              isScrollMode={isScrollMode}
              scrollProgress={scrollProgress}
            />
          <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-5 text-[10px] font-mono tracking-[0.22em] text-[#94a3b8]">
            <div className="flex justify-between w-full">
              <span className="border-l-2 border-[#ff6b35] pl-2.5 text-[#eef3f8]">
                GRID 0.0 / PRUSSIAN DATUM
              </span>
              <span className="text-[#38bdf8]">AXIS X / Y / Z</span>
            </div>
            <div className="flex justify-between w-full">
              <span>SCALE 1:100</span>
              <span className="border-r-2 border-[#ff6b35] pr-2.5 text-[#ff6b35] font-semibold">
                NODE {active.toUpperCase()} ({currentItem.elevation})
              </span>
            </div>
          </div>
        </div>

        {/* Bottom 2-column layout: Spatial Links + Live Specification */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {ITEMS.map((item, i) => {
              const isActive = item.id === active;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    setActive(item.id);
                    setFocusIdx(i);
                  }}
                  onMouseEnter={() => {
                    setActive(item.id);
                    setFocusIdx(i);
                  }}
                  onFocus={() => setFocusIdx(i)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative block px-5 py-4 rounded-xl border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff6b35] ${
                    isActive
                      ? 'bg-[#122235] border-[#ff6b35] text-[#eef3f8] shadow-[0_0_24px_rgba(255,107,53,0.16)]'
                      : 'bg-[#0f1b2b]/65 border-[#38bdf8]/15 text-[#94a3b8] hover:text-[#eef3f8] hover:border-[#38bdf8]/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] tracking-[0.2em] text-[#38bdf8]">
                      0{i + 1} · {item.elevation}
                    </span>
                    {isActive && (
                      <span className="w-2 h-2 rounded-full bg-[#ff6b35]" aria-hidden="true" />
                    )}
                  </div>
                  <span className="block text-base font-semibold tracking-tight mt-1 text-[#eef3f8]">
                    {item.label}
                  </span>
                  <span className="block text-[11px] font-mono text-[#94a3b8] mt-0.5">
                    {item.hint}
                  </span>
                </a>
              );
            })}
          </div>

          <main
            id="arch-spatial-detail"
            className="lg:col-span-5 rounded-xl border border-[#38bdf8]/20 bg-[#0f1b2b]/85 p-6 space-y-4"
          >
            <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.22em] uppercase text-[#94a3b8]">
              <span>SPECIFICATION</span>
              <span className="text-[#ff6b35]">{currentItem.loadSpec}</span>
            </div>

            {state === 'loading' ? (
              <div className="py-6 space-y-3" aria-busy="true">
                <div className="h-5 w-2/3 bg-[#38bdf8]/20 rounded animate-pulse" />
                <div className="h-4 w-full bg-[#38bdf8]/10 rounded animate-pulse" />
              </div>
            ) : state === 'empty' ? (
              <p className="py-6 font-mono text-xs text-[#94a3b8]">
                No structural members plotted for this slice.
              </p>
            ) : state === 'error' ? (
              <p className="py-6 font-mono text-xs text-[#ff6b35]">
                Datum drift detected on {currentItem.label} axis. Reset to recalibrate.
              </p>
            ) : (
              <div>
                <h2 className="text-3xl font-bold tracking-tight text-[#eef3f8]">
                  {currentItem.label}
                </h2>
                <p className="text-sm text-[#cbd5e1] leading-relaxed mt-2">
                  Structural navigation for{' '}
                  <span className="text-[#38bdf8] font-medium">{currentItem.hint}</span>.{' '}
                  Select any wireframe node or use arrow keys to inspect elevation tolerances.
                </p>
              </div>
            )}

            {/* State pills */}
            <div className="pt-4 border-t border-[#38bdf8]/15 space-y-2">
              <div className="flex flex-wrap gap-2 text-[10px] font-mono tracking-wider">
                {(['idle', 'loading', 'empty', 'error'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setState(s)}
                    aria-pressed={state === s}
                    className={`px-3 py-1.5 rounded border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff6b35] ${
                      state === s
                        ? 'bg-[#ff6b35] border-[#ff6b35] text-[#0b1420] font-bold'
                        : 'border-[#38bdf8]/20 text-[#94a3b8] hover:text-[#eef3f8] hover:border-[#38bdf8]/50'
                    }`}
                  >
                    {s.toUpperCase()}
                  </button>
                ))}
              </div>
              <p className="font-mono text-[10px] text-[#94a3b8]">{stateLabel}</p>
            </div>
          </main>
        </div>
      </div>
      </nav>
    </div>
  );
}

function useReducedMotion(): boolean {
  const [v, set] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const h = () => set(mq.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);
  return v;
}
