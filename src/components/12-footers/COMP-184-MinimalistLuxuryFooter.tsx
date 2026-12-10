/// <reference types="vite/client" />
import * as React from 'react';
import * as THREE from 'three';

type COMP184Props = {
  deepColor?: string;
  sageColor?: string;
  reducedMotion?: boolean;
};

const DEFAULT_DEEP = '#0B1712';
const DEFAULT_SAGE = '#8FD694';

export function COMP184_MinimalistLuxuryFooter(props: COMP184Props = {}) {
  // <----INSERT YOUR FOOTER CONTENT----->
  const { deepColor = DEFAULT_DEEP, sageColor = DEFAULT_SAGE, reducedMotion: propReducedMotion } = props;

  const footerRef = React.useRef<HTMLElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const rafRef = React.useRef<number>(0);
  const motionRef = React.useRef<boolean>(false);

  const [catalogueOpen, setCatalogueOpen] = React.useState(false);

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

  React.useEffect(() => {
    const footer = footerRef.current;
    const canvas = canvasRef.current;
    if (!footer || !canvas) return;

    let disposed = false;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.set(0, 0, 1);

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    const getSize = () => ({
      w: Math.max(1, footer.clientWidth || canvas.clientWidth || 720),
      h: Math.max(1, footer.clientHeight || canvas.clientHeight || 520),
    });

    const initial = getSize();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(initial.w, initial.h, false);

    const raymarchVertex = `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `;

    const raymarchFragment = `
      varying vec2 vUv;
      uniform vec2 uResolution;
      uniform float uTime;
      uniform vec2 uMouse;
      uniform vec3 uDeepColor;
      uniform vec3 uSageColor;

      float smin(float a, float b, float k) {
        float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
        return mix(b, a, h) - k * h * (1.0 - h);
      }

      float sdCapsule(vec3 p, vec3 a, vec3 b, float r) {
        vec3 pa = p - a, ba = b - a;
        float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
        return length(pa - ba * h) - r;
      }

      float mapScene(vec3 p) {
        vec3 q = p - vec3(0.62 + uMouse.x * 0.25, -0.18 + uMouse.y * 0.2, 0.0);
        float c1 = sdCapsule(q, vec3(-0.45, -0.35, 0.0), vec3(0.35, 0.55, -0.2), 0.26);
        float c2 = length(q - vec3(sin(uTime * 0.45) * 0.28, cos(uTime * 0.35) * 0.22, 0.12)) - 0.34;
        float c3 = length(q - vec3(0.45, -0.22 + sin(uTime * 0.5) * 0.14, -0.15)) - 0.24;
        return smin(smin(c1, c2, 0.35), c3, 0.32);
      }

      vec3 calcNormal(vec3 p) {
        vec2 e = vec2(0.002, 0.0);
        return normalize(vec3(
          mapScene(p + e.xyy) - mapScene(p - e.xyy),
          mapScene(p + e.yxy) - mapScene(p - e.yxy),
          mapScene(p + e.yyx) - mapScene(p - e.yyx)
        ));
      }

      void main() {
        vec2 aspectUv = (vUv - 0.5) * vec2(uResolution.x / max(1.0, uResolution.y), 1.0);
        vec3 ro = vec3(0.0, 0.0, 2.4);
        vec3 rd = normalize(vec3(aspectUv, -1.35));

        float t = 0.0;
        float minD = 10.0;
        for (int i = 0; i < 42; i++) {
          float d = mapScene(ro + rd * t);
          minD = min(minD, d);
          if (d < 0.002 || t > 6.0) break;
          t += d;
        }

        vec3 bg = uDeepColor * (0.88 + 0.12 * (1.0 - vUv.y));
        float halo = exp(-max(0.0, minD) * 4.5) * 0.18;
        vec3 color = bg + uSageColor * halo;

        if (t < 6.0) {
          vec3 p = ro + rd * t;
          vec3 n = calcNormal(p);
          vec3 lightDir = normalize(vec3(-0.6, 0.8, 0.7));
          float diff = max(dot(n, lightDir), 0.0);
          float fresnel = pow(1.0 - max(dot(n, -rd), 0.0), 3.2);
          vec3 vessel = mix(uDeepColor * 1.4, uSageColor * 0.55, diff * 0.65);
          vessel += uSageColor * fresnel * 0.55;
          color = mix(color, vessel, 0.82);
        }

        // Subtle botanical film grain
        float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
        color += (grain - 0.5) * 0.015;

        gl_FragColor = vec4(color, 1.0);
      }
    `;

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const geometry = new THREE.PlaneGeometry(2, 2);
    // <----3D-DESIGN OF YOUR CHOICE----->
    const material = new THREE.ShaderMaterial({
      vertexShader: raymarchVertex,
      fragmentShader: raymarchFragment,
      uniforms: {
        uResolution: { value: new THREE.Vector2(initial.w * dpr, initial.h * dpr) },
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(0, 0) },
        uDeepColor: { value: new THREE.Color(deepColor) },
        uSageColor: { value: new THREE.Color(sageColor) },
      },
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    let targetX = 0;
    let targetY = 0;

    const renderFrame = (elapsed: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      material.uniforms.uTime.value = motionRef.current ? 0 : elapsed;
      material.uniforms.uMouse.value.x += (targetX - material.uniforms.uMouse.value.x) * 0.18;
      material.uniforms.uMouse.value.y += (targetY - material.uniforms.uMouse.value.y) * 0.18;
      renderer.render(scene, camera);
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = footer.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      targetX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      targetY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      if (motionRef.current) {
        material.uniforms.uMouse.value.set(targetX, targetY);
        renderFrame(0);
      }
    };
    footer.addEventListener('pointermove', onPointerMove);

    const onResize = () => {
      if (disposed) return;
      const { w, h } = getSize();
      const px = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(px);
      renderer.setSize(w, h, false);
      material.uniforms.uResolution.value.set(w * px, h * px);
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
    if (!motionRef.current) {
      rafRef.current = requestAnimationFrame(animate);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      footer.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      ro?.disconnect();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, [deepColor, sageColor, motionReduced]);

  return (
    <footer
      ref={footerRef}
      className="relative w-full overflow-hidden text-[#EAE8E3] font-serif border-t border-[#8FD694]/15"
      style={{ backgroundColor: deepColor }}
      role="contentinfo"
      aria-label="Site footer"
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block z-0" aria-hidden="true" />
      <div
        className="absolute inset-0 z-[1] pointer-events-none"
        style={{ background: 'linear-gradient(90deg, rgba(11,23,18,0.86) 0%, rgba(11,23,18,0.52) 55%, rgba(11,23,18,0.28) 100%)' }}
        aria-hidden="true"
      />

      <div className="relative z-10 px-6 md:px-12 pt-14 pb-12">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10 mb-14">
            <div className="md:col-span-5">
              <p className="text-[11px] font-sans uppercase tracking-[0.24em] mb-4" style={{ color: sageColor }}>
                Atelier · Botanical Objects
              </p>
              <h2 className="text-5xl md:text-6xl font-extralight leading-[0.88] tracking-tighter text-[#EAE8E3] mb-5 italic">
                HOUSE
                <span className="block text-[clamp(2rem,5vw,3.5rem)] font-medium not-italic mt-1 leading-none" style={{ color: sageColor }}>
                  OF LEAF
                </span>
              </h2>
              <p className="text-sm md:text-base tracking-[0.06em] text-[#C8D3C8] font-normal leading-relaxed mb-7 max-w-[40ch]">
                Quiet luxury for the contemporary home. Botanical ceramics, textiles,
                and objects made to be lived with and handed down.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => setCatalogueOpen((v) => !v)}
                  className="inline-block px-7 py-3 bg-transparent text-[#EAE8E3] text-xs font-sans font-semibold tracking-[0.18em] uppercase border border-[#EAE8E3]/70 cursor-pointer transition-colors duration-200 hover:bg-[#8FD694] hover:text-[#0B1712] hover:border-[#8FD694] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8FD694] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1712]"
                >
                  {catalogueOpen ? 'Hide catalogue index' : 'View catalogue'}
                </button>
              </div>
              {catalogueOpen && (
                <div className="mt-4 p-4 border border-[#8FD694]/30 bg-[#0B1712]/80 backdrop-blur-sm text-xs font-sans tracking-[0.12em] uppercase text-[#C8D3C8]">
                  Autumn Monograph — 24 Stoneware Vessels · Hand-glazed in Kyoto
                </div>
              )}
            </div>

            <div className="md:col-span-2 space-y-4">
              <h3 className="text-xs font-sans tracking-[0.2em] uppercase text-[#EAE8E3] font-semibold">Collections</h3>
              <ul className="space-y-3 text-sm md:text-[15px] text-[#C8D3C8] font-light leading-relaxed">
                <li><a href="#ceramics" onClick={(e) => e.preventDefault()} className="hover:text-[#8FD694] transition-colors">Ceramics</a></li>
                <li><a href="#textiles" onClick={(e) => e.preventDefault()} className="hover:text-[#8FD694] transition-colors">Textiles</a></li>
                <li><a href="#objects" onClick={(e) => e.preventDefault()} className="hover:text-[#8FD694] transition-colors">Objects</a></li>
              </ul>
            </div>

            <div className="md:col-span-2 space-y-4">
              <h3 className="text-xs font-sans tracking-[0.2em] uppercase text-[#EAE8E3] font-semibold">Information</h3>
              <ul className="space-y-3 text-sm md:text-[15px] text-[#C8D3C8] font-light leading-relaxed">
                <li><a href="#about" onClick={(e) => e.preventDefault()} className="hover:text-[#8FD694] transition-colors">About</a></li>
                <li><a href="#care" onClick={(e) => e.preventDefault()} className="hover:text-[#8FD694] transition-colors">Care guide</a></li>
                <li><a href="#wholesale" onClick={(e) => e.preventDefault()} className="hover:text-[#8FD694] transition-colors">Wholesale</a></li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-4">
              <h3 className="text-xs font-sans tracking-[0.2em] uppercase text-[#EAE8E3] font-semibold">Contact</h3>
              <ul className="space-y-3 text-sm md:text-[15px] text-[#C8D3C8] font-light leading-relaxed">
                <li><a href="mailto:hello@houseofleaf.com" className="hover:text-[#8FD694] transition-colors">hello@houseofleaf.com</a></li>
                <li><a href="#studio" onClick={(e) => e.preventDefault()} className="hover:text-[#8FD694] transition-colors">Studio appointment</a></li>
                <li><a href="#instagram" onClick={(e) => e.preventDefault()} className="hover:text-[#8FD694] transition-colors">Instagram</a></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-[#334036] pt-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <p className="text-xs font-sans tracking-[0.18em] uppercase text-[#A4B5A4]">
              House of Leaf © {new Date().getFullYear()}
            </p>
            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: motionReduced ? 'auto' : 'smooth' })}
                className="text-[#EAE8E3] hover:text-[#8FD694] transition-colors text-xs font-sans uppercase tracking-[0.14em] font-medium cursor-pointer"
              >
                Return to top ↑
              </button>
              <a href="#sitemap" onClick={(e) => e.preventDefault()} className="text-[#A4B5A4] hover:text-[#8FD694] transition-colors text-xs font-sans uppercase tracking-[0.14em] font-medium">
                Sitemap
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default COMP184_MinimalistLuxuryFooter;
