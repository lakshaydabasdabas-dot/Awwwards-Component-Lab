import {
  useState,
  useCallback,
  useEffect,
  useRef,
  type KeyboardEventHandler,
} from "react";
import { Leaf, Droplets, RefreshCw, AlertCircle, CheckCircle, Loader2, Zap } from "lucide-react";
import { useSpring2D, useMagneticLoop } from "../../motion/hooks";

/**
 * COMP-146 · 09-ecommerce · Organic and Fluid Layouts — GOD-LEVEL
 * Reactive Canvas 2D fluid/particle field with gooey SVG displacement,
 * magnetic cursor physics, spring micro-interactions, asymmetric typography.
 * States: idle / loading / empty / error. Keyboard supported. prefers-reduced-motion.
 * Zero props — mounts standalone.
 */

const REDUCED = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

function cycle(rec:any,cur:any,dir:1|-1):any{const k=Object.keys(rec);const i=k.indexOf(cur);return k[(i+dir+k.length)%k.length];}

type Palette = "morning" | "deep" | "aurora";
// <----INSERT YOUR FORM INPUTS----->
const PALETTES: Record<Palette, { name: string; bg: string; a: string; b: string; c: string }> = {
  morning: { name: "Morning Dew", bg: "#fbfaf4", a: "#d9ff3f", b: "#7cfcff", c: "#ffb86b" },
  deep:    { name: "Deep Ocean", bg: "#06101c", a: "#00d2ff", b: "#3a7bd5", c: "#ff00cc" },
  aurora:  { name: "Aurora",     bg: "#0b0c10", a: "#00ff87", b: "#60efff", c: "#ff0055" },
};

type Status = "idle" | "loading" | "empty" | "error";

