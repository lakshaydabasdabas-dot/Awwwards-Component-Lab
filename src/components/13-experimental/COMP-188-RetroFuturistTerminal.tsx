import * as React from "react";
import { useRef, useEffect, useState, useCallback } from "react";

/**
 * COMP-188 — Retro-Futurist Terminal
 * World: Editorial Bone #F6F1E7 / Burgundy #8B2635 / Ink #1A1715
 *
 * Interactive retro-futurist CRT workstation:
 *  - Canvas 2D phosphor persistence oscilloscope + glyph matrix
 *  - Live command terminal with interactive command execution & presets
 *  - SVG scanline / glitch burst toggle
 *  - Instant mount at frame 0 with full cleanup of timers & RAF
 */

export interface COMP_188_RetroFuturistTerminalProps {
  className?: string;
  typeSpeed?: number;
  glowIntensity?: number;
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const BOOT_MESSAGES = [
  "BOOT_SEQUENCE_INITIALIZED // REV 1984.26",
  "PHOSPHOR_PERSISTENCE_MATRIX: ACTIVE",
  "SCANLINE_SYNC: 60.00HZ LOCKED",
  "EDITORIAL_BONE_PALETTE: #F6F1E7 / #8B2635",
  "KERNEL READY — SELECT OR TYPE COMMAND",
];

// <----INSERT YOUR BUTTON / CTA DESIGN----->
const COMMAND_RESPONSES: Record<string, string[]> = {
  help: [
    "AVAILABLE COMMANDS: STATUS, SCAN, GLITCH, TRACE, CLEAR",
  ],
  status: [
    "SYS_TEMP: 38.4C | PHOSPHOR_DECAY: 0.18 | BUS_LOAD: 42%",
    "ALL CRT COILS NOMINAL · ZERO FRAME DROPS",
  ],
  scan: [
    "SWEEPING SECTOR 00..FF — 128 SIGNAL HARMONICS ACQUIRED",
    "SIGNAL-TO-NOISE RATIO: +24.8 dB",
  ],
  trace: [
    "TRACE ROUTE -> ZURICH_MAINFRAME -> KYOTO_ARCHIVE -> OK",
  ],
};

export function COMP_188_RetroFuturistTerminal(
  props: COMP_188_RetroFuturistTerminalProps = {}
) {
  // <----INSERT YOUR CUSTOM CONTENT / INPUT----->
  const { className = "", typeSpeed = 28, glowIntensity = 1 } = props;

  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const glitchTimerRef = useRef<number>(0);

  const [typedHeadline, setTypedHeadline] = useState("BOOT_SEQUENCE_INITIALIZED");
  const [logs, setLogs] = useState<string[]>(BOOT_MESSAGES);
  const [inputValue, setInputValue] = useState("");
  const [glitchBurst, setGlitchBurst] = useState(false);
  const [waveformMode, setWaveformMode] = useState<"oscilloscope" | "matrix">("oscilloscope");
  const waveformRef = useRef<"oscilloscope" | "matrix">("oscilloscope");
  const glitchRef = useRef(false);
  const pointerRef = useRef({ x: 0.5, y: 0.5 });

  waveformRef.current = waveformMode;
  glitchRef.current = glitchBurst;

  // Typewriter cycling with clean unmount cancellation
  useEffect(() => {
    let cancelled = false;
    let timerId = 0;
    const phrases = [
      "BOOT_SEQUENCE_INITIALIZED",
      "PHOSPHOR_PERSISTENCE_ACTIVE",
      "SIGNAL_CARRIER_LOCKED",
      "EDITORIAL_CRT_WORKSTATION",
    ];
    let phraseIdx = 0;
    let charIdx = phrases[0].length;
    let pausing = true;

    const tick = () => {
      if (cancelled) return;
      if (pausing) {
        pausing = false;
        phraseIdx = (phraseIdx + 1) % phrases.length;
        charIdx = 0;
        timerId = window.setTimeout(tick, 2200);
        return;
      }

      charIdx += 1;
      setTypedHeadline(phrases[phraseIdx].slice(0, charIdx));
      if (charIdx >= phrases[phraseIdx].length) {
        pausing = true;
        timerId = window.setTimeout(tick, 1400);
      } else {
        timerId = window.setTimeout(tick, typeSpeed);
      }
    };

    timerId = window.setTimeout(tick, 1800);
    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
      window.clearTimeout(glitchTimerRef.current);
    };
  }, [typeSpeed]);

