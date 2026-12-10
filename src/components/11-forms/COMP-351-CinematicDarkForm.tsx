import * as React from 'react';
import * as THREE from 'three';

/**
 * COMP-351 (COMP-165) — Cinematic Dark Interface (11-forms · Cinematic dark interfaces)
 *
 * Awwwards-calibre cinematic dark-mode application form.
 *
 * Visual identity:
 * - Deep obsidian (#09090b) with slate surfaces (#121216) and crisp hairlines
 * - Gold/amber accent (#f59e0b) for focus rings, spotlight energy, and active states
 * - Single-instance WebGL spotlight shader smoothly tracking pointer & active field
 * - Valid inline SVG turbulence filter, accessible form controls, keyboard navigation
 *
 * Interactive states: apply / loading / success / empty / error
 * Zero-prop standalone mountable.
 */

type FormMode = 'apply' | 'loading' | 'success' | 'empty' | 'error';

interface Field {
  id: string;
  label: string;
  type: 'text' | 'email' | 'textarea' | 'select';
  placeholder?: string;
  options?: string[];
  required: boolean;
}

// <----INSERT YOUR FORM INPUTS----->
const FIELDS: Field[] = [
  { id: 'name', label: 'Full name', type: 'text', placeholder: 'Alexander McQueen', required: true },
  { id: 'email', label: 'Email address', type: 'email', placeholder: 'hello@studio.example', required: true },
  {
    id: 'discipline',
    label: 'Creative discipline',
    type: 'select',
    options: ['Art direction', 'Motion design', 'Typography', 'Photography', 'Sound'],
    required: true,
  },
  {
    id: 'message',
    label: 'Statement of intent',
    type: 'textarea',
    placeholder: 'Tell us about the work you wish to present…',
    required: true,
  },
];

interface COMP165Props {
  className?: string;
}

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const SPOTLIGHT_VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const SPOTLIGHT_FRAGMENT = `
  uniform vec2 uMouse;
  uniform float uTime;
  uniform float uIntensity;
  varying vec2 vUv;

  void main() {
    float d = distance(vUv, uMouse);
    float glow = exp(-d * d * 7.5) * uIntensity;
    float halo = exp(-d * d * 2.2) * 0.45 * uIntensity;
    vec3 col = vec3(0.035, 0.035, 0.045);
    col += vec3(0.55, 0.30, 0.04) * halo;
    col += vec3(0.96, 0.62, 0.08) * glow * 1.15;
    col += vec3(1.0, 0.85, 0.45) * pow(glow, 2.4) * 0.65;
    float pulse = 0.015 * sin(uTime * 1.4 + vUv.y * 6.0);
    gl_FragColor = vec4(max(col + pulse, vec3(0.0)), 1.0);
  }
`;