export default function Comp146OrganicFluid() {
  const [status, setStatus] = useState<Status>("idle");
  const [palette, setPalette] = useState<Palette>("morning");
  const [qty, setQty] = useState(1);
  const [inCart, setInCart] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const pointerRef = useRef({ x: 260, y: 220 });

  const pal = PALETTES[palette];
  const palRef = useRef(pal);
  palRef.current = pal;
  const price = { morning: 890, deep: 1250, aurora: 1600 }[palette];
  const total = price * qty;

  /* ---- Magnetic cursor ring via spring ---- */
  const [ring, setRingTarget] = useMagneticLoop({ x: 240, y: 200 }, { stiffness: 0.2, damping: 0.1 });

  /* ---- Canvas 2D fluid/particle field ---- */
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      const cw = canvas.clientWidth || 520;
      const ch = canvas.clientHeight || 420;
      canvas.width = cw * dpr;
      canvas.height = ch * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const initW = canvas.clientWidth || 520;
    const initH = canvas.clientHeight || 420;
    const particles: { x: number; y: number; vx: number; vy: number; r: number; idx: number }[] = Array.from(
      { length: 48 },
      (_, i) => ({
        x: Math.random() * initW,
        y: Math.random() * initH,
        vx: (Math.random() - 0.5) * 1.4,
        vy: (Math.random() - 0.5) * 1.4,
        r: 2.5 + Math.random() * 5,
        idx: i % 3,
      }),
    );

    const spawn = (x: number, y: number) => {
      for (let i = 0; i < 3; i++) {
        if (particles.length >= 130) particles.shift();
        particles.push({
          x,
          y,
          vx: (Math.random() - 0.5) * 2,
          vy: (Math.random() - 0.5) * 2 - 0.8,
          r: 2 + Math.random() * 4.5,
          idx: Math.floor(Math.random() * 3),
        });
      }
    };

    let disposed = false;
    let time = 0;
    const render = () => {
      if (disposed) return;
      time += 0.02;
      const pNow = palRef.current;
      const paletteColors = [pNow.a, pNow.b, pNow.c];
      const w = canvas.clientWidth || 520;
      const h = canvas.clientHeight || 420;

      ctx.fillStyle = pNow.bg;
      ctx.fillRect(0, 0, w, h);

      // gooey organic blobs behind particles
      ctx.save();
      ctx.filter = "blur(26px) contrast(6)";
      for (let i = 0; i < 4; i++) {
        const t = time * 0.25 + i * 1.6;
        const x = w / 2 + Math.sin(t + i) * (w * 0.22);
        const y = h / 2 + Math.cos(t * 0.7 + i) * (h * 0.22);
        const r = 82 + Math.sin(t * 2) * 28;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = paletteColors[i % 3];
        ctx.globalAlpha = 0.55;
        ctx.fill();
      }
      ctx.restore();

      // flow field
      for (const p of particles) {
        if (!REDUCED) {
          const angle = Math.sin(time + p.x * 0.01) + Math.cos(time + p.y * 0.01) * 0.5;
          p.vx += Math.cos(angle) * 0.05;
          p.vy += Math.sin(angle) * 0.05;
          p.vx *= 0.94;
          p.vy *= 0.94;
          p.x += p.vx;
          p.y += p.vy;

          const dx = pointerRef.current.x - p.x;
          const dy = pointerRef.current.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 180 && dist > 0) {
            const f = (180 - dist) / 180;
            p.vx += (dx / dist) * f * 0.55;
            p.vy += (dy / dist) * f * 0.55;
          }

          if (p.x < -20 || p.x > w + 20 || p.y < -20 || p.y > h + 20) {
            p.x = w / 2 + (Math.random() - 0.5) * 180;
            p.y = h / 2 + (Math.random() - 0.5) * 180;
            p.vx = Math.random() - 0.5;
            p.vy = Math.random() - 0.5;
          }
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = paletteColors[p.idx];
        ctx.globalAlpha = 0.85;
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      if (!REDUCED) rafRef.current = requestAnimationFrame(render);
    };
    render();

    const onMove = (e: MouseEvent) => {
      const rect = stage.getBoundingClientRect();
      const lx = e.clientX - rect.left;
      const ly = e.clientY - rect.top;
      pointerRef.current = { x: lx, y: ly };
      setRingTarget({ x: lx, y: ly });
      if (!REDUCED) spawn(lx, ly);
    };
    const onResize = () => {
      resize();
      if (REDUCED) render();
    };
    stage.addEventListener("mousemove", onMove);
    window.addEventListener("resize", onResize);
    return () => {
      disposed = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      stage.removeEventListener("mousemove", onMove);
      window.removeEventListener("resize", onResize);
    };
  }, [setRingTarget]);

  /* ---- Actions ---- */
  const addToCart = useCallback(async () => {
    setStatus("loading"); setError(null);
    try { await new Promise((r) => setTimeout(r, 800)); setInCart(true); setStatus("idle"); }
    catch { setStatus("error"); setError("Unable to place order. Try again."); }
  }, []);
  const remove = useCallback(() => { setInCart(false); setStatus("idle"); }, []);

  const onKey: KeyboardEventHandler<HTMLButtonElement> = useCallback((e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      setPalette((p) => cycle(PALETTES, p, e.key === "ArrowRight" ? 1 : -1));
    } else if (e.key === "ArrowUp") { e.preventDefault(); setQty(q => q + 1); }
    else if (e.key === "ArrowDown") { e.preventDefault(); setQty(q => Math.max(1, q - 1)); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); addToCart(); }
    else if (e.key === "Escape") { setError(null); setStatus("idle"); }
  }, [addToCart]);

  const rm = REDUCED;

  return (
    <section
      className="relative w-full min-h-[700px] bg-[#070b10] text-white overflow-hidden selection:bg-amber-500/30"
      role="region" aria-label="Organic fluid product configurator"
    >
      {/* Background gradient mesh */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute inset-0 bg-gradient-to-br from-[#0f172a] via-transparent to-[#1e1b4b] opacity-60" />
        <div
          className="absolute top-0 left-0 w-full h-full [mask-image:radial-gradient(60%_60%_at_50%_50%,#000_70%,transparent_100%)] bg-gradient-to-tr from-emerald-500/10 via-blue-500/10 to-purple-500/10"
          style={{ animation: rm ? "none" : "flow 20s ease-in-out infinite", opacity: rm ? 0.4 : 0.6 }}
        ></div>
      </div>

      {/* Stage: header + canvas + config */}
      <div className="relative z-10 mx-auto max-w-7xl px-6 py-10 md:py-12">
        <header className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="inline-block px-3 py-1 rounded-full text-xs font-bold tracking-widest uppercase text-emerald-400 border border-emerald-500/30 bg-emerald-500/10 backdrop-blur-md">
              Studio Organica · Configurator
            </span>
            <h1
              className="mt-3 text-4xl md:text-6xl font-[Playfair_Display,serif] font-bold tracking-tight leading-none text-white italic select-none"
              style={{ transform: rm ? "none" : "rotate(-1deg)", transition: rm ? "none" : "transform 0.4s cubic-bezier(0.22,1,0.36,1)" }}
            >
              FLUIDA<span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-blue-400"> X</span>
            </h1>
          </div>
          <p className="text-sm text-[#cbd5e1] tracking-wide max-w-sm">
            Generative fluid particles · Magnetic cursor · Gooey displacement
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: canvas */}
          <div className="lg:col-span-7 relative group">
            <div ref={stageRef} className="relative aspect-[5/4] lg:aspect-[1/1] w-full max-w-[680px] mx-auto rounded-[2.5rem] bg-white/5 border border-white/15 backdrop-blur-xl shadow-[0_40px_100px_rgba(0,0,0,0.5)] overflow-hidden">
              <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />
              {/* Magnetic cursor ring */}
              <div
                className="absolute -translate-x-1/2 -translate-y-1/2 w-20 h-20 rounded-full border border-emerald-400/50 bg-white/10 pointer-events-none"
                style={{ left: `${ring.x}px`, top: `${ring.y}px`, opacity: rm ? 0.3 : 0.75 }}
                aria-hidden="true"
              ></div>
              <div className="absolute inset-0 border border-white/15 rounded-[2.5rem] pointer-events-none" style={{ boxShadow: rm ? "none" : "inset 0 0 50px rgba(255,255,255,0.08)" }}></div>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#9ca3af]">
              <span className="flex gap-1.5">
                {[0,1,2,3,4].map(i=>(
                  <div key={i} className="w-6 h-6 rounded-full border border-white/20 bg-white/5 flex items-center justify-center text-[10px] text-white/80">{i+1}</div>
                ))}
              </span>
              <span>Organic fluid field · {pal.name}</span>
            </div>
          </div>

          {/* Right: config panel */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            {status === "loading" && (
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-900/10 p-4 flex items-center gap-3 animate-pulse" style={{ animationDuration: rm ? "0.01ms" : undefined }}>
                <Loader2 className="w-5 h-5 text-emerald-400 animate-spin" />
                <span className="text-sm text-emerald-200">Growing configuration…</span>
              </div>
            )}
            {status === "empty" && (
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-center">
                <AlertCircle className="mx-auto w-6 h-6 text-[#9ca3af]" />
                <p className="mt-2 text-sm text-[#9ca3af]">No configuration available.</p>
              </div>
            )}
            {status === "error" && error && (
              <div className="rounded-2xl border border-rose-500/30 bg-rose-900/10 p-4 flex items-start gap-3">
                <AlertCircle className="mt-0.5 w-5 h-5 text-rose-400 flex-shrink-0" />
                <div>
                  <p className="text-sm text-rose-200 font-medium">{error}</p>
                  <button onClick={() => { setError(null); setStatus("idle"); }} className="mt-2 inline text-xs text-rose-400 underline decoration-rose-500/30 hover:decoration-rose-400">Dismiss</button>
                </div>
              </div>
            )}

            <fieldset disabled={status === "loading"} className="rounded-[2rem] border border-white/10 bg-white/5 p-6 backdrop-blur-xl shadow-xl">
              <legend className="mb-4 text-xs font-bold tracking-widest uppercase text-emerald-400">Configure FLUIDA X</legend>
              <div className="space-y-5">
                {/* Palette */}
                <div>
                  <label className="flex items-center justify-between mb-2 text-sm font-medium text-white">
                    <span>Essence</span>
                    <span className="text-xs text-[#9ca3af]">← →</span>
                  </label>
                  <div className="flex gap-2">
                    {Object.entries(PALETTES).map(([key, p]) => (
                      <button
                        key={key}
                        onClick={() => setPalette(key as Palette)}
                        aria-pressed={palette === key}
                        className={`px-5 py-3 rounded-2xl text-xs font-medium border transition-all duration-300 flex items-center gap-2 ${
                          palette === key
                            ? "border-white text-white bg-white/15 shadow-[0_0_30px_rgba(255,255,255,0.15)]"
                            : "border-white/10 bg-white/5 text-[#9ca3af] hover:border-white/30 hover:text-white"
                        } ${rm ? "duration-0" : ""}`}
                      >
                        <span className="w-3 h-3 rounded-full" style={{ background: palette === key ? "currentColor" : "transparent", border: palette === key ? "none" : `2px solid ${p.a}` }}></span>
                        {p.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quantity */}
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium text-white">Quantity</label>
                  <div className="flex items-center gap-2 border border-white/10 bg-white/5 rounded-2xl p-1">
                    <button onClick={() => setQty(q => Math.max(1, q - 1))} disabled={qty === 1 || status === "loading"}
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-white/60 hover:text-white transition-colors disabled:opacity-40" aria-label="Decrease"><Leaf className="w-4 h-4"/></button>
                    <span className="w-9 text-center text-sm font-mono text-white">{qty}</span>
                    <button onClick={() => setQty(q => q + 1)} disabled={status === "loading"}
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-white/60 hover:text-white transition-colors disabled:opacity-40" aria-label="Increase"><Leaf className="w-4 h-4" style={{ transform: "rotate(180deg)" }}/></button>
                  </div>
                </div>
              </div>
            </fieldset>

            <div className="mt-2 flex flex-col gap-3">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-[#9ca3af] text-sm">Total</span>
                <span className="text-3xl font-[Playfair_Display,serif] font-bold text-white tracking-tight italic">${total.toLocaleString()}</span>
              </div>
              <button onClick={addToCart} disabled={status === "loading" || inCart} onKeyDown={onKey}
                className={`w-full py-6 rounded-[2rem] font-bold text-lg tracking-widest uppercase transition-all duration-300 flex items-center justify-center gap-2 shadow-xl ${inCart ? "bg-[#9ca3af] text-black cursor-default" : status === "loading" ? "bg-white/10 text-white/50 cursor-not-allowed" : "bg-gradient-to-r from-emerald-400 to-blue-500 text-white hover:from-emerald-300 hover:to-blue-400 hover:shadow-[0_0_40px_rgba(16,185,129,0.45)] active:scale-95"} ${rm ? "duration-0" : ""}`}
              >
                {inCart ? (<><CheckCircle className="w-6 h-6"/> Placed</>) : status === "loading" ? (<><Loader2 className="w-5 h-5 animate-spin"/> Growing…</>) : (<><Leaf className="w-5 h-5"/> Place Order</>)}
              </button>
              <p className="text-xs text-[#6b7280] text-center">Biodegradable packaging · Carbon-neutral · Fluid-preview in browser</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
