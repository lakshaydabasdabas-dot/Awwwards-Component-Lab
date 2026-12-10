import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import * as THREE from 'three';
import { useReducedMotion } from '../../motion/useReducedMotion';

/**
 * COMP-093 — High-Fashion Editorial
 * Visual world: Obsidian Indigo #06070a / Mercury #6366f1 / Ivory #f4f4f0
 * Technique: Full-bleed Three.js sculpted liquid-metal couture silk + layered
 * architectural monolith plates with view-space iridescent fresnel, subtle mineral grain,
 * pointer parallax, lookbook chapters, and live tension scrubbing.
 */

interface COMP093Props {
  className?: string;
  height?: number;
  speed?: number;
}

// <----INSERT YOUR CARD DESIGN----->
const LOOKBOOK_EDITIONS = [
  {
    code: '01',
    tag: 'SILHOUETTE',
    title: 'EDITORIAL VISION',
    subtitle: 'Liquid obsidian couture folds sculpted under indigo mercury rim lighting.',
    accentHex: '#6366f1',
    rimHex: '#eef2ff',
    amp: 0.14,
    scrollTarget: 0,
  },
  {
    code: '02',
    tag: 'CHROME',
    title: 'LIQUID ARCHIVE',
    subtitle: 'High-contrast metallic specular contours driven by deterministic scroll tension.',
    accentHex: '#818cf8',
    rimHex: '#ffffff',
    amp: 0.21,
    scrollTarget: 0.5,
  },
  {
    code: '03',
    tag: 'NOCTURNE',
    title: 'ATELIER SILK',
    subtitle: 'Deep indigo laminar flow with restrained architectural film grain.',
    accentHex: '#4f46e5',
    rimHex: '#c7d2fe',
    amp: 0.12,
    scrollTarget: 1,
  },
];

function findScrollContainer(el: HTMLElement | null): HTMLElement | null {
  if (!el) return null;
  const stage = el.closest<HTMLElement>('[data-showcase-scroll-stage="true"]');
  if (stage) return stage;
  let cur: HTMLElement | null = el.parentElement;
  while (cur && cur !== document.body && cur !== document.documentElement) {
    const oy = window.getComputedStyle(cur).overflowY;
    if ((oy === 'auto' || oy === 'scroll' || oy === 'overlay') && cur.scrollHeight > cur.clientHeight + 4) {
      return cur;
    }
    cur = cur.parentElement;
  }
  return null;
}

