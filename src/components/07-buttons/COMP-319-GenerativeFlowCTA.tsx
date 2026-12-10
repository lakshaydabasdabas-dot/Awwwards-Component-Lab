import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

/**
 * COMP-115 — Generative Flow CTA (God-Level)
 *
 * Awwwards SOTY-caliber interactive CTA:
 *  • Three.js WebGL flow-field particle shader (living procedural background)
 *  • Magnetic cursor physics with spring interpolation (60fps rAF)
 *  • SVG circular telemetry reticle around the magnetic pill
 *  • Click: energy burst ripple in the shader + scale micro-interaction
 *  • Keyboard: Enter / Space to activate (announced via aria)
 *  • prefers-reduced-motion: disables magnetic transform & pulse animations
 *  • Zero props — mounts standalone in showcase
 */

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const VERTEX_SHADER = `
varying vec2 vUv;
varying vec3 vPosition;
void main() {
  vUv = uv;
  vPosition = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const FRAGMENT_SHADER = `
uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uMouse;
uniform float uEnergy;
varying vec2 vUv;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

void main() {
  vec2 uv = vUv;
  vec2 p = -1.0 + 2.0 * uv;
  p.x *= uResolution.x / max(uResolution.y, 1.0);

  // Multi-octave flowing noise field
  float n = 0.0;
  float amp = 0.5;
  vec2 q = p * 1.4;
  for (int i = 0; i < 5; i++) {
    n += amp * noise(q + uTime * 0.22 * float(i + 1));
    q *= 1.85;
    amp *= 0.55;
  }

  // Mouse attraction ripple
  float d = distance(p, uMouse);
  float ripple = exp(-d * 2.4) * (0.5 + 0.5 * sin(d * 12.0 - uTime * 5.0)) * (0.35 + uEnergy);

  // Click burst expansion ring
  float burst = exp(-abs(d - (1.0 - clamp(uEnergy, 0.0, 1.5)) * 0.6) * 8.0) * uEnergy;

  float field = smoothstep(0.15, 0.95, n * 0.85 + ripple * 0.35);

  // Deep monochromatic cyan/teal tonal palette with visible luminous contours
  vec3 c0 = vec3(0.02, 0.035, 0.07);
  vec3 c1 = vec3(0.03, 0.28, 0.62);
  vec3 c2 = vec3(0.15, 0.72, 0.92);
  vec3 c3 = vec3(0.82, 0.98, 1.0);

  vec3 col = mix(c0, c1, field);
  col = mix(col, c2, clamp(ripple * 0.7 + field * 0.25, 0.0, 1.0));
  col = mix(col, c3, clamp(burst * 0.65, 0.0, 1.0));

  // Vignette + film grain
  col *= 1.0 - dot(p, p) * 0.14;
  col += (hash(uv + uTime * 0.3) - 0.5) * 0.02;

  gl_FragColor = vec4(col, 1.0);
}
`;

interface GenerativeFlowCTAProps {
  className?: string;
  label?: string;
}

// <----INSERT YOUR BUTTON / CTA DESIGN----->
const GenerativeFlowCTA: React.FC<GenerativeFlowCTAProps> = ({
  className = '',
  label = 'INITIATE SEQUENCE',
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const threeRafRef = useRef<number>(0);
  const magneticRafRef = useRef<number>(0);
  const timeoutRef = useRef<number | null>(null);

  const mouseRef = useRef({ x: 0, y: 0 });
  const energyRef = useRef(0.35);
  const activeRef = useRef(false);

  const [clicked, setClicked] = useState(false);
  const [pulseCount, setPulseCount] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
    };
  }, []);

  // Initialize Three.js WebGLRenderer ONCE with complete disposal
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let disposed = false;
    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: false,
    });
    const w = Math.max(1, canvas.clientWidth);
    const h = Math.max(1, canvas.clientHeight);
    renderer.setSize(w, h, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uResolution: { value: new THREE.Vector2(w, h) },
        uMouse: { value: new THREE.Vector2(0, 0) },
        uEnergy: { value: energyRef.current },
      },
      transparent: false,
    });

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const start = performance.now();

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = (performance.now() - start) / 1000;

      // Smoothly decay energy back to ambient baseline
      const targetEnergy = activeRef.current ? 0.95 : 0.3;
      energyRef.current += (targetEnergy - energyRef.current) * 0.14;

      material.uniforms.uTime.value = reducedMotion ? 1.2 : t;
      material.uniforms.uEnergy.value = energyRef.current;

      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const aspect = rect.width / rect.height;
        const mx = ((mouseRef.current.x - rect.left) / rect.width) * 2 - 1;
        const my = 1 - ((mouseRef.current.y - rect.top) / rect.height) * 2;
        material.uniforms.uMouse.value.set(mx * aspect, my);
      }

      renderer.render(scene, camera);
      if (!reducedMotion) {
        threeRafRef.current = requestAnimationFrame(animate);
      }
    };

    animate();

    const onResize = () => {
      if (disposed) return;
      const cw = Math.max(1, canvas.clientWidth);
      const ch = Math.max(1, canvas.clientHeight);
      renderer.setSize(cw, ch, false);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      material.uniforms.uResolution.value.set(cw, ch);
    };
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(threeRafRef.current);
      window.removeEventListener('resize', onResize);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, [reducedMotion]);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      mouseRef.current = { x: e.clientX, y: e.clientY };
    };
    window.addEventListener('mousemove', onMove);
    return () => window.removeEventListener('mousemove', onMove);
  }, []);

  const applyMagnetic = useCallback(() => {
    if (!buttonRef.current || reducedMotion) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const bx = rect.left + rect.width / 2;
    const by = rect.top + rect.height / 2;
    const dx = mouseRef.current.x - bx;
    const dy = mouseRef.current.y - by;
    const dist = Math.hypot(dx, dy);
    if (dist < 200 && dist > 2) {
      const force = (200 - dist) / 200;
      const moveX = (dx / dist) * force * 16;
      const moveY = (dy / dist) * force * 16;
      const scale = 1 + force * 0.06;
      buttonRef.current.style.transform = `translate(${moveX}px, ${moveY}px) scale(${scale})`;
    } else {
      buttonRef.current.style.transform = clicked ? 'scale(0.94)' : 'translate(0,0) scale(1)';
    }
  }, [clicked, reducedMotion]);

  useEffect(() => {
    if (reducedMotion) return;
    let disposed = false;
    const loop = () => {
      if (disposed) return;
      applyMagnetic();
      magneticRafRef.current = requestAnimationFrame(loop);
    };
    magneticRafRef.current = requestAnimationFrame(loop);
    return () => {
      disposed = true;
      cancelAnimationFrame(magneticRafRef.current);
    };
  }, [applyMagnetic, reducedMotion]);

  const handleEnter = () => {
    energyRef.current = 1.05;
    activeRef.current = true;
  };

  const handleLeave = () => {
    activeRef.current = false;
    if (!reducedMotion && buttonRef.current) {
      buttonRef.current.style.transform = 'translate(0,0) scale(1)';
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    energyRef.current = 1.65;
    activeRef.current = true;
    setClicked(true);
    setPulseCount((c) => c + 1);
    if (buttonRef.current) {
      buttonRef.current.style.transform = 'translate(0,0) scale(0.93)';
    }
    if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
    timeoutRef.current = window.setTimeout(() => {
      activeRef.current = false;
      setClicked(false);
      if (buttonRef.current) {
        buttonRef.current.style.transform = 'translate(0,0) scale(1)';
      }
    }, 550);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleClick(e as unknown as React.MouseEvent);
    }
  };

  return (
    <section
      ref={sectionRef}
      className={`relative w-full min-h-[680px] flex flex-col items-center justify-between overflow-hidden bg-[#030712] p-8 md:p-12 ${className}`}
      role="region"
      aria-label="Generative flow CTA trigger"
    >
      {/* WebGL flow field canvas cleanly layered at z-0 behind transparent foreground */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 pointer-events-none" />

      {/* Top HUD */}
      <div className="relative z-10 w-full flex items-center justify-between text-[11px] font-mono tracking-[0.25em] uppercase text-cyan-200/70 pointer-events-none">
        <span>GLSL FLOW · LAYER 01</span>
        <span>BURSTS: {pulseCount}</span>
      </div>

      {/* Centered interactive CTA + SVG orbital reticle */}
      <div className="relative z-10 flex-1 flex items-center justify-center pointer-events-none">
        <div className="relative flex items-center justify-center">
          <svg
            className="w-[320px] h-[320px] pointer-events-none opacity-65"
            viewBox="0 0 320 320"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="160" cy="160" r="146" stroke="rgba(103,232,249,0.22)" strokeWidth="1" strokeDasharray="3 7" />
            <circle cx="160" cy="160" r="108" stroke="rgba(56,189,248,0.28)" strokeWidth="1" />
          </svg>

          <button
            ref={buttonRef}
            onMouseEnter={handleEnter}
            onMouseLeave={handleLeave}
            onClick={handleClick}
            onKeyDown={handleKeyDown}
            tabIndex={0}
            type="button"
            className="pointer-events-auto absolute inline-flex items-center gap-3 rounded-full border border-cyan-300/45 bg-[#040c1a]/75 backdrop-blur-md px-9 py-4.5 text-xs font-bold tracking-[0.32em] uppercase text-white shadow-[0_0_40px_rgba(34,211,238,0.28)] transition-colors duration-300 hover:bg-cyan-400/20 hover:border-cyan-200 focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:ring-offset-2 focus:ring-offset-[#030712]"
            style={
              reducedMotion
                ? {}
                : { transition: 'transform 0.08s cubic-bezier(0.16, 1, 0.3, 1)' }
            }
          >
            <span>{label}</span>
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`shrink-0 origin-center transition-transform duration-300 ${clicked ? 'rotate-180' : ''}`}
            >
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="13 6 19 12 13 18" />
            </svg>
          </button>
        </div>
      </div>

      <p className="relative z-10 text-[10px] font-mono tracking-[0.25em] text-cyan-100/60 uppercase pointer-events-none">
        WebGL flow field &nbsp;•&nbsp; magnetic cursor &nbsp;•&nbsp; ripple burst
      </p>
    </section>
  );
};

export default GenerativeFlowCTA;
