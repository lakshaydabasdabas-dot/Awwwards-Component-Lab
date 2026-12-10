import * as React from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

interface NavItem {
  id: string;
  label: string;
  hint: string;
  color: string;
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const ITEMS: NavItem[] = [
  { id: 'vision', label: 'VISION', hint: 'Creative direction', color: '#fbbf24' },
  { id: 'craft', label: 'CRAFT', hint: 'Detail in every pixel', color: '#38bdf8' },
  { id: 'studio', label: 'STUDIO', hint: 'Who we are', color: '#fb7185' },
  { id: 'contact', label: 'CONTACT', hint: 'Start a conversation', color: '#34d399' },
];

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const VERTEX_SHADER = `
  uniform float uTime;
  uniform float uScroll;
  uniform vec2 uMouse;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vDist;
  void main() {
    float angle = atan(position.y, position.x) + uTime * 0.16 + uScroll * 4.5;
    float r = length(position.xy) * (1.0 + sin(uTime + angle * 3.0) * 0.06 + uScroll * 0.28);
    vec2 orbitPos = vec2(cos(angle) * r, sin(angle) * r);
    vec2 toMouse = orbitPos - uMouse;
    float dist = length(toMouse);
    float repel = 1.0 - smoothstep(0.0, 140.0, dist);
    if (dist > 0.001) {
      orbitPos += normalize(toMouse) * repel * 34.0;
    }
    vec3 pos = vec3(orbitPos, sin(uTime + angle * 2.0 + uScroll * 6.0) * 4.0);
    vColor = color;
    vAlpha = 0.55 + sin(uTime * 1.4 + angle) * 0.35;
    vDist = dist;
    gl_PointSize = 3.5 + vAlpha * 3.0 + repel * 2.5 + uScroll * 1.8;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const FRAGMENT_SHADER = `
  uniform float uTime;
  uniform vec3 uAccent;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vDist;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float alpha = vAlpha * (1.0 - smoothstep(0.08, 0.5, d));
    vec3 tint = mix(vColor, uAccent, 0.65);
    vec3 glow = tint * (0.85 + 0.3 * sin(uTime * 2.0 + vDist * 0.03));
    gl_FragColor = vec4(glow, alpha);
  }
