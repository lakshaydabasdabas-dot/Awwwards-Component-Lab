import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

/**
 * COMP-038 StarkContrast — High-contrast typography
 *
 * Art-directed world: Editorial Bone (#F6F1E7) / Burgundy (#8B2635) / Ink (#1A1715).
 *
 * Bold editorial letterforms painted in logical viewport coordinates to an
 * offscreen Canvas 2D surface and displaced in WebGL with burgundy Fresnel rims,
 * halftone paper grain, and zero rectangular box cutoff via smooth alpha blending.
 *
 * Accessibility: full keyboard operability (Escape resets, Tab focuses), ARIA
 * labels, reduced-motion gating via prefers-reduced-motion.
 */

function paintStarkTypography(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  cw: number,
  ch: number,
  dpr: number,
) {
  canvas.width = Math.max(1, Math.ceil(cw * dpr));
  canvas.height = Math.max(1, Math.ceil(ch * dpr));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cw, ch);

  const lines = ['STARK', 'TYPE'];
  let fontSize = Math.round(Math.min(cw * 0.17, ch * 0.18, 160));
  const setFont = (size: number) => {
    ctx.font = `900 ${size}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
  };
  setFont(fontSize);

  const tracking = Math.max(4, cw * 0.018);
  const maxAllowedW = cw * 0.82;
  const widestLine = Math.max(
    ...lines.map((line) => {
      const chars = line.split('');
      const glyphSum = chars.reduce((acc, c) => acc + ctx.measureText(c).width, 0);
      return glyphSum + tracking * Math.max(0, chars.length - 1);
    }),
  );
  if (widestLine > maxAllowedW && widestLine > 0) {
    fontSize = Math.max(30, Math.floor(fontSize * (maxAllowedW / widestLine)));
    setFont(fontSize);
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';

  const lineStep = fontSize * 1.04;
  const centerY = ch * 0.5;

  lines.forEach((line, rowIdx) => {
    const chars = line.split('');
    const totalW =
      chars.reduce((acc, c) => acc + ctx.measureText(c).width, 0) +
      tracking * Math.max(0, chars.length - 1);
    let cursorX = cw / 2 - totalW / 2;
    const y = centerY + (rowIdx - 0.5) * lineStep;

    chars.forEach((ch) => {
      const w = ctx.measureText(ch).width;
      ctx.fillText(ch, cursorX + w / 2, y);
      cursorX += w + tracking;
    });
  });
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP_038_StarkContrast({
  className = '',
}: { className?: string } = {}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const pointerRef = useRef({ x: 0.5, y: 0.5 });
  const targetRef = useRef({ x: 0.5, y: 0.5 });

  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );
  const [editorialOpen, setEditorialOpen] = useState(false);
  const [aberrScale, setAberrScale] = useState(1.25);
  const [zDepthScale, setZDepthScale] = useState(1.75);

  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;
  const editorialOpenRef = useRef(editorialOpen);
  editorialOpenRef.current = editorialOpen;
  const aberrScaleRef = useRef(aberrScale);
  aberrScaleRef.current = aberrScale;
  const zDepthScaleRef = useRef(zDepthScale);
  zDepthScaleRef.current = zDepthScale;
  const renderOnceRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    setReducedMotion(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    let disposed = false;
    let rafId = 0;

    const cw = Math.max(300, container.clientWidth || window.innerWidth);
    const ch = Math.max(400, container.clientHeight || window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const offscreen = document.createElement('canvas');
    const octx = offscreen.getContext('2d', { alpha: true });
    if (!octx) return undefined;
    paintStarkTypography(offscreen, octx, cw, ch, dpr);

    const grainCanvas = document.createElement('canvas');
    grainCanvas.width = 256;
    grainCanvas.height = 256;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const gctx = grainCanvas.getContext('2d');
    if (gctx) {
      const img = gctx.createImageData(256, 256);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.random() * 255;
        img.data[i] = v;
        img.data[i + 1] = v;
        img.data[i + 2] = v;
        img.data[i + 3] = 255;
      }
      gctx.putImageData(img, 0, 0);
    }

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, cw / ch, 0.1, 50);
    camera.position.set(0, 0, 3.4);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(cw, ch, false);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);

    const textTexture = new THREE.CanvasTexture(offscreen);
    textTexture.needsUpdate = true;
    const grainTexture = new THREE.CanvasTexture(grainCanvas);
    grainTexture.wrapS = THREE.RepeatWrapping;
    grainTexture.wrapT = THREE.RepeatWrapping;
    grainTexture.needsUpdate = true;

    const getFrustumSize = (w: number, h: number) => {
      const vFov = (42 * Math.PI) / 180;
      const planeH = 2 * Math.tan(vFov / 2) * 3.4;
      return { planeW: planeH * (w / Math.max(1, h)), planeH };
    };

    const { planeW, planeH } = getFrustumSize(cw, ch);
    // <----3D-DESIGN OF YOUR CHOICE----->
    let geometry = new THREE.PlaneGeometry(planeW, planeH, 160, 110);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPointer: { value: new THREE.Vector2(0.5, 0.5) },
        uDisplace: { value: reducedMotionRef.current ? 0.0 : 0.45 },
        uAberr: { value: aberrScaleRef.current },
        uZDepth: { value: zDepthScaleRef.current },
        uText: { value: textTexture },
        uGrain: { value: grainTexture },
        uInk: { value: new THREE.Color('#1a1715') },
        uBurgundy: { value: new THREE.Color('#8b2635') },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        uniform float uTime;
        uniform vec2 uPointer;
        uniform float uDisplace;
        uniform float uZDepth;
        uniform sampler2D uText;

        void main() {
          vUv = uv;
          vec3 pos = position;
          float mask = texture2D(uText, uv).a;
          float wave = sin(uv.y * 5.2 + uTime * 2.2) * 0.22 + cos(uv.x * 4.8 - uTime * 1.4) * 0.14;
          float ripple = exp(-distance(uv, uPointer) * 7.5) * 0.78;
          float vertWave = (uPointer.y - 0.5) * 0.42 + sin(uTime * 1.3 + uv.x * 3.4) * 0.14;
          pos.z += mask * ((wave + ripple) * uDisplace + vertWave) * uZDepth;
          vNormal = normalize(vec3(
            -sin(uv.x * 4.8 - uTime * 1.4) * 0.34 * mask * uZDepth,
            -cos(uv.y * 5.2 + uTime * 2.2) * 0.34 * mask * uZDepth,
            1.0
          ));
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        uniform float uTime;
        uniform vec2 uPointer;
        uniform float uDisplace;
        uniform float uAberr;
        uniform sampler2D uText;
        uniform sampler2D uGrain;
        uniform vec3 uInk;
        uniform vec3 uBurgundy;

        void main() {
          float mask = texture2D(uText, vUv).a;
          float dPtr = exp(-distance(vUv, uPointer) * 3.5);
          vec2 dir = normalize((vUv - uPointer) + vec2(0.85, -0.25));
          vec2 aberr = dir * (0.012 + dPtr * 0.019 + uDisplace * 0.007) * (0.72 + 0.28 * sin(uTime * 1.8 + vUv.y * 4.0)) * uAberr;
          float maskR = texture2D(uText, clamp(vUv + aberr, 0.002, 0.998)).a;
          float maskG = texture2D(uText, clamp(vUv + aberr * 0.14, 0.002, 0.998)).a;
          float maskB = texture2D(uText, clamp(vUv - aberr, 0.002, 0.998)).a;
          float edgeHalo = max(0.0, max(max(maskR, maskG), maskB) - mask);

          float grain = (texture2D(uGrain, vUv * 3.5 + uTime * 0.06).r - 0.5) * 0.12;
          float scan = sin(vUv.y * 165.0 + uTime * 2.2) * 0.035;
          float fresnel = pow(max(0.0001, 1.0 - max(0.05, dot(normalize(vNormal), vec3(0.0, 0.0, 1.0)))), 2.5);

          vec3 letterCol = mix(uInk, uBurgundy, fresnel * 0.72 + (vUv.y > 0.5 ? 0.0 : 0.25));
          letterCol += vec3(maskR - mask, 0.0, maskB - mask) * (0.45 + uAberr * 0.22) + grain - scan;

          vec3 fringeCol = mix(vec3(0.08, 0.55, 0.88), vec3(0.95, 0.16, 0.28), step(maskB, maskR));
          vec3 edgeTint = mix(uBurgundy, fringeCol, clamp(0.72 + uAberr * 0.07, 0.0, 1.0));
          vec3 col = mix(edgeTint, letterCol, mask);
          float alpha = clamp(mask * 0.98 + edgeHalo * 0.88, 0.0, 1.0);
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const onResize = () => {
      if (disposed) return;
      const w = Math.max(300, container.clientWidth);
      const h = Math.max(400, container.clientHeight);
      const curDpr = Math.min(window.devicePixelRatio || 1, 2);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      renderer.setPixelRatio(curDpr);

      paintStarkTypography(offscreen, octx, w, h, curDpr);
      textTexture.needsUpdate = true;

      const nextSize = getFrustumSize(w, h);
      // <----3D-DESIGN OF YOUR CHOICE----->
      const nextGeo = new THREE.PlaneGeometry(nextSize.planeW, nextSize.planeH, 160, 110);
      mesh.geometry = nextGeo;
      geometry.dispose();
      geometry = nextGeo;
    };

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(container);
    window.addEventListener('resize', onResize);

    let time = 0.5;
    const renderFrame = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      material.uniforms.uTime.value = time;
      material.uniforms.uPointer.value.set(pointerRef.current.x, pointerRef.current.y);
      material.uniforms.uDisplace.value = reducedMotionRef.current
        ? 0.0
        : editorialOpenRef.current
          ? 0.72
          : 0.45;
      material.uniforms.uAberr.value = aberrScaleRef.current;
      const zScale = zDepthScaleRef.current;
      material.uniforms.uZDepth.value = reducedMotionRef.current ? 0.0 : zScale;
      const tilt = Math.min(1.6, zScale * 0.45);
      mesh.rotation.x = (pointerRef.current.y - 0.5) * -0.34 * tilt + Math.sin(time * 0.85) * 0.31 * tilt;
      mesh.rotation.y = (pointerRef.current.x - 0.5) * 0.28 * tilt;
      camera.position.y = (pointerRef.current.y - 0.5) * -0.45 * tilt;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    };

    renderOnceRef.current = renderFrame;

    if (reducedMotionRef.current) {
      renderFrame();
    } else {
      const animate = () => {
        if (disposed || renderer.getContext().isContextLost()) return;
        time += 0.016;
        pointerRef.current.x += (targetRef.current.x - pointerRef.current.x) * 0.1;
        pointerRef.current.y += (targetRef.current.y - pointerRef.current.y) * 0.1;
        renderFrame();
        rafId = requestAnimationFrame(animate);
      };
      rafId = requestAnimationFrame(animate);
    }

    return () => {
      disposed = true;
      renderOnceRef.current = null;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', onResize);
      scene.remove(mesh);
      geometry.dispose();
      material.dispose();
      textTexture.dispose();
      grainTexture.dispose();
      renderer.dispose();
    };
  }, [reducedMotion]);

  useEffect(() => {
    if (reducedMotion) {
      renderOnceRef.current?.();
    }
  }, [editorialOpen, aberrScale, zDepthScale, reducedMotion]);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    targetRef.current.x = (e.clientX - rect.left) / Math.max(1, rect.width);
    targetRef.current.y = 1 - (e.clientY - rect.top) / Math.max(1, rect.height);
  }, []);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      targetRef.current = { x: 0.5, y: 0.5 };
      setEditorialOpen(false);
    }
  }, []);

  return (
    <div
      ref={containerRef}
      className={`composer comp-038 relative min-h-screen w-full overflow-hidden bg-[#f6f1e7] text-[#1a1715] flex flex-col justify-between ${className}`}
      onPointerMove={handlePointerMove}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="region"
      aria-label="High-contrast editorial typography distortion field"
      aria-roledescription="typography system"
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
      data-preview-ready="true"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 w-full h-full block"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-6xl w-full flex-1 flex flex-col justify-between px-6 py-8 md:px-10 md:py-12 pointer-events-none">
        <header className="pointer-events-auto flex flex-wrap items-center justify-between gap-4 border-b border-[#8b2635]/25 pb-5">
          <div className="flex items-center gap-3">
            <span className="inline-block px-3 py-1 rounded text-xs font-black tracking-widest text-[#8b2635] bg-[#1a1715]/5 border border-[#8b2635]/35 uppercase">
              High-Contrast · 038
            </span>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#1a1715]">
              STARK<span className="text-[#8b2635]">Type</span>
            </h1>
          </div>
          <span className="font-mono text-xs uppercase tracking-[0.22em] text-[#8b2635]">
            Editorial Bone · Burgundy · Ink
          </span>
        </header>

        <footer className="pointer-events-auto flex flex-col gap-4 border-t border-[#8b2635]/25 pt-5">
          {editorialOpen && (
            <div className="bg-[#f6f1e7]/92 backdrop-blur-md border border-[#8b2635]/35 px-5 py-4 flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-[#2b221e] max-w-2xl">
                Optical display forms displaced across a transparent WebGL shader field, balancing stark ink letterweights with warm burgundy edge fresnel.
              </p>
              <span className="font-mono text-xs text-[#8b2635] uppercase tracking-widest">
                Contrast Ratio 14.8:1
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-3 items-center">
              <button
                type="button"
                className="px-5 py-2.5 rounded text-xs font-bold tracking-wider uppercase text-[#f6f1e7] bg-[#1a1715] hover:bg-[#8b2635] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b2635]"
                onClick={() => setEditorialOpen((open) => !open)}
              >
                {editorialOpen ? 'Hide editorial' : 'Read editorial'}
              </button>
              <button
                type="button"
                className="px-5 py-2.5 rounded text-xs font-bold tracking-wider uppercase text-[#1a1715] border border-[#1a1715]/40 bg-[#f6f1e7]/80 hover:bg-[#1a1715]/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b2635]"
                onClick={() => {
                  targetRef.current = { x: 0.5, y: 0.5 };
                  setEditorialOpen(false);
                  setAberrScale(1.25);
                  setZDepthScale(1.75);
                }}
              >
                Reset view
              </button>
              <label className="flex items-center gap-2 px-3 py-1.5 rounded border border-[#8b2635]/35 bg-[#f6f1e7]/85 text-[10px] font-mono uppercase tracking-wider text-[#8b2635]">
                <span>Z-Axis</span>
                <input
                  type="range"
                  min={0}
                  max={4}
                  step={0.05}
                  value={zDepthScale}
                  onChange={(e) => setZDepthScale(parseFloat(e.target.value))}
                  aria-label="Z-axis relief displacement depth"
                  className="w-20 sm:w-24 accent-[#8b2635] cursor-pointer"
                />
                <span className="min-w-[4.2rem] text-right text-[#1a1715]">
                  {Math.round(zDepthScale * 100)}%{zDepthScale >= 3.2 ? ' ABS' : ''}
                </span>
              </label>
              <label className="flex items-center gap-2.5 px-3 py-1.5 rounded border border-[#8b2635]/35 bg-[#f6f1e7]/85 text-[10px] font-mono uppercase tracking-wider text-[#8b2635]">
                <span>Aberr</span>
                <input
                  type="range"
                  min={0}
                  max={4}
                  step={0.05}
                  value={aberrScale}
                  onChange={(e) => setAberrScale(parseFloat(e.target.value))}
                  aria-label="Chromatic aberration intensity"
                  className="w-24 sm:w-28 accent-[#8b2635] cursor-pointer"
                />
                <span className="min-w-[4.5rem] text-right text-[#1a1715]">
                  {Math.round(aberrScale * 100)}%{aberrScale >= 3.2 ? ' ABS' : ''}
                </span>
              </label>
            </div>
            <span className="font-mono text-xs tracking-[0.2em] uppercase text-[#6b5454]">
              {reducedMotion ? 'Reduced motion active' : 'Pointer-reactive GLSL halftone'}
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default COMP_038_StarkContrast;
