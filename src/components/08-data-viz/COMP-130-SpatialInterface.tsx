/// <reference types="vite/client" />
import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-130 — Spatial and 3D Interfaces
 * Palette: Obsidian Indigo (#06070A) + Mercury (#6366F1) + Violet accents
 * A spatial computing interface: orbital kinetic 3D card deck floating in a WebGL
 * void, GLSL depth-grid floor, raycast hover states, and interactive spatial controls.
 * Mounts instantly at frame 0 — zero props required.
 */

interface COMP130Props {
  className?: string;
  cardCount?: number;
}

// <----INSERT YOUR CHART DATA----->
const SENSORY_NODES = [
  { id: 0, name: 'SIGHT', index: '4.2', axisX: 72, axisY: 54, depth: 88 },
  { id: 1, name: 'SOUND', index: '8.9', axisX: 86, axisY: 68, depth: 94 },
  { id: 2, name: 'TOUCH', index: '1.4', axisX: 48, axisY: 82, depth: 76 },
];

// <----INSERT YOUR CHART DATA----->
export function COMP_130_SpatialInterface({
  className = '',
  cardCount = 8,
}: COMP130Props = {}): React.ReactElement {
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const [selectedNode, setSelectedNode] = useState(0);
  const [orbitPaused, setOrbitPaused] = useState(false);
  const [hoveredCardLabel, setHoveredCardLabel] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const theme = useMemo(() => ({
    bg: '#06070A',
    ink: '#F4F4F0',
    accent: '#6366F1',
    glow: '#A78BFA',
    panel: '#0E1428',
  }), []);

  const simRef = useRef({ orbitPaused, selectedNode, isScrollMode, scrollProgress: 0 });
  useEffect(() => {
    simRef.current.orbitPaused = orbitPaused;
    simRef.current.selectedNode = selectedNode;
    simRef.current.isScrollMode = isScrollMode;
    simRef.current.scrollProgress = scrollProgress;
  }, [orbitPaused, selectedNode, isScrollMode, scrollProgress]);

  useEffect(() => {
    if (!isScrollMode) return;
    const nextIdx = Math.min(
      SENSORY_NODES.length - 1,
      Math.floor(scrollProgress * SENSORY_NODES.length)
    );
    setSelectedNode(nextIdx);
  }, [isScrollMode, scrollProgress]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const { accent, glow, panel } = theme;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const w0 = Math.max(1, root.clientWidth);
    const h0 = Math.max(1, root.clientHeight);
    const camera = new THREE.PerspectiveCamera(48, w0 / h0, 0.1, 200);
    camera.position.set(0, 2.2, 8.6);
    camera.lookAt(0, 0, 0);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setReady(true);
      return;
    }

    renderer.setSize(w0, h0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    root.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.rotateSpeed = 0.5;
    controls.enableZoom = false;

    const ambient = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambient);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
    dirLight.position.set(5, 8, 5);
    scene.add(dirLight);

    const accentLight = new THREE.PointLight(accent, 2.2, 32);
    accentLight.position.set(-4, 2, -4);
    scene.add(accentLight);

    // ── GLSL depth-grid floor ──
    const gridVertex = `
      varying vec2 vUv;
      varying float vDepth;
      uniform float uTime;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){
        vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(hash(i+vec2(0.0,0.0)),hash(i+vec2(1.0,0.0)),f.x),
                   mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);
      }
      void main(){
        vUv = uv;
        vec3 pos = position;
        float n = noise(uv * 8.0 + uTime * 0.25) + noise(uv * 16.0 - uTime * 0.2) * 0.5;
        pos.z += n * 0.75;
        vDepth = clamp(n / 1.5, 0.0, 1.0);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `;
    const gridFragment = `
      varying vec2 vUv;
      varying float vDepth;
      uniform vec3 uColor;
      void main(){
        vec2 cell = min(fract(vUv * 26.0), 1.0 - fract(vUv * 26.0));
        float line = 1.0 - smoothstep(0.0, 0.045, min(cell.x, cell.y));
        float radialFade = 1.0 - smoothstep(0.25, 0.52, length(vUv - 0.5));
        vec3 col = mix(uColor, vec3(0.655, 0.545, 0.980), vDepth);
        gl_FragColor = vec4(col, line * radialFade * 0.55);
      }
    `;
    // <----3D-DESIGN OF YOUR CHOICE----->
    const floorGeo = new THREE.PlaneGeometry(36, 36, 64, 64);
    const floorMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(accent) },
      },
      vertexShader: gridVertex,
      fragmentShader: gridFragment,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -2.2;
    scene.add(floor);

    // ── Spatial card deck ──
    // <----INSERT YOUR CARD DESIGN----->
    const cardGeo = new THREE.BoxGeometry(1.45, 2.0, 0.09);
    const cards: THREE.Mesh[] = [];
    const labels = ['SIGHT', 'SOUND', 'TOUCH', 'VOICE', 'GESTURE', 'GAZE', 'HEART', 'MIND'];
    for (let i = 0; i < cardCount; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(panel),
        metalness: 0.75,
        roughness: 0.22,
        emissive: new THREE.Color(accent),
        emissiveIntensity: 0.16,
      });
      // <----INSERT YOUR CARD DESIGN----->
      const card = new THREE.Mesh(cardGeo, mat);
      const theta = (i / cardCount) * Math.PI * 2;
      const radius = 3.8 + (i % 3) * 0.85;
      card.position.set(Math.cos(theta) * radius, Math.sin(theta * 2) * 0.45 - 0.2, Math.sin(theta) * radius);
      card.userData = {
        theta,
        baseTheta: theta,
        radius,
        baseY: card.position.y,
        speed: 0.16 + (i % 4) * 0.04,
        phase: i * 0.85,
        label: labels[i % labels.length],
      };
      scene.add(card);
      cards.push(card);
    }

    // ── Floating particles ──
    const particleCount = 160;
    // <----3D-DESIGN OF YOUR CHOICE----->
    const particleGeo = new THREE.BufferGeometry();
    const particlePos = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount * 3; i += 3) {
      particlePos[i] = (Math.random() - 0.5) * 20;
      particlePos[i + 1] = (Math.random() - 0.5) * 10;
      particlePos[i + 2] = (Math.random() - 0.5) * 20;
    }
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePos, 3));
    // <----3D-DESIGN OF YOUR CHOICE----->
    const particleMat = new THREE.PointsMaterial({
      color: new THREE.Color(glow),
      size: 0.07,
      transparent: true,
      opacity: 0.65,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(-99, -99);
    let hoveredIndex = -1;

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

    const onPointerMove = (event: PointerEvent) => {
      const rect = root.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    };
    root.addEventListener('pointermove', onPointerMove);

    let disposed = false;
    let rafId = 0;
    let accumTime = 0;
    let lastTs = performance.now();

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const now = performance.now();
      const dt = Math.min((now - lastTs) / 1000, 0.1);
      lastTs = now;
      if (!prefersReduced && !simRef.current.orbitPaused) accumTime += dt;
      const t = prefersReduced ? 0.5 : accumTime;

      floorMat.uniforms.uTime.value = t;
      particles.rotation.y = t * 0.05;

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(cards, false);
      const nextHovered = hits.length > 0 ? cards.indexOf(hits[0].object as THREE.Mesh) : -1;
      if (nextHovered !== hoveredIndex) {
        hoveredIndex = nextHovered;
        setHoveredCardLabel(
          nextHovered >= 0 ? (cards[nextHovered].userData as { label: string }).label : null
        );
      }

      cards.forEach((c, i) => {
        const d = c.userData as {
          theta: number;
          baseTheta: number;
          radius: number;
          baseY: number;
          speed: number;
          phase: number;
        };
        if (simRef.current.isScrollMode) {
          d.theta = d.baseTheta + simRef.current.scrollProgress * Math.PI * 2.2;
        } else if (!prefersReduced && !simRef.current.orbitPaused) {
          d.theta += 0.012 * d.speed;
        }
        const x = Math.cos(d.theta) * d.radius;
        const z = Math.sin(d.theta) * d.radius;
        c.position.set(x, d.baseY + Math.sin(t * 1.1 + d.phase) * 0.3, z);
        c.lookAt(0, 0, 0);

        const activeHighlight = hoveredIndex === i || i % 3 === simRef.current.selectedNode;
        c.scale.setScalar(hoveredIndex === i ? 1.2 : activeHighlight ? 1.08 : 1.0);
        (c.material as THREE.MeshStandardMaterial).emissiveIntensity =
          hoveredIndex === i ? 0.65 : activeHighlight ? 0.32 : 0.12;
      });

      accentLight.position.x = Math.sin(t * 0.7) * 6;
      accentLight.position.z = Math.cos(t * 0.5) * 6;

      if (simRef.current.isScrollMode) {
        const sp = simRef.current.scrollProgress;
        const camAngle = sp * Math.PI * 1.65;
        const camRadius = 8.6 - Math.sin(sp * Math.PI) * 1.85;
        camera.position.set(
          Math.sin(camAngle) * camRadius * 0.55,
          2.2 + Math.cos(sp * Math.PI * 2) * 1.1,
          Math.cos(camAngle) * camRadius
        );
        camera.lookAt(0, 0, 0);
      } else {
        controls.update();
      }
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
      root.removeEventListener('pointermove', onPointerMove);
      controls.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      cardGeo.dispose();
      cards.forEach((c) => (c.material as THREE.Material).dispose());
      particleGeo.dispose();
      particleMat.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [theme, cardCount]);

  const activeNode = SENSORY_NODES[selectedNode];

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative min-h-[250vh] w-full overflow-x-clip bg-[#06070A]' : 'relative w-full'}
    >
      <section
        className={`${
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px]'
            : 'relative min-h-[700px]'
        } w-full overflow-hidden rounded-3xl bg-[#06070A] text-[#F4F4F0] border border-[#6366F1]/30 shadow-[0_30px_60px_-15px_rgba(99,102,241,0.15)] flex flex-col justify-between ${className}`}
        role="region"
        aria-label="Spatial 3D interface — orbital card deck"
        data-preview-ready={ready ? 'true' : 'false'}
      >
        <div ref={rootRef} className="absolute inset-0 w-full h-full z-0" />

        <div
          className={`relative z-10 max-w-6xl mx-auto w-full flex-1 flex flex-col justify-between pointer-events-none ${
            isScrollMode ? 'p-5 md:p-8' : 'p-6 md:p-12'
          }`}
        >
          <div className={`flex flex-col md:flex-row justify-between items-start md:items-end gap-6 ${isScrollMode ? 'mb-3' : 'mb-8'}`}>
          <div>
            <span className="inline-block px-3 py-1 rounded text-xs font-mono font-bold tracking-wider uppercase bg-[#6366F1]/15 text-[#A5B4FC] border border-[#6366F1]/40 mb-4">
              SPATIAL COMPUTING // {hoveredCardLabel ? `RAYCAST: ${hoveredCardLabel}` : 'VOID DECK'}
            </span>
            <h2 className="text-[clamp(2.2rem,5vw,3.8rem)] font-black tracking-tighter leading-[0.95] italic">
              ORBITAL<br />
              INTERFACE
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setOrbitPaused((p) => !p)}
            aria-pressed={orbitPaused}
            className="pointer-events-auto px-4 py-2 rounded-full border border-[#6366F1]/50 bg-[#0E1428]/80 text-xs font-mono font-bold uppercase tracking-widest text-[#A5B4FC] hover:bg-[#6366F1] hover:text-white transition-colors cursor-pointer"
          >
            {orbitPaused ? 'Resume orbit' : 'Lock orbit'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-[#06070A]/45 backdrop-blur-sm p-6 rounded-2xl border border-[#6366F1]/20">
          <div className="space-y-3.5">
            <div className="flex justify-between text-xs font-bold tracking-widest uppercase text-[#A5B4FC]">
              <span>Spatial Axis X</span>
              <span className="font-mono">{activeNode.axisX}%</span>
            </div>
            <div className="h-2 w-full bg-[#6366F1]/15 rounded-full overflow-hidden">
              <div className="h-full bg-[#6366F1] transition-all duration-500" style={{ width: `${activeNode.axisX}%` }} />
            </div>

            <div className="flex justify-between text-xs font-bold tracking-widest uppercase text-[#A78BFA]">
              <span>Spatial Axis Y</span>
              <span className="font-mono">{activeNode.axisY}%</span>
            </div>
            <div className="h-2 w-full bg-[#6366F1]/15 rounded-full overflow-hidden">
              <div className="h-full bg-[#A78BFA] transition-all duration-500" style={{ width: `${activeNode.axisY}%` }} />
            </div>

            <div className="flex justify-between text-xs font-bold tracking-widest uppercase text-[#C084FC]">
              <span>Depth Precision</span>
              <span className="font-mono">{activeNode.depth}%</span>
            </div>
            <div className="h-2 w-full bg-[#6366F1]/15 rounded-full overflow-hidden">
              <div className="h-full bg-[#C084FC] transition-all duration-500" style={{ width: `${activeNode.depth}%` }} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 items-center">
            <div>
              <div className="text-[11px] font-bold tracking-widest uppercase opacity-60">Active Deck</div>
              <div className="text-2xl font-mono font-bold mt-1">{cardCount}</div>
            </div>
            <div>
              <div className="text-[11px] font-bold tracking-widest uppercase opacity-60">Frame Target</div>
              <div className="text-2xl font-mono font-bold text-[#818CF8] mt-1">16.6ms</div>
            </div>
            <div>
              <div className="text-[11px] font-bold tracking-widest uppercase opacity-60">Channel</div>
              <div className="text-2xl font-mono font-bold text-[#F4F4F0] mt-1">{activeNode.name}</div>
            </div>
          </div>
        </div>

        <div className={`${isScrollMode ? 'mt-3' : 'mt-8'} grid grid-cols-1 md:grid-cols-3 gap-4 pointer-events-auto`}>
          {SENSORY_NODES.map((node, i) => {
            const selected = selectedNode === i;
            return (
              <button
                key={node.name}
                type="button"
                onClick={() => setSelectedNode(i)}
                aria-pressed={selected}
                className={`text-left rounded-xl p-5 backdrop-blur-md transition-all cursor-pointer border ${
                  selected
                    ? 'border-[#818CF8] bg-[#6366F1]/20 shadow-[0_0_24px_-6px_rgba(99,102,241,0.5)]'
                    : 'border-[#6366F1]/30 bg-[#0E1428]/70 hover:border-[#6366F1]/70'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#6366F1]" aria-hidden="true" />
                  <span className="font-mono text-[10px] uppercase tracking-widest text-[#A5B4FC]">
                    {node.name}
                  </span>
                </div>
                <div className="font-mono text-xs opacity-60 uppercase tracking-widest mb-1">NODE {i + 1}</div>
                <div className="text-[clamp(1.5rem,3vw,2rem)] font-black tabular-nums">{node.index}</div>
                <div className="mt-1.5 text-xs opacity-65">Spatial depth index</div>
              </button>
            );
          })}
        </div>

        <div className={`${isScrollMode ? 'mt-3 pt-2' : 'mt-6 pt-3'} flex flex-wrap justify-between items-center text-xs font-mono tracking-widest text-[#A5B4FC]/65`}>
          <span>
            {isScrollMode
              ? 'COMP-130 · SCROLL ORBITAL DECK & TELEMETRY'
              : 'COMP-130 · SPATIAL 3D INTERFACE · DRAG TO ORBIT'}
          </span>
          <span>RAYCASTER ACTIVE</span>
        </div>
      </div>
      </section>
    </div>
  );
}

export default COMP_130_SpatialInterface;
