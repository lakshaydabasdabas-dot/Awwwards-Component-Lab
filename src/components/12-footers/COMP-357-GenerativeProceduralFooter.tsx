import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';

/**
 * COMP-357 (COMP-175) — Generative and procedural visuals (12-footers)
 *
 * A closing experience driven by a live WebGL generative aurora point cloud.
 * Bespoke deep indigo-void surface with ice-mint (#5eead4) & periwinkle (#818cf8)
 * particle field reacting to pointer motion, with zero-overflow 12-col grid.
 */

export interface GenerativeProceduralFooterProps {
  brand?: { name: string; url?: string };
  links?: Array<{ group: string; items: Array<{ label: string; href: string }> }>;
  newsletter?: { label: string; placeholder: string; action?: string };
  socials?: Array<{ label: string; url: string }>;
  copyright?: string;
  status?: 'idle' | 'loading' | 'empty' | 'error';
  className?: string;
}

// <----INSERT YOUR NAV LINKS----->
const DEFAULT_LINKS = [
  {
    group: 'Studio',
    items: [
      { label: 'About', href: '#about' },
      { label: 'Practice', href: '#practice' },
      { label: 'Contact', href: '#contact' },
    ],
  },
  {
    group: 'Platform',
    items: [
      { label: 'Work', href: '#work' },
      { label: 'Journal', href: '#journal' },
      { label: 'Archive', href: '#archive' },
    ],
  },
  {
    group: 'Legal',
    items: [
      { label: 'Privacy', href: '#privacy' },
      { label: 'Terms', href: '#terms' },
      { label: 'Accessibility', href: '#a11y' },
    ],
  },
];

function useReducedMotion(): boolean {
  const [rm, set] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const h = () => set(mq.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);
  return rm;
}

