import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-030 Spatial3DNav — Kinetic Menu Architect
 *
 * Spatial & 3D navigation built on a Three.js kinetic Bauhaus architectural card
 * deck with procedural CanvasTexture faces, directional lighting, raycaster hit
 * testing, and interactive spatial focus transitions. Bauhaus Cream / Cobalt.
 */

interface COMP_030_Spatial3DNavProps {
  className?: string;
  navLinks?: Array<{ label: string; href: string; desc?: string }>;
  onLinkClick?: (href: string) => void;
  reducedMotion?: boolean;
}

// <----INSERT YOUR NAV LINKS----->
const DEFAULT_LINKS: NonNullable<COMP_030_Spatial3DNavProps['navLinks']> = [
  { label: 'Studio', desc: 'Creative practice', href: '/studio' },
  { label: 'Works', desc: 'Selected projects', href: '/works' },
  { label: 'Press', desc: 'Media & features', href: '/press' },
  { label: 'Contact', desc: 'Get in touch', href: '/contact' },
];

// <----INSERT YOUR CARD DESIGN----->
const CARD_PALETTES = [
  { bg: '#2563EB', ink: '#FFFDF7', stripe: '#F59E0B' },
  { bg: '#1A1A2E', ink: '#FFFDF7', stripe: '#2563EB' },
  { bg: '#C85A32', ink: '#FFFDF7', stripe: '#1A1A2E' },
  { bg: '#0F172A', ink: '#FFFDF7', stripe: '#38BDF8' },
];

