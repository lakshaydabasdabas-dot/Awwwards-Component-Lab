/**
 * COMP-355 (COMP-170) — Spatial & 3D Interface Form
 * Category: 11-forms · Visual style: Spatial and 3D interfaces
 *
 * A Three.js-powered spatial calibration form where orbital wireframe rings
 * and floating telemetry nodes react to pointer parallax and field progress.
 * Bespoke obsidian-indigo & cobalt-amber telemetry palette.
 *
 * States: idle / loading / success / error
 * Zero-prop standalone mountable.
 */

import React, { useState, useCallback, useRef, useEffect } from 'react';
import * as THREE from 'three';

type Mode = 'idle' | 'loading' | 'success' | 'error';

interface SpatialField {
  id: string;
  label: string;
  type: 'text' | 'tel';
  placeholder: string;
  value: string;
  error: string | null;
  required: boolean;
  validate?: (v: string) => string | null;
}

// <----INSERT YOUR FORM INPUTS----->
const SPATIAL_FIELDS: SpatialField[] = [
  {
    id: 'coord-x',
    label: 'X COORDINATE',
    type: 'text',
    placeholder: '+0.00',
    value: '',
    error: null,
    required: true,
    validate: (v) => (!/^[+-]?\d+(\.\d+)?$/.test(v.trim()) ? 'Invalid coordinate' : null),
  },
  {
    id: 'coord-y',
    label: 'Y COORDINATE',
    type: 'text',
    placeholder: '+0.00',
    value: '',
    error: null,
    required: true,
    validate: (v) => (!/^[+-]?\d+(\.\d+)?$/.test(v.trim()) ? 'Invalid coordinate' : null),
  },
  {
    id: 'coord-z',
    label: 'Z COORDINATE',
    type: 'text',
    placeholder: '+0.00',
    value: '',
    error: null,
    required: true,
    validate: (v) => (!/^[+-]?\d+(\.\d+)?$/.test(v.trim()) ? 'Invalid coordinate' : null),
  },
  {
    id: 'anchor',
    label: 'ANCHOR NODE ID',
    type: 'text',
    placeholder: 'NODE-000',
    value: '',
    error: null,
    required: true,
    validate: (v) => (!/^NODE-\d{3}$/.test(v.trim()) ? 'Use format NODE-000' : null),
  },
  {
    id: 'frequency',
    label: 'SYNC FREQUENCY (HZ)',
    type: 'tel',
    placeholder: '440',
    value: '',
    error: null,
    required: true,
    validate: (v) => {
      const n = Number(v);
      if (!n || n < 20 || n > 20000) return 'Out of audible range (20–20000)';
      return null;
    },
  },
];

