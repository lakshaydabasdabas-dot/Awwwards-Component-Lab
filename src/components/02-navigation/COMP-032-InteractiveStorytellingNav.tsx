import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-032 InteractiveStorytellingNav
 *
 * Spatial navigation world in Editorial Bone / Burgundy (#f6f1e7 / #8b2635).
 * Full-bleed orthographic GLSL metaball field merges and parts fluidly behind
 * floating narrative chapters that unfold interactively on click or keyboard focus.
 */

interface COMP_032_Props {
  className?: string;
  chapters?: Array<{ title: string; excerpt: string; href: string }>;
}

// <----INSERT YOUR CARD DESIGN----->
const DEFAULT_CHAPTERS: NonNullable<COMP_032_Props['chapters']> = [
  {
    title: 'The Dawn',
    excerpt: 'Where first light met raw cotton rag paper and revealed the quiet architecture of a word.',
    href: '/dawn',
  },
  {
    title: 'The Journey',
    excerpt: 'Paths traced through forgotten typographic corridors, measured by ink pressure and pause.',
    href: '/journey',
  },
  {
    title: 'The Turning',
    excerpt: 'A sudden silence suspended between margins where form dissolves into fluid perception.',
    href: '/turning',
  },
  {
    title: 'The Return',
    excerpt: 'Coming home to an altered lexicon — tactile, luminous, and unmistakably human.',
    href: '/return',
  },
];

// <----INSERT YOUR NAV LINKS----->
export function COMP_032_InteractiveStorytellingNav({
  className = '',
  chapters = DEFAULT_CHAPTERS,
}: COMP_032_Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLElement>(null);
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);

  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);
  const isScrollModeRef = useRef(isScrollMode);
  const scrollTargetRef = useRef({ x: 0.5, y: 0.5 });

  const [activeIdx, setActiveIdx] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  const activeIdxRef = useRef(activeIdx);
  activeIdxRef.current = activeIdx;

  useEffect(() => {
    isScrollModeRef.current = isScrollMode;
    if (!isScrollMode) return;
    const nextIdx = Math.min(chapters.length - 1, Math.floor(scrollProgress * chapters.length));
    setActiveIdx(nextIdx);
    const angle = scrollProgress * Math.PI * 2;
    scrollTargetRef.current = {
      x: 0.5 + Math.cos(angle) * 0.36,
      y: 0.5 + Math.sin(angle * 0.85) * 0.28,
    };
  }, [isScrollMode, scrollProgress, chapters.length]);

  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    setReducedMotion(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return undefined;

    let disposed = false;
    const width = Math.max(300, container.clientWidth || window.innerWidth);
    const height = Math.max(400, container.clientHeight || window.innerHeight);

    const scene = new THREE.Scene();
    // Orthographic camera ensures full-viewport coverage with zero square cutoff
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);

    const metaballMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uResolution: { value: new THREE.Vector2(width, height) },
        uColorSoft: { value: new THREE.Color('#dfbfc3') },
        uColorDeep: { value: new THREE.Color('#8b2635') },
        uChapter: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec2 uMouse;
        uniform vec2 uResolution;
        uniform vec3 uColorSoft;
        uniform vec3 uColorDeep;
        uniform float uChapter;
        varying vec2 vUv;

        float metaball(vec2 p, vec2 c, float r, float t) {
          vec2 d = p - c;
          float angle = atan(d.y, d.x);
          float lobe = 1.0 + 0.14 * sin(angle * 3.0 + t * 1.1);
          return (r * r * lobe) / (dot(d, d) + 0.015);
        }

        void main() {
          float aspect = uResolution.x / max(1.0, uResolution.y);
          vec2 p = vec2((vUv.x - 0.5) * aspect, vUv.y - 0.5);
          vec2 m = vec2((uMouse.x - 0.5) * aspect, uMouse.y - 0.5);

          float t = uTime * 0.55 + uChapter * 0.9;
          float field = 0.0;
          field += metaball(p, vec2(sin(t * 0.7) * 0.55, cos(t * 0.5) * 0.28), 0.24, t);
          field += metaball(p, vec2(-cos(t * 0.6) * 0.48, sin(t * 0.8) * 0.32), 0.22, t * 1.1);
          field += metaball(p, vec2(sin(t * 0.4 + 2.0) * 0.3, -cos(t * 0.5) * 0.22), 0.19, t * 0.8);
          field += metaball(p, m, 0.21, t * 1.3);

          float body = smoothstep(0.95, 1.55, field);
          float core = smoothstep(1.55, 2.8, field);
          vec3 col = mix(uColorSoft, uColorDeep, core * 0.48);

          // Transparent outside metaballs so bone canvas breathes cleanly with zero square edge
          float alpha = body * 0.34;
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
    });

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const geo = new THREE.PlaneGeometry(2, 2);
    const mesh = new THREE.Mesh(geo, metaballMaterial);
    scene.add(mesh);

    const pointer = new THREE.Vector2(0.5, 0.5);
    const targetPointer = new THREE.Vector2(0.5, 0.5);

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      targetPointer.set(
        (e.clientX - rect.left) / Math.max(1, rect.width),
        1 - (e.clientY - rect.top) / Math.max(1, rect.height),
      );
    };
    container.addEventListener('pointermove', onPointerMove);

    const onResize = () => {
      if (disposed) return;
      const w = Math.max(300, container.clientWidth);
      const h = Math.max(400, container.clientHeight);
      renderer.setSize(w, h, false);
      metaballMaterial.uniforms.uResolution.value.set(w, h);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(container);
    window.addEventListener('resize', onResize);

    if (reducedMotion) {
      metaballMaterial.uniforms.uTime.value = 1.1;
      if (!renderer.getContext().isContextLost()) {
        renderer.render(scene, camera);
      }
      return () => {
        disposed = true;
        ro?.disconnect();
        window.removeEventListener('resize', onResize);
        container.removeEventListener('pointermove', onPointerMove);
        geo.dispose();
        metaballMaterial.dispose();
        renderer.dispose();
      };
    }

    let chapterSmooth = 0;
    const animate = (now: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = now * 0.001;
      if (isScrollModeRef.current) {
        targetPointer.set(scrollTargetRef.current.x, scrollTargetRef.current.y);
      }
      pointer.lerp(targetPointer, 0.09);
      chapterSmooth += (activeIdxRef.current - chapterSmooth) * 0.08;

      metaballMaterial.uniforms.uTime.value = t;
      metaballMaterial.uniforms.uMouse.value.copy(pointer);
      metaballMaterial.uniforms.uChapter.value = chapterSmooth;

      renderer.render(scene, camera);
      rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      ro?.disconnect();
      window.removeEventListener('resize', onResize);
      container.removeEventListener('pointermove', onPointerMove);
      geo.dispose();
      metaballMaterial.dispose();
      renderer.dispose();
    };
  }, [reducedMotion]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => (i + 1) % chapters.length);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => (i - 1 + chapters.length) % chapters.length);
      } else if (e.key === 'Escape') {
        const active = document.activeElement as HTMLElement | null;
        if (active && containerRef.current?.contains(active)) active.blur();
      }
    },
    [chapters.length],
  );

  const activeChapter = chapters[activeIdx] ?? chapters[0];

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative min-h-[250vh] w-full overflow-x-clip bg-[#f6f1e7]' : 'relative w-full'}
    >
      <section
        ref={containerRef}
        onKeyDown={handleKeyDown}
        aria-label="Interactive storytelling navigation"
        className={`${
          isScrollMode ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px]' : 'relative min-h-screen'
        } w-full overflow-hidden bg-[#f6f1e7] text-[#1a1414] flex flex-col justify-between ${className}`}
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 z-0 w-full h-full block"
          aria-hidden="true"
        />

        <div
          className={`relative z-10 mx-auto max-w-5xl w-full flex-1 flex flex-col justify-between px-6 md:px-12 pointer-events-none ${
            isScrollMode ? 'py-6 md:py-8' : 'py-10 md:py-14'
          }`}
        >
        <header className="text-center pointer-events-auto">
          <span className="inline-block mb-3 px-3.5 py-1 rounded-full border border-[#8b2635]/40 font-sans text-[11px] font-semibold tracking-[0.22em] uppercase text-[#8b2635]">
            Narrative Folio
          </span>
          <h1 className="text-[clamp(2.25rem,5.5vw,4rem)] font-serif font-bold tracking-tight text-[#8b2635] leading-none">
            Chapters<span className="text-[#1a1414]"> of the Journey</span>
          </h1>
          <p className="mt-4 text-base sm:text-lg text-[#4e3d3d] max-w-md mx-auto">
            Navigate the story as liquid organic forms breathe and merge around your cursor.
          </p>
        </header>

        <nav aria-label="Chapter index" className="my-auto py-8 pointer-events-auto">
          <ul
            role="menubar"
            aria-orientation="horizontal"
            className="flex flex-wrap justify-center gap-3 sm:gap-5"
          >
            {chapters.map((chapter, index) => {
              const isActive = activeIdx === index;
              return (
                <li key={chapter.href} role="none">
                  <a
                    href={chapter.href}
                    role="menuitem"
                    aria-current={isActive ? 'page' : undefined}
                    tabIndex={0}
                    onClick={(e) => {
                      e.preventDefault();
                      setActiveIdx(index);
                    }}
                    className="inline-flex items-center gap-2.5 px-6 py-3 rounded-full border text-[clamp(1rem,1.8vw,1.2rem)] font-serif font-medium tracking-tight transition-all duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b2635]"
                    style={{
                      backgroundColor: isActive ? '#8b2635' : 'rgba(246, 241, 231, 0.85)',
                      borderColor: isActive ? '#8b2635' : 'rgba(139, 38, 53, 0.35)',
                      color: isActive ? '#f6f1e7' : '#1a1414',
                    }}
                  >
                    <span className="font-sans text-[11px] tracking-widest opacity-70">
                      {`0${index + 1}`}
                    </span>
                    <span>{chapter.title}</span>
                  </a>
                </li>
              );
            })}
          </ul>

          {/* Unfolded active narrative card */}
          <article className="mt-8 mx-auto max-w-2xl bg-[#f6f1e7]/88 backdrop-blur-md border border-[#8b2635]/30 p-6 sm:p-8 text-center shadow-[0_12px_32px_rgba(139,38,53,0.08)]">
            <span className="font-sans text-[11px] font-semibold tracking-[0.24em] uppercase text-[#8b2635]">
              CHAPTER 0{activeIdx + 1} // {activeChapter.href}
            </span>
            <h2 className="mt-2 text-2xl sm:text-3xl font-serif italic font-bold text-[#1a1414]">
              {activeChapter.title}
            </h2>
            <p className="mt-3 text-base sm:text-lg font-serif leading-relaxed text-[#3d2e2e]">
              “{activeChapter.excerpt}”
            </p>
          </article>
        </nav>

        <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-[#d8c9b3] pt-4 text-xs text-[#6f5757] tracking-widest uppercase font-medium pointer-events-auto">
          <span>Editorial Bone · Burgundy</span>
          <span>
            {reducedMotion ? 'Motion reduced · Static field' : 'WebGL Metaballs · ARIA Navigable'}
          </span>
        </footer>
      </div>
      </section>
    </div>
  );
}

export default COMP_032_InteractiveStorytellingNav;