  const runCommand = useCallback((rawCmd: string) => {
    const cmd = rawCmd.trim().toLowerCase();
    if (!cmd) return;
    if (cmd === "clear") {
      setLogs(["TERMINAL BUFFER CLEARED — READY"]);
      return;
    }
    if (cmd === "glitch") {
      setGlitchBurst(true);
      setLogs((prev) => [...prev.slice(-6), `> GLITCH`, "INJECTING HORIZONTAL SYNC BURST (650ms)"]);
      window.clearTimeout(glitchTimerRef.current);
      glitchTimerRef.current = window.setTimeout(() => setGlitchBurst(false), 650);
      return;
    }
    const reply = COMMAND_RESPONSES[cmd] ?? [
      `UNKNOWN COMMAND "${cmd.toUpperCase()}" — TYPE HELP`,
    ];
    setLogs((prev) => [...prev.slice(-6), `> ${cmd.toUpperCase()}`, ...reply]);
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let disposed = false;
    const motionReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let width = Math.max(1, stage.clientWidth || 720);
    let height = Math.max(1, stage.clientHeight || 560);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, stage.clientWidth || 720);
      height = Math.max(1, stage.clientHeight || 560);
      canvas.width = Math.ceil(width * dpr);
      canvas.height = Math.ceil(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const charPool = "01ABCDEF#@*+-=<>[]";
    interface Glyph {
      x: number;
      y: number;
      vy: number;
      char: string;
      alpha: number;
    }
    const glyphs: Glyph[] = Array.from({ length: 36 }, (_, i) => ({
      x: ((i * 0.6180339) % 1) * width,
      y: ((i * 0.7548777 + 0.13) % 1) * height,
      vy: 0.4 + (i % 5) * 0.2,
      char: charPool[i % charPool.length],
      alpha: 0.14 + (i % 4) * 0.06,
    }));

    const onPointerMove = (e: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerRef.current.x = (e.clientX - rect.left) / rect.width;
      pointerRef.current.y = (e.clientY - rect.top) / rect.height;
    };
    stage.addEventListener("pointermove", onPointerMove);

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    ro?.observe(stage);
    window.addEventListener("resize", resize);

    let t = 0;

    const renderFrame = () => {
      if (disposed) return;
      t += motionReduced ? 0 : 0.035;

      // Phosphor bone fade
      ctx.fillStyle = motionReduced ? "#f6f1e7" : "rgba(246, 241, 231, 0.24)";
      ctx.fillRect(0, 0, width, height);

      // Subtle terminal coordinate grid
      ctx.strokeStyle = "rgba(139, 38, 53, 0.06)";
      ctx.lineWidth = 1;
      for (let gx = 48; gx < width; gx += 48) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, height);
        ctx.stroke();
      }

      // Drifting burgundy phosphor glyphs
      ctx.font = "600 12px 'Courier New', monospace";
      glyphs.forEach((g, idx) => {
        if (!motionReduced) {
          g.y += g.vy;
          if (g.y > height + 16) {
            g.y = -12;
            g.x = ((idx * 0.618 + t * 0.07) % 1) * width;
          }
        }
        ctx.fillStyle = `rgba(139, 38, 53, ${g.alpha * glowIntensity})`;
        ctx.fillText(g.char, g.x, g.y);
      });

      // Live CRT waveform / spectrum across mid-canvas
      const waveY = height * 0.44;
      const amp = (28 + pointerRef.current.y * 26) * glowIntensity;
      const freq = 0.015 + pointerRef.current.x * 0.018;

      if (waveformRef.current === "oscilloscope") {
        ctx.beginPath();
        ctx.strokeStyle = "rgba(139, 38, 53, 0.78)";
        ctx.lineWidth = 2;
        for (let x = 32; x <= width - 32; x += 4) {
          const jitter = glitchRef.current ? (Math.random() - 0.5) * 18 : 0;
          const y =
            waveY +
            Math.sin(x * freq + t * 2.2) * amp * Math.sin((x / width) * Math.PI) +
            Math.cos(x * freq * 2.3 - t * 1.4) * (amp * 0.32) +
            jitter;
          if (x === 32) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      } else {
        const bars = 28;
        const barW = (width - 96) / bars;
        for (let i = 0; i < bars; i++) {
          const hVal =
            (0.25 + 0.75 * Math.abs(Math.sin(t * 1.6 + i * 0.42 + pointerRef.current.x * 4))) *
            (amp * 2.2);
          ctx.fillStyle = "rgba(139, 38, 53, 0.45)";
          ctx.fillRect(48 + i * barW + 3, waveY + 45 - hVal, Math.max(4, barW - 6), hVal);
        }
      }

      // Crisp horizontal scanlines
      ctx.fillStyle = "rgba(26, 23, 21, 0.045)";
      for (let y = 0; y < height; y += 4) {
        ctx.fillRect(0, y, width, 1);
      }
    };

    const draw = () => {
      if (disposed) return;
      renderFrame();
      if (!motionReduced) {
        rafRef.current = requestAnimationFrame(draw);
      }
    };

    renderFrame();
    if (!motionReduced) {
      rafRef.current = requestAnimationFrame(draw);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      stage.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", resize);
      ro?.disconnect();
    };
  }, [glowIntensity]);

  return (
    <section
      ref={stageRef}
      className={`relative w-full min-h-[680px] bg-[#f6f1e7] text-[#1a1715] overflow-hidden font-mono flex flex-col justify-between p-6 md:p-8 border border-[#8b2635]/25 ${className}`}
      aria-label="Retro-futurist terminal workstation"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block z-0"
        aria-hidden="true"
      />

      {/* Top CRT Header */}
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-4 pb-4 border-b-2 border-[#8b2635]/30">
        <div className="flex items-center gap-3 text-xs uppercase tracking-[0.2em] font-bold">
          <span className="px-2.5 py-1 bg-[#8b2635] text-[#f6f1e7]">CRT-84</span>
          <span className="text-[#1a1715]">RETRO-FUTURIST TERMINAL</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setWaveformMode((m) => (m === "oscilloscope" ? "matrix" : "oscilloscope"))}
            className="px-3 py-1 text-[11px] uppercase tracking-[0.14em] border border-[#8b2635]/40 bg-[#f6f1e7]/90 text-[#8b2635] hover:bg-[#8b2635] hover:text-[#f6f1e7] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b2635]"
          >
            Mode: {waveformMode}
          </button>
          <button
            type="button"
            onClick={() => runCommand("glitch")}
            className="px-3 py-1 text-[11px] uppercase tracking-[0.14em] border border-[#1a1715]/30 bg-[#1a1715] text-[#f6f1e7] hover:bg-[#8b2635] hover:border-[#8b2635] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b2635]"
          >
            Glitch
          </button>
        </div>
      </header>

      {/* Main Typewriter Title */}
      <div className="relative z-10 my-6">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#574d47] mb-2">
          Phosphor Carrier // Signal Buffer
        </p>
        <h2 className="text-2xl sm:text-4xl md:text-5xl font-black tracking-tight text-[#8b2635] break-all">
          {typedHeadline}
          <span className="inline-block w-3 h-7 sm:h-9 ml-1.5 align-middle bg-[#8b2635] animate-pulse" aria-hidden="true" />
        </h2>
      </div>

      {/* Interactive Terminal Log + Prompt */}
      <div className="relative z-10 mt-auto border-2 border-[#8b2635]/35 bg-[#f6f1e7]/92 backdrop-blur-xs p-4 md:p-5 shadow-[6px_6px_0px_0px_rgba(139,38,53,0.18)]">
        <div className="flex flex-wrap items-center gap-2 mb-3 pb-3 border-b border-[#8b2635]/20">
          <span className="text-[11px] uppercase tracking-[0.16em] text-[#574d47] mr-2">Quick run:</span>
          {["STATUS", "SCAN", "TRACE", "CLEAR"].map((cmd) => (
            <button
              key={cmd}
              type="button"
              onClick={() => runCommand(cmd)}
              className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] border border-[#8b2635]/30 text-[#8b2635] hover:bg-[#8b2635] hover:text-[#f6f1e7] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b2635]"
            >
              {cmd}
            </button>
          ))}
        </div>

        <div className="space-y-1 text-xs md:text-[13px] text-[#1a1715] max-h-36 overflow-y-auto mb-3 font-medium" aria-live="polite">
          {logs.map((line, i) => (
            <div key={i} className={line.startsWith(">") ? "text-[#8b2635] font-bold" : "text-[#2c2623]"}>
              {line}
            </div>
          ))}
        </div>

        <form
          className="flex items-center gap-2 pt-2 border-t border-[#8b2635]/20"
          onSubmit={(e) => {
            e.preventDefault();
            runCommand(inputValue);
            setInputValue("");
          }}
        >
          <span className="text-sm font-bold text-[#8b2635]" aria-hidden="true">$</span>
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Type help, status, scan, trace..."
            aria-label="Terminal command input"
            className="flex-1 bg-transparent text-xs md:text-sm text-[#1a1715] placeholder:text-[#665c55] focus:outline-none"
          />
          <button
            type="submit"
            className="px-4 py-1.5 bg-[#8b2635] text-[#f6f1e7] text-[11px] font-bold uppercase tracking-[0.14em] cursor-pointer hover:bg-[#1a1715] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b2635]"
          >
            Exec
          </button>
        </form>
      </div>
    </section>
  );
}

export default COMP_188_RetroFuturistTerminal;
