import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

/**
 * COMP-129 · 08-data-viz · Cybernetic interfaces
 *
 * A cybernetic data interface that blends organic biometric readouts with
 * synthetic HUD elements. Features pulsing node networks, heartbeat-style
 * ECG traces, neural-link connection lines and a bio-feedback pulse ring.
 *
 * Features:
 *  - Animated node-link network (Canvas) with hover/selection connections
 *  - ECG / heartbeat waveform trace
 *  - Centered concentric pulse ring bio-feedback visualisation
 *  - Loading / empty / error states with cybernetic styling
 *  - Keyboard navigation (arrow keys, Tab, Enter)
 *  - Responsive layout & prefers-reduced-motion support
 */

type Node = { id: string; x: number; y: number; label: string; active: boolean };

// Coordinates in normalized 0..1 space inside padded network canvas
// <----INSERT YOUR CHART DATA----->
const NODES: Node[] = [
  { id: 'n1', x: 0.16, y: 0.24, label: 'NEURAL-LINK A', active: true },
  { id: 'n2', x: 0.72, y: 0.22, label: 'SYNTH-CORE B', active: false },
  { id: 'n3', x: 0.48, y: 0.54, label: 'BIO-SENSOR C', active: true },
  { id: 'n4', x: 0.18, y: 0.78, label: 'CYBER-IO D', active: false },
  { id: 'n5', x: 0.78, y: 0.76, label: 'NET-EDGE E', active: true },
];

// <----INSERT YOUR CHART DATA----->
const CONNECTIONS = [
  ['n1', 'n2'],
  ['n1', 'n3'],
  ['n1', 'n4'],
  ['n2', 'n3'],
  ['n3', 'n5'],
  ['n4', 'n5'],
  ['n2', 'n5'],
];

type PointerState = { x: number; y: number; px: number; py: number; strength: number };