export default function SpatialForm() {
  const [mode, setMode] = useState<Mode>('idle');
  const [fields, setFields] = useState<SpatialField[]>(() => SPATIAL_FIELDS.map((f) => ({ ...f })));
  const [submitMessage, setSubmitMessage] = useState<string>('');
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);

  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const rafRef = useRef<number>(0);
  const timerRef = useRef<number | null>(null);
  const pointerTargetRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mql.matches);
    const onChange = () => setReducedMotion(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  // ---- Three.js spatial background ----
  useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;

    let disposed = false;
    let renderer: THREE.WebGLRenderer | null = null;
    let nodeGeo: THREE.IcosahedronGeometry | null = null;
    const nodeMaterials: THREE.MeshBasicMaterial[] = [];
    let outerRingGeo: THREE.TorusGeometry | null = null;
    let outerRingMat: THREE.MeshBasicMaterial | null = null;
    let innerRingGeo: THREE.TorusGeometry | null = null;
    let innerRingMat: THREE.MeshBasicMaterial | null = null;
    let ptsGeo: THREE.BufferGeometry | null = null;
    let ptsMat: THREE.PointsMaterial | null = null;

    try {
      const width = canvas.clientWidth || 800;
      const height = canvas.clientHeight || 680;

      // <----3D-DESIGN OF YOUR CHOICE----->
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
      camera.position.set(0, 0, 7.5);

      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
      renderer.setSize(width, height, false);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setClearColor(0x000000, 0);

      // Orbital wireframe gyroscope rings framing the spatial form
      // <----3D-DESIGN OF YOUR CHOICE----->
      outerRingGeo = new THREE.TorusGeometry(3.15, 0.014, 8, 96);
      outerRingMat = new THREE.MeshBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.32 });
      const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
      outerRing.rotation.x = 0.35;
      scene.add(outerRing);

      // <----3D-DESIGN OF YOUR CHOICE----->
      innerRingGeo = new THREE.TorusGeometry(2.55, 0.01, 8, 84);
      innerRingMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.24 });
      const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
      innerRing.rotation.y = 0.5;
      scene.add(innerRing);

      // Floating perimeter nodes
      // <----3D-DESIGN OF YOUR CHOICE----->
      const nodeGroup = new THREE.Group();
      const nodes: THREE.Mesh[] = [];
      nodeGeo = new THREE.IcosahedronGeometry(0.11, 1);

      const positions: [number, number, number][] = [
        [-3.4, 1.9, -1.2],
        [3.4, 1.8, -1.2],
        [-3.6, -1.7, -1.1],
        [3.5, -1.8, -1.1],
        [-4.2, 0.1, -1.6],
        [4.2, -0.1, -1.6],
      ];
      positions.forEach((p, idx) => {
        // <----INSERT YOUR CARD DESIGN----->
        const mat = new THREE.MeshBasicMaterial({
          color: idx % 2 === 0 ? 0x60a5fa : 0xf59e0b,
          wireframe: idx % 2 === 1,
          transparent: true,
          opacity: 0.72,
        });
        nodeMaterials.push(mat);
        // <----3D-DESIGN OF YOUR CHOICE----->
        const mesh = new THREE.Mesh(nodeGeo!, mat);
        mesh.position.set(...p);
        mesh.userData = { base: p, offset: idx * 1.1 };
        nodeGroup.add(mesh);
        nodes.push(mesh);
      });
      scene.add(nodeGroup);

      // Ambient star dust
      // <----3D-DESIGN OF YOUR CHOICE----->
      ptsGeo = new THREE.BufferGeometry();
      const ptsCount = 120;
      const ptsPos = new Float32Array(ptsCount * 3);
      for (let i = 0; i < ptsCount * 3; i += 3) {
        ptsPos[i] = (Math.random() - 0.5) * 14;
        ptsPos[i + 1] = (Math.random() - 0.5) * 10;
        ptsPos[i + 2] = (Math.random() - 0.5) * 6 - 2;
      }
      ptsGeo.setAttribute('position', new THREE.BufferAttribute(ptsPos, 3));
      // <----3D-DESIGN OF YOUR CHOICE----->
      ptsMat = new THREE.PointsMaterial({ color: 0x93c5fd, size: 0.035, transparent: true, opacity: 0.45 });
      const points = new THREE.Points(ptsGeo, ptsMat);
      scene.add(points);

      const onPointerMove = (e: PointerEvent) => {
        const rect = section.getBoundingClientRect();
        pointerTargetRef.current = {
          x: (((e.clientX - rect.left) / (rect.width || 1)) * 2 - 1) * 0.45,
          y: (-((e.clientY - rect.top) / (rect.height || 1)) * 2 + 1) * 0.3,
        };
      };

      const handleResize = () => {
        if (!canvas || !renderer || disposed) return;
        const w = canvas.clientWidth || 800;
        const h = canvas.clientHeight || 680;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      };

      section.addEventListener('pointermove', onPointerMove);
      window.addEventListener('resize', handleResize);

      let time = 0;
      const animate = () => {
        if (disposed || !renderer || renderer.getContext().isContextLost()) return;
        time += 0.012;

        const motion = reducedMotion ? 0 : 1;
        nodes.forEach((m) => {
          const base = m.userData.base as [number, number, number];
          const off = m.userData.offset as number;
          m.position.set(
            base[0] + Math.sin(time * 0.6 + off) * 0.14 * motion,
            base[1] + Math.cos(time * 0.5 + off) * 0.14 * motion,
            base[2] + Math.sin(time * 0.4 + off) * 0.1 * motion
          );
          m.rotation.x += 0.014 * motion;
          m.rotation.y += 0.016 * motion;
        });

        outerRing.rotation.z += 0.0025 * motion;
        outerRing.rotation.y += 0.0018 * motion;
        innerRing.rotation.z -= 0.003 * motion;
        innerRing.rotation.x += 0.002 * motion;
        points.rotation.y += 0.0015 * motion;

        camera.position.x += (pointerTargetRef.current.x + Math.sin(time * 0.2) * 0.25 * motion - camera.position.x) * 0.33;
        camera.position.y += (pointerTargetRef.current.y + Math.cos(time * 0.18) * 0.18 * motion - camera.position.y) * 0.33;
        camera.lookAt(0, 0, 0);

        renderer.render(scene, camera);
        if (!reducedMotion) {
          rafRef.current = requestAnimationFrame(animate);
        }
      };

      animate();

      return () => {
        disposed = true;
        cancelAnimationFrame(rafRef.current);
        section.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('resize', handleResize);
        nodeGeo?.dispose();
        nodeMaterials.forEach((m) => m.dispose());
        outerRingGeo?.dispose();
        outerRingMat?.dispose();
        innerRingGeo?.dispose();
        innerRingMat?.dispose();
        ptsGeo?.dispose();
        ptsMat?.dispose();
        renderer?.dispose();
      };
    } catch {
      // Static gradient remains active
    }
  }, [reducedMotion]);

  const setFieldError = useCallback((id: string, value: string) => {
    setFields((prev) =>
      prev.map((f) => (f.id === id ? { ...f, value, error: f.validate ? f.validate(value) : null } : f))
    );
  }, []);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const { id, value } = e.target;
      setFieldError(id, value);
      if (mode === 'error') setMode('idle');
    },
    [setFieldError, mode]
  );

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const validated = fields.map((f) => ({
        ...f,
        error: f.validate ? f.validate(f.value) : !f.value.trim() ? 'Required field' : null,
      }));
      setFields(validated);
      const firstInvalid = validated.find((f) => f.error || (f.required && !f.value.trim()));
      if (firstInvalid) {
        setMode('error');
        setSubmitMessage('COORDINATE MISMATCH — CHECK HIGHLIGHTED FIELDS');
        const el = formRef.current?.querySelector(`#${firstInvalid.id}`) as HTMLElement | null;
        el?.focus();
        return;
      }

      setMode('loading');
      setSubmitMessage('CALIBRATING SPATIAL ANCHOR…');
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        setMode('success');
        setSubmitMessage('ANCHOR LOCKED — SPATIAL LINK ESTABLISHED');
      }, 900);
    },
    [fields]
  );

  const activeCount = fields.filter((f) => f.value.trim().length > 0 && !f.error).length;

  return (
    <section
      ref={sectionRef}
      className="relative w-full min-h-[700px] bg-[#080b12] text-[#f1f5f9] overflow-hidden"
      role="region"
      aria-label="Spatial 3D interface form"
    >
      {/* Canvas layer directly in section at z-0 */}
      <canvas ref={canvasRef} className="absolute inset-0 z-0 w-full h-full block" aria-hidden="true" />

      <div className="relative z-10 pointer-events-none max-w-4xl mx-auto px-6 py-10 md:py-12 min-h-[700px] flex flex-col justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Header column with translucent readability backing */}
          <div className="lg:col-span-5 pointer-events-auto bg-[#080b12]/72 border border-[#1e293b] p-6 backdrop-blur-sm">
            <div className="inline-flex items-center gap-2 text-[#60a5fa] text-[10px] font-mono uppercase tracking-[0.28em] mb-3">
              <span aria-hidden="true">◆</span>
              <span>SPATIAL / NODE_GRID</span>
            </div>
            <h2 className="text-4xl md:text-5xl font-semibold tracking-tight text-[#f1f5f9] leading-tight mb-4">
              Spatial Calibration
            </h2>
            <p className="text-[#94a3b8] text-sm leading-relaxed mb-6">
              Define the anchor node in 3D space. Inputs project onto floating orbital telemetry; depth encodes field priority.
            </p>
            <div className="flex items-center justify-between pt-4 border-t border-[#1e293b] text-[11px] font-mono">
              <span className="text-[#94a3b8]">LINK TELEMETRY</span>
              <span className="text-[#f59e0b] font-semibold">
                {activeCount}/{fields.length} NODES ACTIVE
              </span>
            </div>
          </div>

          {/* Form glass panel */}
          <div className="lg:col-span-7 pointer-events-auto">
            <div className="border border-[#26334d] bg-[#0e1422]/88 p-6 md:p-8 backdrop-blur-md shadow-[0_24px_80px_rgba(0,0,0,0.6)]">
              <form ref={formRef} onSubmit={handleSubmit} className="space-y-4" noValidate>
                {fields.map((field) => (
                  <div key={field.id} className="relative group" aria-invalid={field.error ? 'true' : 'false'}>
                    <div className="flex justify-between items-baseline mb-1.5">
                      <label
                        htmlFor={field.id}
                        className="text-[11px] font-mono uppercase tracking-widest text-[#94a3b8] group-focus-within:text-[#60a5fa] transition-colors"
                      >
                        {field.label}
                      </label>
                      {field.error ? (
                        <span className="text-[10px] font-mono text-[#fb7185]">⚠</span>
                      ) : field.value.trim().length > 0 ? (
                        <span className="text-[10px] font-mono text-[#60a5fa]">LOCKED</span>
                      ) : null}
                    </div>
                    <input
                      id={field.id}
                      type={field.type}
                      value={field.value}
                      onChange={handleChange}
                      disabled={mode === 'loading'}
                      required={field.required}
                      autoComplete="off"
                      spellCheck={false}
                      className={`w-full bg-[#080b12]/65 border-b px-3 py-2.5 text-sm font-mono text-[#f1f5f9] placeholder-[#64748b] focus:outline-none transition-colors ${
                        field.error
                          ? 'border-[#fb7185] text-[#fecdd3]'
                          : 'border-[#26334d] focus:border-[#60a5fa]'
                      }`}
                      aria-invalid={field.error ? 'true' : 'false'}
                      aria-describedby={field.error ? `${field.id}-err` : undefined}
                      placeholder={field.placeholder}
                    />
                    {field.error && (
                      <p id={`${field.id}-err`} className="mt-1 text-[10px] font-mono text-[#fb7185]" role="alert">
                        {field.error}
                      </p>
                    )}
                  </div>
                ))}

                <div className="pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <button
                    type="submit"
                    disabled={mode === 'loading'}
                    className={`inline-flex items-center justify-center gap-2 px-7 py-3.5 text-xs font-mono font-bold uppercase tracking-widest border transition-all ${
                      mode === 'success'
                        ? 'bg-[#60a5fa] text-[#080b12] border-[#60a5fa]'
                        : mode === 'loading'
                        ? 'bg-[#0e1422] text-[#94a3b8] border-[#26334d] cursor-wait'
                        : 'bg-[#60a5fa]/15 text-[#93c5fd] border-[#60a5fa] hover:bg-[#60a5fa] hover:text-[#080b12]'
                    }`}
                  >
                    <span>{mode === 'loading' ? 'LINKING…' : mode === 'success' ? 'RE-CALIBRATE' : 'LOCK ANCHOR'}</span>
                  </button>
                  <span className="text-[10px] font-mono text-[#94a3b8]">
                    {activeCount}/{fields.length} nodes linked
                  </span>
                </div>
              </form>

              {mode !== 'idle' && (
                <div
                  className={`mt-5 border-l-2 px-4 py-3 text-xs font-mono ${
                    mode === 'success'
                      ? 'border-[#60a5fa] bg-[#60a5fa]/12 text-[#93c5fd]'
                      : mode === 'loading'
                      ? 'border-[#f59e0b] bg-[#f59e0b]/12 text-[#fcd34d]'
                      : 'border-[#fb7185] bg-[#fb7185]/12 text-[#fda4af]'
                  }`}
                  role="status"
                  aria-live="polite"
                >
                  <span className="font-bold uppercase tracking-wider">
                    {mode === 'success' ? 'ANCHOR LOCKED' : mode === 'loading' ? 'CALIBRATING' : 'LOCK FAULT'}
                  </span>
                  <span className="ml-2">{submitMessage}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