// <----INSERT YOUR FORM INPUTS----->
export function COMP165CinematicDarkForm({ className }: COMP165Props) {
  const [mode, setMode] = React.useState<FormMode>('apply');
  const [values, setValues] = React.useState<Record<string, string>>({});
  const [touched, setTouched] = React.useState<Record<string, boolean>>({});
  const [activeField, setActiveField] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [reducedMotion, setReducedMotion] = React.useState(false);

  const sectionRef = React.useRef<HTMLElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const targetMouseRef = React.useRef({ x: 0.5, y: 0.56 });
  const targetIntensityRef = React.useRef(0.72);
  const timerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  React.useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  // Update spotlight focus target when active field changes
  React.useEffect(() => {
    if (!activeField) {
      targetIntensityRef.current = 0.72;
      return;
    }
    const idx = FIELDS.findIndex((f) => f.id === activeField);
    targetMouseRef.current = {
      x: 0.5,
      y: Math.max(0.22, Math.min(0.82, 0.72 - idx * 0.14)),
    };
    targetIntensityRef.current = 1.05;
  }, [activeField]);

  // Initialize WebGL spotlight shader ONCE
  React.useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section || reducedMotion) return;

    let disposed = false;
    let raf = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    let geometry: THREE.PlaneGeometry | null = null;
    let material: THREE.ShaderMaterial | null = null;

    try {
      const width = canvas.clientWidth || 800;
      const height = canvas.clientHeight || 680;

      const scene = new THREE.Scene();
      const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
      renderer.setSize(width, height, false);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

      // <----INSERT YOUR SHADER / VISUAL EFFECT----->
      geometry = new THREE.PlaneGeometry(2, 2);
      material = new THREE.ShaderMaterial({
        vertexShader: SPOTLIGHT_VERTEX,
        fragmentShader: SPOTLIGHT_FRAGMENT,
        uniforms: {
          uMouse: { value: new THREE.Vector2(0.5, 0.56) },
          uTime: { value: 0 },
          uIntensity: { value: 0.72 },
        },
        depthWrite: false,
      });

      const mesh = new THREE.Mesh(geometry, material);
      scene.add(mesh);

      const onPointerMove = (e: PointerEvent) => {
        const rect = section.getBoundingClientRect();
        targetMouseRef.current = {
          x: Math.max(0, Math.min(1, (e.clientX - rect.left) / (rect.width || 1))),
          y: Math.max(0, Math.min(1, 1 - (e.clientY - rect.top) / (rect.height || 1))),
        };
      };

      const onResize = () => {
        if (!canvas || !renderer || disposed) return;
        const w = canvas.clientWidth || 800;
        const h = canvas.clientHeight || 680;
        renderer.setSize(w, h, false);
      };

      section.addEventListener('pointermove', onPointerMove);
      window.addEventListener('resize', onResize);

      let t = 0;
      const tick = () => {
        if (disposed || !renderer || renderer.getContext().isContextLost()) return;
        t += 0.016;
        if (material) {
          const cur = material.uniforms.uMouse.value as THREE.Vector2;
          cur.x += (targetMouseRef.current.x - cur.x) * 0.17;
          cur.y += (targetMouseRef.current.y - cur.y) * 0.17;
          material.uniforms.uIntensity.value +=
            (targetIntensityRef.current + Math.sin(t * 1.6) * 0.08 - material.uniforms.uIntensity.value) * 0.18;
          material.uniforms.uTime.value = t;
        }
        renderer.render(scene, camera);
        raf = requestAnimationFrame(tick);
      };
      tick();

      return () => {
        disposed = true;
        if (raf) cancelAnimationFrame(raf);
        section.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('resize', onResize);
        geometry?.dispose();
        material?.dispose();
        renderer?.dispose();
      };
    } catch {
      // Fallback to CSS gradient backdrop on section
    }
  }, [reducedMotion]);

  const errors: Record<string, string> = {};
  FIELDS.forEach((f) => {
    if (f.required && !values[f.id]?.trim()) errors[f.id] = `${f.label} is required`;
    if (f.id === 'email' && values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
      errors.email = 'Enter a valid email address';
    }
  });

  const isValid = Object.keys(errors).length === 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(FIELDS.reduce((acc, f) => ({ ...acc, [f.id]: true }), {} as Record<string, boolean>));
    if (!isValid) return;
    setSubmitting(true);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setSubmitting(false);
      setMode('success');
    }, 750);
  };

  const handleChange = (id: string, value: string) => {
    setValues((v) => ({ ...v, [id]: value }));
    setActiveField(id);
  };

  return (
    <section
      ref={sectionRef}
      className={[
        'relative w-full min-h-[700px] bg-[#09090b] text-[#fafafa] overflow-hidden',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      role="region"
      aria-label="Cinematic dark application form"
    >
      {/* Hidden SVG filters rendered as real JSX (not raw string text) */}
      <svg className="sr-only" width="0" height="0" aria-hidden="true">
        <defs>
          <filter id="cinematic-glitch" x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence type="turbulence" baseFrequency="0.06" numOctaves="2" result="turbulence" />
            <feDisplacementMap in="SourceGraphic" in2="turbulence" scale="4" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>

      {/* WebGL spotlight canvas */}
      {!reducedMotion && (
        <canvas
          ref={canvasRef}
          className="absolute inset-0 z-0 w-full h-full block"
          aria-hidden="true"
        />
      )}

      {/* Ambient CSS spotlight fallback for reduced motion */}
      {reducedMotion && (
        <div
          className="absolute inset-0 z-0 pointer-events-none"
          style={{
            background: 'radial-gradient(circle at 50% 45%, rgba(245,158,11,0.14), transparent 65%)',
          }}
          aria-hidden="true"
        />
      )}

      <div className="relative z-10 pointer-events-none min-h-[700px] flex items-center justify-center px-6 py-12">
        {/* Loading */}
        {mode === 'loading' && (
          <div className="pointer-events-auto flex flex-col items-center gap-4 text-[#9ca3af]">
            <div className="w-10 h-10 border-2 border-[#f59e0b]/40 border-t-[#f59e0b] rounded-full animate-[spin_1s_linear_infinite]" />
            <p className="text-xs tracking-[0.2em] uppercase">Transmitting application…</p>
          </div>
        )}

        {/* Empty */}
        {mode === 'empty' && (
          <div className="pointer-events-auto flex flex-col items-center justify-center text-center text-[#9ca3af]">
            <h2 className="text-2xl font-light tracking-widest text-[#fafafa]">No form available</h2>
            <p className="mt-2 text-sm opacity-80">The submission window is currently closed.</p>
            <button
              type="button"
              onClick={() => setMode('apply')}
              className="mt-8 px-6 py-2.5 rounded-full border border-[#f59e0b]/50 text-[#f59e0b] text-xs tracking-widest hover:bg-[#f59e0b] hover:text-[#09090b] transition-colors"
            >
              Open application
            </button>
          </div>
        )}

        {/* Error */}
        {mode === 'error' && (
          <div className="pointer-events-auto flex flex-col items-center justify-center text-center text-[#fafafa]">
            <div
              className="text-5xl font-mono text-[#f59e0b]"
              style={{ filter: reducedMotion ? undefined : 'url(#cinematic-glitch)' }}
            >
              ⚠
            </div>
            <h2 className="mt-4 text-xl font-semibold">Submission failed</h2>
            <p className="mt-2 text-[#9ca3af] text-sm max-w-xs">
              The server did not respond. Please try again.
            </p>
            <button
              type="button"
              onClick={() => setMode('apply')}
              className="mt-8 px-6 py-2.5 rounded-full border border-[#f59e0b]/50 text-[#f59e0b] text-xs tracking-widest hover:bg-[#f59e0b] hover:text-[#09090b] transition-colors"
            >
              Retry
            </button>
          </div>
        )}

        {/* Success */}
        {mode === 'success' && (
          <div className="pointer-events-auto flex flex-col items-center justify-center text-center bg-[#121216]/85 border border-[#f59e0b]/30 px-10 py-12 backdrop-blur-md">
            <div className="w-16 h-16 rounded-full border border-[#f59e0b]/60 flex items-center justify-center mb-6">
              <span className="text-[#f59e0b] text-xl">✓</span>
            </div>
            <h2 className="text-3xl font-light tracking-tight mb-4">Application received</h2>
            <p className="text-[#9ca3af] text-sm max-w-xs mb-8">
              Thank you, {values.name || 'applicant'}. Your statement has been submitted for review.
            </p>
            <button
              type="button"
              onClick={() => {
                setMode('apply');
                setValues({});
                setTouched({});
                setActiveField(null);
              }}
              className="px-6 py-2.5 rounded-full border border-[#f59e0b]/50 text-[#f59e0b] text-xs tracking-widest hover:bg-[#f59e0b] hover:text-[#09090b] transition-colors"
            >
              Submit another
            </button>
          </div>
        )}

        {/* Form */}
        {mode === 'apply' && (
          <form
            onSubmit={handleSubmit}
            className="pointer-events-auto mx-auto max-w-[520px] w-full bg-[#0d0d11]/75 border border-white/10 px-6 py-8 md:px-10 md:py-10 backdrop-blur-md shadow-[0_24px_80px_rgba(0,0,0,0.65)]"
            noValidate
          >
            <div className="text-center mb-9">
              <span className="block text-[10px] font-medium tracking-[0.4em] uppercase text-[#f59e0b] mb-2">
                Application form
              </span>
              <h2 className="text-3xl md:text-4xl font-light tracking-tight text-[#fafafa] leading-tight">
                Join the studio
              </h2>
            </div>

            <div className="space-y-6">
              {FIELDS.map((field) => {
                const hasError = touched[field.id] && !!errors[field.id];
                const isActive = activeField === field.id;
                return (
                  <div key={field.id} className="relative group">
                    <label
                      htmlFor={field.id}
                      className={[
                        'block text-[10px] font-medium tracking-[0.25em] uppercase mb-2',
                        'transition-colors duration-200',
                        hasError ? 'text-[#f59e0b]' : isActive ? 'text-[#f59e0b]' : 'text-[#a1a1aa]',
                      ].join(' ')}
                    >
                      {field.label} {field.required && <span className="text-[#f59e0b]/70">*</span>}
                    </label>

                    {field.type === 'select' ? (
                      <div className="relative">
                        <select
                          id={field.id}
                          value={values[field.id] || ''}
                          onChange={(e) => handleChange(field.id, e.target.value)}
                          onFocus={() => setActiveField(field.id)}
                          onBlur={() => {
                            setTouched((t) => ({ ...t, [field.id]: true }));
                            setActiveField(null);
                          }}
                          className={[
                            'w-full appearance-none bg-[#121216]/90 border border-white/10 rounded-none py-3 pl-4 pr-10 text-sm text-[#fafafa]',
                            'transition-all duration-200 focus:outline-none focus:border-[#f59e0b]',
                            hasError ? 'border-[#f59e0b]/70' : '',
                          ].join(' ')}
                          disabled={submitting}
                        >
                          <option value="" disabled className="bg-[#121216] text-[#9ca3af]">
                            Select discipline…
                          </option>
                          {field.options!.map((o) => (
                            <option key={o} value={o} className="bg-[#121216] text-[#fafafa]">
                              {o}
                            </option>
                          ))}
                        </select>
                        <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none text-[#f59e0b]/70">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </div>
                      </div>
                    ) : field.type === 'textarea' ? (
                      <textarea
                        id={field.id}
                        value={values[field.id] || ''}
                        onChange={(e) => handleChange(field.id, e.target.value)}
                        onFocus={() => setActiveField(field.id)}
                        onBlur={() => {
                          setTouched((t) => ({ ...t, [field.id]: true }));
                          setActiveField(null);
                        }}
                        placeholder={field.placeholder}
                        rows={3}
                        className={[
                          'w-full bg-transparent border-b border-white/15 pb-2 px-0 text-sm text-[#fafafa] placeholder-[#71717a] resize-none',
                          'transition-all duration-200 focus:outline-none focus:border-[#f59e0b]',
                          hasError ? 'border-[#f59e0b]' : '',
                        ].join(' ')}
                        disabled={submitting}
                        required={field.required}
                      />
                    ) : (
                      <input
                        id={field.id}
                        type={field.type}
                        value={values[field.id] || ''}
                        onChange={(e) => handleChange(field.id, e.target.value)}
                        onFocus={() => setActiveField(field.id)}
                        onBlur={() => {
                          setTouched((t) => ({ ...t, [field.id]: true }));
                          setActiveField(null);
                        }}
                        placeholder={field.placeholder}
                        className={[
                          'w-full bg-transparent border-b border-white/15 pb-2 px-0 text-sm text-[#fafafa] placeholder-[#71717a]',
                          'transition-all duration-200 focus:outline-none focus:border-[#f59e0b]',
                          hasError ? 'border-[#f59e0b]' : '',
                        ].join(' ')}
                        disabled={submitting}
                        required={field.required}
                      />
                    )}

                    {hasError && (
                      <p className="mt-1.5 text-[11px] text-[#f59e0b] tracking-[0.06em]" role="alert">
                        {errors[field.id]}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className={[
                'mt-8 w-full py-3.5 px-6 rounded-none border text-xs font-semibold tracking-[0.2em] uppercase transition-all duration-300',
                submitting
                  ? 'opacity-60 cursor-wait border-[#f59e0b]/40 bg-[#121216] text-[#f59e0b]'
                  : isValid
                  ? 'border-[#f59e0b] bg-[#f59e0b] text-[#09090b] hover:bg-[#fbbf24]'
                  : 'border-[#f59e0b]/55 bg-[#f59e0b]/10 text-[#fcd34d] hover:bg-[#f59e0b] hover:text-[#09090b]',
              ].join(' ')}
            >
              {submitting ? 'Transmitting…' : 'Submit application'}
            </button>

            <p className="mt-5 text-[10px] text-[#a1a1aa] tracking-[0.15em] text-center">
              All fields required · Encrypted studio transmission
            </p>
          </form>
        )}
      </div>
    </section>
  );
}

export default COMP165CinematicDarkForm;