function readScrollProgress(outer: HTMLElement, scroller: HTMLElement | null): { progress: number; scrollable: boolean } {
  const outerRect = outer.getBoundingClientRect();
  if (scroller) {
    const maxScroll = scroller.scrollHeight - scroller.clientHeight;
    if (maxScroll > 4) {
      if (scroller.scrollHeight <= outerRect.height + 260) {
        return { progress: Math.min(1, Math.max(0, scroller.scrollTop / maxScroll)), scrollable: true };
      }
      const scrollerRect = scroller.getBoundingClientRect();
      const travel = Math.max(1, outerRect.height - scrollerRect.height);
      return { progress: Math.min(1, Math.max(0, (scrollerRect.top - outerRect.top) / travel)), scrollable: true };
    }
  }
  const doc = document.scrollingElement || document.documentElement;
  const vh = window.innerHeight || 720;
  const maxDoc = doc.scrollHeight - vh;
  if (maxDoc > 4) {
    if (doc.scrollHeight <= outerRect.height + 260) {
      return { progress: Math.min(1, Math.max(0, (window.scrollY || doc.scrollTop) / maxDoc)), scrollable: true };
    }
    const travel = Math.max(1, outerRect.height - vh);
    return { progress: Math.min(1, Math.max(0, -outerRect.top / travel)), scrollable: true };
  }
  return { progress: 0, scrollable: false };
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function COMP_093_HighFashionEditorial({
  className = '',
  height,
  speed = 1.0,
}: COMP093Props): React.ReactElement {
  const uid = useId().replace(/:/g, '');
  const containerRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const timeRef = useRef(0);
  const speedRef = useRef(speed);
  const pausedRef = useRef(false);
  const reducedRef = useRef(false);
  const targetProgressRef = useRef(0);
  const progressRef = useRef(0);
  const wheelVelRef = useRef(0);
  const lastPctRef = useRef(0);
  const lookIdxRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0 });
  const lookRef = useRef(LOOKBOOK_EDITIONS[0]);

  const reducedMotion = useReducedMotion();
  const [lookIdx, setLookIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [progressPct, setProgressPct] = useState(0);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    reducedRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    lookIdxRef.current = lookIdx;
    lookRef.current = LOOKBOOK_EDITIONS[lookIdx];
  }, [lookIdx]);

  const applyProgress = useCallback((next: number) => {
    const clamped = Math.min(1, Math.max(0, next));
    targetProgressRef.current = clamped;
    const pct = Math.round(clamped * 100);
    if (pct !== lastPctRef.current) {
      lastPctRef.current = pct;
      setProgressPct(pct);
    }
    const nextLook = clamped < 0.34 ? 0 : clamped < 0.72 ? 1 : 2;
    if (nextLook !== lookIdxRef.current) {
      lookIdxRef.current = nextLook;
      lookRef.current = LOOKBOOK_EDITIONS[nextLook];
      setLookIdx(nextLook);
    }
  }, []);

  const scrollToProgress = useCallback(
    (target: number, instant = false) => {
      const clamped = Math.min(1, Math.max(0, target));
      const outer = containerRef.current;
      const behavior: ScrollBehavior = instant || reducedRef.current ? 'auto' : 'smooth';
      if (outer) {
        const scroller = findScrollContainer(outer);
        if (scroller) {
          const maxScroll = scroller.scrollHeight - scroller.clientHeight;
          if (maxScroll > 4) {
            const outerRect = outer.getBoundingClientRect();
            const top =
              scroller.scrollHeight <= outerRect.height + 260
                ? clamped * maxScroll
                : scroller.scrollTop +
                  (outerRect.top - scroller.getBoundingClientRect().top) +
                  clamped * Math.max(1, outerRect.height - scroller.clientHeight);
            scroller.scrollTo({ top, behavior });
            if (instant) applyProgress(clamped);
            return;
          }
        }
        const doc = document.scrollingElement || document.documentElement;
        const vh = window.innerHeight || 720;
        const maxDoc = doc.scrollHeight - vh;
        if (maxDoc > 4) {
          const outerRect = outer.getBoundingClientRect();
          const top =
            doc.scrollHeight <= outerRect.height + 260
              ? clamped * maxDoc
              : (window.scrollY || doc.scrollTop) + outerRect.top + clamped * Math.max(1, outerRect.height - vh);
          window.scrollTo({ top, behavior });
          if (instant) applyProgress(clamped);
          return;
        }
      }
      applyProgress(clamped);
    },
    [applyProgress],
  );

  useEffect(() => {
    const outer = containerRef.current;
    const stage = stageRef.current;
    if (!outer || !stage) return undefined;

    let disposed = false;
    const w0 = Math.max(320, stage.clientWidth);
    const h0 = Math.max(480, stage.clientHeight);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, w0 / h0, 0.1, 100);
    camera.position.set(0, 0, 3.9);
    camera.lookAt(0, 0, 0);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return undefined;
    }

    renderer.setSize(w0, h0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.className = 'absolute inset-0 w-full h-full block z-0';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    stage.insertBefore(renderer.domElement, stage.firstChild);

    const baseUniforms = {
      uTime: { value: 0 },
      uProgress: { value: progressRef.current },
      uAmp: { value: lookRef.current.amp },
      uColor: { value: new THREE.Color('#070910') },
      uAccent: { value: new THREE.Color(lookRef.current.accentHex) },
      uRim: { value: new THREE.Color(lookRef.current.rimHex) },
      uPointer: { value: new THREE.Vector2(0, 0) },
    };

    // Full-stage liquid-metal silk wave backdrop
    // <----3D-DESIGN OF YOUR CHOICE----->
    const backdropGeo = new THREE.PlaneGeometry(7.6, 4.6, 88, 56);
    const silkMaterial = new THREE.ShaderMaterial({
      uniforms: baseUniforms,
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        varying float vWave;
        uniform float uTime;
        uniform float uProgress;
        uniform float uAmp;
        uniform vec2 uPointer;

        void main() {
          vUv = uv;
          vec3 pos = position;
          float pDist = length(uv - (uPointer * 0.5 + 0.5));
          float ripple = sin(pDist * 14.0 - uTime * 2.2) * exp(-pDist * 2.6) * 0.14;
          float foldA = sin(pos.x * 1.45 + uTime * 0.85 + uProgress * 3.1) * cos(pos.y * 1.2 - uTime * 0.6);
          float foldB = sin((pos.x + pos.y) * 2.1 - uTime * 0.55) * 0.45;
          float disp = (foldA + foldB + ripple) * (uAmp * 1.8 + uProgress * 0.24);
          vWave = disp;
          pos.z += disp;

          // Approximate perturbed normal in view space for crisp specular folds
          vec3 perturbed = normalize(vec3(
            -cos(pos.x * 1.45 + uTime * 0.85 + uProgress * 3.1) * 0.55,
            sin(pos.y * 1.2 - uTime * 0.6) * 0.45,
            1.0
          ));
          vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
          vViewPos = -mvPos.xyz;
          vNormal = normalize(normalMatrix * perturbed);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        varying float vWave;
        uniform float uTime;
        uniform float uProgress;
        uniform vec3 uColor;
        uniform vec3 uAccent;
        uniform vec3 uRim;

        float hash21(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }

        void main() {
          vec3 N = normalize(vNormal);
          vec3 V = normalize(vViewPos);
          vec3 L = normalize(vec3(0.45, 0.75, 0.9));
          float diff = max(dot(N, L), 0.0);
          float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.6);
          vec3 H = normalize(L + V);
          float spec = pow(max(dot(N, H), 0.0), 28.0);

          float ribbon = smoothstep(-0.18, 0.24, vWave);
          vec3 darkSilk = mix(uColor, uAccent * 0.34, ribbon * 0.75 + diff * 0.25);
          vec3 iridescent = mix(darkSilk, uAccent, fresnel * 0.68);
          vec3 chrome = iridescent + uRim * (spec * 0.55 + fresnel * 0.28);

          // Restrained architectural film micro-grain (subtle 2.5%)
          float grain = (hash21(vUv * 420.0 + fract(uTime * 0.25)) - 0.5) * 0.028;
          vec3 color = chrome + vec3(grain);

          // Soft editorial edge vignette keeping center luminously clear
          vec2 c = vUv - 0.5;
          float vig = 1.0 - dot(c, c) * 0.65;
          color *= clamp(vig, 0.32, 1.0);

          gl_FragColor = vec4(color, 1.0);
        }
      `,
      side: THREE.DoubleSide,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const backdrop = new THREE.Mesh(backdropGeo, silkMaterial);
    backdrop.position.z = -0.9;
    scene.add(backdrop);

    // Sculpted floating couture lookbook monolith plates angled on stage right
    // <----3D-DESIGN OF YOUR CHOICE----->
    const plateGeo = new THREE.BoxGeometry(1.45, 2.05, 0.04, 24, 32, 1);
    const plateMat = new THREE.ShaderMaterial({
      uniforms: baseUniforms,
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        varying float vWave;
        uniform float uTime;
        uniform float uProgress;
        uniform float uAmp;

        void main() {
          vUv = uv;
          vec3 pos = position;
          float bend = sin(pos.y * 2.4 + uTime * 1.1 + uProgress * 2.5) * 0.08 * (0.5 + uAmp * 3.0);
          pos.z += bend;
          vWave = bend;
          vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
          vViewPos = -mvPos.xyz;
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        varying float vWave;
        uniform vec3 uColor;
        uniform vec3 uAccent;
        uniform vec3 uRim;

        void main() {
          vec3 N = normalize(vNormal);
          vec3 V = normalize(vViewPos);
          float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.2);
          float diag = smoothstep(0.15, 0.85, vUv.x * 0.55 + vUv.y * 0.45 + vWave * 2.0);
          vec3 body = mix(uColor * 1.4, uAccent * 0.55, diag * 0.65);
          body += uRim * fresnel * 0.85;

          float border = step(vUv.x, 0.018) + step(0.982, vUv.x) + step(vUv.y, 0.015) + step(0.985, vUv.y);
          vec3 color = mix(body, uAccent, clamp(border, 0.0, 1.0) * 0.72);
          gl_FragColor = vec4(color, 0.92);
        }
      `,
      transparent: true,
    });

    const plateCount = 5;
    const plates: THREE.Mesh[] = [];
    for (let i = 0; i < plateCount; i++) {
      // <----3D-DESIGN OF YOUR CHOICE----->
      const plate = new THREE.Mesh(plateGeo, plateMat);
      const t = i / (plateCount - 1);
      plate.position.set(0.75 + (t - 0.5) * 1.15, (t - 0.5) * 0.28, -0.35 + i * 0.16);
      plate.rotation.y = -0.32 + t * 0.22;
      plate.rotation.z = (t - 0.5) * 0.08;
      plates.push(plate);
      scene.add(plate);
    }

    const scroller = findScrollContainer(outer);

    const onScroll = () => {
      if (disposed) return;
      const { progress, scrollable } = readScrollProgress(outer, scroller ?? findScrollContainer(outer));
      if (scrollable) applyProgress(progress);
    };

    const onWheel = (e: WheelEvent) => {
      if (disposed || Math.abs(e.deltaY) < 0.01) return;
      const impulse = (Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY), 160)) / 420;
      wheelVelRef.current = Math.max(-1.2, Math.min(1.2, wheelVelRef.current + impulse));
      const { scrollable } = readScrollProgress(outer, scroller ?? findScrollContainer(outer));
      if (!scrollable || !e.isTrusted) {
        applyProgress(targetProgressRef.current + e.deltaY / 1100);
      }
    };

    const onResize = () => {
      if (disposed) return;
      const w = Math.max(320, stage.clientWidth);
      const h = Math.max(480, stage.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      onScroll();
    };

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(stage);
    ro?.observe(outer);
    const wheelTarget: EventTarget = scroller?.dataset.showcaseScrollStage === 'true' ? scroller : outer;
    scroller?.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('scroll', onScroll, { passive: true, capture: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    wheelTarget.addEventListener('wheel', onWheel as EventListener, { passive: true });
    window.addEventListener('resize', onResize);
    onScroll();

    const accentColorObj = new THREE.Color();
    const rimColorObj = new THREE.Color();
    const pointerVec = new THREE.Vector2(0, 0);

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      rafRef.current = requestAnimationFrame(animate);

      if (!reducedRef.current && !pausedRef.current) {
        timeRef.current += 0.014 * speedRef.current;
      }

      progressRef.current += (targetProgressRef.current - progressRef.current) * (reducedRef.current ? 1 : 0.14);
      wheelVelRef.current *= 0.9;

      const look = lookRef.current;
      const p = progressRef.current;
      const vel = wheelVelRef.current;
      accentColorObj.set(look.accentHex);
      rimColorObj.set(look.rimHex);
      pointerVec.set(pointerRef.current.x, pointerRef.current.y);

      camera.position.z += (3.95 - p * 0.65 - vel * 0.12 - camera.position.z) * 0.08;
      camera.position.y += ((0.5 - p) * 0.34 - camera.position.y) * 0.08;

      silkMaterial.uniforms.uTime.value = timeRef.current;
      silkMaterial.uniforms.uProgress.value +=
        (p + Math.abs(vel) * 0.14 - silkMaterial.uniforms.uProgress.value) * 0.1;
      silkMaterial.uniforms.uAmp.value +=
        ((reducedRef.current ? look.amp * 0.4 : look.amp + Math.abs(vel) * 0.06) - silkMaterial.uniforms.uAmp.value) *
        0.08;
      (silkMaterial.uniforms.uAccent.value as THREE.Color).lerp(accentColorObj, 0.08);
      (silkMaterial.uniforms.uRim.value as THREE.Color).lerp(rimColorObj, 0.08);
      (silkMaterial.uniforms.uPointer.value as THREE.Vector2).lerp(pointerVec, 0.08);

      plateMat.uniforms.uTime.value = timeRef.current;
      plateMat.uniforms.uProgress.value = silkMaterial.uniforms.uProgress.value;
      plateMat.uniforms.uAmp.value = silkMaterial.uniforms.uAmp.value;
      (plateMat.uniforms.uAccent.value as THREE.Color).copy(silkMaterial.uniforms.uAccent.value as THREE.Color);
      (plateMat.uniforms.uRim.value as THREE.Color).copy(silkMaterial.uniforms.uRim.value as THREE.Color);

      plates.forEach((plate, i) => {
        const t = i / (plateCount - 1);
        const sway = reducedRef.current ? 0 : Math.sin(timeRef.current * 0.75 + i * 0.7) * 0.04;
        plate.position.x = 0.72 + (t - 0.5) * (0.95 + p * 0.85) + pointerRef.current.x * 0.14 * (i - 2);
        plate.position.y = (t - 0.5) * (0.24 + p * 0.36) + sway - pointerRef.current.y * 0.08;
        plate.position.z = -0.45 + i * 0.16 + Math.sin(p * Math.PI + t * 2.2) * 0.22;
        plate.rotation.y = -0.42 + t * 0.24 + p * 0.68 + pointerRef.current.x * 0.12;
        plate.rotation.x = (p - 0.5) * 0.18 + pointerRef.current.y * 0.08 + sway * 0.5;
      });

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      ro?.disconnect();
      scroller?.removeEventListener('scroll', onScroll);
      document.removeEventListener('scroll', onScroll, { capture: true });
      window.removeEventListener('scroll', onScroll);
      wheelTarget.removeEventListener('wheel', onWheel as EventListener);
      window.removeEventListener('resize', onResize);
      if (stage.contains(renderer.domElement)) {
        stage.removeChild(renderer.domElement);
      }
      backdropGeo.dispose();
      silkMaterial.dispose();
      plateGeo.dispose();
      plateMat.dispose();
      renderer.dispose();
    };
  }, [applyProgress]);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointerRef.current = {
      x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
      y: -(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1),
    };
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setPaused((prev) => !prev);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        const next = (lookIdx + 1) % LOOKBOOK_EDITIONS.length;
        setLookIdx(next);
        scrollToProgress(LOOKBOOK_EDITIONS[next].scrollTarget);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        const next = (lookIdx - 1 + LOOKBOOK_EDITIONS.length) % LOOKBOOK_EDITIONS.length;
        setLookIdx(next);
        scrollToProgress(LOOKBOOK_EDITIONS[next].scrollTarget);
      }
    },
    [lookIdx, scrollToProgress],
  );

  const currentLook = LOOKBOOK_EDITIONS[lookIdx];

  return (
    <section
      ref={containerRef}
      onKeyDown={handleKeyDown}
      data-preview-ready="true"
      data-component="COMP-093"
      className={`relative w-full min-h-[240vh] overflow-x-clip bg-[#06070a] text-[#f4f4f0] ${className}`.trim()}
      aria-label="High-fashion editorial liquid-metal card with GLSL displacement and iridescent fresnel rim"
      role="region"
      tabIndex={0}
    >
      {/* Sticky Couture WebGL Stage */}
      <div
        ref={stageRef}
        onPointerMove={handlePointerMove}
        className="sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-hidden flex flex-col justify-between p-6 md:p-10"
        style={height ? { height: `max(640px, ${height}px)` } : undefined}
      >
        {/* Top Couture Masthead */}
        <header className="relative z-10 pointer-events-none flex flex-wrap items-center justify-between gap-4 border-b border-white/15 pb-4">
          <div className="flex items-center gap-3">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: currentLook.accentHex, boxShadow: `0 0 12px ${currentLook.accentHex}` }}
              aria-hidden="true"
            />
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.26em] text-[#c7d2fe]">
              EDITION 093 · ATELIER MERCURY
            </span>
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center gap-2" role="tablist" aria-label="Lookbook editions">
            <div className="hidden sm:flex items-center gap-2 mr-2 font-mono text-[11px] uppercase tracking-wider text-[#c7d2fe]">
              <div className="w-20 h-1.5 bg-white/15 rounded-full overflow-hidden" aria-hidden="true">
                <div
                  className="h-full transition-[width] duration-75"
                  style={{ width: `${progressPct}%`, backgroundColor: currentLook.accentHex }}
                />
              </div>
              <span className="tabular-nums w-9 text-right">{progressPct}%</span>
            </div>
            {LOOKBOOK_EDITIONS.map((look, idx) => {
              const active = idx === lookIdx;
              return (
                <button
                  key={look.code}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setLookIdx(idx);
                    scrollToProgress(look.scrollTarget);
                  }}
                  className="px-3 py-1.5 border font-mono text-xs uppercase tracking-wider transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366f1]"
                  style={{
                    borderColor: active ? look.accentHex : 'rgba(244,244,240,0.2)',
                    backgroundColor: active ? look.accentHex : 'rgba(6,7,10,0.72)',
                    color: active ? '#ffffff' : '#e2e8f0',
                  }}
                >
                  {look.code} · {look.tag}
                </button>
              );
            })}
          </div>
        </header>

        {/* Editorial Typographic Lockup (left anchored so center-right 3D plates stay exposed) */}
        <div className="relative z-10 pointer-events-none my-auto max-w-xl bg-gradient-to-r from-[#06070a]/80 via-[#06070a]/55 to-transparent p-5 md:p-6 border-l-2 border-[#6366f1]">
          <div className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#a5b4fc]">
            AW // 2026 · LOOK {currentLook.code} · SCROLL {progressPct}%
          </div>
          <h2 className="mt-2 text-[clamp(2.2rem,5vw,4.1rem)] font-serif italic font-black tracking-tight text-[#f4f4f0] leading-[0.95]">
            {currentLook.title}
          </h2>
          <p className="mt-4 max-w-md text-sm md:text-base text-[#e2e8f0]/90 leading-relaxed font-serif">
            {currentLook.subtitle}
          </p>
        </div>

        {/* Bottom Tension Scrubber & Controls */}
        <footer className="relative z-10 pointer-events-auto flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-4 bg-[#06070a]/65 backdrop-blur-xs px-3 py-2 -mx-3">
          <span className="pointer-events-none font-mono text-xs text-[#a5b4fc] uppercase tracking-widest">
            {reducedMotion ? 'reduced motion · scroll to scrub' : 'scroll or wheel to sculpt silk · press p to pause'}
          </span>

          <div className="flex items-center gap-3">
            <label htmlFor={`tension-${uid}`} className="font-mono text-xs uppercase tracking-wider text-[#f4f4f0]/80">
              Tension {progressPct}%
            </label>
            <input
              id={`tension-${uid}`}
              type="range"
              min={0}
              max={100}
              value={progressPct}
              onChange={(e) => scrollToProgress(Number(e.target.value) / 100, true)}
              className="w-28 accent-[#6366f1] cursor-pointer"
            />
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-pressed={paused}
              className="px-3 py-1 border border-white/25 bg-[#06070a]/80 text-xs font-mono uppercase tracking-wider text-[#f4f4f0] hover:border-[#6366f1] hover:bg-[#6366f1] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366f1]"
            >
              {paused ? 'Resume' : 'Pause'}
            </button>
          </div>
        </footer>
      </div>

      {/* Scrolled Lookbook Chapters */}
      <div className="relative z-10 pointer-events-none px-6 md:px-10 py-[12vh] pb-[18vh] space-y-[24vh]">
        {LOOKBOOK_EDITIONS.map((look, idx) => {
          const active = idx === lookIdx;
          return (
            <article
              key={look.code}
              className="pointer-events-auto max-w-sm ml-auto border backdrop-blur-md p-5 transition-colors"
              style={{
                borderColor: active ? look.accentHex : 'rgba(244,244,240,0.18)',
                backgroundColor: active ? 'rgba(13,15,28,0.88)' : 'rgba(6,7,10,0.78)',
              }}
            >
              <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.22em]" style={{ color: look.rimHex }}>
                <span>
                  LOOK {look.code} · {look.tag}
                </span>
                <span className="tabular-nums">{Math.round(look.scrollTarget * 100)}%</span>
              </div>
              <h3 className="mt-2 font-serif italic text-xl font-bold text-[#f4f4f0]">{look.title}</h3>
              <p className="mt-1.5 text-sm text-[#e2e8f0]/80 leading-relaxed font-serif">{look.subtitle}</p>
              <button
                type="button"
                onClick={() => {
                  setLookIdx(idx);
                  scrollToProgress(look.scrollTarget);
                }}
                className="mt-3 px-3 py-1 font-mono text-[11px] uppercase tracking-wider border border-white/25 text-[#f4f4f0] hover:border-[#6366f1] hover:bg-[#6366f1] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366f1]"
              >
                Inspect Look
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export default COMP_093_HighFashionEditorial;