`;

function useReducedMotion() {
  const [reduced, setReduced] = React.useState(false);
  React.useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const h = () => setReduced(mq.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);
  return reduced;
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export default function COMP019ExperimentalNavigationHero({ className = '' }: { className?: string }) {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const outerRef = React.useRef<HTMLElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const reducedMotion = useReducedMotion();
  const isScrollMode = useInteractionMode() === 'scroll';
  const scrollProgress = useScrollProgress(outerRef, isScrollMode);
  const scrollRef = React.useRef(0);
  scrollRef.current = scrollProgress;
  const isScrollModeRef = React.useRef(isScrollMode);
  isScrollModeRef.current = isScrollMode;

  const mouseRef = React.useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const item = ITEMS[activeIndex];
  const accentColorRef = React.useRef<string>(item.color);
  accentColorRef.current = item.color;

  React.useEffect(() => {
    if (!isScrollMode) return;
    const nextIdx = Math.min(ITEMS.length - 1, Math.floor(scrollProgress * ITEMS.length));
    setActiveIndex(nextIdx);
  }, [isScrollMode, scrollProgress]);

  const navigate = React.useCallback((dir: number) => {
    setActiveIndex((prev) => (prev + dir + ITEMS.length) % ITEMS.length);
  }, []);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.target instanceof Node) || !containerRef.current?.contains(e.target)) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        navigate(1);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        navigate(-1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate]);

  // Single-mount Three.js orbital particle ring with cursor repulsion & proper disposal
  React.useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let disposed = false;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }

    const w0 = container.clientWidth || 800;
    const h0 = container.clientHeight || 700;
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-w0 / 2, w0 / 2, h0 / 2, -h0 / 2, 0.1, 100);
    camera.position.z = 10;

    renderer.setSize(w0, h0, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const count = 320;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const tmpColor = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const radius = 145 + Math.random() * 95;
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = Math.sin(angle) * radius - 55;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 4;
      tmpColor.set(ITEMS[i % ITEMS.length].color);
      colors[i * 3] = tmpColor.r;
      colors[i * 3 + 1] = tmpColor.g;
      colors[i * 3 + 2] = tmpColor.b;
    }

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    // <----3D-DESIGN OF YOUR CHOICE----->
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uScroll: { value: 0 },
        uMouse: { value: new THREE.Vector2(9999, 9999) },
        uAccent: { value: new THREE.Color(accentColorRef.current) },
      },
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const points = new THREE.Points(geometry, material);
    scene.add(points);

    const onResize = () => {
      if (disposed || !container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 700;
      camera.left = -w / 2;
      camera.right = w / 2;
      camera.top = h / 2;
      camera.bottom = -h / 2;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };

    window.addEventListener('resize', onResize);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(container);

    let rafId = 0;
    let time = 0;
    const targetAccent = new THREE.Color();

    const tick = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      if (!reducedMotion) {
        rafId = requestAnimationFrame(tick);
        time += 0.015;
      }
      material.uniforms.uTime.value = time;
      material.uniforms.uScroll.value += ((isScrollModeRef.current ? scrollRef.current : 0) - material.uniforms.uScroll.value) * 0.25;
      targetAccent.set(accentColorRef.current);
      material.uniforms.uAccent.value.lerp(targetAccent, 0.08);

      const rect = container.getBoundingClientRect();
      if (rect.width && rect.height) {
        const mx = mouseRef.current.x - rect.width / 2;
        const my = -(mouseRef.current.y - rect.height / 2);
        material.uniforms.uMouse.value.set(mx, my);
      }

      renderer.render(scene, camera);
    };
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
      material.dispose();
      geometry.dispose();
      renderer.dispose();
    };
  }, [reducedMotion]);

  const scrollPct = Math.round(scrollProgress * 100);
  const orbitAngle = isScrollMode && !reducedMotion ? scrollProgress * 360 : (activeIndex * 90) % 360;

  return (
    <section
      ref={outerRef}
      role="region"
      tabIndex={0}
      aria-label="Experimental navigation hero"
      className={`relative w-full ${isScrollMode ? 'min-h-[260vh] overflow-x-clip' : 'min-h-[700px] overflow-hidden'} bg-[#0a0b14] text-[#f8fafc] ${className}`}
    >
      <div
        ref={containerRef}
        onPointerMove={(e) => {
          const rect = containerRef.current?.getBoundingClientRect();
          if (!rect) return;
          mouseRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
        }}
        className={
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full flex flex-col items-center justify-center overflow-x-clip py-8 px-6'
            : 'relative min-h-[700px] w-full flex flex-col items-center justify-center py-14 px-6'
        }
      >
      <div
        className="absolute inset-0 z-0 pointer-events-none blur-[120px] opacity-25 rounded-full transition-colors duration-700"
        style={{
          backgroundColor: item.color,
          top: '35%',
          left: '50%',
          transform: `translate(-50%, -50%) rotate(${orbitAngle}deg)`,
          width: '42vw',
          height: '42vw',
        }}
        aria-hidden="true"
      />
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      />

      {isScrollMode && (
        <div className="relative z-10 w-full max-w-2xl mb-4 flex items-center gap-3">
          <div className="h-[2px] flex-1 bg-white/15 overflow-hidden rounded-full">
            <div className="h-full transition-colors duration-300" style={{ width: `${scrollPct}%`, backgroundColor: item.color }} />
          </div>
          <span className="text-[11px] font-mono font-bold tracking-[0.22em] uppercase" style={{ color: item.color }}>
            ORBIT SCROLL · {String(scrollPct).padStart(2, '0')}%
          </span>
        </div>
      )}

      <div className="relative z-10 flex flex-col items-center gap-4 text-center max-w-2xl">
        <p className="text-xs tracking-[0.38em] uppercase text-[#94a3b8] font-mono font-medium">
          Experimental orbital navigation
        </p>
        <h1
          className="text-5xl md:text-8xl font-black tracking-tighter leading-none transition-colors duration-500"
          style={{ color: item.color }}
        >
          {item.label}
        </h1>
        <p className="text-sm md:text-base text-[#cbd5e1] leading-relaxed">
          {item.hint}. {isScrollMode ? 'Scroll to rotate the orbital navigation dial across nodes.' : 'Navigate with arrow keys or select an orbital node; particles repel from your cursor.'}
        </p>
      </div>

      <nav
        aria-label="Orbital navigation"
        className="relative z-10 mt-8 w-[300px] h-[300px] md:w-[340px] md:h-[340px] rounded-full border border-white/15 bg-[#111322]/65 backdrop-blur-md flex items-center justify-center"
        style={isScrollMode && !reducedMotion ? { transform: `rotate(${orbitAngle}deg)` } : undefined}
      >
        {/* Center coordinate marker */}
        <div
          className="w-20 h-20 rounded-full border flex items-center justify-center text-[10px] font-mono tracking-widest uppercase transition-colors duration-300"
          style={{
            borderColor: `${item.color}66`,
            color: item.color,
            transform: isScrollMode && !reducedMotion ? `rotate(${-orbitAngle}deg)` : undefined,
          }}
        >
          0{activeIndex + 1}/04
        </div>

        {ITEMS.map((n, i) => {
          const angle = i * 90 * (Math.PI / 180);
          const isActive = i === activeIndex;
          const r = 112;
          return (
            <button
              key={n.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`panel-${n.id}`}
              onClick={() => setActiveIndex(i)}
              onFocus={() => setActiveIndex(i)}
              className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full px-4 py-2 text-xs font-mono font-bold tracking-wider uppercase border focus:outline-none focus:ring-2 focus:ring-white ${
                reducedMotion ? '' : 'transition-colors duration-300'
              } ${
                isActive
                  ? 'bg-[#f8fafc] text-[#0a0b14] border-[#f8fafc]'
                  : 'bg-[#0a0b14]/80 text-[#cbd5e1] border-white/15 hover:border-white/50 hover:text-white'
              }`}
              style={{
                left: `calc(50% + ${Math.cos(angle) * r}px)`,
                top: `calc(50% + ${Math.sin(angle) * r}px)`,
                boxShadow: isActive ? `0 0 0 6px ${item.color}44, 0 0 20px ${item.color}55` : undefined,
                transform: isScrollMode && !reducedMotion ? `rotate(${-orbitAngle}deg)` : undefined,
              }}
            >
              {n.label}
            </button>
          );
        })}
      </nav>

      <div
        id={`panel-${item.id}`}
        role="tabpanel"
        className="relative z-10 mt-6 text-[#94a3b8] text-xs font-mono tracking-[0.28em] uppercase"
      >
        {item.hint}
      </div>
      </div>
    </section>
  );
}
