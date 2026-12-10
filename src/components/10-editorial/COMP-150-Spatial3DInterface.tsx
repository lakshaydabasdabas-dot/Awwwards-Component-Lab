import * as React from 'react';
import type { JSX } from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/* ------------------------------------------------------------------ */
/*  COMP-150 · Spatial 3D Interface                                   */
/*  Category: 10-editorial                                            */
/*  Palette: Swiss Ivory / Vermilion (#F5F3EE / #FF3B00)             */
/*  Tech: Three.js kinetic 3D cards, spatial depth, point-cloud       */
/*         constellation, variable-width optical typography           */
/* ------------------------------------------------------------------ */

interface COMP150Props {
  className?: string;
  productName?: string;
  accentColor?: string;
  pointCount?: number;
  cardCount?: number;
  disabled?: boolean;
}

const IVORY = '#F5F3EE';
const VERMILION = '#FF3B00';

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const VOLUMES = [
  'VOL. 01 · SWISS GRID',
  'VOL. 02 · FORM & VOID',
  'VOL. 03 · SILHOUETTE',
  'VOL. 04 · BRUTAL MONOLITH',
  'VOL. 05 · ATELIER BONE',
  'VOL. 06 · SPATIAL TYPE',
  'VOL. 07 · LIGHT STUDY',
  'VOL. 08 · CHROMATIC',
  'VOL. 09 · KINETIC ARCH',
  'VOL. 10 · MATERIALITY',
  'VOL. 11 · PROPORTION',
  'VOL. 12 · INDEX FINAL',
];

