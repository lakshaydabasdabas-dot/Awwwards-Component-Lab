import * as React from 'react';
import * as THREE from 'three';

/**
 * COMP-354 (COMP-168) — Retro-Futurism (11-forms · Retro-futurism)
 *
 * Synthwave CRT terminal application form with WebGL wireframe terrain grid,
 * phosphor cyan/magenta particles, scanline overlays, and clean zero-occlusion canvas.
 *
 * Interactive states: idle / loading / empty / error / success
 * Zero-prop standalone mountable.
 */

type FormMode = 'idle' | 'loading' | 'empty' | 'error' | 'success';

interface Field {
  id: string;
  label: string;
  type: 'text' | 'email' | 'select' | 'textarea';
  placeholder?: string;
  options?: string[];
  required: boolean;
}

// <----INSERT YOUR FORM INPUTS----->
const FIELDS: Field[] = [
  { id: 'callsign', label: 'CALLSIGN', type: 'text', placeholder: 'NEON_RUNNER', required: true },
  { id: 'frequency', label: 'FREQUENCY (EMAIL)', type: 'email', placeholder: 'signal@grid.example', required: true },
  {
    id: 'sector',
    label: 'SECTOR',
    type: 'select',
    options: ['SECTOR 7G', 'NEON ZONE', 'CYBER SPINE', 'VOID LAYER'],
    required: true,
  },
  { id: 'transmission', label: 'TRANSMISSION', type: 'textarea', placeholder: 'ENTER MESSAGE…', required: true },
];

interface COMP168Props {
  className?: string;
}

