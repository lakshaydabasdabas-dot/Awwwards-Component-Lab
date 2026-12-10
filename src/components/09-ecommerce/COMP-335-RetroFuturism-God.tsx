import {
  useState, useCallback, useEffect, useRef, type KeyboardEventHandler,
} from "react";
import { Power, RefreshCw, AlertCircle, CheckCircle, Loader2, Zap, Monitor, Keyboard } from "lucide-react";
import { useSpring2D, useMagneticLoop } from "../../motion/hooks";

/**
 * COMP-148 · 09-ecommerce · Retro-Futurism — GOD-LEVEL
 * Vintage-tech configurator: CRT scanline/shimmer overlay, phosphor amber/green
 * palette, monospace terminal readouts, chunky bitmap typography, magnetic
 * click physics. States: idle/loading/empty/error. Zero props.
 */

const REDUCED = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

function cycle(rec:any,cur:any,dir:1|-1):any{const k=Object.keys(rec);const i=k.indexOf(cur);return k[(i+dir+k.length)%k.length];}

type Mode = "amber" | "phosphor" | "mono";
// <----INSERT YOUR FORM INPUTS----->
const MODES: Record<Mode, { name: string; bg: string; fg: string; accent: string; dim: string }> = {
  amber:  { name: "Amber CRT", bg: "#1b1405", fg: "#ffb46a", accent: "#ffd166", dim: "#5a3e12" },
  phosphor:{ name: "Green Phosphor", bg: "#0a1a0a", fg: "#7fffa1", accent: "#3dff94", dim: "#1e4d1e" },
  mono:   { name: "Monochrome", bg: "#0c0c0e", fg: "#d9d9d9", accent: "#ffffff", dim: "#333333" },
};

type Status = "idle" | "loading" | "empty" | "error";