function drawNetwork(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  nodes: Node[],
  activeId: string | null,
  time: number,
  pointer?: PointerState,
) {
  ctx.clearRect(0, 0, w, h);

  // Subtle coordinate grid
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.08)';
  ctx.lineWidth = 1;
  for (let gx = 40; gx < w; gx += 40) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
    ctx.stroke();
  }
  for (let gy = 40; gy < h; gy += 40) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
  }

  if (pointer && pointer.strength > 0.005) {
    const gx = pointer.x * w;
    const gy = pointer.y * h;
    const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, Math.max(w, h) * 0.34);
    grad.addColorStop(0, `rgba(34, 211, 238, ${(0.16 * pointer.strength).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(34, 211, 238, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  const positioned = nodes.map((n) => {
    if (!pointer || pointer.strength <= 0.005) {
      return { ...n, rx: n.x, ry: n.y };
    }
    const dx = pointer.x - n.x;
    const dy = pointer.y - n.y;
    const distSq = dx * dx + dy * dy;
    const pull = Math.exp(-distSq * 6) * 0.055 * pointer.strength;
    return {
      ...n,
      rx: n.x + dx * pull + pointer.px * 0.02,
      ry: n.y + dy * pull + pointer.py * 0.02,
    };
  });

  // Draw connections
  CONNECTIONS.forEach(([a, b]) => {
    const na = positioned.find((n) => n.id === a);
    const nb = positioned.find((n) => n.id === b);
    if (!na || !nb) return;
    const isActive = activeId === a || activeId === b;
    ctx.beginPath();
    ctx.moveTo(na.rx * w, na.ry * h);
    ctx.lineTo(nb.rx * w, nb.ry * h);
    ctx.strokeStyle = isActive ? '#22d3ee' : 'rgba(34, 211, 238, 0.25)';
    ctx.lineWidth = isActive ? 2.2 : 1;
    ctx.setLineDash(isActive ? [6, 4] : [2, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  });

  // Neural tether from cursor to nearest node
  if (pointer && pointer.strength > 0.04 && positioned.length > 0) {
    let nearest = positioned[0];
    let minD = Infinity;
    for (const n of positioned) {
      const d = Math.hypot(pointer.x - n.rx, pointer.y - n.ry);
      if (d < minD) {
        minD = d;
        nearest = n;
      }
    }
    ctx.beginPath();
    ctx.moveTo(pointer.x * w, pointer.y * h);
    ctx.lineTo(nearest.rx * w, nearest.ry * h);
    ctx.strokeStyle = `rgba(251, 113, 133, ${(0.45 * pointer.strength).toFixed(3)})`;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([3, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Draw nodes
  positioned.forEach((n) => {
    const sel = activeId === n.id;
    const pulse = Math.sin(time * 3 + n.x * 10) * 0.25 + 0.9;
    const px = n.rx * w;
    const py = n.ry * h;

    if (sel) {
      ctx.beginPath();
      ctx.arc(px, py, 14 * pulse, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(px, py, (sel ? 7.5 : 5.5) * pulse, 0, Math.PI * 2);
    ctx.fillStyle = sel ? '#ffffff' : n.active ? '#f43f5e' : '#22d3ee';
    ctx.fill();
    ctx.strokeStyle = sel ? '#22d3ee' : 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = sel ? '#ffffff' : '#cbd5e1';
    ctx.font = 'bold 10px monospace';
    ctx.fillText(n.label, px + 11, py + 4);
  });
}

function drawECG(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, pointer?: PointerState) {
  ctx.clearRect(0, 0, w, h);

  // Baseline grid
  ctx.strokeStyle = 'rgba(244, 63, 94, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.stroke();

  ctx.strokeStyle = '#fb7185';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  const len = 200;
  const gain = 13 * (1 + (pointer ? Math.abs(pointer.py) * 0.35 * pointer.strength : 0));
  const baselineShift = pointer ? pointer.py * 6 * pointer.strength : 0;
  const phaseShift = pointer ? pointer.px * 1.4 * pointer.strength : 0;
  for (let i = 0; i <= len; i++) {
    const x = (i / len) * w;
    const phase = time * 4 + (i / len) * Math.PI * 4 + phaseShift;
    let y = Math.sin(phase) * 0.45;
    const qrsPos = ((i / len) * 10 + time * 1.4) % 10;
    if (qrsPos > 4.8 && qrsPos < 5.2) y += 2.6;
    if (qrsPos > 5.15 && qrsPos < 5.45) y -= 1.4;
    const yy = h / 2 - baselineShift - y * gain;
    if (i === 0) ctx.moveTo(x, yy);
    else ctx.lineTo(x, yy);
  }
  ctx.stroke();
}

export function CyberneticInterface() {
  const [state, setState] = useState<'idle' | 'loading' | 'empty' | 'error'>('idle');
  const [activeNode, setActiveNode] = useState<string | null>('n1');
  const [readout, setReadout] = useState({ bpm: 68, sync: 94, coherence: 76 });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ecgRef = useRef<HTMLCanvasElement>(null);
  const activeNodeRef = useRef(activeNode);
  activeNodeRef.current = activeNode;
  const pointerTargetRef = useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = useRef({ x: 0.5, y: 0.5 });

  const reducedMotion = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  useEffect(() => {
    if (state !== 'loading') return;
    const t = setTimeout(() => setState('idle'), 400);
    return () => clearTimeout(t);
  }, [state]);

  const handleKey = useCallback(
    (e: React.KeyboardEvent) => {
      if (state !== 'idle') return;
      const ids = NODES.map((n) => n.id);
      const cur = activeNode ? ids.indexOf(activeNode) : -1;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveNode(ids[(cur + 1) % ids.length]);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveNode(ids[(cur - 1 + ids.length) % ids.length]);
      }
    },
    [state, activeNode],
  );

  // Single unified RAF loop for both canvases without 60fps React state updates
  useEffect(() => {
    if (state !== 'idle') return;
    const netCanvas = canvasRef.current;
    const ecgCanvas = ecgRef.current;
    if (!netCanvas || !ecgCanvas) return;
    // <----INSERT YOUR CHART DATA----->
    const netCtx = netCanvas.getContext('2d');
    const ecgCtx = ecgCanvas.getContext('2d');
    if (!netCtx || !ecgCtx) return;

    let disposed = false;
    let raf = 0;
    let t = 0;
    let tickCount = 0;
    let pointerStrength = 0;

    const resizeAll = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nr = netCanvas.getBoundingClientRect();
      netCanvas.width = Math.max(1, Math.floor(nr.width * dpr));
      netCanvas.height = Math.max(1, Math.floor(nr.height * dpr));
      const er = ecgCanvas.getBoundingClientRect();
      ecgCanvas.width = Math.max(1, Math.floor(er.width * dpr));
      ecgCanvas.height = Math.max(1, Math.floor(er.height * dpr));
    };
    resizeAll();
    window.addEventListener('resize', resizeAll);

    const loop = () => {
      if (disposed) return;
      const target = pointerTargetRef.current;
      const smooth = smoothPointerRef.current;
      if (!reducedMotion) {
        const tx = target.active ? target.x : 0.5;
        const ty = target.active ? target.y : 0.5;
        smooth.x += (tx - smooth.x) * 0.08;
        smooth.y += (ty - smooth.y) * 0.08;
        pointerStrength += ((target.active ? 1 : 0) - pointerStrength) * 0.18;
      } else {
        smooth.x = 0.5;
        smooth.y = 0.5;
        pointerStrength = 0;
      }
      const pointerState: PointerState = {
        x: smooth.x,
        y: smooth.y,
        px: smooth.x - 0.5,
        py: smooth.y - 0.5,
        strength: pointerStrength,
      };

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nw = netCanvas.width / dpr;
      const nh = netCanvas.height / dpr;
      netCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawNetwork(netCtx, nw, nh, NODES, activeNodeRef.current, t, pointerState);

      const ew = ecgCanvas.width / dpr;
      const eh = ecgCanvas.height / dpr;
      ecgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawECG(ecgCtx, ew, eh, t, pointerState);

      if (!reducedMotion) {
        t += 0.02;
        tickCount += 1;
        if (tickCount % 30 === 0) {
          setReadout({
            bpm: Math.floor(66 + Math.sin(t) * 6),
            sync: Math.floor(91 + Math.cos(t * 0.7) * 6),
            coherence: Math.floor(74 + Math.sin(t * 1.1) * 8),
          });
        }
        raf = requestAnimationFrame(loop);
      }
    };
    loop();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resizeAll);
    };
  }, [state, reducedMotion]);

  if (state === 'loading') {
    return (
      <section className="w-full min-h-[500px] flex flex-col items-center justify-center p-8 bg-[#060911]" role="status" aria-live="polite">
        <div className="w-20 h-20 border-4 border-[#fb7185] rounded-full border-t-transparent animate-[spin_1s_linear_infinite]" />
        <p className="mt-4 text-[#fb7185] font-mono text-xs tracking-widest animate-pulse">BOOTING CYBERNETIC INTERFACE</p>
      </section>
    );
  }

  if (state === 'empty') {
    return (
      <section className="w-full min-h-[500px] flex flex-col items-center justify-center p-8 text-center bg-[#060911]" role="status" aria-live="polite">
        <div className="w-16 h-16 border-4 border-[#94a3b8] rounded-full mb-4" />
        <h3 className="text-xl font-bold text-[#fafafa] mb-2">No neural link established</h3>
        <p className="text-[#94a3b8] text-sm max-w-xs">Cybernetic interface requires an active bio-feedback connection.</p>
        <button
          type="button"
          onClick={() => setState('idle')}
          className="mt-6 px-6 py-3 bg-[#22d3ee] text-[#060911] font-bold rounded-xl hover:scale-105 transition-transform"
        >
          ESTABLISH LINK
        </button>
      </section>
    );
  }

  if (state === 'error') {
    return (
      <section className="w-full min-h-[500px] flex flex-col items-center justify-center p-8 text-center bg-[#060911]" role="alert" aria-live="assertive">
        <div className="w-16 h-16 border-4 border-[#f43f5e] rounded-full mb-4" />
        <h3 className="text-xl font-bold text-[#f43f5e] mb-2">Interface fault</h3>
        <p className="text-[#94a3b8] text-sm max-w-xs">Cybernetic driver error. Reboot to restore node network.</p>
        <button
          type="button"
          onClick={() => setState('idle')}
          className="mt-6 px-6 py-3 bg-[#22d3ee] text-[#060911] font-bold rounded-xl hover:scale-105 transition-transform"
        >
          REBOOT
        </button>
      </section>
    );
  }

  const updatePointer = (clientX: number, clientY: number, el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current = {
      x: Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (clientY - rect.top) / rect.height)),
      active: true,
    };
  };

  return (
    <section
      className="w-full min-h-[600px] p-6 md:p-12 relative overflow-hidden bg-[#060911]"
      role="region"
      aria-label="Cybernetic bio-feedback interface"
      onKeyDown={handleKey}
      onPointerMove={(e) => updatePointer(e.clientX, e.clientY, e.currentTarget)}
      onMouseMove={(e) => updatePointer(e.clientX, e.clientY, e.currentTarget)}
      onPointerLeave={() => { pointerTargetRef.current.active = false; }}
      onMouseLeave={() => { pointerTargetRef.current.active = false; }}
    >
      <div className="absolute inset-0 z-0 pointer-events-none" aria-hidden="true">
        <div className="absolute top-0 left-0 w-full h-[1px] bg-[#22d3ee]/20" />
        <div className="absolute top-0 left-0 w-[1px] h-full bg-[#f43f5e]/20" />
        <div className="absolute bottom-0 right-0 w-full h-[1px] bg-[#22d3ee]/20" />
        <div className="absolute bottom-0 right-0 w-[1px] h-full bg-[#f43f5e]/20" />
      </div>

      <div className="relative z-10 flex flex-col lg:flex-row gap-8 h-full">
        {/* Network panel */}
        <div className="flex-1 border-2 border-[#22d3ee]/40 bg-[#0b101d]/80 rounded-2xl p-6 pt-12 relative">
          <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full bg-[#22d3ee] ${reducedMotion ? '' : 'animate-pulse'}`} />
            <span className="text-[10px] font-mono text-[#22d3ee] tracking-widest">NODE NETWORK</span>
          </div>
          <div className="h-[280px] flex items-center justify-center rounded-xl border border-[#22d3ee]/15 bg-[#060911]/70 overflow-hidden">
            <canvas ref={canvasRef} className="w-full h-full block" width={640} height={280} />
          </div>
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {NODES.map((n) => {
              const sel = activeNode === n.id;
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setActiveNode(n.id)}
                  aria-pressed={sel}
                  className={`flex items-center gap-3 p-3 rounded-xl border transition-all text-left ${
                    sel
                      ? 'bg-[#22d3ee]/15 border-[#22d3ee] text-[#ffffff] shadow-[0_0_20px_rgba(34,211,238,0.25)]'
                      : 'border-[#22d3ee]/20 text-[#cbd5e1] hover:border-[#22d3ee] hover:text-[#ffffff]'
                  }`}
                >
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-[#060911]"
                    style={{ background: n.active ? '#fb7185' : '#22d3ee' }}
                  >
                    <span className="text-[11px] font-bold">{n.id.charAt(1)}</span>
                  </div>
                  <span className="text-[11px] font-mono tracking-wider">{n.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bio panel */}
        <div className="w-full lg:w-96 flex flex-col gap-6">
          <div className="border-2 border-[#fb7185]/45 bg-[#0b101d]/80 rounded-2xl p-6 pt-11 relative">
            <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full bg-[#fb7185] ${reducedMotion ? '' : 'animate-pulse'}`} />
              <span className="text-[10px] font-mono text-[#fb7185] tracking-widest">ECG BIO-TRACE</span>
            </div>
            <div className="h-[120px] flex items-center justify-center">
              <canvas ref={ecgRef} className="w-full h-full block" width={640} height={120} />
            </div>
            <div className="mt-4 flex justify-between text-xs font-mono">
              <span className="text-[#fb7185]">BPM {readout.bpm}</span>
              <span className="text-[#cbd5e1]">SYNC {readout.sync}%</span>
            </div>
          </div>

          <div className="border-2 border-[#34d399]/45 bg-[#0b101d]/80 rounded-2xl p-6 pt-11 relative">
            <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full bg-[#34d399] ${reducedMotion ? '' : 'animate-pulse'}`} />
              <span className="text-[10px] font-mono text-[#34d399] tracking-widest">PULSE RING</span>
            </div>
            <div className="flex items-center justify-center h-[160px] relative">
              <div
                className="relative w-36 h-36 rounded-full border-2 border-[#34d399]/35 flex items-center justify-center"
                style={{
                  boxShadow: '0 0 36px rgba(52, 211, 153, 0.25)',
                }}
              >
                <div
                  className={`absolute inset-2 rounded-full border-2 border-transparent border-t-[#34d399] border-r-[#22d3ee]/60 ${
                    reducedMotion ? '' : 'animate-[spin_6s_linear_infinite]'
                  }`}
                />
                <div className="relative z-10 w-24 h-24 rounded-full bg-[#060911]/90 flex flex-col items-center justify-center border border-[#34d399]/45">
                  <span className="text-2xl font-bold text-[#34d399] leading-none">{readout.coherence}</span>
                  <span className="text-[9px] font-mono text-[#cbd5e1]/70 mt-1">HZ</span>
                </div>
              </div>
            </div>
            <p className="mt-2 text-[10px] text-[#cbd5e1]/80 font-mono text-center tracking-widest">BIO-RHYTHM COHERENCE</p>
          </div>
        </div>
      </div>

      <p className="relative z-10 mt-6 text-[10px] text-[#cbd5e1]/70 font-mono tracking-widest uppercase text-center">
        Arrow keys navigate nodes • reduced-motion disables pulse animation
      </p>
    </section>
  );
}

export default CyberneticInterface;
