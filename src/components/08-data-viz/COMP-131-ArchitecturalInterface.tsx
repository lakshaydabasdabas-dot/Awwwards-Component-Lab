/// <reference types="vite/client" />
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

/**
 * COMP-131 — Architectural Interface
 * Palette: Mineral Stone (#EAE8E3 bg / #141413 ink / #C85A32 accent / terracotta)
 * An isometric architectural data city: extruded building blocks with blueprint edges in Three.js,
 * terracotta cutaway section plane, floor-plan grid, and interactive density/block selection.
 * Mounts instantly at frame 0 — zero props required.
 */

export interface COMP131Props {
  className?: string;
  density?: 'sparse' | 'dense' | 'vertical';
}

type DensityMode = 'sparse' | 'dense' | 'vertical';

// <----INSERT YOUR CHART DATA----->
const BLOCK_METRICS = [
  { id: 0, label: 'BLOCK 1', height: '12.4m', zone: 'ZONE 1 · 82%' },
  { id: 1, label: 'BLOCK 2', height: '28.9m', zone: 'ZONE 2 · 64%' },
  { id: 2, label: 'BLOCK 3', height: '44.1m', zone: 'ZONE 3 · 91%' },
  { id: 3, label: 'BLOCK 4', height: '61.7m', zone: 'ZONE 4 · 76%' },
];

// <----INSERT YOUR CHART DATA----->
const FACADE_BY_DENSITY: Record<DensityMode, string> = {
  sparse: '#E2DCCF',
  dense: '#D9D0BD',
  vertical: '#D0C5AE',
};