function createEditorialCardTexture(index: number, title: string, accent: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 352;
  // <----INSERT YOUR SHADER / VISUAL EFFECT----->
  const ctx = c.getContext('2d');
  if (ctx) {
    const isAccent = index % 3 === 0;
    ctx.fillStyle = isAccent ? accent : index % 2 === 0 ? '#1A1715' : '#FFFFFF';
    ctx.fillRect(0, 0, c.width, c.height);

    ctx.strokeStyle = isAccent ? '#F5F3EE' : '#1A1715';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, c.width - 20, c.height - 20);

    ctx.fillStyle = isAccent ? '#F5F3EE' : accent;
    ctx.font = 'bold 20px monospace';
    ctx.fillText(`FOLIO ${String(index + 1).padStart(2, '0')}`, 26, 48);

    ctx.fillStyle = isAccent ? '#FFFFFF' : index % 2 === 0 ? '#F5F3EE' : '#1A1715';
    ctx.font = 'bold 24px serif';
    ctx.fillText(title.split('·')[1]?.trim() || 'ARCHIVE', 26, 176, c.width - 52);

    ctx.fillStyle = isAccent ? 'rgba(255,255,255,0.75)' : 'rgba(130,130,130,0.9)';
    ctx.font = '14px monospace';
    ctx.fillText('SPATIAL EDITION', 26, 312, c.width - 52);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
function COMP150Inner({
  className = '',
  productName = 'Archive Volume',
  accentColor = VERMILION,
  pointCount = 700,
  cardCount = 8,
  disabled = false,
}: COMP150Props): JSX.Element {
  const sectionRef = React.useRef<HTMLElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [activeCards, setActiveCards] = React.useState<number>(Math.max(1, Math.min(12, cardCount)));
  const [orbitPaused, setOrbitPaused] = React.useState<boolean>(false);
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollProgress = useScrollProgress(sectionRef, isScrollMode);
  const scrollRef = React.useRef(0);
  const isScrollRef = React.useRef(isScrollMode);
  scrollRef.current = scrollProgress;
  isScrollRef.current = isScrollMode;

  const activeCardsRef = React.useRef<number>(activeCards);
  const orbitPausedRef = React.useRef<boolean>(orbitPaused);

  React.useEffect(() => {
    activeCardsRef.current = activeCards;
  }, [activeCards]);
  React.useEffect(() => {
    orbitPausedRef.current = orbitPaused;
  }, [orbitPaused]);

  const [reducedMotion, setReducedMotion] = React.useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  React.useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  React.useEffect(() => {
    const container = containerRef.current;
    if (!container || disabled) return undefined;

    let disposed = false;
    let rafId = 0;

    const getSize = () => {
      const r = container.getBoundingClientRect();
      return {
        w: Math.max(1, Math.floor(r.width || container.clientWidth || 800)),
        h: Math.max(1, Math.floor(r.height || container.clientHeight || 600)),
      };
    };

    const { w: initW, h: initH } = getSize();
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(IVORY);

    const camera = new THREE.PerspectiveCamera(45, initW / initH, 0.1, 100);
    camera.position.set(0, 0.45, 9.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initW, initH);
    renderer.setClearColor(new THREE.Color(IVORY), 1);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    // Point-cloud constellation
    const positions = new Float32Array(pointCount * 3);
    const colors = new Float32Array(pointCount * 3);
    const colorA = new THREE.Color(accentColor);
    const colorB = new THREE.Color('#7E2F8E');
    for (let i = 0; i < pointCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);
      const radius = 2.6 + Math.random() * 6.5;
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);
      const mix = Math.random();
      colors[i * 3] = colorA.r * (1 - mix) + colorB.r * mix;
      colors[i * 3 + 1] = colorA.g * (1 - mix) + colorB.g * mix;
      colors[i * 3 + 2] = colorA.b * (1 - mix) + colorB.b * mix;
    }
    // <----3D-DESIGN OF YOUR CHOICE----->
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const ptsMat = new THREE.PointsMaterial({
      size: 0.06,
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      sizeAttenuation: true,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const points = new THREE.Points(geo, ptsMat);
    scene.add(points);

    // Pre-create max 12 spatial editorial plate meshes so slider toggles visibility without WebGL re-init
    const maxCards = 12;
    // <----INSERT YOUR CARD DESIGN----->
    const cardGeo = new THREE.PlaneGeometry(1.12, 1.54);
    const textures: THREE.CanvasTexture[] = [];
    const cardMeshes: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] = [];
    const cardMeta = Array.from({ length: maxCards }, (_, i) => ({
      angle: (i / maxCards) * Math.PI * 2,
      radius: 2.45 + (i % 3) * 0.45,
      speed: 0.003 + (i % 4) * 0.0008,
      height: ((i % 3) - 1) * 0.52 - 0.1,
    }));

    for (let i = 0; i < maxCards; i++) {
      const tex = createEditorialCardTexture(i, VOLUMES[i], accentColor);
      textures.push(tex);
      // <----INSERT YOUR CARD DESIGN----->
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: 0.96,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(cardGeo, mat);
      scene.add(mesh);
      cardMeshes.push(mesh);
    }

    let targetRotY = 0;
    let currentRotY = 0;
    let targetRotX = 0;
    let currentRotX = 0;

    const host = container.parentElement ?? container;
    const onPointerMove = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      targetRotY = ((e.clientX - r.left) / r.width - 0.5) * 1.4;
      targetRotX = -((e.clientY - r.top) / r.height - 0.5) * 0.8;
    };
    host.addEventListener('pointermove', onPointerMove as EventListener);

    const onResize = () => {
      if (disposed) return;
      const { w, h } = getSize();
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(container);
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const elapsed = clock.getElapsedTime();

      const isScroll = isScrollRef.current;
      const sp = scrollRef.current;

      currentRotY += ((isScroll ? (sp - 0.5) * 0.6 : targetRotY) - currentRotY) * 0.16;
      currentRotX += ((isScroll ? Math.sin(sp * Math.PI) * 0.28 : targetRotX) - currentRotX) * 0.16;

      if (!orbitPausedRef.current && !reducedMotion) {
        points.rotation.y = isScroll ? sp * Math.PI * 1.4 : elapsed * 0.05 + currentRotY * 0.4;
        points.rotation.x = isScroll ? (sp - 0.5) * 0.45 : Math.sin(elapsed * 0.25) * 0.08 + currentRotX * 0.3;
      }

      const visibleCount = activeCardsRef.current;
      const scrollSpin = isScroll ? sp * Math.PI * 2 * ((visibleCount - 1) / Math.max(1, visibleCount)) : 0;
      const activeIdx = isScroll ? Math.min(visibleCount - 1, Math.floor(sp * (visibleCount - 0.001))) : -1;
      for (let i = 0; i < maxCards; i++) {
        const mesh = cardMeshes[i];
        mesh.visible = i < visibleCount;
        if (!mesh.visible) continue;
        const meta = cardMeta[i];
        if (!isScroll && !orbitPausedRef.current && !reducedMotion) {
          meta.angle += meta.speed;
        }
        const spreadAngle = isScroll
          ? Math.PI * 0.5 + (i / Math.max(1, visibleCount)) * Math.PI * 2 - scrollSpin
          : (i / Math.max(1, visibleCount)) * Math.PI * 2 + (meta.angle - (i / maxCards) * Math.PI * 2);
        const radiusPull = isScroll && i === activeIdx ? meta.radius + 1.15 : meta.radius;
        const x = Math.cos(spreadAngle + currentRotY * 0.45) * radiusPull;
        const z = Math.sin(spreadAngle + currentRotY * 0.45) * radiusPull;
        const y = isScroll && i === activeIdx ? 0.15 : meta.height + Math.sin(elapsed * 0.7 + i * 0.9) * 0.3 + currentRotX * 0.6;
        const targetSc = isScroll ? (i === activeIdx ? 1.38 : 0.92) : 1;
        mesh.scale.x += (targetSc - mesh.scale.x) * 0.12;
        mesh.scale.y = mesh.scale.x;
        mesh.position.set(x, y, z);
        mesh.lookAt(camera.position);
      }

      renderer.render(scene, camera);
      if (!reducedMotion) {
        rafId = requestAnimationFrame(animate);
      }
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      host.removeEventListener('pointermove', onPointerMove as EventListener);
      window.removeEventListener('resize', onResize);
      geo.dispose();
      ptsMat.dispose();
      cardGeo.dispose();
      cardMeshes.forEach((m) => m.material.dispose());
      textures.forEach((t) => t.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [accentColor, pointCount, disabled, reducedMotion]);

  const focalIdx = Math.min(activeCards - 1, Math.floor(scrollProgress * Math.max(0, activeCards - 0.001)));
  const scrollPct = String(Math.round(scrollProgress * 100)).padStart(2, '0');

  return (
    <section
      ref={sectionRef}
      className={`relative w-full text-black ${isScrollMode ? 'min-h-[260vh]' : `h-[80vh] min-h-[620px] overflow-hidden rounded-[2rem] border border-black/15 shadow-2xl`} ${className}`}
      style={{ backgroundColor: IVORY }}
      role="region"
      aria-label="Spatial 3D editorial interface"
      aria-roledescription="spatial 3D"
    >
      <div className={`relative w-full ${isScrollMode ? 'sticky top-0 h-screen overflow-hidden rounded-[2rem] border border-black/15 shadow-2xl' : 'h-full'}`}>
      <div ref={containerRef} className="absolute inset-0 z-0" aria-hidden="true" />

      <div className="relative z-10 h-full flex flex-col justify-between p-6 sm:p-10 pointer-events-none">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="flex flex-col gap-2 max-w-lg bg-[#F5F3EE]/80 backdrop-blur-sm rounded-2xl p-4 border border-black/10">
            <span className="text-xs font-mono font-bold tracking-widest uppercase" style={{ color: '#C82E00' }}>
              {isScrollMode ? `SCROLL · ${scrollPct}% · ${VOLUMES[focalIdx]}` : '10 · Editorial · Spatial'}
            </span>
            <h2 className={`text-4xl sm:text-6xl font-black tracking-tighter leading-none text-black ${reducedMotion ? 'not-italic' : 'italic'}`}>
              {productName}
            </h2>
            <p className="text-neutral-700 text-sm sm:text-base leading-relaxed mt-1">
              Kinetic 3D plates · spatial depth · point-cloud constellation
            </p>
          </div>

          <button
            type="button"
            onClick={() => setOrbitPaused((p) => !p)}
            aria-pressed={orbitPaused}
            className="pointer-events-auto self-start px-4 py-2 rounded-xl border border-black/20 bg-white/85 text-xs font-mono font-bold uppercase tracking-wider text-black hover:border-[#FF3B00] cursor-pointer"
          >
            {orbitPaused ? 'Resume Orbit' : 'Pause Orbit'}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pointer-events-auto bg-[#F5F3EE]/90 border border-black/15 rounded-2xl px-5 py-3.5 max-w-lg backdrop-blur-md">
          <div className="flex items-center gap-3">
            <label htmlFor="comp150-orbit" className="text-xs font-mono font-bold uppercase tracking-wider" style={{ color: '#C82E00' }}>
              Orbit
            </label>
            <input
              id="comp150-orbit"
              type="range"
              min="1"
              max="12"
              step="1"
              value={activeCards}
              onChange={(e) => setActiveCards(parseInt(e.target.value, 10))}
              className="w-32 cursor-pointer"
              style={{ accentColor }}
              aria-label="Card count"
            />
            <span className="text-xs font-mono font-bold text-black">{activeCards} plates</span>
          </div>
          <p className="text-[10px] font-mono text-neutral-600 tracking-widest uppercase m-0">
            {isScrollMode ? 'Scroll to orbit plates · WebGL2' : 'Three.js · kinetic 3D cards · WebGL2'}
          </p>
        </div>
      </div>
      </div>
    </section>
  );
}

export function COMP150Spatial3DInterface(props: COMP150Props): JSX.Element {
  return <COMP150Inner {...props} />;
}

export default COMP150Inner;
