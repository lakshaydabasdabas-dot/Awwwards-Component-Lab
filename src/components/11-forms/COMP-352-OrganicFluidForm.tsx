import * as React from 'react';
import * as THREE from 'three';

/**
 * COMP-352 (COMP-166) — Organic and Fluid Layouts (11-forms · Organic and fluid layouts)
 *
 * Organic fluid inquiry form with WebGL luminous metaball-glow particle shader,
 * pill-shaped soft fields, ink-ripple focus bars, and zero occlusion.
 *
 * Interactive states: idle / loading / empty / error / success
 * Zero-prop standalone mountable.
 */

type FormMode = 'idle' | 'loading' | 'empty' | 'error' | 'success';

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
  { id: 'name', label: 'Your name', type: 'text', placeholder: 'e.g. River', required: true },
  { id: 'email', label: 'Email', type: 'email', placeholder: 'hello@example.com', required: true },
  {
    id: 'interest',
    label: 'I am interested in',
    type: 'select',
    options: ['Collaboration', 'Commission', 'Consultation', 'Saying hello'],
    required: true,
  },
  { id: 'message', label: 'Message', type: 'textarea', placeholder: 'What is on your mind?', required: true },
];

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const FLUID_VERTEX = `
  attribute float aSize;
  varying vec3 vColor;
  void main() {
    vColor = color;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp(aSize * (160.0 / max(1.0, -mvPosition.z)), 4.0, 42.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const FLUID_FRAGMENT = `
  varying vec3 vColor;
  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float glow = 1.0 - smoothstep(0.05, 0.5, d);
    gl_FragColor = vec4(vColor, pow(glow, 1.6) * 0.65);
  }
