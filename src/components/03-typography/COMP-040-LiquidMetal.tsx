import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

/**
 * COMP-040 LiquidMetal — Glass, metallic and liquid material treatments
 *
 * Art-directed world: Botanical Deep Green (#0B1712 / #0D2418 / #8FD694 / #E6F3EA).
 *
 * Reflective liquid-metal GLSL shader over embossed logical-coordinate Canvas2D
 * typography with chrome-mint specular ridges, pointer ripple displacement, and
 * seamless alpha transparency against the dark botanical surface.
 *
 * Accessibility: full keyboard operability (Escape resets, Tab focuses), ARIA
 * labels, reduced-motion gating via prefers-reduced-motion.
 */

type ViscosityPreset = 'mercury' | 'emerald' | 'still';

function paintMetalTypography(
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

  const lines = ['LIQUID', 'METAL'];
  let fontSize = Math.round(Math.min(cw * 0.16, ch * 0.18, 156));
  const setFont = (size: number) => {
    ctx.font = `900 ${size}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
  };
  setFont(fontSize);

  const tracking = Math.max(4, cw * 0.017);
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

  const lineStep = fontSize * 1.06;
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
export function COMP_040_LiquidMetal({
  className = '',
}: { className?: string } = {}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const pointerRef = useRef({ x: 0.5, y: 0.5 });
  const targetRef = useRef({ x: 0.5, y: 0.5 });
  const surgeRef = useRef(0);

  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );
  const [preset, setPreset] = useState<ViscosityPreset>('mercury');
  const [aberrScale, setAberrScale] = useState(1.25);
  const [zDepthScale, setZDepthScale] = useState(1.75);

  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;
  const presetRef = useRef(preset);
  presetRef.current = preset;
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
    paintMetalTypography(offscreen, octx, cw, ch, dpr);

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
        uDisplace: { value: reducedMotionRef.current ? 0.0 : 0.48 },
        uAberr: { value: aberrScaleRef.current },
        uZDepth: { value: zDepthScaleRef.current },
        uText: { value: textTexture },
        uGrain: { value: grainTexture },
        uDeep: { value: new THREE.Color('#133322') },
        uAccent: { value: new THREE.Color('#8fd694') },
        uChrome: { value: new THREE.Color('#e6f7ea') },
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
          float wave1 = sin(uv.y * 5.5 + uTime * 2.1) * 0.22;
          float wave2 = cos(uv.x * 4.8 - uTime * 1.6 + uv.y * 2.0) * 0.16;
          float ripple = exp(-distance(uv, uPointer) * 7.2) * 0.82;
          float vertLift = (uPointer.y - 0.5) * 0.44 + sin(uTime * 1.45 + uv.x * 3.0) * 0.16;
          pos.z += mask * ((wave1 + wave2 + ripple) * uDisplace + vertLift) * uZDepth;
          vNormal = normalize(vec3(
            -sin(uv.x * 4.8 - uTime * 1.6) * 0.48 * mask * uZDepth,
            -cos(uv.y * 5.5 + uTime * 2.1) * 0.48 * mask * uZDepth,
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
        uniform vec3 uDeep;
        uniform vec3 uAccent;
        uniform vec3 uChrome;

        void main() {
          float mask = texture2D(uText, vUv).a;
          vec3 n = normalize(vNormal);
          float dPtr = exp(-distance(vUv, uPointer) * 3.4);
          vec2 refractDir = normalize((vUv - uPointer) + vec2(0.8, 0.35) + n.xy * 0.5);
          vec2 aberr = refractDir * (0.013 + dPtr * 0.02 + uDisplace * 0.008) * uAberr;
          float maskR = texture2D(uText, clamp(vUv + aberr, 0.002, 0.998)).a;
          float maskG = texture2D(uText, clamp(vUv + aberr * 0.14, 0.002, 0.998)).a;
          float maskB = texture2D(uText, clamp(vUv - aberr, 0.002, 0.998)).a;
          float halo = max(max(maskR, maskG), maskB) - mask;

          vec3 viewDir = vec3(0.0, 0.0, 1.0);
          vec3 lightDir = normalize(vec3(uPointer.x - 0.5, uPointer.y - 0.5, 0.75));
          vec3 halfVec = normalize(lightDir + viewDir);

          float spec = pow(max(0.0001, dot(n, halfVec)), 18.0);
          float fresnel = pow(max(0.0001, 1.0 - max(0.05, dot(n, viewDir))), 2.2);
          float chromeBand = 0.5 + 0.5 * sin(n.x * 7.5 + n.y * 6.0 + uTime * 1.8);

          float grain = (texture2D(uGrain, vUv * 3.0 + uTime * 0.05).r - 0.5) * 0.08;

          vec3 metalCol = mix(uDeep, uAccent, 0.42 + chromeBand * 0.48);
          metalCol = mix(metalCol, uChrome, fresnel * 0.65 + spec * 0.85);
          metalCol += vec3(maskR - mask, 0.0, maskB - mask) * (0.55 + uAberr * 0.22) + grain * mask;

          vec3 dispersionTint = mix(vec3(0.22, 0.88, 1.0), vec3(1.0, 0.32, 0.58), step(maskB, maskR));
          vec3 col = mix(mix(uAccent, dispersionTint, clamp(0.75 + uAberr * 0.06, 0.0, 1.0)), metalCol, mask);
          float alpha = clamp(mask * 0.98 + max(0.0, halo) * 0.88, 0.0, 1.0);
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

      paintMetalTypography(offscreen, octx, w, h, curDpr);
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

    let time = 0.8;
    const renderFrame = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const baseDisp =
        presetRef.current === 'mercury' ? 0.56 : presetRef.current === 'emerald' ? 0.38 : 0.16;
      material.uniforms.uTime.value = time;
      material.uniforms.uPointer.value.set(pointerRef.current.x, pointerRef.current.y);
      material.uniforms.uDisplace.value = reducedMotionRef.current
        ? 0.0
        : baseDisp + surgeRef.current;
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
        surgeRef.current *= 0.94;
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
  }, [preset, aberrScale, zDepthScale, reducedMotion]);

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
      surgeRef.current = 0;
      setPreset('mercury');
    }
  }, []);

  const touchSurface = () => {
    surgeRef.current = 0.65;
    targetRef.current = { x: 0.35 + Math.random() * 0.3, y: 0.35 + Math.random() * 0.3 };
    setPreset((p) => (p === 'mercury' ? 'emerald' : p === 'emerald' ? 'still' : 'mercury'));
  };

  return (
    <div
      ref={containerRef}
      className={`composer comp-040 relative min-h-screen w-full overflow-hidden bg-[#0b1712] text-[#e6f3ea] flex flex-col justify-between ${className}`}
      onPointerMove={handlePointerMove}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="region"
      aria-label="Botanical Deep Green liquid metal material treatment"
      aria-roledescription="material system"
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
      data-preview-ready="true"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 w-full h-full block"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-6xl w-full flex-1 flex flex-col justify-between px-6 py-8 md:px-10 md:py-12 pointer-events-none">
        <header className="pointer-events-auto flex flex-wrap items-center justify-between gap-4 border-b border-[#8fd694]/25 pb-5">
          <div>
            <span className="font-mono text-[11px] font-semibold tracking-[0.26em] text-[#8fd694] uppercase">
              Liquid Material System · 040
            </span>
            <h1 className="mt-1 text-2xl sm:text-3xl font-black tracking-tight text-[#8fd694]">
              Liquid<span className="text-[#e6f3ea]">Metal</span>
            </h1>
          </div>
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#8fd694]">
            VISCOSITY: {preset}
          </span>
        </header>

        <footer className="pointer-events-auto flex flex-wrap items-center justify-between gap-4 border-t border-[#8fd694]/25 pt-5">
          <div className="flex flex-wrap gap-3 items-center">
            <button
              type="button"
              className="px-5 py-2.5 rounded text-xs font-bold tracking-wider uppercase text-[#0b1712] bg-[#8fd694] hover:bg-[#e6f3ea] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fd694]"
              onClick={touchSurface}
            >
              Touch surface ({preset})
            </button>
            <button
              type="button"
              className="px-5 py-2.5 rounded text-xs font-bold tracking-wider uppercase text-[#8fd694] border border-[#8fd694]/45 bg-[#0b1712]/70 hover:bg-[#8fd694]/15 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fd694]"
              onClick={() => {
                targetRef.current = { x: 0.5, y: 0.5 };
                surgeRef.current = 0;
                setPreset('mercury');
                setAberrScale(1.25);
                setZDepthScale(1.75);
              }}
            >
              Reset view
            </button>
            <label className="flex items-center gap-2 px-3 py-1.5 rounded border border-[#8fd694]/35 bg-[#0b1712]/80 text-[10px] font-mono uppercase tracking-wider text-[#8fd694]">
              <span>Z-Axis</span>
              <input
                type="range"
                min={0}
                max={4}
                step={0.05}
                value={zDepthScale}
                onChange={(e) => setZDepthScale(parseFloat(e.target.value))}
                aria-label="Z-axis relief displacement depth"
                className="w-20 sm:w-24 accent-[#8fd694] cursor-pointer"
              />
              <span className="min-w-[4.2rem] text-right text-[#e6f3ea]">
                {Math.round(zDepthScale * 100)}%{zDepthScale >= 3.2 ? ' ABS' : ''}
              </span>
            </label>
            <label className="flex items-center gap-2.5 px-3 py-1.5 rounded border border-[#8fd694]/35 bg-[#0b1712]/80 text-[10px] font-mono uppercase tracking-wider text-[#8fd694]">
              <span>Aberr</span>
              <input
                type="range"
                min={0}
                max={4}
                step={0.05}
                value={aberrScale}
                onChange={(e) => setAberrScale(parseFloat(e.target.value))}
                aria-label="Chromatic aberration intensity"
                className="w-24 sm:w-28 accent-[#8fd694] cursor-pointer"
              />
              <span className="min-w-[4.5rem] text-right text-[#e6f3ea]">
                {Math.round(aberrScale * 100)}%{aberrScale >= 3.2 ? ' ABS' : ''}
              </span>
            </label>
          </div>
          <span className="font-mono text-xs tracking-[0.2em] uppercase text-[#8fd694]/85">
            {reducedMotion ? 'Reduced motion active' : 'Botanical Chrome · GLSL Specular'}
          </span>
        </footer>
      </div>
    </div>
  );
}

export default COMP_040_LiquidMetal;