export default function Comp148RetroFuturism() {
  const [status, setStatus] = useState<Status>("idle");
  const [mode, setMode] = useState<Mode>("amber");
  const [qty, setQty] = useState(1);
  const [inCart, setInCart] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tape, setTape] = useState("BOOT_SEQUENCE_OK");
  const crtRef = useRef<HTMLDivElement>(null);
  const waveCanvasRef = useRef<HTMLCanvasElement>(null);
  const shimmerRef = useRef<HTMLDivElement>(null);

  const m = MODES[mode];
  const mRef = useRef(m);
  mRef.current = m;
  const price = { amber: 950, phosphor: 1050, mono: 850 }[mode];
  const total = price * qty;

  /* ---- CRT oscilloscope + shimmer sweep without React setState churn ---- */
  useEffect(() => {
    const canvas = waveCanvasRef.current;
    if (!canvas) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 440;
      const h = canvas.clientHeight || 180;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    let raf = 0;
    let disposed = false;
    let t = 0;
    const step = () => {
      if (disposed) return;
      t += 0.04;
      const cur = mRef.current;
      const w = canvas.clientWidth || 440;
      const h = canvas.clientHeight || 180;
      ctx.clearRect(0, 0, w, h);

      // Phosphor grid
      ctx.strokeStyle = cur.accent + "22";
      ctx.lineWidth = 1;
      for (let gx = 0; gx <= w; gx += 40) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
      }
      for (let gy = 0; gy <= h; gy += 30) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
      }

      // Dual phosphor oscilloscope trace
      ctx.save();
      ctx.strokeStyle = cur.accent;
      ctx.lineWidth = 2;
      ctx.shadowBlur = 10;
      ctx.shadowColor = cur.accent;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 4) {
        const norm = x / w;
        const amp = Math.sin(norm * Math.PI) * (h * 0.28);
        const y = h / 2 + Math.sin(norm * 14 + t * 1.8) * amp * Math.cos(norm * 5 - t * 0.7);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.strokeStyle = cur.fg;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 6) {
        const norm = x / w;
        const y = h / 2 + Math.cos(norm * 10 - t * 1.3) * (h * 0.16);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();

      if (shimmerRef.current && !REDUCED) {
        const pct = ((Math.sin(t * 0.6) + 1) / 2) * 100;
        shimmerRef.current.style.transform = `translateY(${pct * 2.5}px)`;
      }

      if (!REDUCED) raf = requestAnimationFrame(step);
    };
    step();

    window.addEventListener("resize", resize);
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  useEffect(() => {
    const container = crtRef.current;
    if (!container) return;
    const lines = Array.from(container.querySelectorAll<HTMLElement>("[data-readout]"));
    const onMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      lines.forEach((el, i) => {
        el.style.transform = `translate(${x * (6 - i)}px, ${y * (6 - i)}px)`;
      });
    };
    container.addEventListener("mousemove", onMove);
    return () => container.removeEventListener("mousemove", onMove);
  }, []);

  const addToCart = useCallback(async () => {
    setStatus("loading"); setError(null);
    try { await new Promise((r) => setTimeout(r, 800)); setInCart(true); setStatus("idle"); setTape("ORDER_CONFIRMED"); }
    catch { setStatus("error"); setError("ERR_ORDER_FAILED"); }
  }, []);
  const remove = useCallback(() => { setInCart(false); setStatus("idle"); setTape("BOOT_SEQUENCE_OK"); }, []);

  

  const onKey: KeyboardEventHandler<HTMLButtonElement> = useCallback((e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      setMode((p) => cycle(MODES, p, e.key === "ArrowRight" ? 1 : -1));
    } else if (e.key === "ArrowUp") { e.preventDefault(); setQty(q => q + 1); }
    else if (e.key === "ArrowDown") { e.preventDefault(); setQty(q => Math.max(1, q - 1)); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); addToCart(); }
    else if (e.key === "Escape") { setError(null); setStatus("idle"); setTape("BOOT_SEQUENCE_OK"); }
  }, [addToCart]);

  const rm = REDUCED;

  return (
    <section className="relative w-full min-h-[700px] bg-[#0c0c0e] text-white overflow-hidden selection:bg-[#ffb46a] selection:text-black" role="region" aria-label="Retro-futurist product configurator">
      {/* CRT scanlines + vignette */}
      <div className="absolute inset-0 z-0 pointer-events-none" style={{ backgroundImage: rm ? "none" : "linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0,0,0,0.25) 50%), linear-gradient(90deg, rgba(255,0,0,0.05), rgba(0,255,0,0.02), rgba(0,0,255,0.05))", backgroundSize: rm ? "auto" : "100% 4px, 3px 100%" }}>
        <div className="absolute inset-0" style={{ background: "radial-gradient(circle at center, transparent 0%, rgba(0,0,0,0.75) 90%)", opacity: rm ? 0.3 : 0.6 }}></div>
      </div>

      {/* Stage */}
      <div className="relative z-10 mx-auto max-w-7xl px-6 py-10 md:py-12">
        <header className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="inline-block px-3 py-1 border border-[#ffb46a]/40 bg-[#ffb46a]/10 text-[10px] font-bold tracking-widest uppercase text-[#ffb46a]">Terminal-7 · Configurator</span>
            <h1
              className="mt-3 text-4xl md:text-6xl font-[Courier_New,monospace] font-bold tracking-[-0.02em] leading-none text-white italic select-none"
              style={{ transform: rm ? "none" : "rotate(-0.5deg)", textShadow: rm ? "none" : "4px 4px 0px #000" }}
            >
              RETRO<span style={{ color: m.accent }}> X</span>
            </h1>
          </div>
          <p className="text-xs md:text-sm text-[#cbd5e1] font-mono tracking-wider max-w-sm">
            VINTAGE TECH CONFIGURATOR · CRT SCANLINES · PHOSPHOR READOUTS
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: terminal/canvas */}
          <div className="lg:col-span-7 relative group">
            <div ref={crtRef} className="relative aspect-[5/4] lg:aspect-[1/1] w-full max-w-[640px] mx-auto rounded-xl border-2 border-white/15 shadow-2xl overflow-hidden flex flex-col justify-between p-6 md:p-8" style={{ backgroundColor: m.bg }}>
              <div className="absolute inset-0 border border-white/10 pointer-events-none" style={{ boxShadow: rm ? "none" : `inset 0 0 60px ${m.dim}, 0 0 80px ${m.accent}22` }}></div>
              {/* scanline pass */}
              <div className="absolute inset-0 pointer-events-none" style={{ backgroundImage: rm ? "none" : "repeating-linear-gradient(0deg, transparent 0, transparent 2px, rgba(0,0,0,0.3) 2px, rgba(0,0,0,0.3) 4px)", opacity: rm ? 0 : 0.4 }}></div>
              {/* shimmer pass */}
              <div
                ref={shimmerRef}
                className="absolute inset-x-0 top-0 h-24 pointer-events-none"
                style={{ background: rm ? "none" : `linear-gradient(180deg, transparent 0%, ${m.accent}18 50%, transparent 100%)` }}
              ></div>

              <div className="relative z-10 flex items-center justify-between border-b pb-3" style={{ borderColor: m.accent + "33" }}>
                <div className="flex gap-1.5">
                  {[0,1,2].map(i=>(
                    <div key={i} className="w-2.5 h-2.5 rounded-full" style={{ background: i===0?'#ff5f56':i===1?'#ffbd2e':'#27c93f' }} />
                  ))}
                </div>
                <span className="text-[11px] font-mono tracking-widest uppercase font-bold" style={{ color: m.fg }}>CRT-7 TERMINAL // {m.name}</span>
              </div>

              <div className="relative z-10 my-auto py-4">
                <canvas ref={waveCanvasRef} className="w-full h-40 md:h-48 block rounded border" style={{ borderColor: m.accent + "33", backgroundColor: "rgba(0,0,0,0.35)" }} />
              </div>

              <div className="relative z-10 space-y-1.5 font-mono text-xs border-t pt-4" style={{ borderColor: m.accent + "33" }}>
                <div data-readout className="flex justify-between" style={{ color: m.fg }}>
                  <span>{">"} PHOSPHOR_PROFILE</span>
                  <span style={{ color: m.accent }}>{mode.toUpperCase()} · ${price}</span>
                </div>
                <div data-readout className="flex justify-between" style={{ color: m.fg }}>
                  <span>{">"} ALLOC_UNITS</span>
                  <span style={{ color: m.accent }}>{qty}X · 60HZ SYNC</span>
                </div>
                <div data-readout className="flex justify-between text-[#cbd5e1]">
                  <span>{">"} READOUT_STATUS</span>
                  <span style={{ color: m.accent }}>{tape}</span>
                </div>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-3 text-xs text-[#9ca3af]">
              <span className="w-px h-4 rounded-full" style={{ backgroundColor: m.accent }} aria-hidden="true"></span>
              <span className="font-mono">Phosphor mode: {m.name}</span>
              <span className="w-px h-4 rounded-full" style={{ backgroundColor: m.accent }} aria-hidden="true"></span>
            </div>
          </div>

          {/* Right: config */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            {status === "loading" && (
              <div className="rounded-xl border border-[#ffb46a]/30 bg-[#ffb46a]/10 p-4 flex items-center gap-3 animate-pulse" style={{ animationDuration: rm ? "0.01ms" : undefined }}>
                <Loader2 className="w-5 h-5 text-[#ffb46a] animate-spin" />
                <span className="text-sm font-mono text-[#ffb46a]/90">WRITING TO DISK…</span>
              </div>
            )}
            {status === "empty" && (
              <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-center">
                <AlertCircle className="mx-auto w-6 h-6 text-[#9ca3af]" />
                <p className="mt-2 text-sm text-[#9ca3af] font-mono">ERR_NO_CONFIG</p>
              </div>
            )}
            {status === "error" && error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-900/10 p-4 flex items-start gap-3">
                <AlertCircle className="mt-0.5 w-5 h-5 text-rose-400 flex-shrink-0" />
                <div>
                  <p className="text-sm font-mono text-rose-200">{error}</p>
                  <button onClick={() => { setError(null); setStatus("idle"); setTape("BOOT_SEQUENCE_OK"); }} className="mt-2 inline text-xs font-mono text-rose-400 underline decoration-rose-500/30 hover:decoration-rose-400">REBOOT</button>
                </div>
              </div>
            )}

            <fieldset disabled={status === "loading"} className="rounded-2xl border-2 border-white/10 bg-white/5 p-6 backdrop-blur-md shadow-xl">
              <legend className="mb-4 text-[10px] font-bold tracking-widest uppercase text-[#ffb46a] font-mono">CONFIGURE RETRO X</legend>
              <div className="space-y-5">
                {/* Mode */}
                <div>
                  <label className="flex items-center justify-between mb-2 text-xs font-bold tracking-widest uppercase text-white font-mono">
                    <span>Phosphor</span>
                    <span className="text-xs text-[#9ca3af] font-normal">← →</span>
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {Object.entries(MODES).map(([key, mo]) => (
                      <button
                        key={key}
                        onClick={() => setMode(key as Mode)}
                        aria-pressed={mode === key}
                        className={`h-12 rounded-lg border transition-all duration-200 flex items-center justify-center gap-2 text-[10px] font-bold font-mono ${
                          mode === key
                            ? `border-white text-white bg-white/15 shadow-[0_0_20px_rgba(255,255,255,0.2)]`
                            : "border-white/10 bg-white/5 text-[#6b7280] hover:border-white/30 hover:text-white"
                        } ${rm ? "duration-0" : ""}`}
                      >
                        <span className="w-2 h-2 rounded-full" style={{ background: mo.accent }} />
                        {mo.name.split(" ")[0]}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quantity */}
                <div className="flex items-center justify-between pt-2 border-t border-white/10">
                  <label className="text-xs font-bold tracking-widest uppercase text-white font-mono">Quantity</label>
                  <div className="flex items-center gap-2 border border-white/10 bg-white/5 rounded-xl p-1">
                    <button onClick={() => setQty(q => Math.max(1, q - 1))} disabled={qty === 1 || status === "loading"}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-white/60 hover:text-white transition-colors disabled:opacity-40" aria-label="Decrease"><Keyboard className="w-3 h-3"/></button>
                    <span className="w-8 text-center text-xs font-mono text-white">{qty}</span>
                    <button onClick={() => setQty(q => q + 1)} disabled={status === "loading"}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-white/60 hover:text-white transition-colors disabled:opacity-40" aria-label="Increase"><Keyboard className="w-3 h-3" style={{ transform: "rotate(180deg)" }}/></button>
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
                className={`w-full py-5 rounded-xl font-bold text-lg tracking-widest uppercase transition-all duration-300 flex items-center justify-center gap-2 shadow-lg border border-white/20 ${inCart ? "bg-[#9ca3af] text-black cursor-default" : status === "loading" ? "bg-white/10 text-white/50 cursor-not-allowed" : `bg-white text-black hover:bg-[#ffb46a] hover:shadow-[0_0_40px_rgba(255,180,106,0.4)] active:scale-95`} ${rm ? "duration-0" : ""}`}
              >
                {inCart ? (<><CheckCircle className="w-6 h-6"/> WRITTEN</>) : status === "loading" ? (<><Loader2 className="w-5 h-5 animate-spin"/> WRITING…</>) : (<><Power className="w-5 h-5"/> BOOT RETRO X</>)}
              </button>
              <p className="text-xs text-[#6b7280] text-center font-mono">SECURE TERMINAL · 30-DAY WARRANTY · PREVIEW_IN_BROWSER</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