`;

interface COMP166Props {
  className?: string;
}

// <----INSERT YOUR FORM INPUTS----->
export function COMP166OrganicFluidForm({ className }: COMP166Props) {
  const [mode, setMode] = React.useState<FormMode>('idle');
  const [values, setValues] = React.useState<Record<string, string>>({});
  const [touched, setTouched] = React.useState<Record<string, boolean>>({});
  const [activeField, setActiveField] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [reducedMotion, setReducedMotion] = React.useState(false);

  const sectionRef = React.useRef<HTMLElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const rafRef = React.useRef<number>(0);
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

  // --- WebGL Three.js generative fluid background ---
  React.useEffect(() => {
    if (reducedMotion) return;
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;

    let disposed = false;
    let renderer: THREE.WebGLRenderer | null = null;
    let geometry: THREE.BufferGeometry | null = null;
    let material: THREE.ShaderMaterial | null = null;

    try {
      const width = canvas.clientWidth || 800;
      const height = canvas.clientHeight || 680;

      // <----3D-DESIGN OF YOUR CHOICE----->
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 100);
      camera.position.set(0, 0, 28);

      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
      renderer.setSize(width, height, false);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setClearColor(0x000000, 0);

      const particleCount = 320;
      // <----3D-DESIGN OF YOUR CHOICE----->
      geometry = new THREE.BufferGeometry();
      const positions = new Float32Array(particleCount * 3);
      const velocities = new Float32Array(particleCount * 3);
      const offsets = new Float32Array(particleCount * 3);
      const sizes = new Float32Array(particleCount);
      const colors = new Float32Array(particleCount * 3);

      for (let i = 0; i < particleCount; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 44;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 34;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 14;
        velocities[i * 3] = (Math.random() - 0.5) * 0.025;
        velocities[i * 3 + 1] = (Math.random() - 0.5) * 0.025;
        velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.01;
        offsets[i * 3] = Math.random() * Math.PI * 2;
        offsets[i * 3 + 1] = Math.random() * Math.PI * 2;
        offsets[i * 3 + 2] = Math.random() * Math.PI * 2;
        sizes[i] = 1.6 + Math.random() * 4.2;

        const t = i / particleCount;
        colors[i * 3] = 0.06 + t * 0.18;
        colors[i * 3 + 1] = 0.58 + Math.sin(t * Math.PI) * 0.3;
        colors[i * 3 + 2] = 0.52 + (1 - t) * 0.42;
      }

      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

      // <----3D-DESIGN OF YOUR CHOICE----->
      material = new THREE.ShaderMaterial({
        vertexShader: FLUID_VERTEX,
        fragmentShader: FLUID_FRAGMENT,
        transparent: true,
        vertexColors: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });

      // <----3D-DESIGN OF YOUR CHOICE----->
      const particles = new THREE.Points(geometry, material);
      scene.add(particles);

      let time = 0;
      let mouseX = 0;
      let mouseY = 0;

      const onPointerMove = (e: PointerEvent) => {
        const rect = section.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / (rect.width || 1)) * 2 - 1;
        const ny = -((e.clientY - rect.top) / (rect.height || 1)) * 2 + 1;
        mouseX = nx * 18;
        mouseY = ny * 14;
      };

      const onResize = () => {
        if (!canvas || !renderer || disposed) return;
        const w = canvas.clientWidth || 800;
        const h = canvas.clientHeight || 680;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      };

      section.addEventListener('pointermove', onPointerMove);
      window.addEventListener('resize', onResize);

      const animate = () => {
        if (disposed || !renderer || renderer.getContext().isContextLost() || !geometry) return;
        time += 0.014;

        const pos = geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < particleCount; i++) {
          let px = pos.getX(i) + velocities[i * 3] + Math.sin(time + offsets[i * 3]) * 0.018;
          let py = pos.getY(i) + velocities[i * 3 + 1] + Math.cos(time + offsets[i * 3 + 1]) * 0.018;
          const pz = pos.getZ(i) + Math.sin(time * 0.5 + offsets[i * 3 + 2]) * 0.012;

          const dx = mouseX - px;
          const dy = mouseY - py;
          const dist = Math.hypot(dx, dy);
          if (dist < 14 && dist > 0.1) {
            px += dx * 0.008;
            py += dy * 0.008;
          }

          if (px > 26) px = -26;
          if (px < -26) px = 26;
          if (py > 20) py = -20;
          if (py < -20) py = 20;

          pos.setXYZ(i, px, py, pz);
        }

        pos.needsUpdate = true;
        particles.rotation.z = Math.sin(time * 0.15) * 0.04;
        renderer.render(scene, camera);
        rafRef.current = requestAnimationFrame(animate);
      };

      animate();

      return () => {
        disposed = true;
        cancelAnimationFrame(rafRef.current);
        section.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('resize', onResize);
        geometry?.dispose();
        material?.dispose();
        renderer?.dispose();
      };
    } catch {
      // Graceful static fallback
    }
  }, [reducedMotion]);

  const errors: Record<string, string> = {};
  FIELDS.forEach((f) => {
    if (f.required && !values[f.id]?.trim()) errors[f.id] = `Please share your ${f.label.toLowerCase()}`;
    if (f.id === 'email' && values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
      errors.email = 'That email does not look right';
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
    }, 700);
  };

  const handleChange = (id: string, value: string) => {
    setValues((v) => ({ ...v, [id]: value }));
    setActiveField(id);
  };

  return (
    <section
      ref={sectionRef}
      className={[
        'relative w-full min-h-[700px] bg-gradient-to-b from-[#0b1220] to-[#050a14] text-[#fafafa] overflow-hidden',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      role="region"
      aria-label="Organic fluid contact form"
    >
      {/* WebGL generative fluid canvas at z-0 directly inside section */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 w-full h-full block"
        aria-hidden="true"
      />

      {/* Ambient organic gradient glow for reduced motion / depth */}
      <div
        className="absolute inset-0 z-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 18% 22%, rgba(16,185,129,0.14), transparent 45%), radial-gradient(circle at 82% 76%, rgba(56,189,248,0.12), transparent 45%)',
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 pointer-events-none min-h-[700px] flex items-center justify-center px-6 py-12">
        {/* Loading */}
        {mode === 'loading' && (
          <div className="pointer-events-auto flex flex-col items-center gap-4 text-[#94a3b8]">
            <div className="w-10 h-10 border-2 border-[#10b981]/40 border-t-[#10b981] rounded-full animate-[spin_1s_linear_infinite]" />
            <p className="text-xs tracking-[0.2em] uppercase">Sending your message…</p>
          </div>
        )}

        {/* Empty */}
        {mode === 'empty' && (
          <div className="pointer-events-auto flex flex-col items-center justify-center text-center text-[#94a3b8]">
            <h2 className="text-2xl font-light tracking-widest text-[#fafafa]">No form to display</h2>
            <p className="mt-2 text-sm opacity-80">The inquiry channel is currently closed.</p>
            <button
              type="button"
              onClick={() => setMode('idle')}
              className="mt-8 px-6 py-2.5 rounded-full border border-[#10b981]/50 text-[#10b981] text-xs tracking-widest hover:bg-[#10b981] hover:text-[#0b1220] transition-colors"
            >
              Open form
            </button>
          </div>
        )}

        {/* Error */}
        {mode === 'error' && (
          <div className="pointer-events-auto flex flex-col items-center justify-center text-center text-[#fafafa]">
            <div className="text-5xl font-mono text-[#fb923c]">⚠</div>
            <h2 className="mt-4 text-xl font-medium">Message not sent</h2>
            <p className="mt-2 text-[#94a3b8] text-sm max-w-xs">
              Something drifted off course. Please try again.
            </p>
            <button
              type="button"
              onClick={() => setMode('idle')}
              className="mt-8 px-6 py-2.5 rounded-full border border-[#10b981]/50 text-[#10b981] text-xs tracking-widest hover:bg-[#10b981] hover:text-[#0b1220] transition-colors"
            >
              Try again
            </button>
          </div>
        )}

        {/* Success */}
        {mode === 'success' && (
          <div className="pointer-events-auto flex flex-col items-center justify-center text-center bg-[#0b1220]/85 border border-[#10b981]/30 rounded-3xl px-10 py-12 backdrop-blur-md">
            <div className="w-16 h-16 rounded-full border border-[#10b981]/50 flex items-center justify-center mb-6">
              <span className="text-[#10b981] text-xl">✓</span>
            </div>
            <h2 className="text-3xl font-light tracking-tight mb-4">Message sent</h2>
            <p className="text-[#94a3b8] text-sm max-w-xs mb-8">
              Thank you, {values.name || 'friend'}. Your words have flowed through.
            </p>
            <button
              type="button"
              onClick={() => {
                setMode('idle');
                setValues({});
                setTouched({});
                setActiveField(null);
              }}
              className="px-6 py-2.5 rounded-full border border-[#10b981]/50 text-[#10b981] text-xs tracking-widest hover:bg-[#10b981] hover:text-[#0b1220] transition-colors"
            >
              Send another
            </button>
          </div>
        )}

        {/* Form */}
        {mode === 'idle' && (
          <form
            onSubmit={handleSubmit}
            className="pointer-events-auto mx-auto max-w-[540px] w-full rounded-[2rem] border border-white/10 bg-[#0b1220]/65 backdrop-blur-md px-6 py-8 md:px-10 md:py-10 shadow-[0_24px_80px_rgba(0,0,0,0.45)]"
            noValidate
          >
            <div className="text-center mb-9">
              <span className="block text-[10px] font-medium tracking-[0.35em] uppercase text-[#10b981] mb-2">
                Say hello
              </span>
              <h2 className="text-4xl md:text-5xl font-light italic tracking-tight text-[#fafafa] leading-tight mb-3">
                Reach out
              </h2>
              <p className="text-[#cbd5e1]/75 text-sm max-w-[300px] mx-auto leading-relaxed">
                No rigid fields. Just a conversation.
              </p>
            </div>

            <div className="space-y-5">
              {FIELDS.map((field) => {
                const hasError = touched[field.id] && !!errors[field.id];
                const isActive = activeField === field.id;
                return (
                  <div key={field.id} className="relative group">
                    <label
                      htmlFor={field.id}
                      className={[
                        'block text-[11px] font-medium tracking-[0.18em] mb-2 px-3',
                        'transition-colors duration-300',
                        hasError ? 'text-[#fb923c]' : isActive ? 'text-[#10b981]' : 'text-[#94a3b8]',
                      ].join(' ')}
                    >
                      {field.label} {field.required && <span className="text-[#10b981]/70 ml-1">*</span>}
                    </label>

                    <div className="relative">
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
                              'w-full appearance-none bg-[#0f172a]/70 border rounded-full py-3 pl-5 pr-10 text-sm text-[#fafafa]',
                              'transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-[#10b981]/50',
                              hasError
                                ? 'border-[#fb923c]/70'
                                : isActive
                                ? 'border-[#10b981]/60'
                                : 'border-white/10',
                            ].join(' ')}
                            disabled={submitting}
                          >
                            <option value="" disabled className="bg-[#0f172a] text-[#94a3b8]">
                              Choose…
                            </option>
                            {field.options!.map((o) => (
                              <option key={o} value={o} className="bg-[#0f172a] text-[#fafafa]">
                                {o}
                              </option>
                            ))}
                          </select>
                          <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-[#10b981]/80">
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
                            'w-full bg-[#0f172a]/60 border rounded-3xl py-3 px-5 text-sm text-[#fafafa] placeholder-[#64748b] resize-none',
                            'transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-[#10b981]/50',
                            hasError
                              ? 'border-[#fb923c]/70'
                              : isActive
                              ? 'border-[#10b981]/60'
                              : 'border-white/10',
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
                            'w-full bg-[#0f172a]/60 border rounded-full py-3 px-5 text-sm text-[#fafafa] placeholder-[#64748b]',
                            'transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-[#10b981]/50',
                            hasError
                              ? 'border-[#fb923c]/70'
                              : isActive
                              ? 'border-[#10b981]/60'
                              : 'border-white/10',
                          ].join(' ')}
                          disabled={submitting}
                          required={field.required}
                        />
                      )}
                    </div>

                    {hasError && (
                      <p className="mt-1.5 text-[11px] text-[#fb923c] tracking-[0.06em] px-3" role="alert">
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
                'mt-7 w-full py-3.5 rounded-full border text-sm font-medium tracking-[0.16em] uppercase transition-all duration-300',
                submitting
                  ? 'bg-[#0f172a] border-[#10b981]/40 text-[#10b981] cursor-wait'
                  : isValid
                  ? 'bg-[#10b981] border-[#10b981] text-[#050a14] hover:bg-[#34d399] shadow-[0_0_28px_rgba(16,185,129,0.35)]'
                  : 'bg-[#10b981]/15 border-[#10b981]/45 text-[#6ee7b7] hover:bg-[#10b981] hover:text-[#050a14]',
              ].join(' ')}
            >
              {submitting ? 'Sending…' : 'Send message'}
            </button>

            <p className="mt-5 text-[10px] text-[#94a3b8]/80 tracking-[0.14em] text-center">
              Your message is held softly. No data is stored beyond this conversation.
            </p>
          </form>
        )}
      </div>
    </section>
  );
}

export default COMP166OrganicFluidForm;