// <----INSERT YOUR CARD DESIGN----->
function createCardFaceTexture(
  label: string,
  desc: string,
  index: number,
  palette: { bg: string; ink: string; stripe: string },
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 768;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, 512, 768);

    // Top Bauhaus accent bar
    ctx.fillStyle = palette.stripe;
    ctx.fillRect(0, 0, 512, 24);

    // Geometric Bauhaus circle motif
    ctx.strokeStyle = palette.ink;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(360, 220, 120, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.fillStyle = palette.ink;
    ctx.font = '700 28px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(`0${index + 1} // DECK`, 42, 92);

    ctx.font = '800 68px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(label.toUpperCase(), 42, 420);

    ctx.globalAlpha = 0.78;
    ctx.font = '500 24px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(desc.toUpperCase(), 42, 474);
    ctx.globalAlpha = 1;

    // Bottom architectural rule
    ctx.fillStyle = palette.stripe;
    ctx.fillRect(42, 680, 428, 6);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function COMP_030_Spatial3DNav(
  props: COMP_030_Spatial3DNavProps = {},
): React.ReactElement {
  const {
    className = '',
    navLinks = DEFAULT_LINKS,
    onLinkClick,
    reducedMotion: propReducedMotion,
  } = props;

  const [osReducedMotion, setOsReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );
  const reducedMotion = propReducedMotion ?? osReducedMotion;

  const containerRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const isScrollMode = useInteractionMode() === 'scroll';
  const scrollProgress = useScrollProgress(containerRef, isScrollMode);
  const scrollRef = useRef(0);
  scrollRef.current = scrollProgress;
  const isScrollModeRef = useRef(isScrollMode);
  isScrollModeRef.current = isScrollMode;

  const [activeIdx, setActiveIdx] = useState(0);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const rafRef = useRef<number>(0);
  const activeIdxRef = useRef(activeIdx);
  activeIdxRef.current = activeIdx;
  const hoverIdxRef = useRef(hoverIdx);
  hoverIdxRef.current = hoverIdx;
  const onLinkClickRef = useRef(onLinkClick);
  onLinkClickRef.current = onLinkClick;
  const pointerOverUiRef = useRef(false);

  useEffect(() => {
    if (!isScrollMode) return;
    const nextIdx = Math.min(navLinks.length - 1, Math.floor(scrollProgress * navLinks.length));
    setActiveIdx(nextIdx);
    setHoverIdx(null);
  }, [isScrollMode, scrollProgress, navLinks.length]);

  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setOsReducedMotion(e.matches);
    setOsReducedMotion(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const container = stageRef.current || containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    let disposed = false;
    const width = Math.max(300, container.clientWidth || window.innerWidth);
    const height = Math.max(400, container.clientHeight || window.innerHeight);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.setClearColor(0x000000, 0);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 50);
    camera.position.set(0, 0.25, 5.45);
    camera.lookAt(0.15, 0, 0);

    const scene = new THREE.Scene();

    const ambient = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(ambient);
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.0);
    dirLight.position.set(3, 4, 6);
    scene.add(dirLight);
    const accentLight = new THREE.PointLight(0x2563eb, 1.4, 14);
    accentLight.position.set(-2, 1.5, 4);
    scene.add(accentLight);

    const gridHelper = new THREE.GridHelper(16, 16, 0x2563eb, 0xe8e2cc);
    gridHelper.position.y = -1.55;
    (gridHelper.material as THREE.Material).transparent = true;
    (gridHelper.material as THREE.Material).opacity = 0.35;
    scene.add(gridHelper);

    // Individual Bauhaus cards framed cleanly on the right stage beside the menu list
    // <----INSERT YOUR CARD DESIGN----->
    const cardGeometry = new THREE.BoxGeometry(1.02, 1.48, 0.06);
    const textures: THREE.CanvasTexture[] = [];
    const materials: THREE.Material[] = [];
    const cards: Array<{ mesh: THREE.Mesh; baseX: number; baseZ: number; baseRotY: number }> = [];

    const count = navLinks.length;
    // <----INSERT YOUR CARD DESIGN----->
    const edgeMat = new THREE.MeshStandardMaterial({ color: 0xe8e2cc, roughness: 0.45 });
    const backMat = new THREE.MeshStandardMaterial({ color: 0x1a1a2e, roughness: 0.4 });
    materials.push(edgeMat, backMat);

    navLinks.forEach((link, i) => {
      const pal = CARD_PALETTES[i % CARD_PALETTES.length];
      const faceTex = createCardFaceTexture(link.label, link.desc || link.href, i, pal);
      textures.push(faceTex);

      // <----INSERT YOUR CARD DESIGN----->
      const frontMat = new THREE.MeshStandardMaterial({
        map: faceTex,
        roughness: 0.3,
        metalness: 0.08,
      });
      materials.push(frontMat);

      // BoxGeometry faces: +x, -x, +y, -y, +z (front), -z (back)
      // <----INSERT YOUR CARD DESIGN----->
      const mesh = new THREE.Mesh(cardGeometry, [
        edgeMat,
        edgeMat,
        edgeMat,
        edgeMat,
        frontMat,
        backMat,
      ]);

      const spread = count > 1 ? i / (count - 1) - 0.5 : 0;
      const baseX = 1.18 + spread * 1.98;
      const baseZ = -Math.abs(spread) * 0.65;
      const baseRotY = -0.18 - spread * 0.14;
      mesh.position.set(baseX, 0.05, baseZ);
      mesh.rotation.y = baseRotY;
      mesh.userData = { index: i };
      cards.push({ mesh, baseX, baseZ, baseRotY });
      scene.add(mesh);
    });

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(-10, -10);
    const smoothMouse = { x: 0, y: 0 };
    const targetMouse = { x: 0, y: 0 };

    const updatePointer = (clientX: number, clientY: number, target: EventTarget | null) => {
      pointerOverUiRef.current = Boolean((target as HTMLElement | null)?.closest('a, button'));
      const rect = container.getBoundingClientRect();
      const nx = (clientX - rect.left) / Math.max(1, rect.width);
      const ny = (clientY - rect.top) / Math.max(1, rect.height);
      targetMouse.x = nx * 2 - 1;
      targetMouse.y = -(ny * 2 - 1);
      pointer.set(targetMouse.x, targetMouse.y);
    };

    const onMouseMove = (e: MouseEvent) => updatePointer(e.clientX, e.clientY, e.target);
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) updatePointer(e.touches[0].clientX, e.touches[0].clientY, e.target);
    };
    const onClick = (e: MouseEvent) => {
      if ((e.target as HTMLElement)?.closest('a, button')) return;
      updatePointer(e.clientX, e.clientY, e.target);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(cards.map((c) => c.mesh));
      if (hits.length > 0) {
        const hitIdx = hits[0].object.userData.index as number;
        if (typeof hitIdx === 'number') {
          setActiveIdx(hitIdx);
          onLinkClickRef.current?.(navLinks[hitIdx].href);
        }
      }
    };

    const onResize = () => {
      if (disposed) return;
      const w = Math.max(300, container.clientWidth);
      const h = Math.max(400, container.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(container);
    window.addEventListener('resize', onResize);
    container.addEventListener('mousemove', onMouseMove);
    container.addEventListener('touchmove', onTouchMove, { passive: true });
    container.addEventListener('click', onClick);

    let smoothSp = 0;
    const layoutFrame = (t: number, desktop: boolean) => {
      const spTarget = isScrollModeRef.current ? scrollRef.current : 0;
      smoothSp += (spTarget - smoothSp) * 0.25;
      const scrollFloat = smoothSp * Math.max(1, count - 1);
      const focusIdx = hoverIdxRef.current ?? activeIdxRef.current;
      cards.forEach((c, i) => {
        const focusStrength = isScrollModeRef.current
          ? Math.exp(-Math.pow(i - scrollFloat, 2) * 2.2)
          : i === focusIdx
            ? 1
            : 0;
        const targetX = (desktop ? c.baseX : c.baseX - 0.85) - focusStrength * (isScrollModeRef.current ? 0.35 : 0.05);
        const targetZ = c.baseZ + (focusStrength * (isScrollModeRef.current ? 1.55 : 0.85) - (1 - focusStrength) * 0.22);
        const targetY = -0.04 + focusStrength * (isScrollModeRef.current ? 0.26 : 0.2) + (reducedMotion ? 0 : Math.sin(t * 1.4 + i) * 0.16);
        const targetScale = 0.92 + focusStrength * (isScrollModeRef.current ? 0.34 : 0.18);
        const targetRotY = THREE.MathUtils.lerp(c.baseRotY, 0.04, focusStrength) + smoothMouse.x * 0.1;
        const targetRotX = smoothMouse.y * 0.18;

        c.mesh.position.x += (targetX - c.mesh.position.x) * 0.16;
        c.mesh.position.y += (targetY - c.mesh.position.y) * 0.16;
        c.mesh.position.z += (targetZ - c.mesh.position.z) * 0.16;
        c.mesh.rotation.y += (targetRotY - c.mesh.rotation.y) * 0.16;
        c.mesh.rotation.x += (targetRotX - c.mesh.rotation.x) * 0.16;
        const s = c.mesh.scale.x + (targetScale - c.mesh.scale.x) * 0.16;
        c.mesh.scale.setScalar(s);
        c.mesh.renderOrder = focusStrength > 0.45 ? 20 : i;
      });
      if (isScrollModeRef.current) {
        gridHelper.position.x = (0.5 - smoothSp) * 2.4;
      }
    };

    if (reducedMotion) {
      for (let i = 0; i < 20; i++) layoutFrame(0, width >= 768);
      if (!renderer.getContext().isContextLost()) {
        renderer.render(scene, camera);
      }
      return () => {
        disposed = true;
        ro?.disconnect();
        window.removeEventListener('resize', onResize);
        container.removeEventListener('mousemove', onMouseMove);
        container.removeEventListener('touchmove', onTouchMove);
        container.removeEventListener('click', onClick);
        cardGeometry.dispose();
        gridHelper.geometry.dispose();
        (gridHelper.material as THREE.Material).dispose();
        materials.forEach((m) => m.dispose());
        textures.forEach((tx) => tx.dispose());
        renderer.dispose();
      };
    }

    let timeAcc = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const dt = Math.min((now - lastTime) * 0.001, 0.05);
      lastTime = now;
      timeAcc += dt;

      smoothMouse.x += (targetMouse.x - smoothMouse.x) * 0.18;
      smoothMouse.y += (targetMouse.y - smoothMouse.y) * 0.18;

      if (isScrollModeRef.current) {
        camera.position.x = (smoothSp - 0.5) * 1.45;
        camera.position.y = 0.25 + (0.5 - smoothSp) * 0.35;
        camera.position.z = 5.45 - Math.sin(smoothSp * Math.PI) * 0.55;
        camera.lookAt(0.45 + (smoothSp - 0.5) * 0.65, 0, 0);
      } else {
        camera.position.x = smoothMouse.x * 0.25;
        camera.position.y = 0.25 + smoothMouse.y * 0.16;
        camera.position.z = 5.45;
        camera.lookAt(0.15, 0, 0);
      }

      if (!pointerOverUiRef.current) {
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(cards.map((c) => c.mesh));
        const hitIdx = hits.length > 0 ? (hits[0].object.userData.index as number) : null;
        const nextHover = typeof hitIdx === 'number' ? hitIdx : null;
        if (hoverIdxRef.current !== nextHover) {
          setHoverIdx(nextHover);
        }
      }

      layoutFrame(timeAcc, (container.clientWidth || width) >= 768);
      renderer.render(scene, camera);
      rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      ro?.disconnect();
      window.removeEventListener('resize', onResize);
      container.removeEventListener('mousemove', onMouseMove);
      container.removeEventListener('touchmove', onTouchMove);
      container.removeEventListener('click', onClick);
      cardGeometry.dispose();
      gridHelper.geometry.dispose();
      (gridHelper.material as THREE.Material).dispose();
      materials.forEach((m) => m.dispose());
      textures.forEach((tx) => tx.dispose());
      renderer.dispose();
    };
  }, [navLinks, reducedMotion]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        setActiveIdx((i) => (i + 1) % navLinks.length);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        setActiveIdx((i) => (i - 1 + navLinks.length) % navLinks.length);
      }
    },
    [navLinks.length],
  );

  const activeLink = navLinks[activeIdx] ?? navLinks[0];
  const scrollPct = Math.round(scrollProgress * 100);

  return (
    <nav
      ref={containerRef}
      onKeyDown={handleKeyDown}
      className={[
        'relative w-full bg-[#FFFDF7] text-[#1A1A2E]',
        isScrollMode ? 'min-h-[260vh] overflow-x-clip' : 'min-h-screen overflow-hidden flex flex-col justify-between',
        'font-sans selection:bg-[#2563EB] selection:text-white',
        className,
      ].filter(Boolean).join(' ')}
      aria-label="Main navigation"
    >
      <div
        ref={stageRef}
        className={
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip flex flex-col justify-between'
            : 'relative min-h-screen w-full flex flex-col justify-between'
        }
      >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 w-full h-full block"
        aria-hidden="true"
      />

      <div className="relative z-10 flex flex-col justify-between h-full min-h-[640px] w-full px-6 py-6 md:px-10 md:py-9 pointer-events-none">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1A1A2E]/15 pb-4 pointer-events-auto">
          <div>
            <h1 className="text-[clamp(1.2rem,2.4vw,1.9rem)] font-bold tracking-tight text-[#1A1A2E]">
              <span className="text-[#2563EB]">bauhaus.</span>deck
            </h1>
            <p className="text-[11px] text-[#555570] tracking-[0.22em] uppercase mt-0.5">
              {isScrollMode ? 'Spatial 3D Scroll Deck' : 'Spatial 3D Navigation'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {isScrollMode && (
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] tracking-[0.18em] uppercase text-[#2563EB] font-bold">
                  SCROLL · {String(scrollPct).padStart(2, '0')}%
                </span>
                <span className="w-20 h-[2px] bg-[#1A1A2E]/15 overflow-hidden" aria-hidden="true">
                  <span className="block h-full bg-[#2563EB]" style={{ width: `${scrollPct}%` }} />
                </span>
              </div>
            )}
            <span className="font-mono text-xs tracking-[0.18em] uppercase px-3 py-1.5 border border-[#2563EB]/35 bg-[#FFFDF7]/90 text-[#2563EB]">
              CARD {`0${activeIdx + 1} / 0${navLinks.length}`}
            </span>
          </div>
        </header>

        <div className="my-auto max-w-[240px] md:max-w-[265px] py-4">
          <ul
            role="menubar"
            className="flex flex-col items-start gap-2.5"
            aria-label="Navigation menu"
          >
            {navLinks.map((link, index) => {
              const isActive = activeIdx === index;
              const isHover = hoverIdx === index;
              return (
                <li key={link.href} role="none" className="w-full pointer-events-auto">
                  <a
                    href={link.href}
                    role="menuitem"
                    aria-current={isActive ? 'page' : undefined}
                    onMouseEnter={() => setHoverIdx(index)}
                    onMouseLeave={() => setHoverIdx(null)}
                    onFocus={() => setActiveIdx(index)}
                    onClick={(e) => {
                      e.preventDefault();
                      setActiveIdx(index);
                      onLinkClick?.(link.href);
                    }}
                    className="group flex items-center justify-between px-4 py-3 border transition-all duration-200 backdrop-blur-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] cursor-pointer"
                    style={{
                      backgroundColor: isActive ? '#2563EB' : 'rgba(255, 253, 247, 0.9)',
                      borderColor: isActive || isHover ? '#2563EB' : 'rgba(26, 26, 46, 0.18)',
                      color: isActive ? '#FFFDF7' : '#1A1A2E',
                      transform: isHover && !reducedMotion ? 'translateX(6px)' : 'none',
                    }}
                  >
                    <div>
                      <span className="block text-lg md:text-xl font-bold tracking-tight">
                        {link.label}
                      </span>
                      {link.desc && (
                        <span
                          className="block text-[10px] tracking-[0.12em] uppercase mt-0.5"
                          style={{ opacity: isActive ? 0.9 : 0.72 }}
                        >
                          {link.desc}
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-xs tracking-widest opacity-85">
                      {`0${index + 1}`}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>

        <footer className="border-t border-[#1A1A2E]/15 pt-3.5 flex flex-wrap items-center justify-between gap-4 font-mono text-[11px] tracking-[0.18em] uppercase text-[#555570]">
          <span>
            ACTIVE DECK: {activeLink.label.toUpperCase()} · {isScrollMode ? 'SCROLL TO ADVANCE 3D CARDS' : 'CLICK 3D CARDS OR MENU'}
          </span>
          <span>prefers-reduced-motion: {reducedMotion ? 'on' : 'off'}</span>
        </footer>
      </div>
      </div>
    </nav>
  );
}

export default COMP_030_Spatial3DNav;