// <----INSERT YOUR CHART DATA----->
export function COMP_131_ArchitecturalInterface({
  className = '',
  density = 'dense',
}: COMP131Props = {}): React.ReactElement {
  const rootRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [activeDensity, setActiveDensity] = useState<DensityMode>(density);
  const [selectedBlock, setSelectedBlock] = useState(2);

  useEffect(() => {
    setActiveDensity(density);
  }, [density]);

  const simRef = useRef({ density: activeDensity, selectedBlock });
  const pointerTargetRef = useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = useRef({ x: 0.5, y: 0.5 });
  useEffect(() => {
    simRef.current.density = activeDensity;
    simRef.current.selectedBlock = selectedBlock;
  }, [activeDensity, selectedBlock]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#EAE8E3');
    scene.fog = new THREE.FogExp2('#EAE8E3', 0.016);

    const w0 = Math.max(1, root.clientWidth);
    const h0 = Math.max(1, root.clientHeight);
    const camera = new THREE.PerspectiveCamera(40, w0 / h0, 0.1, 160);
    camera.position.set(14, 10.5, 16);
    camera.lookAt(0, 1.5, 0);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    } catch {
      setReady(true);
      return;
    }

    renderer.setSize(w0, h0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    root.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.rotateSpeed = 0.55;
    controls.enableZoom = false;
    controls.target.set(0, 1.4, 0);

    const ambient = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambient);

    const sun = new THREE.DirectionalLight(0xfffaf2, 0.95);
    sun.position.set(10, 14, 8);
    scene.add(sun);

    const fill = new THREE.DirectionalLight(0xeae8e3, 0.4);
    fill.position.set(-10, 5, -8);
    scene.add(fill);

    const accentLight = new THREE.PointLight('#C85A32', 1.4, 28);
    accentLight.position.set(0, 6, 0);
    scene.add(accentLight);

    // ── Floor plan grid ──
    // <----3D-DESIGN OF YOUR CHOICE----->
    const gridHelper = new THREE.GridHelper(36, 36, 0xb8b2a6, 0xd8d3c8);
    gridHelper.position.y = 0.01;
    scene.add(gridHelper);

    // ── Architectural section plane (terracotta cutaway) ──
    // <----3D-DESIGN OF YOUR CHOICE----->
    const sectionGeo = new THREE.PlaneGeometry(24, 18);
    const sectionMat = new THREE.MeshBasicMaterial({
      color: 0xc85a32,
      transparent: true,
      opacity: 0.11,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const section = new THREE.Mesh(sectionGeo, sectionMat);
    section.rotation.x = -Math.PI / 2;
    section.position.set(0, 3.8, 0);
    scene.add(section);

    // ── Deterministic isometric building massing clusters ──
    const buildings: THREE.Mesh[] = [];
    const edgeGeos: THREE.EdgesGeometry[] = [];
    const edgeMats: THREE.LineBasicMaterial[] = [];
    // <----3D-DESIGN OF YOUR CHOICE----->
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const unitEdges = new THREE.EdgesGeometry(boxGeo);
    edgeGeos.push(unitEdges);

    const totalBlocks = 28;
    for (let i = 0; i < totalBlocks; i++) {
      const col = i % 7;
      const row = Math.floor(i / 7);
      const jitterX = Math.sin(i * 1.9) * 0.65;
      const jitterZ = Math.cos(i * 2.3) * 0.65;
      const w = 1.2 + ((i * 7) % 5) * 0.25;
      const d = 1.2 + ((i * 3) % 5) * 0.25;
      const baseH = 1.5 + ((i * 11) % 7) * 0.85;
      const cluster = i % 4;

      // <----3D-DESIGN OF YOUR CHOICE----->
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(FACADE_BY_DENSITY[simRef.current.density]),
        metalness: 0.12,
        roughness: 0.82,
      });

      // <----3D-DESIGN OF YOUR CHOICE----->
      const mesh = new THREE.Mesh(boxGeo, mat);
      const px = (col - 3) * 2.75 + jitterX;
      const pz = (row - 1.5) * 3.1 + jitterZ;
      mesh.position.set(px, baseH * 0.5, pz);
      mesh.scale.set(w, baseH, d);

      // <----3D-DESIGN OF YOUR CHOICE----->
      const lineMat = new THREE.LineBasicMaterial({
        color: 0x141413,
        transparent: true,
        opacity: 0.22,
      });
      edgeMats.push(lineMat);
      mesh.add(new THREE.LineSegments(unitEdges, lineMat));

      mesh.userData = {
        index: i,
        cluster,
        w,
        d,
        baseH,
        curH: baseH,
        phase: i * 0.45,
      };
      scene.add(mesh);
      buildings.push(mesh);
    }

    const syncSize = () => {
      const w = Math.max(1, root.clientWidth);
      const h = Math.max(1, root.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncSize) : null;
    ro?.observe(root);
    window.addEventListener('resize', syncSize);

    let disposed = false;
    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = prefersReduced ? 0.4 : clock.getElapsedTime();
      const { density: curDensity, selectedBlock: selCluster } = simRef.current;
      const baseFacade = FACADE_BY_DENSITY[curDensity];

      const pTarget = pointerTargetRef.current;
      const pSmooth = smoothPointerRef.current;
      const tx = pTarget.active ? pTarget.x : 0.5;
      const ty = pTarget.active ? pTarget.y : 0.5;
      const lerp = prefersReduced ? 1 : 0.1;
      pSmooth.x += (tx - pSmooth.x) * lerp;
      pSmooth.y += (ty - pSmooth.y) * lerp;
      const px = prefersReduced ? 0 : pSmooth.x - 0.5;
      const py = prefersReduced ? 0 : pSmooth.y - 0.5;

      let targetSectionY = 3.6;
      buildings.forEach((b) => {
        const u = b.userData as {
          index: number;
          cluster: number;
          w: number;
          d: number;
          baseH: number;
          curH: number;
          phase: number;
        };
        const isSparseHidden = curDensity === 'sparse' && u.index % 2 === 1;
        const densityScale = isSparseHidden ? 0.12 : curDensity === 'vertical' ? 1.48 : 1.0;
        const isSelectedCluster = u.cluster === selCluster;
        const breath = prefersReduced ? 0 : Math.sin(t * 1.4 + u.phase) * (isSelectedCluster ? 0.14 : 0.04);
        const targetH = Math.max(0.18, u.baseH * densityScale * (isSelectedCluster ? 1.18 : 1.0) + breath);

        u.curH += (targetH - u.curH) * 0.1;
        b.scale.set(u.w, u.curH, u.d);
        b.position.y = u.curH * 0.5;
        if (isSelectedCluster) targetSectionY = Math.max(targetSectionY, u.curH * 0.72);

        const m = b.material as THREE.MeshStandardMaterial;
        m.color.set(isSelectedCluster ? '#C85A32' : baseFacade);
        m.emissive.set(isSelectedCluster ? '#C85A32' : '#000000');
        m.emissiveIntensity = isSelectedCluster ? 0.18 : 0;
      });

      section.position.y += (Math.min(7.5, targetSectionY) - section.position.y) * 0.18;
      scene.rotation.y = px * 0.18;
      scene.rotation.x = py * 0.18;
      accentLight.position.x = Math.sin(t * 0.5) * 4.5 + px * 7.5;
      accentLight.position.z = Math.cos(t * 0.4) * 4.5 + py * 7.5;

      controls.update();
      renderer.render(scene, camera);
      if (!prefersReduced) {
        rafId = requestAnimationFrame(animate);
      }
    };
    animate();
    setReady(true);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', syncSize);
      controls.dispose();
      boxGeo.dispose();
      edgeGeos.forEach((g) => g.dispose());
      edgeMats.forEach((m) => m.dispose());
      buildings.forEach((b) => (b.material as THREE.Material).dispose());
      sectionGeo.dispose();
      sectionMat.dispose();
      gridHelper.geometry.dispose();
      (Array.isArray(gridHelper.material) ? gridHelper.material : [gridHelper.material]).forEach((m) => m.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  const currentMetric = BLOCK_METRICS[selectedBlock];

  const handlePointerMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current.x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    pointerTargetRef.current.y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    pointerTargetRef.current.active = true;
  };

  const handlePointerLeave = () => {
    pointerTargetRef.current.active = false;
  };

  return (
    <section
      className={`
        relative min-h-[680px] w-full overflow-hidden rounded-3xl bg-[#EAE8E3] text-[#141413]
        border border-[#C85A32]/30 shadow-[0_30px_60px_-15px_rgba(200,90,50,0.12)] flex flex-col justify-between
        ${className}
      `}
      role="region"
      aria-label="Architectural isometric data city"
      data-preview-ready={ready ? 'true' : 'false'}
      onPointerMove={handlePointerMove}
      onMouseMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onMouseLeave={handlePointerLeave}
    >
      <div ref={rootRef} className="absolute inset-0 w-full h-full z-0" />

      <div className="relative z-10 p-6 md:p-10 max-w-6xl mx-auto w-full flex-1 flex flex-col justify-between pointer-events-none">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
          <div>
            <span className="inline-block px-3 py-1 rounded text-[11px] font-mono font-bold tracking-wider uppercase bg-[#C85A32]/15 text-[#C85A32] border border-[#C85A32]/40 mb-3">
              MINERAL STONE // PLAN SECTION · DRAG TO ORBIT
            </span>
            <h2 className="text-[clamp(2rem,4.5vw,3.3rem)] font-black tracking-tighter leading-[0.95] italic">
              ARCHITECTURAL<br />
              SITE PLAN
            </h2>
          </div>

          <div className="flex items-center gap-2 pointer-events-auto" role="group" aria-label="Massing density mode">
            {(['sparse', 'dense', 'vertical'] as const).map((mode) => {
              const active = activeDensity === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setActiveDensity(mode)}
                  aria-pressed={active}
                  className={`px-3.5 py-1.5 rounded-full text-[11px] font-mono font-bold uppercase tracking-wider border cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#C85A32] text-[#EAE8E3] border-[#C85A32]'
                      : 'bg-[#FFFFFF]/65 text-[#141413] border-[#C85A32]/35 hover:border-[#C85A32]'
                  }`}
                >
                  {mode}
                </button>
              );
            })}
          </div>
        </div>

        <div className="my-auto py-4 space-y-5">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pointer-events-auto">
            {BLOCK_METRICS.map((blk, i) => {
              const selected = selectedBlock === i;
              return (
                <button
                  key={blk.label}
                  type="button"
                  onClick={() => setSelectedBlock(i)}
                  aria-pressed={selected}
                  className={`text-left rounded-xl p-4 backdrop-blur-sm transition-all cursor-pointer border ${
                    selected
                      ? 'border-[#C85A32] bg-[#FFFFFF]/70 shadow-[0_12px_28px_-10px_rgba(200,90,50,0.35)]'
                      : 'border-[#C85A32]/25 bg-[#FFFFFF]/55 hover:border-[#C85A32]/65'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2.5">
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${selected ? 'bg-[#C85A32]' : 'bg-[#C85A32]/45'}`}
                      aria-hidden="true"
                    />
                    <span className="font-mono text-[10px] uppercase tracking-widest text-[#C85A32] font-bold">
                      {blk.zone}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] opacity-65 uppercase tracking-widest mb-0.5">{blk.label}</div>
                  <div className="text-[clamp(1.4rem,2.5vw,1.9rem)] font-black tabular-nums">{blk.height}</div>
                  <div className="mt-1 text-xs opacity-60">Floor area index</div>
                </button>
              );
            })}
          </div>

          <div>
            <div className="flex justify-between items-end mb-2">
              <div className="text-[11px] font-mono font-bold tracking-widest uppercase text-[#141413]/75">
                Section A–A′ — Material Gradient ({currentMetric.label})
              </div>
              <div className="text-[11px] font-mono text-[#141413]/60">1:200 scale · stone façade</div>
            </div>
            <div className="h-16 w-full rounded-xl border border-[#C85A32]/30 bg-gradient-to-r from-[#EAE8E3]/70 via-[#FFFFFF]/65 to-[#C9B7A3]/70 backdrop-blur-sm overflow-hidden relative">
              <div
                className="absolute left-0 top-0 h-full bg-[#C85A32]/20 transition-all duration-500"
                style={{ width: `${30 + selectedBlock * 18}%` }}
              />
              <div className="absolute inset-0 flex items-center justify-between px-5 pointer-events-none font-mono text-xs font-bold text-[#141413]/70">
                <span>ELEVATION DATUM · {currentMetric.height}</span>
                <span>SECTION CUT · {activeDensity.toUpperCase()}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-2 flex flex-wrap justify-between items-center text-[11px] font-mono tracking-widest text-[#C85A32]/85">
          <span>COMP-131 · ARCHITECTURAL INTERFACE · THREE.JS ISOMETRIC</span>
          <span>ACTIVE: {currentMetric.label} ({currentMetric.height})</span>
        </div>
      </div>
    </section>
  );
}

export default COMP_131_ArchitecturalInterface;
