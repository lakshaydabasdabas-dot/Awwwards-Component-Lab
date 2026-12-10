import React, {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';

/**
 * COMP-109 — CyberneticPulseTrigger
 * Category: 07-buttons · Cybernetic interfaces
 *
 * Obsidian Indigo / Mercury art-directed world (#06070A / #6366F1).
 * A full-stage studio framing a tactile cybernetic CTA driven by a custom GLSL
 * ripple displacement shader, circuit-trace SVG overlay, and impulse telemetry HUD.
 * Mounts interactive visuals at frame 0 with zero WebGL context leaks.
 */

interface COMP_109_Props {
  label?: string;
  onPress?: () => void;
  className?: string;
}

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const VERTEX_SHADER = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying float vDisp;
  uniform float uTime;
  uniform float uMouseX;
  uniform float uMouseY;
  uniform float uIntensity;
  uniform float uPulse;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
  }

  void main() {
    vUv = uv;
    vec3 pos = position;
    vec2 centered = uv - 0.5;

    float d = distance(centered, vec2(uMouseX - 0.5, 0.5 - uMouseY));
    vec2 mDelta = centered - vec2(uMouseX - 0.5, 0.5 - uMouseY);
    vec2 mDir = d > 0.0001 ? mDelta / d : vec2(0.0);
    float ripple = sin(d * 14.0 - uTime * 4.5) * exp(-d * 2.2);
    pos.xy += mDir * (exp(-d * 2.2) * 0.16 + ripple * 0.08) * uIntensity;
    pos.z += ripple * uIntensity * 0.65;

    float noise = hash(uv * 5.0 + fract(uTime * 0.25)) * 0.04;
    pos.z += noise * uIntensity;
    pos.z += sin(uTime * 9.0 + uv.x * 10.0) * uPulse * 0.25 * uIntensity;

    vNormal = normal;
    vDisp = ripple + uPulse;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const FRAGMENT_SHADER = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying float vDisp;
  uniform float uTime;
  uniform float uGlow;
  uniform float uPulse;

  void main() {
    vec2 centered = vUv - 0.5;
    float d = length(centered);

    float glow = exp(-d * 1.9) * (uGlow + uPulse * 0.85);
    vec3 coreColor = vec3(0.392, 0.4, 0.949);
    vec3 highlightColor = vec3(0.55, 0.85, 1.0);
    vec3 edgeColor = vec3(0.035, 0.042, 0.085);

    float fresnel = 1.0 - max(dot(normalize(vNormal), vec3(0.0, 0.0, 1.0)), 0.0);
    vec3 iridescent = mix(coreColor, highlightColor, clamp(abs(vDisp) * 1.4 + fresnel * 0.5, 0.0, 1.0));

    vec3 color = mix(edgeColor, iridescent, clamp(glow, 0.0, 1.0));
    float scan = sin(vUv.y * 90.0 + uTime * 2.0) * 0.025;
    color += scan;
    color *= 1.0 - d * 0.38;

    gl_FragColor = vec4(color, 1.0);
  }
`;

// <----INSERT YOUR BUTTON / CTA DESIGN----->
export function COMP_109_CyberneticPulseTrigger({
  label = 'INITIATE SEQUENCE',
  onPress,
  className = '',
}: COMP_109_Props = {}) {
  const uid = useId().replace(/:/g, '');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const onPressRef = useRef(onPress);
  const mouseRef = useRef({ x: 0.5, y: 0.5 });
  const pulseRef = useRef(0);
  const reducedRef = useRef(false);

  const [isPressed, setIsPressed] = useState(false);
  const [pulseCount, setPulseCount] = useState(0);
  const [amplitude, setAmplitude] = useState(42);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    onPressRef.current = onPress;
  }, [onPress]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      reducedRef.current = mq.matches;
      setPrefersReducedMotion(mq.matches);
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const amplitudeRef = useRef(amplitude);
  useEffect(() => {
    amplitudeRef.current = amplitude;
  }, [amplitude]);

  // Single Three.js WebGL context initialized once per mount.
  useEffect(() => {
    const canvas = canvasRef.current;
    const trigger = triggerRef.current;
    if (!canvas || !trigger) return;

    let disposed = false;
    let rafId = 0;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -100, 100);
    camera.position.z = 20;

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const geometry = new THREE.PlaneGeometry(2, 2, 48, 24);
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uMouseX: { value: 0.5 },
        uMouseY: { value: 0.5 },
        uIntensity: { value: amplitudeRef.current },
        uPulse: { value: 0 },
        uGlow: { value: 1.05 },
      },
      transparent: true,
    });

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const resize = () => {
      if (disposed || !trigger) return;
      const w = Math.max(240, trigger.clientWidth);
      const h = Math.max(96, trigger.clientHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
    };
    resize();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(trigger);
    window.addEventListener('resize', resize);

    const start = performance.now();
    const animate = (now: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      material.uniforms.uTime.value = (now - start) * 0.001;
      material.uniforms.uMouseX.value = mouseRef.current.x;
      material.uniforms.uMouseY.value = mouseRef.current.y;
      material.uniforms.uIntensity.value = reducedRef.current ? 0 : amplitudeRef.current;
      material.uniforms.uPulse.value = pulseRef.current;
      pulseRef.current *= 0.92;
      if (pulseRef.current < 0.01) pulseRef.current = 0;

      renderer.render(scene, camera);
      if (!reducedRef.current) {
        rafId = requestAnimationFrame(animate);
      }
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, [prefersReducedMotion]);

  const fireTrigger = useCallback(() => {
    pulseRef.current = 1.0;
    setIsPressed(true);
    setPulseCount((c) => c + 1);
    onPressRef.current?.();
  }, []);

  const releaseTrigger = useCallback(() => {
    setIsPressed(false);
  }, []);

  return (
    <section
      className={[
        'relative w-full min-h-[680px] rounded-[2rem] overflow-hidden border border-[#6366F1]/25 bg-[#06070A] text-[#E5E7EB] px-8 py-10 md:px-14 md:py-14 flex flex-col justify-between',
        className,
      ]
        .join(' ')
        .trim()}
      data-component="COMP-109"
      role="region"
      aria-label="Cybernetic pulse trigger studio"
      onPointerMove={(e) => {
        const trigger = triggerRef.current;
        if (!trigger) return;
        const rect = trigger.getBoundingClientRect();
        mouseRef.current = {
          x: Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width))),
          y: Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height))),
        };
      }}
    >
      {/* Ambient Cybernetic Grid Backdrop */}
      <div
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 48%, rgba(99,102,241,0.22), transparent 55%), linear-gradient(rgba(99,102,241,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.08) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 44px 44px, 44px 44px',
        }}
        aria-hidden="true"
      />

      <header className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b border-[#6366F1]/20 pb-5">
        <div className="flex items-center gap-3">
          <span className="h-2.5 w-2.5 rounded-full bg-[#6366F1] shadow-[0_0_12px_#6366F1]" aria-hidden="true" />
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-indigo-300">
            COMP-109 · CYBERNETIC PULSE TRIGGER
          </span>
        </div>
        <span className="font-mono text-xs text-slate-400 tabular-nums">
          IMPULSES: {String(pulseCount).padStart(2, '0')}
        </span>
      </header>

      {/* Centered Tactile WebGL Ripple CTA */}
      <div className="relative z-10 my-auto flex flex-col items-center gap-8 py-8">
        <div
          ref={triggerRef}
          data-preview-ready="true"
          data-reduced-motion={prefersReducedMotion ? 'true' : 'false'}
          role="button"
          tabIndex={0}
          aria-label={label}
          aria-pressed={isPressed}
          onPointerDown={fireTrigger}
          onPointerUp={releaseTrigger}
          onPointerLeave={releaseTrigger}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fireTrigger();
            }
          }}
          onKeyUp={releaseTrigger}
          className="relative inline-flex w-full max-w-[420px] h-[136px] items-center justify-center overflow-hidden rounded-2xl border border-[#6366F1]/70 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818CF8] transition-transform duration-150"
          style={{
            transform: isPressed ? 'scale(0.97)' : 'scale(1)',
            boxShadow: isPressed
              ? '0 0 0 1px #818cf8, 0 0 42px rgba(99,102,241,0.55)'
              : '0 0 0 1px rgba(99,102,241,0.4), 0 20px 50px rgba(0,0,0,0.6)',
          }}
        >
          <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 block" />
          <svg
            className="pointer-events-none absolute inset-0 z-[1] w-full h-full"
            viewBox="0 0 420 136"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={`circuitGrad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#A5B4FC" />
                <stop offset="100%" stopColor="#6366F1" />
              </linearGradient>
            </defs>
            <path
              d="M 18 24 H 74 L 94 44 H 146 M 274 92 H 326 L 346 112 H 402"
              stroke={`url(#circuitGrad-${uid})`}
              strokeWidth="1.5"
              fill="none"
              opacity="0.7"
            />
            <circle cx="146" cy="44" r="3" fill="#A5B4FC" opacity="0.85" />
            <circle cx="274" cy="92" r="3" fill="#A5B4FC" opacity="0.85" />
          </svg>
          <span className="pointer-events-none relative z-10 font-mono text-sm font-bold tracking-[0.22em] uppercase text-white drop-shadow-[0_0_10px_rgba(99,102,241,0.85)]">
            {label}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-mono text-slate-300">
          <label htmlFor={`amp-${uid}`} className="uppercase tracking-wider text-indigo-300">
            Shader Ripple Gain
          </label>
          <input
            id={`amp-${uid}`}
            type="range"
            min={10}
            max={80}
            value={amplitude}
            onChange={(e) => setAmplitude(Number(e.target.value))}
            className="w-40 accent-[#6366F1] cursor-pointer"
          />
          <span className="tabular-nums w-8 text-right">{amplitude}</span>
        </div>
      </div>

      <footer className="relative z-10 border-t border-[#6366F1]/20 pt-5 flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-slate-400">
        <span>GLSL radial wave + circuit vector trace</span>
        <span>Press SPACE / ENTER or click core</span>
      </footer>
    </section>
  );
}

export default COMP_109_CyberneticPulseTrigger;
