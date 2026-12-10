import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';

/**
 * COMP-180-LiquidMaterialsFooter
 * Tier-2 Creative Technologist • sub_6_w6 • Form Matrix & Step Flow Builder
 *
 * Glass, metallic and liquid material treatments footer. Botanical Deep Green
 * studio world (#0B1712 / #8FD694). Three.js custom GLSL liquid metal shader
 * with vertex displacement, iridescent fresnel sheen, volumetric grain, and
 * pointer-reactive specular highlight. Mounts interactive at frame 0.
 *
 * Palette:
 *   bg:      #0B1712 (Botanical Deep Green)
 *   ink:     #E8EFEA
 *   accent:  #8FD694 (Botanical Green)
 */

interface COMP180Props {
  className?: string;
  headline?: string;
  deck?: string;
  reducedMotion?: boolean;
}

// <----INSERT YOUR FOOTER CONTENT----->
export function COMP180LiquidMaterialsFooter({
  className = '',
  headline = 'Liquid Materials',
  deck = 'GLSL liquid metal with displacement & iridescent fresnel',
  reducedMotion = false,
}: COMP180Props): React.ReactElement | null {
  const footerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const mouseRef = useRef({ x: 0.15, y: 0.15 });

  const [materialPreset, setMaterialPreset] = useState<'botanical' | 'chrome'>('botanical');
  const presetRef = useRef(materialPreset);
  presetRef.current = materialPreset;

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const reduced = reducedMotion || prefersReduced;

  useEffect(() => {
    const canvas = canvasRef.current;
    const footer = footerRef.current;
    if (!canvas || !footer || typeof window === 'undefined') return undefined;

    let disposed = false;
    const initW = Math.max(1, footer.clientWidth);
    const initH = Math.max(1, footer.clientHeight);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {
      return undefined;
    }

    renderer.setSize(initW, initH, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(46, initW / initH, 0.1, 100);
    camera.position.set(0, 0, 14.5);

    /* GLSL liquid metal shader — displacement + iridescent fresnel + grain */
    const vertexShader = `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      uniform float uTime;
      uniform float uDisplace;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float wave = sin(pos.x * 1.7 + uTime * 1.15 + sin(pos.y * 1.4 + uTime * 0.8)) * 0.55;
        wave += cos(pos.y * 2.1 - uTime * 0.95 + cos(pos.x * 1.1)) * 0.38;
        pos += normal * wave * uDisplace;

        vec3 perturbed = normalize(
          normal + vec3(
            cos(pos.x * 1.7 + uTime * 1.15) * 0.28,
            sin(pos.y * 2.1 - uTime * 0.95) * 0.28,
            0.0
          ) * uDisplace
        );
        vNormal = normalize(normalMatrix * perturbed);
        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `;

    const fragmentShader = `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      uniform float uTime;
      uniform vec2 uMouse;
      uniform vec3 uColorDeep;
      uniform vec3 uColorMetal;
      uniform float uGrain;
      uniform float uFresnel;
      uniform float uMetallic;
      void main() {
        vec3 N = normalize(vNormal);
        vec3 V = normalize(vViewPos);
        float ndotv = max(dot(N, V), 0.0);
        float fresnel = pow(1.0 - ndotv, 2.8) * uFresnel;

        vec3 lightDir = normalize(vec3(uMouse.x * 1.8 + 0.5, uMouse.y * 1.6 + 0.7, 1.4));
        float diffuse = max(dot(N, lightDir), 0.0);
        vec3 H = normalize(lightDir + V);
        float spec = pow(max(dot(N, H), 0.0), 36.0);

        vec3 metal = mix(uColorDeep, uColorMetal, uMetallic * (0.35 + 0.65 * diffuse));
        metal += fresnel * mix(uColorMetal, vec3(0.92, 0.98, 0.94), 0.55) * 0.75;
        metal += spec * 0.42;

        float grain = (fract(sin(dot(vUv.xy * 120.0 + uTime * 0.1, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * uGrain;
        gl_FragColor = vec4(clamp(metal + grain, 0.0, 1.0), 0.96);
      }
    `;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.SphereGeometry(5.1, 128, 96);
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(0.15, 0.15) },
        uDisplace: { value: 0.72 },
        uColorDeep: { value: new THREE.Color(0x0b1712) },
        uColorMetal: { value: new THREE.Color(0x8fd694) },
        uGrain: { value: 0.035 },
        uFresnel: { value: 0.95 },
        uMetallic: { value: 0.68 },
      },
      transparent: true,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.x = initW >= 900 ? 1.5 : 0;
    scene.add(mesh);

    const handleMove = (event: PointerEvent) => {
      const rect = footer.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      mouseRef.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouseRef.current.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    };
    const handleLeave = () => {
      mouseRef.current.x = 0.15;
      mouseRef.current.y = 0.15;
    };
    footer.addEventListener('pointermove', handleMove);
    footer.addEventListener('pointerleave', handleLeave);

    const handleResize = () => {
      if (disposed) return;
      const w = Math.max(1, footer.clientWidth);
      const h = Math.max(1, footer.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      mesh.position.x = w >= 900 ? 1.5 : 0;
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    ro?.observe(footer);
    window.addEventListener('resize', handleResize);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      disposed = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);

    const deepColor = new THREE.Color();
    const metalColor = new THREE.Color();
    let time = 0;

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      if (!reduced) time += 0.016;

      const isChrome = presetRef.current === 'chrome';
      deepColor.setHex(isChrome ? 0x10211a : 0x0b1712);
      metalColor.setHex(isChrome ? 0xd9f2df : 0x8fd694);
      material.uniforms.uColorDeep.value.copy(deepColor);
      material.uniforms.uColorMetal.value.copy(metalColor);
      material.uniforms.uMetallic.value = isChrome ? 0.85 : 0.68;

      material.uniforms.uTime.value = time;
      material.uniforms.uMouse.value.lerp(
        new THREE.Vector2(mouseRef.current.x, mouseRef.current.y),
        0.08
      );
      mesh.rotation.x = Math.sin(time * 0.4) * 0.15;
      mesh.rotation.y = time * 0.12;
      mesh.rotation.z = Math.cos(time * 0.3) * 0.08;
      renderer.render(scene, camera);

      if (!reduced) {
        rafRef.current = requestAnimationFrame(animate);
      }
    };

    if (reduced) {
      renderer.render(scene, camera);
    } else {
      rafRef.current = requestAnimationFrame(animate);
    }

    return () => {
      disposed = true;
      ro?.disconnect();
      footer.removeEventListener('pointermove', handleMove);
      footer.removeEventListener('pointerleave', handleLeave);
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, [reduced]);

  return (
    <footer
      ref={footerRef}
      className={`
        relative w-full min-h-[760px] flex flex-col justify-between overflow-hidden bg-[#0b1712] text-[#e8efea]
        ${className}
      `}
      aria-label="Footer — glass, metallic and liquid materials"
    >
      {/* WebGL liquid metal canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block z-0 pointer-events-auto"
        aria-hidden="true"
      />

      <div className="relative z-10 pointer-events-none flex-1 flex flex-col justify-between w-full mx-auto max-w-[1380px] px-6 py-16 md:px-10 md:py-24 lg:px-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="pointer-events-auto lg:col-span-7 min-w-0">
            <span className="inline-block rounded-sm bg-[#8fd694]/20 px-4 py-1.5 text-[#8fd694] text-xs font-bold tracking-[0.16em] uppercase mb-5 border border-[#8fd694]/45">
              Category 12 • Footers
            </span>
            <h2
              className="text-[clamp(2.35rem,4.9vw,4.55rem)] font-black tracking-[-0.035em] leading-[0.9] mb-6 pr-3 pb-1"
              style={{
                background: 'linear-gradient(135deg, #e8efea 0%, #bfe3cd 45%, #8fd694 80%, #e8efea 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              {headline}
            </h2>
            <p className="text-[clamp(1rem,1.45vw,1.2rem)] leading-relaxed text-[#d5efe0]/92 max-w-[46ch]">
              {deck}
            </p>
            <div
              className="mt-8 h-[1px] w-40 bg-[#8fd694] shadow-[0_0_18px_rgba(143,214,148,0.65)]"
              aria-hidden="true"
            />
          </div>

          <div className="pointer-events-auto lg:col-span-5 min-w-0 flex flex-col gap-6">
            <div className="rounded-[4px] border border-[#8fd694]/38 bg-[#0b1712]/78 p-7 sm:p-8 shadow-[0_24px_70px_-12px_rgba(11,23,18,0.7)] backdrop-blur-md">
              <h3 className="text-[clamp(1.15rem,2vw,1.4rem)] font-bold tracking-tight text-[#e8efea] mb-3">
                Liquid Node
              </h3>
              <p className="text-[#d5efe0]/88 leading-relaxed text-sm mb-6">
                GLSL liquid metal with analytical displacement, iridescent fresnel
                sheen, and volumetric surface grain.
              </p>
              <button
                type="button"
                onClick={() => setMaterialPreset((p) => (p === 'botanical' ? 'chrome' : 'botanical'))}
                className="inline-flex items-center gap-2 rounded bg-[#8fd694] px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#0b1712] transition-colors hover:bg-[#e8efea] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fd694] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b1712]"
              >
                {materialPreset === 'botanical' ? 'Switch to Chrome' : 'Botanical Alloy'}
              </button>
            </div>

            <div className="rounded-[4px] border border-[#8fd694]/28 bg-[#0b1712]/68 p-7 sm:p-8 backdrop-blur-md">
              <h3 className="text-[clamp(1.05rem,1.8vw,1.25rem)] font-bold tracking-tight text-[#e8efea] mb-2">
                Glass Node
              </h3>
              <p className="text-[#d5efe0]/85 leading-relaxed text-sm">
                Active shader finish:{' '}
                <span className="font-mono uppercase text-[#8fd694]">{materialPreset}</span> —
                zero external textures.
              </p>
            </div>
          </div>
        </div>

        {/* Bottom divider */}
        <div className="pointer-events-auto mt-14 border-t border-[#8fd694]/25 pt-8 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="text-sm text-[#d5efe0]/80 leading-relaxed max-w-[45ch]">
            © 2026 Liquid Materials Studio. Botanical deep green systems.
          </div>
          <nav className="flex gap-8 text-sm text-[#d5efe0]/90 font-medium" aria-label="Footer links">
            {['Studio', 'Archive', 'Contact'].map((label) => (
              <a
                key={label}
                href={`#${label.toLowerCase()}`}
                onClick={(e) => e.preventDefault()}
                className="hover:text-[#8fd694] transition-colors focus-visible:outline-none focus-visible:underline focus-visible:underline-offset-4"
              >
                {label}
              </a>
            ))}
          </nav>
        </div>
      </div>

      {reduced && (
        <div className="absolute bottom-4 right-4 z-20 text-xs text-[#d5efe0]/85 bg-[#0b1712]/85 px-3 py-1.5 rounded border border-[#8fd694]/35">
          Reduced motion active
        </div>
      )}
    </footer>
  );
}

export default COMP180LiquidMaterialsFooter;