export default function GenerativeProceduralFooter(props: GenerativeProceduralFooterProps) {
  const {
    brand = { name: 'STUDIO NULL' },
    links = DEFAULT_LINKS,
    newsletter = { label: 'Dispatch', placeholder: 'your@email.com', action: '#subscribe' },
    socials = [
      { label: 'X', url: '#x' },
      { label: 'Instagram', url: '#ig' },
      { label: 'GitHub', url: '#gh' },
    ],
    copyright = '© 2025 Studio Null. Generative field rendered live.',
    status = 'idle',
    className,
  } = props;

  const reduced = useReducedMotion();
  const footerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const footer = footerRef.current;
    if (!canvas || !footer || reduced) return;

    let disposed = false;
    let raf = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    let geometry: THREE.BufferGeometry | null = null;
    let material: THREE.PointsMaterial | null = null;

    try {
      const width = canvas.clientWidth || 800;
      const height = canvas.clientHeight || 460;

      // <----3D-DESIGN OF YOUR CHOICE----->
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 100);
      camera.position.z = 4.2;

      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
      renderer.setSize(width, height, false);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setClearColor(0x000000, 0);

      const count = 2000;
      const positions = new Float32Array(count * 3);
      const base = new Float32Array(count * 3);
      const offsets = new Float32Array(count);
      const colors = new Float32Array(count * 3);

      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        base[i3] = (Math.random() - 0.5) * 11;
        base[i3 + 1] = (Math.random() - 0.5) * 5.2;
        base[i3 + 2] = (Math.random() - 0.5) * 2.2;
        positions[i3] = base[i3];
        positions[i3 + 1] = base[i3 + 1];
        positions[i3 + 2] = base[i3 + 2];
        offsets[i] = Math.random() * Math.PI * 2;

        const t = i / count;
        const c = new THREE.Color().setHSL(0.47 + Math.sin(t * 5) * 0.14, 0.82, 0.62);
        colors[i3] = c.r;
        colors[i3 + 1] = c.g;
        colors[i3 + 2] = c.b;
      }

      // <----3D-DESIGN OF YOUR CHOICE----->
      geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      // <----3D-DESIGN OF YOUR CHOICE----->
      material = new THREE.PointsMaterial({
        size: 0.045,
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      // <----3D-DESIGN OF YOUR CHOICE----->
      const points = new THREE.Points(geometry, material);
      scene.add(points);

      let frame = 0;
      const mouse = new THREE.Vector2(0, 0);
      const targetMouse = new THREE.Vector2(0, 0);

      const onMove = (e: PointerEvent) => {
        const rect = footer.getBoundingClientRect();
        targetMouse.x = ((e.clientX - rect.left) / (rect.width || 1)) * 2 - 1;
        targetMouse.y = -((e.clientY - rect.top) / (rect.height || 1)) * 2 + 1;
      };

      const onResize = () => {
        if (!canvas || !renderer || disposed) return;
        const w = canvas.clientWidth || 800;
        const h = canvas.clientHeight || 460;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      };

      footer.addEventListener('pointermove', onMove);
      window.addEventListener('resize', onResize);

      const tick = () => {
        if (disposed || !renderer || renderer.getContext().isContextLost() || !geometry) return;
        frame += 0.012;
        mouse.lerp(targetMouse, 0.08);
        const pos = geometry.attributes.position as THREE.BufferAttribute;
        const arr = pos.array as Float32Array;
        for (let i = 0; i < count; i++) {
          const i3 = i * 3;
          const nx = Math.sin(frame * 0.9 + offsets[i] + base[i3 + 1] * 0.55) * 0.48 + mouse.x * 0.85;
          const ny = Math.cos(frame * 0.75 + offsets[i] * 1.2 + base[i3] * 0.4) * 0.4 + mouse.y * 0.75;
          arr[i3] = base[i3] + nx;
          arr[i3 + 1] = base[i3 + 1] + ny;
        }
        pos.needsUpdate = true;
        points.rotation.z += 0.0006;
        renderer.render(scene, camera);
        raf = requestAnimationFrame(tick);
      };
      tick();

      return () => {
        disposed = true;
        cancelAnimationFrame(raf);
        footer.removeEventListener('pointermove', onMove);
        window.removeEventListener('resize', onResize);
        geometry?.dispose();
        material?.dispose();
        renderer?.dispose();
      };
    } catch {
      // Static gradient fallback active
    }
  }, [reduced]);

  const handleSubscribe = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!email.trim()) return;
      setSubscribed(true);
    },
    [email]
  );

  const loading = status === 'loading';
  const empty = status === 'empty';
  const error = status === 'error';

  return (
    <footer
      ref={footerRef}
      className={`relative min-h-[460px] overflow-hidden bg-[#06070d] text-[#e8ecf4] flex items-center ${className ?? ''}`}
      aria-label="Site footer"
    >
      {/* Generative WebGL canvas directly inside footer at z-0 */}
      <canvas ref={canvasRef} className="absolute inset-0 z-0 w-full h-full block" aria-hidden="true" />

      {/* Subtle aurora gradient for depth & reduced-motion fallback */}
      <div
        className="absolute inset-0 z-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 65% 55% at 25% 30%, rgba(94,234,212,0.12), transparent 65%), radial-gradient(ellipse 60% 50% at 80% 70%, rgba(129,140,248,0.12), transparent 65%)',
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 pointer-events-none mx-auto max-w-6xl w-full px-6 py-12 md:px-10">
        {error ? (
          <div className="pointer-events-auto max-w-md rounded-lg p-5 border border-[#fb7185]/40 bg-[#1a0b12]/90 text-[#fecdd3]">
            <p className="text-sm font-mono">Generative field unavailable</p>
            <p className="text-xs text-[#fda4af] mt-1">WebGL context could not be initialized.</p>
          </div>
        ) : empty ? (
          <div className="pointer-events-auto text-center py-8 text-[#94a3b8] text-sm font-mono">
            No footer routes configured.
          </div>
        ) : (
          <div className="pointer-events-auto bg-[#090b14]/65 border border-white/10 rounded-2xl p-6 md:p-10 backdrop-blur-md">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
              {/* Brand + socials (3 cols) */}
              <div className="md:col-span-12 lg:col-span-3 space-y-4">
                <a
                  href={brand.url ?? '#'}
                  className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#5eead4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5eead4] rounded"
                  aria-label={brand.name}
                >
                  <span>{brand.name}</span>
                  <span className="w-2 h-2 rounded-full bg-[#5eead4] animate-pulse" aria-hidden="true" />
                </a>
                <p className="text-xs text-[#94a3b8] leading-relaxed">
                  Procedural visuals rendered live in the browser. Zero pre-baked frames.
                </p>
                <div className="flex items-center gap-2.5 pt-1">
                  {socials.map((s, i) => (
                    <a
                      key={i}
                      href={s.url}
                      className="w-8 h-8 rounded-lg bg-[#0f1322] border border-white/15 flex items-center justify-center text-[#cbd5e1] text-[10px] font-mono transition-colors hover:border-[#5eead4] hover:text-[#5eead4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5eead4]"
                      aria-label={s.label}
                    >
                      {s.label.slice(0, 2).toUpperCase()}
                    </a>
                  ))}
                </div>
              </div>

              {/* 3 Link groups (6 cols total: 2 each on lg, 4 each on md) */}
              {links.slice(0, 3).map((group, gi) => (
                <div key={gi} className="md:col-span-4 lg:col-span-2">
                  <h3 className="mb-3.5 text-[11px] uppercase tracking-[0.22em] text-[#818cf8] font-mono font-semibold">
                    {group.group}
                  </h3>
                  <ul className="space-y-2">
                    {group.items.map((item, ii) => (
                      <li key={ii}>
                        <a
                          href={item.href}
                          className="text-sm text-[#cbd5e1] transition-colors hover:text-[#5eead4] focus-visible:underline focus-visible:outline-none"
                        >
                          {item.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}

              {/* Newsletter dispatch (3 cols) */}
              <div className="md:col-span-12 lg:col-span-3">
                <h3 className="mb-3.5 text-[11px] uppercase tracking-[0.22em] text-[#818cf8] font-mono font-semibold">
                  {newsletter.label}
                </h3>
                <form className="flex flex-col sm:flex-row lg:flex-col gap-2.5" onSubmit={handleSubscribe}>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (subscribed) setSubscribed(false);
                    }}
                    placeholder={newsletter.placeholder}
                    className="w-full min-w-0 px-3.5 py-2.5 rounded-lg bg-[#0d111d] border border-white/15 text-sm text-[#f1f5f9] placeholder-[#64748b] focus:outline-none focus:border-[#5eead4] transition-colors disabled:opacity-50"
                    disabled={loading}
                    aria-label="Email"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="shrink-0 px-4 py-2.5 rounded-lg bg-[#5eead4] text-[#06070d] text-xs font-bold uppercase tracking-[0.15em] hover:bg-[#99f6e4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5eead4] transition-colors disabled:cursor-not-allowed"
                  >
                    {loading ? 'Sending…' : subscribed ? 'Subscribed ✓' : 'Subscribe'}
                  </button>
                </form>
                {subscribed && (
                  <p className="mt-2 text-[11px] text-[#5eead4] font-mono">Dispatch confirmation queued.</p>
                )}
              </div>
            </div>

            <div className="mt-8 border-t border-white/10 pt-6 flex flex-col sm:flex-row justify-between items-center gap-4">
              <p className="text-xs text-[#94a3b8]">{copyright}</p>
              <div className="flex items-center gap-5 text-xs text-[#94a3b8]">
                <a href="#sitemap" className="hover:text-[#5eead4] transition-colors">
                  Sitemap
                </a>
                <a href="#rss" className="hover:text-[#5eead4] transition-colors">
                  RSS
                </a>
                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })}
                  className="inline-flex items-center gap-1 hover:text-[#5eead4] transition-colors focus-visible:outline-none"
                  aria-label="Back to top"
                >
                  <span>↑</span> Top
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </footer>
  );
}
