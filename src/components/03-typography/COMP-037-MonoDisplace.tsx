import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

/**
 * COMP-037 MonoDisplace — Monochromatic visual systems
 *
 * Art-directed world: Obsidian Indigo monochromatic (#06070A / #141830 / #6366F1 / #A5B4FC).
 *
 * High-contrast kinetic typography painted to an offscreen Canvas 2D surface in
 * logical viewport coordinates, uploaded as a CanvasTexture, and draped over a
 * high-segment displaced WebGL mesh with Fresnel rim glow, scanline texture,
 * and chromatic aberration. Transparent alpha falloff eliminates box seams.
 *
 * Accessibility: full keyboard operability (Escape resets, Tab focuses), ARIA
 * labels, reduced-motion gating via prefers-reduced-motion.
 */

type PulseMode = 'wave' | 'surge' | 'calm';

function paintMonoTypography(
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

  const lines = ['MONO', 'CHROMA'];
  let fontSize = Math.round(Math.min(cw * 0.16, ch * 0.18, 156));
  const setFont = (size: number) => {
    ctx.font = `900 ${size}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
  };
  setFont(fontSize);

  const tracking = Math.max(4, cw * 0.016);
  const maxAllowedW = cw * 0.82;
  const widestLine = Math.max(
    ...lines.map((line) => {
      const chars = line.split('');
      const glyphSum = chars.reduce((acc, c) => acc + ctx.measureText(c).width, 0);
      return glyphSum + tracking * Math.max(0, chars.length - 1);
    }),
  );
  if (widestLine > maxAllowedW && widestLine > 0) {
    fontSize = Math.max(28, Math.floor(fontSize * (maxAllowedW / widestLine)));
    setFont(fontSize);
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';

  const lineStep = fontSize * 1.08;
  const centerY = ch * 0.49;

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
export function COMP_037_MonoDisplace({
  className = '',
}: { className?: string } = {}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const pointerRef = useRef({ x: 0.5, y: 0.5 });
  const targetRef = useRef({ x: 0.5, y: 0.5 });
  const pulseImpulseRef = useRef(0);

  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );
  const [pulseMode, setPulseMode] = useState<PulseMode>('wave');
  const [aberrScale, setAberrScale] = useState(1.25);
  const [zDepthScale, setZDepthScale] = useState(1.75);

  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;
  const pulseModeRef = useRef(pulseMode);
  pulseModeRef.current = pulseMode;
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
    paintMonoTypography(offscreen, octx, cw, ch, dpr);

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
        uDisplace: { value: reducedMotionRef.current ? 0.0 : 0.42 },
        uAberr: { value: aberrScaleRef.current },
        uZDepth: { value: zDepthScaleRef.current },
        uText: { value: textTexture },
        uGrain: { value: grainTexture },
        uInk: { value: new THREE.Color('#a5b4fc') },
        uAccent: { value: new THREE.Color('#6366f1') },
        uDeep: { value: new THREE.Color('#1e2246') },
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
          float wave = sin(uv.y * 5.0 + uTime * 2.1) * 0.22 + cos(uv.x * 4.5 - uTime * 1.5) * 0.14;
          float ripple = exp(-distance(uv, uPointer) * 7.5) * 0.78;
          float vertWave = (uPointer.y - 0.5) * 0.42 + sin(uTime * 1.35 + uv.x * 3.2) * 0.14;
          float lift = mask * ((wave + ripple) * uDisplace + vertWave) * uZDepth;
          pos.z += lift;
          vNormal = normalize(vec3(
            -sin(uv.x * 4.5 - uTime * 1.5) * 0.34 * mask * uZDepth,
            -cos(uv.y * 5.0 + uTime * 2.1) * 0.34 * mask * uZDepth,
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
        uniform vec3 uAccent;
        uniform vec3 uDeep;

        void main() {
          float mask = texture2D(uText, vUv).a;
          float dPtr = exp(-distance(vUv, uPointer) * 3.6);
          float pulse = 0.75 + 0.25 * sin(uTime * 2.0 + vUv.y * 5.0);
          vec2 dir = normalize((vUv - uPointer) + vec2(0.85, 0.28));
          vec2 aberr = dir * (0.011 + dPtr * 0.019 + uDisplace * 0.008) * pulse * uAberr;
          float maskR = texture2D(uText, clamp(vUv + aberr, 0.002, 0.998)).a;
          float maskG = texture2D(uText, clamp(vUv + aberr * 0.18, 0.002, 0.998)).a;
          float maskB = texture2D(uText, clamp(vUv - aberr, 0.002, 0.998)).a;
          float halo = max(max(maskR, maskG), maskB) - mask;

          vec4 grainSample = texture2D(uGrain, vUv * 3.0 + uTime * 0.08);
          float grain = (grainSample.r - 0.5) * 0.14;
          float scan = sin(vUv.y * 180.0 + uTime * 2.0) * 0.045;
          float fresnel = pow(max(0.0001, 1.0 - max(0.05, dot(normalize(vNormal), vec3(0.0, 0.0, 1.0)))), 2.4);

          vec3 bodyCol = mix(uDeep, uInk, 0.55 + 0.35 * sin(vUv.y * 3.14159));
          bodyCol = mix(bodyCol, uAccent, fresnel * 0.72);
          bodyCol += vec3(maskR - mask, 0.0, maskB - mask) * (0.65 + uAberr * 0.18);
          bodyCol += grain - scan;

          vec3 prismCol = vec3(maskR * 1.08, maskG * 0.45, maskB * 1.18);
          vec3 edgeTint = mix(uAccent * 1.15, prismCol, clamp(0.78 + uAberr * 0.05, 0.0, 1.0));
          vec3 finalCol = mix(edgeTint, bodyCol, mask);

          float alpha = clamp(mask * 0.98 + clamp(halo, 0.0, 1.0) * 0.88, 0.0, 1.0);
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(finalCol, alpha);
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

      paintMonoTypography(offscreen, octx, w, h, curDpr);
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

    let time = 0.6;
    const renderFrame = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const baseDisp =
        pulseModeRef.current === 'surge' ? 0.85 : pulseModeRef.current === 'calm' ? 0.2 : 0.45;
      material.uniforms.uTime.value = time;
      material.uniforms.uPointer.value.set(pointerRef.current.x, pointerRef.current.y);
      material.uniforms.uDisplace.value = reducedMotionRef.current
        ? 0.0
        : baseDisp + pulseImpulseRef.current;
      material.uniforms.uAberr.value = aberrScaleRef.current;
      const zScale = zDepthScaleRef.current;
      material.uniforms.uZDepth.value = reducedMotionRef.current ? 0.0 : zScale;
      const tilt = Math.min(1.6, zScale * 0.45);
      mesh.rotation.x = (pointerRef.current.y - 0.5) * -0.34 * tilt + Math.sin(time * 0.9) * 0.31 * tilt;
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
        pulseImpulseRef.current *= 0.94;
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
  }, [pulseMode, aberrScale, reducedMotion]);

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
      setPulseMode('wave');
      pulseImpulseRef.current = 0;
    }
  }, []);

  const cycleMode = () => {
    pulseImpulseRef.current = 0.55;
    setPulseMode((m) => (m === 'wave' ? 'surge' : m === 'surge' ? 'calm' : 'wave'));
  };

  return (
    <div
      ref={containerRef}
      className={`composer comp-037 relative min-h-screen w-full overflow-hidden bg-[#06070a] text-[#a5b4fc] flex flex-col justify-between ${className}`}
      onPointerMove={handlePointerMove}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="region"
      aria-label="Monochromatic indigo kinetic typography system"
      aria-roledescription="visual system"
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
      data-preview-ready="true"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 w-full h-full block"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-6xl w-full flex-1 flex flex-col justify-between px-6 py-8 md:px-10 md:py-12 pointer-events-none">
        <header className="pointer-events-auto flex flex-wrap items-center justify-between gap-4 border-b border-[#6366f1]/25 pb-5">
          <div>
            <span className="font-mono text-[11px] font-semibold tracking-[0.26em] text-[#818cf8] uppercase">
              Monochromatic System · 037
            </span>
            <h1 className="mt-1 text-2xl sm:text-3xl font-black tracking-tight text-[#e0e7ff]">
              Mono<span className="text-[#6366f1]">Chroma</span>
            </h1>
          </div>
          <div className="flex items-center gap-2">
            {(['#06070a', '#1e2246', '#6366f1', '#a5b4fc'] as const).map((hex) => (
              <span
                key={hex}
                className="w-4 h-4 rounded-full border border-white/25"
                style={{ backgroundColor: hex }}
                title={hex}
              />
            ))}
            <span className="ml-2 font-mono text-xs uppercase tracking-widest text-[#a5b4fc]/85">
              MODE: {pulseMode}
            </span>
          </div>
        </header>

        <footer className="pointer-events-auto flex flex-wrap items-center justify-between gap-4 border-t border-[#6366f1]/25 pt-5">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              className="px-5 py-2.5 rounded text-xs font-bold tracking-wider uppercase text-[#06070a] bg-[#a5b4fc] hover:bg-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818cf8]"
              onClick={cycleMode}
            >
              Explore system ({pulseMode})
            </button>
            <button
              type="button"
              className="px-5 py-2.5 rounded text-xs font-bold tracking-wider uppercase text-[#a5b4fc] border border-[#6366f1]/45 bg-[#0b1220]/70 hover:bg-[#6366f1]/20 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818cf8]"
              onClick={() => {
                targetRef.current = { x: 0.5, y: 0.5 };
                pulseImpulseRef.current = 0;
                setPulseMode('wave');
                setAberrScale(1.25);
                setZDepthScale(1.75);
              }}
            >
              Reset view
            </button>
            <label className="flex items-center gap-2 px-3 py-1.5 rounded border border-[#6366f1]/40 bg-[#0b1220]/80 text-[10px] font-mono uppercase tracking-wider text-[#a5b4fc]">
              <span>Z-Axis</span>
              <input
                type="range"
                min={0}
                max={4}
                step={0.05}
                value={zDepthScale}
                onChange={(e) => setZDepthScale(parseFloat(e.target.value))}
                aria-label="Z-axis relief displacement depth"
                className="w-20 sm:w-24 accent-[#6366f1] cursor-pointer"
              />
              <span className="min-w-[4.2rem] text-right text-[#e0e7ff]">
                {Math.round(zDepthScale * 100)}%{zDepthScale >= 3.2 ? ' ABS' : ''}
              </span>
            </label>
            <label className="flex items-center gap-2.5 px-3 py-1.5 rounded border border-[#6366f1]/40 bg-[#0b1220]/80 text-[10px] font-mono uppercase tracking-wider text-[#a5b4fc]">
              <span>Aberr</span>
              <input
                type="range"
                min={0}
                max={4}
                step={0.05}
                value={aberrScale}
                onChange={(e) => setAberrScale(parseFloat(e.target.value))}
                aria-label="Chromatic aberration intensity"
                className="w-24 sm:w-28 accent-[#818cf8] cursor-pointer"
              />
              <span className="min-w-[4.5rem] text-right text-[#e0e7ff]">
                {Math.round(aberrScale * 100)}%{aberrScale >= 3.2 ? ' ABS' : ''}
              </span>
            </label>
          </div>
          <span className="font-mono text-xs tracking-[0.2em] uppercase text-[#818cf8]/85">
            {reducedMotion ? 'Reduced motion active' : 'Obsidian Indigo · GLSL Displacement'}
          </span>
        </footer>
      </div>
    </div>
  );
}

export default COMP_037_MonoDisplace;
