/// <reference types="vite/client" />
import * as React from 'react';
import * as THREE from 'three';

type COMP181Props = {
  accentColor?: string;
  baseColor?: string;
  reducedMotion?: boolean;
};

const DEFAULT_ACCENT = '#FF3B00';
const DEFAULT_BASE = '#F5F3EE';

export function COMP181_SwissTypographicFooter(props: COMP181Props = {}) {
  // <----INSERT YOUR FOOTER CONTENT----->
  const { accentColor = DEFAULT_ACCENT, baseColor = DEFAULT_BASE, reducedMotion: propReducedMotion } = props;

  const footerRef = React.useRef<HTMLElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const rafRef = React.useRef<number>(0);
  const motionRef = React.useRef<boolean>(false);
  const renderOnceRef = React.useRef<(() => void) | null>(null);

  const [gridMode, setGridMode] = React.useState<'topography' | 'minimal'>('topography');
  const gridModeRef = React.useRef<'topography' | 'minimal'>('topography');
  const [copied, setCopied] = React.useState(false);
  const [coords, setCoords] = React.useState({ x: 50, y: 50 });

  const [prefersReducedMotion, setPrefersReducedMotion] = React.useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  React.useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const motionReduced = propReducedMotion ?? prefersReducedMotion;
  motionRef.current = motionReduced;
  gridModeRef.current = gridMode;

  React.useEffect(() => {
    renderOnceRef.current?.();
  }, [gridMode]);

  React.useEffect(() => {
    const footer = footerRef.current;
    const canvas = canvasRef.current;
    if (!footer || !canvas) return;

    let disposed = false;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.z = 1;

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    const getSize = () => ({
      w: Math.max(1, footer.clientWidth || canvas.clientWidth || 720),
      h: Math.max(1, footer.clientHeight || canvas.clientHeight || 480),
    });

    const initial = getSize();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initial.w, initial.h, false);

    const displacementVertex = `
      varying vec2 vUv;
      varying float vElevation;
      uniform float uTime;
      uniform float uMouseX;
      uniform float uMouseY;
      void main() {
        vUv = uv;
        float wave = sin(position.x * 3.5 + uTime * 0.7) * cos(position.y * 3.2 - uTime * 0.5) * 0.08;
        float mouseDist = length(position.xy - vec2(uMouseX, uMouseY));
        float mouseBump = exp(-mouseDist * 4.2) * 0.18;
        vElevation = wave + mouseBump;
        vec3 newPosition = position + normal * vElevation;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(newPosition, 1.0);
      }
    `;

    const displacementFragment = `
      varying vec2 vUv;
      varying float vElevation;
      uniform vec3 uBaseColor;
      uniform vec3 uAccentColor;
      uniform float uTime;
      uniform float uMouseX;
      uniform float uMouseY;
      uniform float uGridMode;
      void main() {
        vec2 ndc = vUv * 2.0 - 1.0;
        float d = length(ndc - vec2(uMouseX, uMouseY));
        float glow = exp(-d * 3.2) * 0.22;
        float contour = abs(fract((vElevation * 14.0) + sin(ndc.x * 2.0 + uTime * 0.25) * 0.25) - 0.5);
        float line = 1.0 - smoothstep(0.0, 0.06, contour);
        float accentMix = glow + (uGridMode > 0.5 ? line * 0.14 : line * 0.03);
        vec3 color = mix(uBaseColor, uAccentColor, clamp(accentMix, 0.0, 0.32));
        gl_FragColor = vec4(color, 1.0);
      }
    `;

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const geometry = new THREE.PlaneGeometry(2, 2, 64, 64);
    const material = new THREE.ShaderMaterial({
      vertexShader: displacementVertex,
      fragmentShader: displacementFragment,
      uniforms: {
        uTime: { value: 0 },
        uMouseX: { value: 0.35 },
        uMouseY: { value: -0.2 },
        uBaseColor: { value: new THREE.Color(baseColor) },
        uAccentColor: { value: new THREE.Color(accentColor) },
        uGridMode: { value: gridModeRef.current === 'topography' ? 1.0 : 0.0 },
      },
    });

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    let targetMouseX = 0.35;
    let targetMouseY = -0.2;
    let currentMouseX = 0.35;
    let currentMouseY = -0.2;

    const renderFrame = (elapsed: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      currentMouseX += (targetMouseX - currentMouseX) * 0.18;
      currentMouseY += (targetMouseY - currentMouseY) * 0.18;
      material.uniforms.uTime.value = motionRef.current ? 0 : elapsed;
      material.uniforms.uMouseX.value = currentMouseX;
      material.uniforms.uMouseY.value = currentMouseY;
      material.uniforms.uGridMode.value = gridModeRef.current === 'topography' ? 1.0 : 0.0;
      renderer.render(scene, camera);
    };

    const onPointerMove = (event: PointerEvent) => {
      const rect = footer.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = (event.clientX - rect.left) / rect.width;
      const ny = (event.clientY - rect.top) / rect.height;
      targetMouseX = nx * 2 - 1;
      targetMouseY = -(ny * 2 - 1);
      setCoords({ x: Math.round(nx * 100), y: Math.round(ny * 100) });
      if (motionRef.current) {
        currentMouseX = targetMouseX;
        currentMouseY = targetMouseY;
        renderFrame(0);
      }
    };

    footer.addEventListener('pointermove', onPointerMove);

    const onResize = () => {
      if (disposed) return;
      const { w, h } = getSize();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      if (motionRef.current) renderFrame(0);
    };

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(footer);
    window.addEventListener('resize', onResize);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(rafRef.current);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);

    const startTime = performance.now();
    const animate = (time: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const elapsed = (time - startTime) / 1000;
      renderFrame(elapsed);
      if (!motionRef.current) {
        rafRef.current = requestAnimationFrame(animate);
      }
    };

    renderFrame(0);
    renderOnceRef.current = () => renderFrame(0);
    if (!motionRef.current) {
      rafRef.current = requestAnimationFrame(animate);
    }

    return () => {
      disposed = true;
      renderOnceRef.current = null;
      cancelAnimationFrame(rafRef.current);
      footer.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      ro?.disconnect();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, [accentColor, baseColor, motionReduced]);

  const handleCopyEmail = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText('hello@studiointernational.ch').catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <footer
      ref={footerRef}
      className="relative w-full overflow-hidden text-[#1a1a1a] font-sans border-t border-[#1a1a1a]/15"
      style={{ backgroundColor: baseColor }}
      role="contentinfo"
      aria-label="Site footer"
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block z-0" aria-hidden="true" />

      <div className="relative z-10 px-6 md:px-12 pt-12 pb-10">
        <div className="max-w-6xl mx-auto">
          {/* Swiss system header bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-8 mb-10 border-b border-[#1a1a1a]/15 text-[11px] font-mono tracking-[0.18em] uppercase text-[#4a4a4a]">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-2 font-semibold text-[#1a1a1a]">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: accentColor }} />
                ZRH / SEL — INDEX 181
              </span>
              <span className="hidden sm:inline">XY {String(coords.x).padStart(2, '0')}.{String(coords.y).padStart(2, '0')}</span>
            </div>
            <button
              type="button"
              onClick={() => setGridMode((m) => (m === 'topography' ? 'minimal' : 'topography'))}
              className="px-3 py-1 border border-[#1a1a1a]/25 text-[#1a1a1a] hover:border-[#1a1a1a] transition-colors cursor-pointer bg-white/40 backdrop-blur-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B00]"
            >
              Field: {gridMode === 'topography' ? 'Contours On' : 'Minimal'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10">
            <div className="md:col-span-5">
              <h2 className="text-4xl md:text-6xl font-light leading-[0.9] tracking-tighter italic text-[#1a1a1a] mb-6">
                STUDIO
                <span
                  className="block text-[clamp(1.5rem,3.2vw,2.75rem)] font-semibold not-italic mt-1 leading-none tracking-tight"
                  style={{ color: accentColor }}
                >
                  INTERNATIONAL
                </span>
              </h2>
              <p className="text-sm md:text-[15px] tracking-[0.06em] text-[#3a3a3a] font-normal leading-relaxed mb-7 max-w-[38ch]">
                Independent editorial practice operating at the intersection of typography,
                systems, and spatial narrative. Based in Zurich and Seoul.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="#contact"
                  onClick={(e) => e.preventDefault()}
                  className="inline-block px-6 py-3 bg-[#1a1a1a] text-white text-xs font-semibold tracking-[0.18em] uppercase no-underline transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B00] focus-visible:ring-offset-2"
                  onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = accentColor; }}
                  onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#1a1a1a'; }}
                >
                  Contact studio
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="px-4 py-3 border border-[#1a1a1a]/30 text-[#1a1a1a] text-xs font-mono uppercase tracking-[0.12em] hover:border-[#1a1a1a] transition-colors cursor-pointer bg-white/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B00]"
                >
                  {copied ? 'Email copied' : 'Copy email'}
                </button>
              </div>
            </div>

            <div className="md:col-span-2 space-y-4">
              <h3 className="text-xs tracking-[0.2em] uppercase text-[#1a1a1a] font-semibold">Practice</h3>
              <ul className="space-y-2.5 text-sm md:text-[15px] text-[#2a2a2a] font-normal leading-relaxed">
                <li><a href="#work" onClick={(e) => e.preventDefault()} className="hover:underline underline-offset-4">Commissioned work</a></li>
                <li><a href="#self-initiated" onClick={(e) => e.preventDefault()} className="hover:underline underline-offset-4">Self-initiated</a></li>
                <li><a href="#editorial" onClick={(e) => e.preventDefault()} className="hover:underline underline-offset-4">Editorial projects</a></li>
              </ul>
            </div>

            <div className="md:col-span-2 space-y-4">
              <h3 className="text-xs tracking-[0.2em] uppercase text-[#1a1a1a] font-semibold">Information</h3>
              <ul className="space-y-2.5 text-sm md:text-[15px] text-[#2a2a2a] font-normal leading-relaxed">
                <li><a href="#about" onClick={(e) => e.preventDefault()} className="hover:underline underline-offset-4">About</a></li>
                <li><a href="#press" onClick={(e) => e.preventDefault()} className="hover:underline underline-offset-4">Press</a></li>
                <li><a href="#newsletter" onClick={(e) => e.preventDefault()} className="hover:underline underline-offset-4">Newsletter</a></li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-4">
              <h3 className="text-xs tracking-[0.2em] uppercase text-[#1a1a1a] font-semibold">Connect</h3>
              <ul className="space-y-2.5 text-sm md:text-[15px] text-[#2a2a2a] font-normal leading-relaxed">
                <li>
                  <a href="mailto:hello@studiointernational.ch" className="font-mono text-[12px] hover:underline underline-offset-4 whitespace-nowrap">
                    hello@studiointernational.ch
                  </a>
                </li>
                <li><a href="#instagram" onClick={(e) => e.preventDefault()} className="hover:underline underline-offset-4">Instagram</a></li>
                <li><a href="#linkedin" onClick={(e) => e.preventDefault()} className="hover:underline underline-offset-4">LinkedIn</a></li>
              </ul>
            </div>
          </div>

          <div className="mt-12 border-t border-[#1a1a1a]/15 pt-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <p className="text-xs tracking-[0.16em] uppercase text-[#4a4a4a] font-medium">
              Studio International © {new Date().getFullYear()} All rights reserved.
            </p>
            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: motionReduced ? 'auto' : 'smooth' })}
                className="text-[#1a1a1a] hover:opacity-70 transition-opacity text-xs uppercase tracking-[0.14em] font-semibold cursor-pointer"
              >
                Return to top ↑
              </button>
              <a href="#sitemap" onClick={(e) => e.preventDefault()} className="text-[#4a4a4a] hover:text-[#1a1a1a] transition-colors text-xs uppercase tracking-[0.14em] font-medium">
                Sitemap
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default COMP181_SwissTypographicFooter;
