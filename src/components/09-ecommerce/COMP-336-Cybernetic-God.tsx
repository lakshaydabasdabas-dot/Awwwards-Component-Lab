import {
  useState, useCallback, useEffect, useRef, type KeyboardEventHandler,
} from "react";
import * as THREE from "three";
import { Zap, RefreshCw, AlertCircle, CheckCircle, Loader2, Monitor, ScanLine } from "lucide-react";
import { useSpring2D, useMagneticLoop } from "../../motion/hooks";

/**
 * COMP-149 · 09-ecommerce · Cybernetic Interfaces — GOD-LEVEL
 * Cybernetic neural HUD: reactive neural-node WebGL field, data-stream
 * scanlines, HUD crosshair/corner brackets, magnetic neural-link cursor,
 * neon cyan/magenta palette. States: idle/loading/empty/error. Zero props.
 */

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const VERT = `
varying vec2 vUv; varying vec3 vPos; varying float vDist;
uniform float uTime; uniform vec2 uMouse;
void main(){
  vUv=uv;
  vec2 mousePos=vec2((uMouse.x-0.5)*2.6,(0.5-uMouse.y)*2.6);
  vDist=distance(position.xy, mousePos);
  float ripple=sin(vDist*6.0-uTime*3.0)*0.16*exp(-vDist*0.9);
  float wave=sin(position.x*2.8+uTime*1.2)*cos(position.y*2.8-uTime*0.9)*0.18;
  vec3 d=position+vec3(0.0,0.0,wave+ripple);
  vPos=d;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(d,1.0);
}`;
// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const FRAG = `
varying vec2 vUv; varying vec3 vPos; varying float vDist;
uniform vec3 uA; uniform vec3 uB; uniform float uTime; uniform float uPulse;
void main(){
  vec2 g=abs(fract(vUv*16.0-0.5)-0.5);
  float line=1.0-smoothstep(0.0,0.055,min(g.x,g.y));
  float node=1.0-smoothstep(0.02,0.18,length(fract(vUv*6.0)-0.5));
  float pulse=1.0-smoothstep(0.0,0.75,vDist);
  float scan=sin(vUv.y*60.0-uTime*4.0)*0.06+0.94;
  vec3 c=mix(uA*0.22,uB*0.35,vUv.y);
  c+=line*0.38*uA;
  c+=node*0.45*mix(uA,uB,sin(uTime+vUv.x*6.0)*0.5+0.5);
  c+=pulse*0.75*mix(uA,uB,0.5)*uPulse;
  c+=max(vPos.z,0.0)*0.7*uA;
  float vignette=1.0-smoothstep(0.2,1.05,length(vUv-0.5));
  gl_FragColor=vec4(c*scan*vignette,1.0);
}`;

const REDUCED = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

function cycle(rec:any,cur:any,dir:1|-1):any{const k=Object.keys(rec);const i=k.indexOf(cur);return k[(i+dir+k.length)%k.length];}

type Node = "neural" | "synth" | "void";
// <----INSERT YOUR CHART DATA----->
const NODES: Record<Node, { name: string; a: string; b: string; price: number }> = {
  neural: { name: "Neural Link", a: "#00f3ff", b: "#7000ff", price: 2400 },
  synth:  { name: "Synth Cortex", a: "#ff0055", b: "#ffb400", price: 2100 },
  void:   { name: "Void Core", a: "#00ff87", b: "#00d2ff", price: 2800 },
};

type Status = "idle" | "loading" | "empty" | "error";

export default function Comp149Cybernetic() {
  const [status, setStatus] = useState<Status>("idle");
  const [node, setNode] = useState<Node>("neural");
  const [qty, setQty] = useState(1);
  const [inCart, setInCart] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const mouseRef = useRef({ x: 0.5, y: 0.5 });

  const n = NODES[node];
  const nodeRef = useRef(n);
  nodeRef.current = n;
  const total = n.price * qty;

  /* ---- Three.js neural-node shader field ---- */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = canvas.clientWidth || 520;
    const h = canvas.clientHeight || 440;
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050507);
    const cam = new THREE.PerspectiveCamera(48, w / h, 0.1, 100);
    cam.position.set(0, 0, 2.55);
    const ren = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    ren.setSize(w, h, false);
    ren.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    // <----3D-DESIGN OF YOUR CHOICE----->
    const geo = new THREE.PlaneGeometry(3.2, 3.2, 96, 96);
    const cur = nodeRef.current;
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uA: { value: new THREE.Color(cur.a) },
        uB: { value: new THREE.Color(cur.b) },
        uPulse: { value: 1 },
      },
      vertexShader: VERT,
      fragmentShader: FRAG,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);
    const clk = new THREE.Clock();
    let disposed = false;
    const render = () => {
      if (disposed || ren.getContext().isContextLost()) return;
      const t = REDUCED ? 0.6 : clk.getElapsedTime();
      mat.uniforms.uTime.value = t;
      (mat.uniforms.uMouse.value as THREE.Vector2).set(mouseRef.current.x, mouseRef.current.y);
      mat.uniforms.uA.value.set(nodeRef.current.a);
      mat.uniforms.uB.value.set(nodeRef.current.b);
      mat.uniforms.uPulse.value = 1 + Math.sin(t * 2.5) * 0.25;
      mesh.rotation.x = -0.18;
      mesh.rotation.z = Math.sin(t * 0.3) * 0.04;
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
      geo.dispose();
      mat.dispose();
      ren.dispose();
    };
  }, []);

  /* ---- Magnetic neural cursor ---- */
  const [cursor, setTarget] = useMagneticLoop({ x: 260, y: 220 }, { stiffness: 0.22, damping: 0.1 });
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      const lx = e.clientX - rect.left;
      const ly = e.clientY - rect.top;
      mouseRef.current = { x: lx / rect.width, y: ly / rect.height };
      setTarget({ x: lx, y: ly });
    };
    el.addEventListener("mousemove", onMove);
    return () => el.removeEventListener("mousemove", onMove);
  }, [setTarget]);

  const addToCart = useCallback(async () => {
    setStatus("loading"); setError(null);
    try { await new Promise((r) => setTimeout(r, 750)); setInCart(true); setStatus("idle"); }
    catch { setStatus("error"); setError("NEURAL_LINK_TIMEOUT"); }
  }, []);
  const remove = useCallback(() => { setInCart(false); setStatus("idle"); }, []);

  

  const onKey: KeyboardEventHandler<HTMLButtonElement> = useCallback((e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      setNode((p) => cycle(NODES, p, e.key === "ArrowRight" ? 1 : -1));
    } else if (e.key === "ArrowUp") { e.preventDefault(); setQty(q => q + 1); }
    else if (e.key === "ArrowDown") { e.preventDefault(); setQty(q => Math.max(1, q - 1)); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); addToCart(); }
    else if (e.key === "Escape") { setError(null); setStatus("idle"); }
  }, [addToCart]);

  const rm = REDUCED;

  return (
    <section className="relative w-full min-h-[700px] bg-[#050507] text-white overflow-hidden" role="region" aria-label="Cybernetic product configurator">
      {/* Neural background glow */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute top-1/3 left-1/4 w-[700px] h-[700px] rounded-full blur-[140px] bg-cyan-600/10 animate-pulse" style={{ animationDuration: rm ? "0.01ms" : "7s", opacity: rm ? 0.1 : 0.25 }}></div>
        <div className="absolute bottom-1/4 right-1/4 w-[600px] h-[600px] rounded-full blur-[120px] bg-[#7000ff]/10 animate-pulse" style={{ animationDuration: rm ? "0.01ms" : "9s", opacity: rm ? 0.08 : 0.2, animationDelay: "2s" }}></div>
      </div>

      {/* Stage */}
      <div className="relative z-10 mx-auto max-w-7xl px-6 py-10 md:py-12">
        <header className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="inline-block px-3 py-1 rounded text-[10px] font-bold tracking-widest uppercase text-cyan-400 border border-cyan-500/30 bg-cyan-500/10 backdrop-blur-sm">Neural-9 · Configurator</span>
            <h1
              className="mt-3 text-4xl md:text-6xl font-[Courier_New,monospace] font-bold tracking-tighter leading-none text-white italic select-none"
              style={{ transform: rm ? "none" : "rotate(-0.5deg)" }}
            >
              CYBER<span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-fuchsia-500"> X</span>
            </h1>
          </div>
          <p className="text-xs md:text-sm text-[#cbd5e1] font-mono tracking-wider max-w-sm">
            NEURAL INTERFACE · DATA STREAMS · CYBERNETIC HUD
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: WebGL canvas */}
          <div className="lg:col-span-7 relative group">
            <div ref={stageRef} className="relative aspect-[5/4] lg:aspect-[1/1] w-full max-w-[680px] mx-auto rounded-2xl border border-white/15 bg-[#050507] shadow-2xl overflow-hidden">
              <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />
              {/* Neural-link cursor */}
              <div
                className="absolute -translate-x-1/2 -translate-y-1/2 w-14 h-14 rounded-full border border-cyan-400/60 bg-cyan-400/10 pointer-events-none"
                style={{ left: `${cursor.x}px`, top: `${cursor.y}px`, opacity: rm ? 0.3 : 0.75 }}
                aria-hidden="true"
              ></div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/30 pointer-events-none"></div>
              <div className="absolute inset-0 border border-white/10 pointer-events-none" style={{ boxShadow: rm ? "none" : "inset 0 0 50px rgba(0,243,255,0.08)" }}></div>
              {/* HUD corner brackets */}
              <div className="absolute inset-4 pointer-events-none">
                <div className="absolute top-0 left-0 w-8 h-0.5 bg-cyan-400"></div>
                <div className="absolute top-0 left-0 h-8 w-0.5 bg-cyan-400"></div>
                <div className="absolute top-0 right-0 w-8 h-0.5 bg-[#7000ff]"></div>
                <div className="absolute top-0 right-0 h-8 w-0.5 bg-[#7000ff]"></div>
                <div className="absolute bottom-0 left-0 w-8 h-0.5 bg-[#7000ff]"></div>
                <div className="absolute bottom-0 left-0 h-8 w-0.5 bg-[#7000ff]"></div>
                <div className="absolute bottom-0 right-0 w-8 h-0.5 bg-cyan-400"></div>
                <div className="absolute bottom-0 right-0 h-8 w-0.5 bg-cyan-400"></div>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-3 text-xs text-[#9ca3af]">
              <span className="w-px h-4 bg-cyan-400/50 rounded-full" aria-hidden="true"></span>
              <span className="font-mono">Neural node: {n.name}</span>
              <span className="w-px h-4 bg-cyan-400/50 rounded-full" aria-hidden="true"></span>
            </div>
          </div>

          {/* Right: config */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            {status === "loading" && (
              <div className="rounded-xl border border-cyan-500/30 bg-cyan-900/10 p-4 flex items-center gap-3 animate-pulse" style={{ animationDuration: rm ? "0.01ms" : undefined }}>
                <Loader2 className="w-5 h-5 text-cyan-400 animate-spin" />
                <span className="text-sm font-mono text-cyan-200">SYNCING NEURAL LINK…</span>
              </div>
            )}
            {status === "empty" && (
              <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-center">
                <AlertCircle className="mx-auto w-6 h-6 text-[#9ca3af]" />
                <p className="mt-2 text-sm text-[#9ca3af] font-mono">ERR_NO_NODE</p>
              </div>
            )}
            {status === "error" && error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-900/10 p-4 flex items-start gap-3">
                <AlertCircle className="mt-0.5 w-5 h-5 text-rose-400 flex-shrink-0" />
                <div>
                  <p className="text-sm font-mono text-rose-200">{error}</p>
                  <button onClick={() => { setError(null); setStatus("idle"); }} className="mt-2 inline text-xs font-mono text-rose-400 underline decoration-rose-500/30 hover:decoration-rose-400">RESET</button>
                </div>
              </div>
            )}

            <fieldset disabled={status === "loading"} className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-md shadow-xl">
              <legend className="mb-4 text-[10px] font-bold tracking-widest uppercase text-cyan-400 font-mono">CONFIGURE CYBER X</legend>
              <div className="space-y-5">
                {/* Node */}
                <div>
                  <label className="flex items-center justify-between mb-2 text-xs font-bold tracking-widest uppercase text-white font-mono">
                    <span>Node</span>
                    <span className="text-xs text-[#9ca3af] font-normal">← →</span>
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {Object.entries(NODES).map(([key, nd]) => (
                      <button
                        key={key}
                        onClick={() => setNode(key as Node)}
                        aria-pressed={node === key}
                        className={`h-12 rounded-lg border transition-all duration-200 flex items-center justify-center gap-2 text-[10px] font-bold font-mono ${
                          node === key
                            ? `border-cyan-400 text-white bg-white/10 shadow-[0_0_25px_rgba(0,243,255,0.3)]`
                            : "border-white/10 bg-white/5 text-[#9ca3af] hover:border-white/30 hover:text-white"
                        } ${rm ? "duration-0" : ""}`}
                      >
                        <span className="w-2 h-2 rounded-full" style={{ background: nd.a }} />
                        {nd.name.split(" ")[0]}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quantity */}
                <div className="flex items-center justify-between pt-2 border-t border-white/10">
                  <label className="text-xs font-bold tracking-widest uppercase text-white font-mono">Bandwidth</label>
                  <div className="flex items-center gap-2 border border-white/10 bg-white/5 rounded-xl p-1">
                    <button onClick={() => setQty(q => Math.max(1, q - 1))} disabled={qty === 1 || status === "loading"}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-white/60 hover:text-white transition-colors disabled:opacity-40" aria-label="Decrease"><Zap className="w-3 h-3"/></button>
                    <span className="w-8 text-center text-xs font-mono text-white">{qty}</span>
                    <button onClick={() => setQty(q => q + 1)} disabled={status === "loading"}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-white/60 hover:text-white transition-colors disabled:opacity-40" aria-label="Increase"><Zap className="w-3 h-3" style={{ transform: "rotate(180deg)" }}/></button>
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
                className={`w-full py-5 rounded-xl font-bold text-lg tracking-widest uppercase transition-all duration-300 flex items-center justify-center gap-2 shadow-lg border border-white/20 ${inCart ? "bg-[#9ca3af] text-black cursor-default" : status === "loading" ? "bg-white/10 text-white/50 cursor-not-allowed" : `bg-gradient-to-r from-cyan-400 to-fuchsia-500 text-white hover:shadow-[0_0_50px_rgba(0,243,255,0.45)] active:scale-95`} ${rm ? "duration-0" : ""}`}
              >
                {inCart ? (<><CheckCircle className="w-6 h-6"/> LINKED</>) : status === "loading" ? (<><Loader2 className="w-5 h-5 animate-spin"/> SYNCING…</>) : (<><Monitor className="w-5 h-5"/> INITIATE LINK</>)}
              </button>
              <p className="text-xs text-[#6b7280] text-center font-mono">NEURAL_ENCRYPTED · LOW_LATENCY · PREVIEW_IN_BROWSER</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
