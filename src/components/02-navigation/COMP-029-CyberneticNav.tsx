import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';

/**
 * COMP-029 CyberneticNav — Kinetic Menu Architect
 *
 * Cybernetic navigation built on Three.js WebGL smooth FBM displacement wave
 * shader with iridescent cyan-phosphor Fresnel contours, scanlines, and mouse
 * telemetry ripple. Cyber Phosphor / Deep palette.
 */

interface COMP_029_CyberneticNavProps {
  className?: string;
  navLinks?: Array<{ label: string; href: string }>;
  onLinkClick?: (href: string) => void;
  reducedMotion?: boolean;
}

// <----INSERT YOUR NAV LINKS----->
const DEFAULT_LINKS: NonNullable<COMP_029_CyberneticNavProps['navLinks']> = [
  { label: 'NODE.ALPHA', href: '/node-alpha' },
  { label: 'NODE.BETA', href: '/node-beta' },
  { label: 'NODE.GAMMA', href: '/node-gamma' },
  { label: 'NODE.DELTA', href: '/node-delta' },
];

// <----INSERT YOUR CHART DATA----->
const NODE_METRICS = [
  { freq: '4.28 GHZ', ping: '0.8 MS', summary: 'PRIMARY NEURAL BACKBONE & PACKET ROUTING MESH' },
  { freq: '6.14 GHZ', ping: '1.2 MS', summary: 'PHOSPHOR WAVEFORM SYNTHESIS & TELEMETRY BUS' },
  { freq: '3.92 GHZ', ping: '0.6 MS', summary: 'AUTONOMOUS SIGNAL RELAY & ARCHIVE MEMORY' },
  { freq: '7.05 GHZ', ping: '1.5 MS', summary: 'EDGE INTERCONNECT & DIAGNOSTIC UPLINK' },
];