// <----INSERT YOUR FORM INPUTS----->
export function COMP168RetroFuturismForm({ className }: COMP168Props) {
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

  // --- WebGL Three.js generative retro terminal background ---
  React.useEffect(() => {
    if (reducedMotion) return;
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;

    let disposed = false;
    let renderer: THREE.WebGLRenderer | null = null;
    let geometry: THREE.PlaneGeometry | null = null;
    let material: THREE.MeshBasicMaterial | null = null;
    let pGeometry: THREE.BufferGeometry | null = null;
    let pMaterial: THREE.PointsMaterial | null = null;

    try {
      const width = canvas.clientWidth || 800;
      const height = canvas.clientHeight || 680;

      // <----3D-DESIGN OF YOUR CHOICE----->
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 120);
      camera.position.set(0, 4, 34);
      camera.lookAt(0, 0, 0);

      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
      renderer.setSize(width, height, false);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setClearColor(0x000000, 0);

      // <----3D-DESIGN OF YOUR CHOICE----->
      geometry = new THREE.PlaneGeometry(54, 40, 24, 18);
      const positions = geometry.attributes.position as THREE.BufferAttribute;
      const wavePhase = new Float32Array(positions.count);
      for (let i = 0; i < positions.count; i++) {
        wavePhase[i] = Math.random() * Math.PI * 2;
      }

      // <----3D-DESIGN OF YOUR CHOICE----->
      material = new THREE.MeshBasicMaterial({
        color: 0x00ffff,
        wireframe: true,
        transparent: true,
        opacity: 0.22,
      });

      // <----3D-DESIGN OF YOUR CHOICE----->
      const grid = new THREE.Mesh(geometry, material);
      grid.position.y = -4;
      grid.rotation.x = -Math.PI / 3;
      scene.add(grid);

      const particleCount = 480;
      // <----3D-DESIGN OF YOUR CHOICE----->
      pGeometry = new THREE.BufferGeometry();
      const pPositions = new Float32Array(particleCount * 3);
      const pOffsets = new Float32Array(particleCount * 3);
      const pColors = new Float32Array(particleCount * 3);

      for (let i = 0; i < particleCount; i++) {
        pPositions[i * 3] = (Math.random() - 0.5) * 48;
        pPositions[i * 3 + 1] = (Math.random() - 0.5) * 32;
        pPositions[i * 3 + 2] = (Math.random() - 0.5) * 20;
        pOffsets[i * 3] = Math.random() * Math.PI * 2;
        pOffsets[i * 3 + 1] = Math.random() * Math.PI * 2;
        pOffsets[i * 3 + 2] = Math.random() * Math.PI * 2;

        const isCyan = i % 2 === 0;
        pColors[i * 3] = isCyan ? 0 : 1;
        pColors[i * 3 + 1] = isCyan ? 1 : 0.15;
        pColors[i * 3 + 2] = 1;
      }

      pGeometry.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
      pGeometry.setAttribute('color', new THREE.BufferAttribute(pColors, 3));

      // <----3D-DESIGN OF YOUR CHOICE----->
      pMaterial = new THREE.PointsMaterial({
        size: 0.45,
        vertexColors: true,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      // <----3D-DESIGN OF YOUR CHOICE----->
      const particles = new THREE.Points(pGeometry, pMaterial);
      scene.add(particles);

      let time = 0;
      let mouseX = 0;
      let mouseY = 0;

      const onPointerMove = (e: PointerEvent) => {
        const rect = section.getBoundingClientRect();
        mouseX = (((e.clientX - rect.left) / (rect.width || 1)) * 2 - 1) * 22;
        mouseY = (-((e.clientY - rect.top) / (rect.height || 1)) * 2 + 1) * 16;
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
        if (disposed || !renderer || renderer.getContext().isContextLost() || !geometry || !pGeometry) return;
        time += 0.016;

        for (let i = 0; i < positions.count; i++) {
          const x = positions.getX(i);
          const y = positions.getY(i);
          const wave =
            Math.sin(time * 1.1 + wavePhase[i] + x * 0.2) * 1.1 +
            Math.cos(time * 0.9 + y * 0.2) * 1.1;
          const dist = Math.hypot(x - mouseX, y - mouseY);
          const ripple = Math.max(0, 10 - dist) * 0.16;
          positions.setZ(i, wave + ripple);
        }
        positions.needsUpdate = true;

        const pp = pGeometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < particleCount; i++) {
          let px = pp.getX(i) + Math.sin(time * 0.5 + pOffsets[i * 3]) * 0.02;
          let py = pp.getY(i) + Math.cos(time * 0.5 + pOffsets[i * 3 + 1]) * 0.02;
          const pz = pp.getZ(i) + Math.sin(time * 0.4 + pOffsets[i * 3 + 2]) * 0.015;
          px += (mouseX - px) * 0.002;
          py += (mouseY - py) * 0.002;
          if (px > 26) px = -26;
          if (px < -26) px = 26;
          if (py > 18) py = -18;
          if (py < -18) py = 18;
          pp.setXYZ(i, px, py, pz);
        }
        pp.needsUpdate = true;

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
        pGeometry?.dispose();
        pMaterial?.dispose();
        renderer?.dispose();
      };
    } catch {
      // Static scanline backdrop remains visible
    }
  }, [reducedMotion]);

  const errors: Record<string, string> = {};
  FIELDS.forEach((f) => {
    if (f.required && !values[f.id]?.trim()) errors[f.id] = `FIELD ${f.id.toUpperCase()} EMPTY`;
    if (f.id === 'frequency' && values.frequency && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.frequency.trim())) {
      errors.frequency = 'INVALID FREQUENCY';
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
    }, 650);
  };

  const handleChange = (id: string, value: string) => {
    setValues((v) => ({ ...v, [id]: value }));
    setActiveField(id);
  };

  return (
    <section
      ref={sectionRef}
      className={[
        'relative w-full min-h-[700px] bg-[#050508] text-[#00ffff] overflow-hidden font-mono',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      role="region"
      aria-label="Retro-futurist terminal form"
    >
      {/* WebGL generative CRT grid + phosphor particles directly inside section at z-0 */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 w-full h-full block"
        aria-hidden="true"
      />

      {/* CRT scanlines */}
      <div
        className="relative z-10 pointer-events-none min-h-[700px] flex items-center justify-center px-6 py-10"
        style={{
          backgroundImage: reducedMotion
            ? 'none'
            : 'linear-gradient(rgba(0, 255, 255, 0.03) 50%, transparent 50%), linear-gradient(90deg, rgba(255, 0, 255, 0.015) 50%, transparent 50%)',
          backgroundSize: '100% 4px, 6px 100%',
        }}
      >
        {/* Loading */}
        {mode === 'loading' && (
          <div className="pointer-events-auto text-center">
            <div className="inline-block w-10 h-10 border-2 border-[#ff00ff]/40 border-t-[#ff00ff] rounded-full animate-[spin_1s_linear_infinite] mb-3" />
            <p className="text-[#ff00ff] text-xs tracking-[0.3em] uppercase">TRANSMITTING…</p>
          </div>
        )}

        {/* Empty */}
        {mode === 'empty' && (
          <div className="pointer-events-auto flex flex-col items-center justify-center text-center text-[#ff00ff]">
            <h2 className="text-2xl font-bold tracking-[0.3em] uppercase">NO TERMINAL</h2>
            <p className="mt-2 text-sm opacity-80">Grid access denied.</p>
            <button
              type="button"
              onClick={() => setMode('idle')}
              className="mt-8 px-6 py-2.5 border border-[#ff00ff]/60 text-[#ff00ff] text-[11px] tracking-[0.2em] uppercase hover:bg-[#ff00ff] hover:text-[#050508] transition-colors"
            >
              RETURN TO GRID
            </button>
          </div>
        )}

        {/* Error */}
        {mode === 'error' && (
          <div className="pointer-events-auto flex flex-col items-center justify-center text-center text-[#00ffff]">
            <div className="text-5xl font-bold text-[#ff00ff]">⚠</div>
            <h2 className="mt-4 text-xl font-bold tracking-tighter uppercase">SIGNAL LOST</h2>
            <p className="mt-2 text-[#ff77ff] text-sm max-w-xs">
              Transmission interrupted. Re-establishing link…
            </p>
            <button
              type="button"
              onClick={() => setMode('idle')}
              className="mt-8 px-6 py-2.5 border border-[#ff00ff]/60 text-[#ff00ff] text-[11px] tracking-[0.2em] uppercase hover:bg-[#ff00ff] hover:text-[#050508] transition-colors"
            >
              RETRY TRANSMISSION
            </button>
          </div>
        )}

        {/* Success */}
        {mode === 'success' && (
          <div className="pointer-events-auto flex flex-col items-center justify-center text-center bg-[#050508]/90 border-2 border-[#00ffff] p-10 backdrop-blur-md">
            <div className="w-16 h-16 rounded-full border-2 border-[#00ffff]/60 flex items-center justify-center mb-6">
              <span className="text-[#00ffff] text-xl font-bold">▸</span>
            </div>
            <h2 className="text-3xl font-bold tracking-[0.2em] uppercase mb-3">LINK ESTABLISHED</h2>
            <p className="text-[#ff66ff] text-sm max-w-xs mb-8">
              Transmission received from {values.callsign || 'RUNNER'}.
            </p>
            <button
              type="button"
              onClick={() => {
                setMode('idle');
                setValues({});
                setTouched({});
                setActiveField(null);
              }}
              className="px-6 py-2.5 border border-[#ff00ff]/60 text-[#ff66ff] text-[11px] tracking-[0.2em] uppercase hover:bg-[#ff00ff] hover:text-[#050508] transition-colors"
            >
              NEW TRANSMISSION
            </button>
          </div>
        )}

        {/* Form */}
        {mode === 'idle' && (
          <form
            onSubmit={handleSubmit}
            className="pointer-events-auto mx-auto max-w-[520px] w-full bg-[#06080d]/82 border border-[#00ffff]/25 p-6 md:p-8 backdrop-blur-sm shadow-[0_0_50px_rgba(0,255,255,0.12)]"
            noValidate
          >
            <div className="relative p-6 border-2 border-[#00ffff]/50 rounded-[2px] shadow-[0_0_30px_rgba(0,255,255,0.14)] mb-7">
              <div className="absolute top-0 left-0 w-3.5 h-3.5 border-t-2 border-l-2 border-[#00ffff]" />
              <div className="absolute top-0 right-0 w-3.5 h-3.5 border-t-2 border-r-2 border-[#00ffff]" />
              <div className="absolute bottom-0 left-0 w-3.5 h-3.5 border-b-2 border-l-2 border-[#00ffff]" />
              <div className="absolute bottom-0 right-0 w-3.5 h-3.5 border-b-2 border-r-2 border-[#00ffff]" />

              <div className="flex justify-between items-center mb-4">
                <span className="text-[#ff4dff] text-[10px] font-bold tracking-[0.35em] uppercase">
                  GRID TERMINAL v1.04
                </span>
                <span className="text-[#00ffff] text-[10px] font-bold tracking-widest animate-pulse">▋</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-[0.08em] text-[#00ffff] mb-1.5">
                USER REGISTRATION
              </h2>
              <p className="text-[#ff66ff]/85 text-xs tracking-[0.18em] uppercase">
                All fields required for grid access
              </p>
            </div>

            <div className="space-y-4">
              {FIELDS.map((field) => {
                const hasError = touched[field.id] && !!errors[field.id];
                const isActive = activeField === field.id;
                return (
                  <div key={field.id} className="relative">
                    <div className="flex justify-between mb-1.5">
                      <label
                        htmlFor={field.id}
                        className={[
                          'text-[11px] font-bold tracking-[0.18em] uppercase transition-colors',
                          hasError ? 'text-[#ff4dff]' : isActive ? 'text-[#00ffff]' : 'text-[#67e8f9]/85',
                        ].join(' ')}
                      >
                        {field.label} {field.required && <span className="text-[#ff4dff] ml-1">!</span>}
                      </label>
                      {hasError && <span className="text-[10px] text-[#ff4dff]">ERROR</span>}
                    </div>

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
                            'w-full appearance-none bg-[#050508]/90 border py-2.5 pl-3 pr-9 text-sm font-mono text-[#00ffff] focus:outline-none',
                            hasError
                              ? 'border-[#ff00ff]'
                              : isActive
                              ? 'border-[#00ffff]'
                              : 'border-[#00ffff]/40',
                          ].join(' ')}
                          disabled={submitting}
                        >
                          <option value="" disabled className="bg-[#050508] text-[#67e8f9]">
                            SELECT SECTOR…
                          </option>
                          {field.options!.map((o) => (
                            <option key={o} value={o} className="bg-[#050508] text-[#00ffff]">
                              {o}
                            </option>
                          ))}
                        </select>
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#00ffff]/80">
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
                        rows={2}
                        className={[
                          'w-full bg-[#050508]/75 border py-2.5 px-3 text-sm font-mono text-[#00ffff] placeholder-[#00ffff]/45 resize-none focus:outline-none',
                          hasError
                            ? 'border-[#ff00ff]'
                            : isActive
                            ? 'border-[#00ffff]'
                            : 'border-[#00ffff]/40',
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
                          'w-full bg-[#050508]/75 border py-2.5 px-3 text-sm font-mono text-[#00ffff] placeholder-[#00ffff]/45 focus:outline-none',
                          hasError
                            ? 'border-[#ff00ff]'
                            : isActive
                            ? 'border-[#00ffff]'
                            : 'border-[#00ffff]/40',
                        ].join(' ')}
                        disabled={submitting}
                        required={field.required}
                      />
                    )}

                    {hasError && (
                      <p className="mt-1 text-[10px] text-[#ff4dff] tracking-[0.1em] uppercase" role="alert">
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
                'mt-7 w-full py-3.5 border-2 text-xs font-bold tracking-[0.28em] uppercase transition-all duration-300',
                submitting
                  ? 'opacity-60 cursor-wait border-[#00ffff]/40 text-[#00ffff]'
                  : isValid
                  ? 'border-[#00ffff] bg-[#00ffff] text-[#050508] hover:bg-[#67ffff] shadow-[0_0_28px_rgba(0,255,255,0.4)]'
                  : 'border-[#00ffff]/70 bg-[#00ffff]/10 text-[#00ffff] hover:bg-[#00ffff] hover:text-[#050508]',
              ].join(' ')}
            >
              {submitting ? 'TRANSMITTING…' : 'ESTABLISH LINK'}
            </button>

            <p className="mt-5 text-[10px] text-[#67e8f9]/65 tracking-[0.24em] uppercase text-center">
              Grid protocol secure · Signal encrypted
            </p>
          </form>
        )}
      </div>
    </section>
  );
}

export default COMP168RetroFuturismForm;
