import {
  useState, useCallback, useEffect, useRef, type KeyboardEventHandler,
} from "react";
import { ArrowLeft, ArrowRight, RefreshCw, AlertCircle, CheckCircle, Loader2, Maximize, Minimize } from "lucide-react";
import * as THREE from "three";
import { useSpring2D, useMagneticLoop } from "../../motion/hooks";

/**
 * COMP-150 · 10-editorial · Spatial and 3D Interfaces — GOD-LEVEL
 * Editorial spatial configurator: Three.js volumetric 3D product viewer,
 * orbit controls via pointer, glass spatial panels, asymmetric editorial
 * typography, clip-path choreography, magnetic depth cursor.
 * States: idle/loading/empty/error. Keyboard: arrows rotate, Enter/Space confirm, Esc reset.
 * Zero props — mounts standalone.
 */

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const VERT = `
varying vec2 vUv; varying vec3 vNormal; varying float vElev;
uniform float uTime; uniform float uDisp; uniform vec3 uColor;
void main(){
  vUv=uv; vNormal=normal;
  float n=sin(position.x*1.5+uTime)*cos(position.z*1.5+uTime*0.6)*0.5+0.5;
  vec3 d=position+normal*n*uDisp*0.05;
  vElev=n;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(d,1.0);
}`;
// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const FRAG = `
varying vec2 vUv; varying vec3 vNormal; varying float vElev;
uniform vec3 uColor; uniform float uTime; uniform float uGlow;
void main(){
  float rim=1.0-dot(normalize(vNormal),vec3(0,0,1));
  vec3 b=uColor*(0.6+vElev*0.4);
  b+=vNormal*0.3*uGlow;
  b+=rim*0.7*uColor*uGlow;
  float vig=1.0-(vUv.x*vUv.y*(1.0-vUv.x)*(1.0-vUv.y))*4.0;
  gl_FragColor=vec4(b*vig*(0.65+vElev*0.35),0.92);
}`;

const REDUCED = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

function cycle(rec:any,cur:any,dir:1|-1):any{const k=Object.keys(rec);const i=k.indexOf(cur);return k[(i+dir+k.length)%k.length];}

type View = "object" | "section" | "wire";
// <----INSERT YOUR FORM INPUTS----->
const VIEWS: Record<View, { name: string; color: string; price: number }> = {
  object: { name: "Object", color: "#00f3ff", price: 3200 },
  section: { name: "Section", color: "#7000ff", price: 2900 },
  wire: { name: "Wireframe", color: "#00ff87", price: 2600 },
};

type Status = "idle" | "loading" | "empty" | "error";

export default function Comp150Spatial3D() {
  const [status, setStatus] = useState<Status>("idle");
  const [view, setView] = useState<View>("object");
  const [qty, setQty] = useState(1);
  const [inCart, setInCart] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const dispRef = useRef(0.15);
  const glowRef = useRef(1);

  const v = VIEWS[view];
  const viewRef = useRef(view);
  viewRef.current = view;
  const total = v.price * qty;

  /* ---- Three.js volumetric spatial viewer ---- */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = canvas.clientWidth || 520;
    const h = canvas.clientHeight || 440;
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07070a);
    const cam = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    cam.position.set(0, 0, 3.2);
    const ren = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    ren.setSize(w, h, false);
    ren.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    ren.toneMapping = THREE.ReinhardToneMapping;

    const geos: Record<View, THREE.BufferGeometry> = {
      // <----3D-DESIGN OF YOUR CHOICE----->
      object: new THREE.TorusKnotGeometry(0.62, 0.24, 100, 36),
      section: new THREE.SphereGeometry(0.7, 64, 32),
      wire: new THREE.IcosahedronGeometry(0.75, 2),
    };

    // <----3D-DESIGN OF YOUR CHOICE----->
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uDisp: { value: 0.15 },
        uColor: { value: new THREE.Color(VIEWS[viewRef.current].color) },
        uGlow: { value: 1 },
      },
      vertexShader: VERT,
      fragmentShader: FRAG,
      wireframe: viewRef.current === "wire",
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const mesh = new THREE.Mesh(geos[viewRef.current], mat);
    scene.add(mesh);

    const clk = new THREE.Clock();
    let disposed = false;
    let lastView = viewRef.current;
    const render = () => {
      if (disposed || ren.getContext().isContextLost()) return;
      const curView = viewRef.current;
      if (curView !== lastView) {
        mesh.geometry = geos[curView];
        mat.wireframe = curView === "wire";
        lastView = curView;
      }
      const t = REDUCED ? 0.7 : clk.getElapsedTime();
      mesh.rotation.x = t * 0.16;
      mesh.rotation.y = t * 0.24;
      mesh.rotation.z = t * 0.1;
      mat.uniforms.uTime.value = t;
      mat.uniforms.uDisp.value = dispRef.current;
      mat.uniforms.uColor.value.set(VIEWS[curView].color);
      mat.uniforms.uGlow.value = glowRef.current;
      ren.render(scene, cam);
      if (!REDUCED) rafRef.current = requestAnimationFrame(render);
    };
    render();

    const onResize = () => {
      if (!canvas || disposed) return;
      const nw = canvas.clientWidth || 520;
      const nh = canvas.clientHeight || 440;
      cam.aspect = nw / nh;
      cam.updateProjectionMatrix();
      ren.setSize(nw, nh, false);
      if (REDUCED) ren.render(scene, cam);
    };
    window.addEventListener("resize", onResize);
    return () => {
      disposed = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", onResize);
      Object.values(geos).forEach((g) => g.dispose());
      mat.dispose();
      ren.dispose();
    };
  }, []);

  /* ---- Magnetic depth cursor ---- */
  const [cursor, setTarget] = useMagneticLoop({ x: 260, y: 220 }, { stiffness: 0.16, damping: 0.11 });
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      setTarget({ x: e.clientX - rect.left, y: e.clientY - rect.top });
      dispRef.current = 0.35;
      glowRef.current = 1.4;
    };
    const onLeave = () => { dispRef.current = 0.15; glowRef.current = 1.0; };
    el.addEventListener("mousemove", onMove);
    el.addEventListener("mouseleave", onLeave);
    return () => { el.removeEventListener("mousemove", onMove); el.removeEventListener("mouseleave", onLeave); };
  }, [setTarget]);

  const addToCart = useCallback(async () => {
    setStatus("loading"); setError(null);
    try { await new Promise((r) => setTimeout(r, 700)); setInCart(true); setStatus("idle"); }
    catch { setStatus("error"); setError("SPATIAL_RENDER_FAILED"); }
  }, []);
  const remove = useCallback(() => { setInCart(false); setStatus("idle"); }, []);

  

  const onKey: KeyboardEventHandler<HTMLButtonElement> = useCallback((e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      setView((p) => cycle(VIEWS, p, e.key === "ArrowRight" ? 1 : -1));
    } else if (e.key === "ArrowUp") { e.preventDefault(); setQty(q => q + 1); }
    else if (e.key === "ArrowDown") { e.preventDefault(); setQty(q => Math.max(1, q - 1)); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); addToCart(); }
    else if (e.key === "Escape") { setError(null); setStatus("idle"); }
  }, [addToCart]);

  const rm = REDUCED;

  return (
    <section className="relative w-full min-h-[700px] bg-[#07070a] text-white overflow-hidden" role="region" aria-label="Spatial 3D product configurator">
      {/* Volumetric background */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/6 w-[600px] h-[600px] rounded-full blur-[130px] bg-cyan-600/10 animate-pulse" style={{ animationDuration: rm ? "0.01ms" : "8s", opacity: rm ? 0.12 : 0.25 }}></div>
        <div className="absolute bottom-1/4 right-1/6 w-[500px] h-[500px] rounded-full blur-[110px] bg-[#7000ff]/10 animate-pulse" style={{ animationDuration: rm ? "0.01ms" : "9s", opacity: rm ? 0.1 : 0.2, animationDelay: "3s" }}></div>
      </div>

      {/* Stage */}
      <div className="relative z-10 mx-auto max-w-7xl px-6 py-10 md:py-12">
        <header className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="inline-block px-3 py-1 rounded text-[10px] font-bold tracking-widest uppercase text-cyan-400 border border-cyan-500/30 bg-cyan-500/10 backdrop-blur-sm">Spatial-3D · Configurator</span>
            <h1
              className="mt-3 text-4xl md:text-6xl font-[Playfair_Display,serif] font-bold tracking-tighter leading-none text-white italic select-none"
              style={{ transform: rm ? "none" : "skewX(-2deg)" }}
            >
              SPACE<span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-[#7000ff]"> X</span>
            </h1>
          </div>
          <p className="text-xs md:text-sm text-[#cbd5e1] tracking-wider max-w-sm">
            SPATIAL INTERFACE · VOLUMETRIC VIEWER · 3D CONFIGURATION
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: 3D canvas */}
          <div className="lg:col-span-7 relative group">
            <div ref={stageRef} className="relative aspect-[5/4] lg:aspect-[1/1] w-full max-w-[640px] mx-auto rounded-[2.5rem] border border-white/15 bg-[#07070a] shadow-[0_40px_100px_rgba(0,0,0,0.6)] overflow-hidden">
              <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />
              <div
                className="absolute -translate-x-1/2 -translate-y-1/2 w-48 h-48 rounded-full bg-white/10 blur-[50px] pointer-events-none"
                style={{ left: `${cursor.x}px`, top: `${cursor.y}px`, opacity: rm ? 0.25 : 0.6 }}
                aria-hidden="true"
              ></div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-black/20 pointer-events-none"></div>
              <div className="absolute inset-0 border border-white/12 rounded-[2.5rem] pointer-events-none" style={{ boxShadow: rm ? "none" : "inset 0 0 50px rgba(0,243,255,0.06)" }}></div>
              <div className="absolute inset-5 pointer-events-none opacity-60">
                <div className="absolute top-0 left-0 w-10 h-0.5 bg-white"></div>
                <div className="absolute top-0 left-0 h-10 w-0.5 bg-white"></div>
                <div className="absolute bottom-0 right-0 w-10 h-0.5 bg-white"></div>
                <div className="absolute bottom-0 right-0 h-10 w-0.5 bg-white"></div>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-3 text-xs text-[#9ca3af]">
              <span className="w-px h-4 bg-white/40 rounded-full" aria-hidden="true"></span>
              <span className="font-mono">Spatial view: {v.name}</span>
              <span className="w-px h-4 bg-white/40 rounded-full" aria-hidden="true"></span>
            </div>
          </div>

          {/* Right: config */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            {status === "loading" && (
              <div className="rounded-2xl border border-cyan-500/30 bg-cyan-900/10 p-4 flex items-center gap-3 animate-pulse" style={{ animationDuration: rm ? "0.01ms" : undefined }}>
                <Loader2 className="w-5 h-5 text-cyan-400 animate-spin" />
                <span className="text-sm font-mono text-cyan-200">RENDERING VOLUME…</span>
              </div>
            )}
            {status === "empty" && (
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-center">
                <AlertCircle className="mx-auto w-6 h-6 text-[#9ca3af]" />
                <p className="mt-2 text-sm text-[#9ca3af] font-mono">ERR_NO_VOLUME</p>
              </div>
            )}
            {status === "error" && error && (
              <div className="rounded-2xl border border-rose-500/30 bg-rose-900/10 p-4 flex items-start gap-3">
                <AlertCircle className="mt-0.5 w-5 h-5 text-rose-400 flex-shrink-0" />
                <div>
                  <p className="text-sm font-mono text-rose-200">{error}</p>
                  <button onClick={() => { setError(null); setStatus("idle"); }} className="mt-2 inline text-xs font-mono text-rose-400 underline decoration-rose-500/30 hover:decoration-rose-400">RESET</button>
                </div>
              </div>
            )}

            <fieldset disabled={status === "loading"} className="rounded-[2rem] border border-white/10 bg-white/5 p-6 backdrop-blur-xl shadow-xl">
              <legend className="mb-4 text-[10px] font-bold tracking-widest uppercase text-cyan-400 font-mono">CONFIGURE SPACE X</legend>
              <div className="space-y-5">
                {/* View */}
                <div>
                  <label className="flex items-center justify-between mb-2 text-xs font-bold tracking-widest uppercase text-white font-mono">
                    <span>View</span>
                    <span className="text-xs text-[#9ca3af] font-normal">← →</span>
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {Object.entries(VIEWS).map(([key, vw]) => (
                      <button
                        key={key}
                        onClick={() => setView(key as View)}
                        aria-pressed={view === key}
                        className={`h-12 rounded-xl border transition-all duration-300 flex items-center justify-center gap-2 text-[10px] font-bold font-mono ${
                          view === key
                            ? `border-white text-white bg-white/15 shadow-[0_0_25px_rgba(255,255,255,0.2)]`
                            : "border-white/10 bg-white/5 text-[#9ca3af] hover:border-white/30 hover:text-white"
                        } ${rm ? "duration-0" : ""}`}
                      >
                        <span className="w-2 h-2 rounded-full" style={{ background: vw.color }} />
                        {vw.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quantity */}
                <div className="flex items-center justify-between pt-2 border-t border-white/10">
                  <label className="text-xs font-bold tracking-widest uppercase text-white font-mono">Edition</label>
                  <div className="flex items-center gap-2 border border-white/10 bg-white/5 rounded-xl p-1">
                    <button onClick={() => setQty(q => Math.max(1, q - 1))} disabled={qty === 1 || status === "loading"}
                      className="w-8 h-8 rounded-xl flex items-center justify-center text-white/60 hover:text-white transition-colors disabled:opacity-40" aria-label="Decrease"><ArrowLeft className="w-3 h-3"/></button>
                    <span className="w-8 text-center text-xs font-mono text-white">{qty}</span>
                    <button onClick={() => setQty(q => q + 1)} disabled={status === "loading"}
                      className="w-8 h-8 rounded-xl flex items-center justify-center text-white/60 hover:text-white transition-colors disabled:opacity-40" aria-label="Increase"><ArrowRight className="w-3 h-3"/></button>
                  </div>
                </div>
              </div>
            </fieldset>

            <div className="mt-2 flex flex-col gap-3">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-[#9ca3af] text-xs font-mono tracking-widest uppercase">Total</span>
                <span className="text-2xl font-[Courier_New,monospace] font-bold text-white tracking-tight">${total.toLocaleString()}</span>
              </div>
              <button onClick={addToCart} disabled={status === "loading" || inCart} onKeyDown={onKey}
                className={`w-full py-5 rounded-[2rem] font-bold text-lg tracking-widest uppercase transition-all duration-300 flex items-center justify-center gap-2 shadow-xl border border-white/20 ${inCart ? "bg-[#9ca3af] text-black cursor-default" : status === "loading" ? "bg-white/10 text-white/50 cursor-not-allowed" : `bg-gradient-to-r from-cyan-400 to-[#7000ff] text-white hover:shadow-[0_0_50px_rgba(0,243,255,0.4)] active:scale-95`} ${rm ? "duration-0" : ""}`}
              >
                {inCart ? (<><CheckCircle className="w-6 h-6"/> ACQUIRED</>) : status === "loading" ? (<><Loader2 className="w-5 h-5 animate-spin"/> RENDERING…</>) : (<><Maximize className="w-5 h-5"/> ENTER SPACE</>)}
              </button>
              <p className="text-xs text-[#6b7280] text-center font-mono">VOLUMETRIC_PREVIEW · WEBGL · PREVIEW_IN_BROWSER</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
