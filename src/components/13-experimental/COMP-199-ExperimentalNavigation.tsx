import * as React from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/* ============================================================================
   COMP-199 ExperimentalNavigation — Swiss Ivory / Vermilion (#F5F3EE / #FF3B00)
   Museum-grade full-viewport kinetic node-graph navigation. A living
   constellation of ~56 spatial nodes linked by spring-physics edges that
   respond to cursor proximity, with magnetic hover choreography and full
   ARIA keyboard navigation. No dead space: the WebGL canvas fills the
   viewport and the UI composited over it is art-directed to the edges.
   ============================================================================ */

interface COMP199Props {
  className?: string;
  reducedMotion?: boolean;
}

// <----INSERT YOUR NAV LINKS----->
const NAV_ITEMS = [
  { id: 'works', label: 'Works', hint: 'Selected projects' },
  { id: 'studio', label: 'Studio', hint: 'About the practice' },
  { id: 'research', label: 'Research', hint: 'Ongoing experiments' },
  { id: 'contact', label: 'Contact', hint: 'Get in touch' },
] as const;

const NODE_COUNT = 56;

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function COMP199_ExperimentalNavigation({
  className = '',
  reducedMotion = false,
}: COMP199Props) {
  const sectionRef = React.useRef<HTMLElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const rafRef = React.useRef<number>(0);
  const pointer = React.useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const hoveredNavRef = React.useRef<number>(-1);
  const [activeIndex, setActiveIndex] = React.useState<number>(0);
  const [hoveredNav, setHoveredNav] = React.useState<number>(-1);
  const previewReadyRef = React.useRef<boolean>(false);
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollProgress = useScrollProgress(sectionRef, isScrollMode);
  const scrollRef = React.useRef(0);
  const isScrollRef = React.useRef(isScrollMode);
  scrollRef.current = scrollProgress;
  isScrollRef.current = isScrollMode;

  React.useEffect(() => {
    if (!isScrollMode) return;
    setActiveIndex(Math.min(NAV_ITEMS.length - 1, Math.floor(scrollProgress * (NAV_ITEMS.length - 0.001))));
  }, [isScrollMode, scrollProgress]);

  React.useEffect(() => {
    hoveredNavRef.current = hoveredNav;
  }, [hoveredNav]);

  React.useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    let disposed = false;
    const isReduced =
      reducedMotion ||
      (typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    /* ---------- Scene ---------- */
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf5f3ee);
    scene.fog = new THREE.FogExp2(0xf5f3ee, 0.032);

    const w0 = el.clientWidth || 800;
    const h0 = el.clientHeight || 620;
    const camera = new THREE.PerspectiveCamera(50, w0 / h0, 0.1, 120);
    camera.position.set(0, 0, 13.5);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(w0, h0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0xf5f3ee, 1);
    const canvas = renderer.domElement;
    canvas.style.position = 'absolute';
    canvas.style.inset = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.zIndex = '0';
    canvas.style.pointerEvents = 'none';
    el.appendChild(canvas);

    /* ---------- Lights ---------- */
    const ambient = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambient);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.4);
    keyLight.position.set(6, 10, 8);
    scene.add(keyLight);
    const rim = new THREE.DirectionalLight(0xff3b00, 1.1);
    rim.position.set(-6, -4, 6);
    scene.add(rim);
    const fill = new THREE.DirectionalLight(0x222222, 0.45);
    fill.position.set(0, -8, 4);
    scene.add(fill);

    /* ---------- Node graph ---------- */
    // <----3D-DESIGN OF YOUR CHOICE----->
    const nodeGeo = new THREE.IcosahedronGeometry(0.16, 1);
    const nodeMats = Array.from({ length: 4 }, (_, i) => {
      const t = i / 3;
      return new THREE.MeshStandardMaterial({
        color: new THREE.Color().setHSL(0.03 + t * 0.02, 0.88, 0.42 + t * 0.12),
        emissive: new THREE.Color().setHSL(0.03, 0.9, 0.14),
        emissiveIntensity: 0.45,
        roughness: 0.24,
        metalness: 0.65,
      });
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const lineGeo = new THREE.BufferGeometry();
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x111111,
      transparent: true,
      opacity: 0.36,
      vertexColors: true,
    });
    const lines = new THREE.LineSegments(lineGeo, lineMat);
    scene.add(lines);

    const positions: THREE.Vector3[] = [];
    const velocities: THREE.Vector3[] = [];
    const bases: THREE.Vector3[] = [];
    const nodes: THREE.Mesh[] = [];

    const phi = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < NODE_COUNT; i++) {
      const theta = phi * i;
      const y = (i / (NODE_COUNT - 1)) * 2 - 1;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;
      const pos = new THREE.Vector3(x * 4.5, y * 4.2, z * 4.2);
      positions.push(pos);
      bases.push(pos.clone());
      velocities.push(new THREE.Vector3());

      // <----3D-DESIGN OF YOUR CHOICE----->
      const node = new THREE.Mesh(nodeGeo, nodeMats[i % nodeMats.length]);
      node.position.copy(pos);
      node.userData = { index: i, base: pos.clone() };
      scene.add(node);
      nodes.push(node);
    }

    /* connect each node to its 3 nearest neighbours (all positions exist now) */
    const targets: number[][] = [];
    const linePos: number[] = [];
    const lineColors: number[] = [];
    for (let i = 0; i < NODE_COUNT; i++) {
      const k: { j: number; d: number }[] = [];
      for (let j = 0; j < NODE_COUNT; j++) {
        if (j === i) continue;
        k.push({ j, d: positions[i].distanceTo(positions[j]) });
      }
      k.sort((a, b) => a.d - b.d);
      const nearest = k.slice(0, 3).map((c) => c.j);
      targets.push(nearest);
      for (const j of nearest) {
        linePos.push(positions[i].x, positions[i].y, positions[i].z);
        linePos.push(positions[j].x, positions[j].y, positions[j].z);
        const t = i / NODE_COUNT;
        lineColors.push(0.18 + t * 0.45, 0.08, 0.04);
        lineColors.push(0.18 + t * 0.45, 0.08, 0.04);
      }
    }
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePos, 3));
    lineGeo.setAttribute('color', new THREE.Float32BufferAttribute(lineColors, 3));

    /* ---------- Interaction ---------- */
    const mouse = new THREE.Vector2(99, 99);
    const raycaster = new THREE.Raycaster();
    let hitIndex = -1;

    const onPointerMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.current.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      mouse.x = pointer.current.x;
      mouse.y = pointer.current.y;
    };
    el.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      const w = el.clientWidth || 800;
      const h = el.clientHeight || 620;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();

    const stepFrame = () => {
      const t = clock.getElapsedTime();
      const isScroll = isScrollRef.current;
      const sp = scrollRef.current;

      if (!isScroll && mouse.x <= 1 && mouse.x >= -1) {
        raycaster.setFromCamera(mouse, camera);
        const intersects = raycaster.intersectObjects(nodes);
        hitIndex = intersects.length
          ? (intersects[0].object as THREE.Mesh).userData.index
          : -1;
      }

      const activeCluster = hoveredNavRef.current;
      const clusterIndex = isScroll
        ? Math.min(NAV_ITEMS.length - 1, Math.floor(sp * (NAV_ITEMS.length - 0.001)))
        : activeCluster;

      for (let i = 0; i < NODE_COUNT; i++) {
        const pos = positions[i];
        const vel = velocities[i];
        const base = bases[i];

        vel.x += (base.x - pos.x) * 0.06;
        vel.y += (base.y - pos.y) * 0.06;
        vel.z += (base.z - pos.z) * 0.06;

        if (!isReduced) {
          pos.x += Math.sin(t * 0.8 + i) * 0.014;
          pos.y += Math.cos(t * 0.6 + i * 0.7) * 0.011;
          pos.z += Math.sin(t * 0.5 - i * 0.5) * 0.013;
        }

        const focusX = isScroll ? Math.cos(sp * Math.PI * 2) * 0.45 : mouse.x;
        const focusY = isScroll ? Math.sin(sp * Math.PI * 1.5) * 0.45 : mouse.y;
        const distToMouse = Math.hypot(focusX - pos.x / 10, focusY - pos.y / 10);
        if (distToMouse < 0.5) {
          const force = (0.5 - distToMouse) * 0.05;
          vel.x += (pos.x - focusX * 10) * force * 0.12;
          vel.y += (pos.y - focusY * 10) * force * 0.12;
        }
        if (i === hitIndex && !isReduced && !isScroll) {
          vel.x += (0 - pos.x) * 0.05;
          vel.y += (3.5 - pos.y) * 0.05;
          vel.z += (-1.5 - pos.z) * 0.05;
        }

        vel.multiplyScalar(0.92);
        pos.add(vel);
        nodes[i].position.copy(pos);
        if (!isReduced) {
          nodes[i].position.y += Math.sin(t * 2 + i) * 0.04;
        }

        const isClusterActive = clusterIndex >= 0 && i % NAV_ITEMS.length === clusterIndex;
        if (i === hitIndex || isClusterActive) {
          nodes[i].scale.setScalar(1.6);
        } else {
          nodes[i].scale.setScalar(1 + (isReduced ? 0 : Math.sin(t * 3 + i * 0.5) * 0.08));
        }
      }

      /* update edge geometry from current positions using vertex indices */
      const posAttr = lineGeo.attributes.position as THREE.BufferAttribute;
      let vIdx = 0;
      for (let i = 0; i < NODE_COUNT; i++) {
        const p = positions[i];
        for (const j of targets[i]) {
          const pj = positions[j];
          posAttr.setXYZ(vIdx, p.x, p.y, p.z);
          posAttr.setXYZ(vIdx + 1, pj.x, pj.y, pj.z);
          vIdx += 2;
        }
      }
      posAttr.needsUpdate = true;

      if (isScroll) {
        const ang = sp * Math.PI * 1.4;
        camera.position.set(Math.sin(ang) * 4.5, (0.5 - sp) * 2.5, 13.5 - sp * 3.8);
      } else {
        camera.position.set(0, 0, 13.5);
      }
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
      if (!previewReadyRef.current && containerRef.current) {
        previewReadyRef.current = true;
        containerRef.current.setAttribute('data-preview-ready', 'true');
      }
    };

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      stepFrame();
      rafRef.current = requestAnimationFrame(animate);
    };

    if (isReduced) {
      stepFrame();
    } else {
      rafRef.current = requestAnimationFrame(animate);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      el.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      if (canvas.parentNode === el) {
        el.removeChild(canvas);
      }
      renderer.dispose();
      nodeGeo.dispose();
      nodeMats.forEach((m) => m.dispose());
      lineGeo.dispose();
      lineMat.dispose();
    };
  }, [reducedMotion]);

  /* ---------- Keyboard ARIA navigation ---------- */
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % NAV_ITEMS.length);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + NAV_ITEMS.length) % NAV_ITEMS.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const item = NAV_ITEMS[activeIndex];
      window.location.href =
        item.id === 'contact'
          ? 'mailto:hello@studio.example'
          : `/${item.id}`;
    }
  };

  const scrollPct = String(Math.round(scrollProgress * 100)).padStart(2, '0');

  return (
    <section
      ref={sectionRef}
      className={`relative w-full bg-[#f5f3ee] text-[#111111] ${isScrollMode ? 'min-h-[250vh]' : 'min-h-[620px] overflow-hidden'} ${className}`}
      onKeyDown={handleKeyDown}
      tabIndex={-1}
      aria-label="Experimental spatial navigation"
    >
      <div
        ref={containerRef}
        className={`relative w-full flex flex-col justify-between p-6 md:p-8 ${isScrollMode ? 'sticky top-0 h-screen overflow-hidden' : 'min-h-[620px]'}`}
      >
      <div className="relative z-20 flex justify-between items-start pointer-events-none">
        <span className="text-xs font-mono text-[#111111]/65 tracking-widest uppercase">
          COMP-199 &bull; Spatial Graph
        </span>
        <span className="text-xs font-mono text-[#ff3b00] tracking-widest uppercase">
          {isScrollMode ? `SCROLL · ${scrollPct}% · ${NAV_ITEMS[activeIndex].label}` : 'Experimental navigation'}
        </span>
      </div>

      <div className="relative z-10 pointer-events-none flex flex-col items-center justify-center text-center my-auto py-8">
        <div className="bg-[#f5f3ee]/72 backdrop-blur-[3px] px-6 py-5 rounded-2xl border border-[#111111]/10">
          <h2
            className="text-[#111111] font-black uppercase tracking-[0.38em] leading-none drop-shadow-[0_2px_0_rgba(255,59,0,0.35)]"
            style={{
              fontSize: 'clamp(1.75rem, 6.5vw, 3.75rem)',
            }}
          >
            NAVIGATE
          </h2>
          <p className="mt-3 text-xs md:text-sm font-semibold text-[#c83200] tracking-widest uppercase">
            Spatial node graph &bull; {NAV_ITEMS.length} destinations &bull; Magnetic spring choreography
          </p>
        </div>
      </div>

      {/* ARIA landmark: focusable link list mirroring the 3D nodes for keyboard users */}
      <nav
        className="relative z-30 flex flex-wrap justify-center gap-3 px-2 pb-1"
        aria-label="Destination links"
      >
        {NAV_ITEMS.map((item, i) => {
          const active = i === activeIndex;
          return (
            <a
              key={item.id}
              href={
                item.id === 'contact' ? 'mailto:hello@studio.example' : `/${item.id}`
              }
              onMouseEnter={() => setHoveredNav(i)}
              onMouseLeave={() => setHoveredNav(-1)}
              onClick={() => setActiveIndex(i)}
              className={`px-4 py-2.5 rounded-full font-bold tracking-tight uppercase border-2 transition-all duration-200 text-xs ${
                active
                  ? 'bg-[#ff3b00] text-[#f5f3ee] shadow-[0_0_24px_rgba(255,59,0,0.45)] border-[#ff3b00]'
                  : 'bg-[#f5f3ee]/88 text-[#111111]/80 hover:bg-[#ff3b00] hover:text-[#f5f3ee] border-[#111111]/15'
              }`}
            >
              {item.label}
              <span className="ml-2 text-[10px] opacity-75">{item.hint}</span>
            </a>
          );
        })}
      </nav>

      {/* Screen-reader live region announcing the active destination */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {NAV_ITEMS[activeIndex].label}: {NAV_ITEMS[activeIndex].hint}
      </div>
      </div>
    </section>
  );
}

export default COMP199_ExperimentalNavigation;
