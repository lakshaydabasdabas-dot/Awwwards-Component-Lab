/// <reference types="vite/client" />
import * as React from 'react';
import * as THREE from 'three';

type COMP185Props = {
  deepColor?: string;
  mercuryColor?: string;
  reducedMotion?: boolean;
};

const DEFAULT_DEEP = '#06070A';
const DEFAULT_MERCURY = '#6366F1';

export function COMP185_CinematicDarkFooter(props: COMP185Props = {}) {
  // <----INSERT YOUR CUSTOM CONTENT / INPUT----->
  const { deepColor = DEFAULT_DEEP, mercuryColor = DEFAULT_MERCURY, reducedMotion: propReducedMotion } = props;

  const footerRef = React.useRef<HTMLElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const rafRef = React.useRef<number>(0);
  const motionRef = React.useRef<boolean>(false);
  const reelRef = React.useRef<boolean>(false);
  const renderOnceRef = React.useRef<(() => void) | null>(null);

  const [reelActive, setReelActive] = React.useState(false);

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
  reelRef.current = reelActive;

  React.useEffect(() => {
    renderOnceRef.current?.();
  }, [reelActive]);

  React.useEffect(() => {
    const footer = footerRef.current;
    const canvas = canvasRef.current;
    if (!footer || !canvas) return;

    let disposed = false;

    const getSize = () => ({
      w: Math.max(1, footer.clientWidth || canvas.clientWidth || 720),
      h: Math.max(1, footer.clientHeight || canvas.clientHeight || 520),
    });

    const initial = getSize();
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, initial.w / initial.h, 0.1, 100);
    camera.position.set(0, 0, 4.6);

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initial.w, initial.h, false);

    const sphereVertex = `
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying vec3 vLocal;
      uniform float uTime;
      uniform float uPulse;
      void main() {
        vec3 pos = position;
        float w1 = sin(pos.x * 2.8 + uTime * 0.9) * cos(pos.y * 2.4 - uTime * 0.7);
        float w2 = sin(pos.z * 3.4 + uTime * 1.1) * 0.5;
        float disp = (w1 + w2) * (0.045 + uPulse * 0.04);
        pos += normal * disp;
        vLocal = pos;
        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        vViewPos = -mvPos.xyz;
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `;

    const sphereFragment = `
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying vec3 vLocal;
      uniform vec3 uDeepColor;
      uniform vec3 uMercuryColor;
      uniform float uTime;
      void main() {
        vec3 n = normalize(vNormal);
        vec3 v = normalize(vViewPos);
        float ndotv = max(dot(n, v), 0.0);
        float fresnel = pow(1.0 - ndotv, 3.5);
        vec3 keyDir = normalize(vec3(0.6, 0.8, 0.5));
        float spec = pow(max(dot(reflect(-keyDir, n), v), 0.0), 28.0);
        float sheen = 0.5 + 0.5 * sin(vLocal.y * 4.0 + uTime * 0.8);
        vec3 core = mix(uDeepColor, uMercuryColor * 0.28, sheen * 0.5);
        vec3 col = core + uMercuryColor * fresnel * 0.95 + vec3(0.85, 0.88, 1.0) * spec * 0.65;
        float alpha = clamp(0.45 + fresnel * 0.55, 0.0, 0.95);
        gl_FragColor = vec4(col, alpha);
      }
    `;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.SphereGeometry(1.15, 72, 72);
    const material = new THREE.ShaderMaterial({
      vertexShader: sphereVertex,
      fragmentShader: sphereFragment,
      transparent: true,
      uniforms: {
        uTime: { value: 0 },
        uPulse: { value: reelRef.current ? 1 : 0 },
        uDeepColor: { value: new THREE.Color(deepColor) },
        uMercuryColor: { value: new THREE.Color(mercuryColor) },
      },
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const sphere = new THREE.Mesh(geometry, material);
    sphere.position.set(1.5, 0.06, 0);
    scene.add(sphere);

    let targetX = 0;
    let targetY = 0;

    const renderFrame = (elapsed: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      material.uniforms.uTime.value = motionRef.current ? 0 : elapsed;
      material.uniforms.uPulse.value += ((reelRef.current ? 1 : 0) - material.uniforms.uPulse.value) * 0.08;
      sphere.position.x += (1.5 + targetX * 0.35 - sphere.position.x) * 0.16;
      sphere.position.y += (0.06 + targetY * 0.25 - sphere.position.y) * 0.16;
      if (!motionRef.current) {
        sphere.rotation.x = elapsed * 0.14;
        sphere.rotation.y = elapsed * 0.24;
      }
      renderer.render(scene, camera);
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = footer.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      targetX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      targetY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      if (motionRef.current) renderFrame(0);
    };
    footer.addEventListener('pointermove', onPointerMove);

    const onResize = () => {
      if (disposed) return;
      const { w, h } = getSize();
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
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
      renderFrame((time - startTime) / 1000);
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
  }, [deepColor, mercuryColor, motionReduced]);

  return (
    <footer
      ref={footerRef}
      className="relative w-full overflow-hidden text-[#EAE8E3] font-serif border-t border-white/10"
      style={{ backgroundColor: deepColor }}
      role="contentinfo"
      aria-label="Site footer"
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block z-0" aria-hidden="true" />
      <div
        className="absolute inset-0 z-[1] pointer-events-none"
        style={{ background: 'radial-gradient(circle at 75% 50%, rgba(99,102,241,0.08) 0%, rgba(6,7,10,0.82) 65%)' }}
        aria-hidden="true"
      />

      <div className="relative z-10 px-6 md:px-12 pt-14 pb-12">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10 mb-14">
            <div className="md:col-span-5">
              <p className="text-[11px] font-mono uppercase tracking-[0.24em] text-[#9EA4FF] mb-4">
                {reelActive ? 'REEL 2026 · PLAYING 24FPS' : 'DIRECTOR’S ARCHIVE · 01:48'}
              </p>
              <h2 className="text-5xl md:text-6xl font-extralight leading-[0.88] tracking-tighter text-[#EAE8E3] mb-5 italic">
                OBSIDIAN
                <span className="block text-[clamp(2rem,5vw,3.5rem)] font-medium not-italic mt-1 leading-none" style={{ color: '#818CF8' }}>
                  STUDIO
                </span>
              </h2>
              <p className="text-sm md:text-base tracking-[0.06em] text-[#B8BEC8] font-normal leading-relaxed mb-7 max-w-[40ch]">
                Cinematic dark experiences for film, music, and culture. Light as narrative,
                shadow as structure.
              </p>
              <button
                type="button"
                onClick={() => setReelActive((v) => !v)}
                className="inline-flex items-center gap-3 px-7 py-3 text-white text-xs font-sans font-semibold tracking-[0.18em] uppercase cursor-pointer transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818CF8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#06070A]"
                style={{ backgroundColor: reelActive ? '#4338CA' : mercuryColor }}
              >
                <span className="w-2 h-2 rounded-full bg-white" />
                {reelActive ? 'Pause reel pulse' : 'Watch reel'}
              </button>
            </div>

            <div className="md:col-span-2 space-y-4">
              <h3 className="text-xs font-sans tracking-[0.2em] uppercase text-[#EAE8E3] font-semibold">Projects</h3>
              <ul className="space-y-3 text-sm md:text-[15px] text-[#B8BEC8] font-light leading-relaxed">
                <li><a href="#film" onClick={(e) => e.preventDefault()} className="hover:text-[#A5B4FC] transition-colors">Feature film</a></li>
                <li><a href="#music" onClick={(e) => e.preventDefault()} className="hover:text-[#A5B4FC] transition-colors">Music video</a></li>
                <li><a href="#installation" onClick={(e) => e.preventDefault()} className="hover:text-[#A5B4FC] transition-colors">Installation</a></li>
              </ul>
            </div>

            <div className="md:col-span-2 space-y-4">
              <h3 className="text-xs font-sans tracking-[0.2em] uppercase text-[#EAE8E3] font-semibold">Studio</h3>
              <ul className="space-y-3 text-sm md:text-[15px] text-[#B8BEC8] font-light leading-relaxed">
                <li><a href="#about" onClick={(e) => e.preventDefault()} className="hover:text-[#A5B4FC] transition-colors">About</a></li>
                <li><a href="#process" onClick={(e) => e.preventDefault()} className="hover:text-[#A5B4FC] transition-colors">Process</a></li>
                <li><a href="#collaborators" onClick={(e) => e.preventDefault()} className="hover:text-[#A5B4FC] transition-colors">Collaborators</a></li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-4">
              <h3 className="text-xs font-sans tracking-[0.2em] uppercase text-[#EAE8E3] font-semibold">Contact</h3>
              <ul className="space-y-3 text-sm md:text-[15px] text-[#B8BEC8] font-light leading-relaxed">
                <li><a href="mailto:hello@obsidian.studio" className="hover:text-[#A5B4FC] transition-colors">hello@obsidian.studio</a></li>
                <li><a href="#instagram" onClick={(e) => e.preventDefault()} className="hover:text-[#A5B4FC] transition-colors">Instagram</a></li>
                <li><a href="#vimeo" onClick={(e) => e.preventDefault()} className="hover:underline underline-offset-4 hover:text-[#A5B4FC] transition-colors">Vimeo</a></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-[#1E1F29] pt-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <p className="text-xs font-sans tracking-[0.18em] uppercase text-[#9CA3AF]">
              Obsidian Studio © {new Date().getFullYear()}
            </p>
            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: motionReduced ? 'auto' : 'smooth' })}
                className="text-[#EAE8E3] hover:text-[#A5B4FC] transition-colors text-xs font-sans uppercase tracking-[0.14em] font-medium cursor-pointer"
              >
                Return to top ↑
              </button>
              <a href="#credits" onClick={(e) => e.preventDefault()} className="text-[#9CA3AF] hover:text-[#A5B4FC] transition-colors text-xs font-sans uppercase tracking-[0.14em] font-medium">
                Credits
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default COMP185_CinematicDarkFooter;