export function COMP_029_CyberneticNav(
  props: COMP_029_CyberneticNavProps = {},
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

  const [activeIdx, setActiveIdx] = useState(0);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const containerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const mouseRef = useRef({ x: 0.5, y: 0.5 });
  const targetMouseRef = useRef({ x: 0.5, y: 0.5 });
  const pulseRef = useRef(0.25);
  pulseRef.current = hoverIdx !== null ? 1.0 : 0.3;

  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setOsReducedMotion(e.matches);
    setOsReducedMotion(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    let disposed = false;
    const width = Math.max(300, container.clientWidth || window.innerWidth);
    const height = Math.max(400, container.clientHeight || window.innerHeight);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.setClearColor(0x001e36, 1);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 20);
    camera.position.set(0, 0.25, 2.55);
    camera.lookAt(0, 0, 0);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x001e36);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.PlaneGeometry(6.0, 4.2, 130, 96);
    const shaderMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uPulse: { value: 0.3 },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying float vDisp;
        uniform float uTime;
        uniform vec2 uMouse;
        uniform float uPulse;

        float hash3(vec3 p) {
          p = fract(p * vec3(0.1031, 0.1030, 0.0973));
          p += dot(p, p.yxz + 33.33);
          return fract((p.x + p.y) * p.z);
        }

        float smoothNoise(vec3 p) {
          vec3 i = floor(p);
          vec3 f = fract(p);
          vec3 u = f * f * (3.0 - 2.0 * f);
          float n000 = hash3(i);
          float n100 = hash3(i + vec3(1.0, 0.0, 0.0));
          float n010 = hash3(i + vec3(0.0, 1.0, 0.0));
          float n110 = hash3(i + vec3(1.0, 1.0, 0.0));
          float n001 = hash3(i + vec3(0.0, 0.0, 1.0));
          float n101 = hash3(i + vec3(1.0, 0.0, 1.0));
          float n011 = hash3(i + vec3(0.0, 1.0, 1.0));
          float n111 = hash3(i + vec3(1.0, 1.0, 1.0));
          return mix(
            mix(mix(n000, n100, u.x), mix(n010, n110, u.x), u.y),
            mix(mix(n001, n101, u.x), mix(n011, n111, u.x), u.y),
            u.z
          );
        }

        float fbm(vec3 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; ++i) {
            v += a * smoothNoise(p);
            p = p * 2.04 + vec3(13.7, 29.3, 7.1);
            a *= 0.5;
          }
          return v;
        }

        float evalWave(vec2 uv, vec3 p) {
          float n = fbm(vec3(p.xy * 0.85, uTime * 0.28));
          float wave = sin(p.x * 2.4 + uTime * 0.9) * 0.12;
          float ripple = exp(-distance(uv, uMouse) * 5.8) * (0.28 + uPulse * 0.2);
          return (n - 0.5) * 0.65 + wave + ripple;
        }

        void main() {
          vUv = uv;
          vec3 pos = position;
          float d = evalWave(uv, pos);
          float dx = evalWave(uv + vec2(0.01, 0.0), pos + vec3(0.05, 0.0, 0.0)) - d;
          float dy = evalWave(uv + vec2(0.0, 0.01), pos + vec3(0.0, 0.05, 0.0)) - d;
          pos.z += d;
          vDisp = d;
          vNormal = normalize(normalMatrix * normalize(vec3(-dx * 14.0, -dy * 14.0, 1.0)));
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying float vDisp;
        uniform float uTime;
        uniform vec2 uMouse;
        uniform float uPulse;

        void main() {
          vec3 n = length(vNormal) > 0.0 ? normalize(vNormal) : vec3(0.0, 0.0, 1.0);
          float fresnel = pow(max(0.0001, 1.0 - max(0.0, dot(n, vec3(0.0, 0.0, 1.0)))), 2.5);

          vec3 deep = vec3(0.0, 0.085, 0.165);
          vec3 cyan = vec3(0.0, 0.92, 0.98);
          vec3 indigo = vec3(0.26, 0.32, 0.78);

          // Crisp precision cybernetic wireframe grid across terrain
          float gridX = smoothstep(0.955, 0.992, abs(sin(vUv.x * 84.0)));
          float gridY = smoothstep(0.955, 0.992, abs(sin(vUv.y * 58.0)));
          float grid = max(gridX, gridY) * 0.24;

          float iso = smoothstep(0.92, 0.992, abs(sin(vDisp * 22.0)));
          vec3 color = mix(deep, indigo, clamp(fresnel * 0.75 + vDisp * 0.35, 0.0, 1.0));
          color += cyan * (fresnel * 0.48 + grid + iso * 0.22);

          // Subtle scanline modulation
          float scan = sin(vUv.y * 140.0 + uTime * 5.0) * 0.5 + 0.5;
          color *= mix(0.9, 1.03, scan);

          // Pointer energy glow
          float mDist = distance(vUv, uMouse);
          color += cyan * exp(-mDist * 6.5) * (0.32 + uPulse * 0.26);

          // Readability attenuation behind left navigation column + edge vignette
          float leftEase = mix(0.32, 1.0, smoothstep(0.04, 0.62, vUv.x));
          float vig = smoothstep(0.95, 0.2, length((vUv - 0.5) * vec2(1.15, 1.25)));
          color = mix(deep, color, vig * leftEase);

          gl_FragColor = vec4(color, 1.0);
        }
      `,
      side: THREE.DoubleSide,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const mesh = new THREE.Mesh(geometry, shaderMaterial);
    mesh.rotation.x = -0.38;
    scene.add(mesh);

    const onMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      targetMouseRef.current.x = (e.clientX - rect.left) / Math.max(1, rect.width);
      targetMouseRef.current.y = 1 - (e.clientY - rect.top) / Math.max(1, rect.height);
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 0) return;
      const rect = container.getBoundingClientRect();
      targetMouseRef.current.x = (e.touches[0].clientX - rect.left) / Math.max(1, rect.width);
      targetMouseRef.current.y = 1 - (e.touches[0].clientY - rect.top) / Math.max(1, rect.height);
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

    if (reducedMotion) {
      shaderMaterial.uniforms.uTime.value = 1.4;
      if (!renderer.getContext().isContextLost()) {
        renderer.render(scene, camera);
      }
      return () => {
        disposed = true;
        ro?.disconnect();
        window.removeEventListener('resize', onResize);
        container.removeEventListener('mousemove', onMouseMove);
        container.removeEventListener('touchmove', onTouchMove);
        geometry.dispose();
        shaderMaterial.dispose();
        renderer.dispose();
      };
    }

    let timeAcc = 0;
    let curPulse = 0.3;
    let lastTime = performance.now();

    const animate = (now: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const dt = Math.min((now - lastTime) * 0.001, 0.05);
      lastTime = now;
      timeAcc += dt;

      mouseRef.current.x += (targetMouseRef.current.x - mouseRef.current.x) * 0.19;
      mouseRef.current.y += (targetMouseRef.current.y - mouseRef.current.y) * 0.19;
      curPulse += (pulseRef.current - curPulse) * 0.08;

      shaderMaterial.uniforms.uTime.value = timeAcc;
      shaderMaterial.uniforms.uMouse.value.set(mouseRef.current.x, mouseRef.current.y);
      shaderMaterial.uniforms.uPulse.value = curPulse;

      mesh.rotation.y = (mouseRef.current.x - 0.5) * 0.1;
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
      geometry.dispose();
      shaderMaterial.dispose();
      renderer.dispose();
    };
  }, [reducedMotion]);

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
  const activeMetric = NODE_METRICS[activeIdx % NODE_METRICS.length];

  return (
    <nav
      ref={containerRef}
      onKeyDown={handleKeyDown}
      className={[
        'relative min-h-screen w-full overflow-hidden bg-[#001E36] text-[#E0F7FF]',
        'font-mono selection:bg-[#00F5FF] selection:text-[#001E36] flex flex-col justify-between',
        className,
      ].filter(Boolean).join(' ')}
      aria-label="Main navigation"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 w-full h-full block"
        aria-hidden="true"
      />

      <div className="relative z-10 flex flex-col justify-between min-h-screen w-full px-6 py-8 md:px-14 md:py-12 pointer-events-none">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#00F5FF]/25 pb-5 pointer-events-auto">
          <h1 className="text-[clamp(1.2rem,2.4vw,1.9rem)] font-bold tracking-tight text-[#E0F7FF]">
            <span className="text-[#00F5FF]">CYBER.</span>NET
          </h1>
          <span className="text-[11px] text-[#67E8F9] tracking-[0.22em] uppercase">
            TELEMETRY ACTIVE // {activeMetric.freq}
          </span>
        </header>

        <div className="my-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center py-8">
          <ul
            role="menubar"
            className="lg:col-span-7 flex flex-col items-start gap-4"
            aria-label="Navigation menu"
          >
            {navLinks.map((link, index) => {
              const isActive = activeIdx === index;
              const isHover = hoverIdx === index;
              return (
                <li key={link.href} role="none" className="pointer-events-auto">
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
                    className="group relative inline-flex items-center gap-4 py-2 px-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00F5FF] cursor-pointer"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full transition-transform duration-200"
                      style={{
                        backgroundColor: isActive || isHover ? '#00F5FF' : '#38BDF8',
                        boxShadow: isActive || isHover ? '0 0 12px #00F5FF' : 'none',
                        transform: isActive || isHover ? 'scale(1.25)' : 'scale(0.8)',
                      }}
                      aria-hidden="true"
                    />
                    <span
                      className="text-[clamp(1.45rem,3.6vw,2.75rem)] font-bold tracking-[0.12em] transition-all duration-300"
                      style={{
                        color: isActive || isHover ? '#FFFFFF' : '#BAE6FD',
                        transform: isHover && !reducedMotion ? 'translateX(10px)' : 'none',
                      }}
                    >
                      {link.label}
                    </span>
                    <span
                      className="h-[2px] w-10 bg-[#00F5FF] transition-transform duration-300 origin-left"
                      style={{ transform: isActive || isHover ? 'scaleX(1)' : 'scaleX(0)' }}
                      aria-hidden="true"
                    />
                  </a>
                </li>
              );
            })}
          </ul>

          <aside className="lg:col-span-5 pointer-events-auto border border-[#00F5FF]/35 bg-[#001225]/82 backdrop-blur-md p-6 md:p-7">
            <div className="flex items-center justify-between text-[11px] tracking-[0.2em] text-[#00F5FF] border-b border-[#00F5FF]/20 pb-3">
              <span>SIGNAL LOCK // {activeMetric.ping}</span>
              <span>{activeLink.href}</span>
            </div>
            <h2 className="mt-4 text-2xl font-bold tracking-widest text-[#E0F7FF]">
              {activeLink.label}
            </h2>
            <p className="mt-3 text-xs leading-relaxed tracking-[0.15em] text-[#BAE6FD]/85">
              {activeMetric.summary}
            </p>
          </aside>
        </div>

        <footer className="border-t border-[#00F5FF]/25 pt-4 flex flex-wrap items-center justify-between gap-4 text-[11px] tracking-[0.2em] uppercase text-[#7DD3FC]">
          <span>CYBER PHOSPHOR MESH · POINTER RIPPLE</span>
          <span>prefers-reduced-motion: {reducedMotion ? 'on' : 'off'}</span>
        </footer>
      </div>
    </nav>
  );
}

export default COMP_029_CyberneticNav;
