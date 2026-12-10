import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  Zap,
  Eye,
  EyeOff,
  Scan,
  Copy,
  Download,
  AlertCircle,
  CheckCircle2,
  Settings,
} from 'lucide-react';

/**
 * COMP-009 — Cybernetic Interfaces
 *
 * A bio-digital hero opening fusing organic and synthetic UI: HUD targeting
 * reticles, neural interface readouts, pulse waveforms, glitch accents, and
 * cyberpunk neon (#00ffff, #ff00ff) over dark chrome. Keyboard accessible,
 * respects prefers-reduced-motion, idle/loading/empty/error states.
 */

interface Comp009Props {
  className?: string;
  headline?: string;
  subhead?: string;
  onInterfaceToggle?: (enabled: boolean) => void;
}

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia(REDUCED_MOTION_QUERY);
    const handler = () => setReduced(mql.matches);
    handler();
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, []);
  return reduced;
}

function LoadingState() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] text-center p-8">
      <div className="relative w-20 h-20">
        <svg className="w-full h-full" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="10" className="text-[#00ffff]/20" />
          <circle cx="12" cy="12" r="10" className="text-[#00ffff] animate-[spin_2s_linear_inverse_infinite]" />
        </svg>
      </div>
      <p className="mt-4 text-[#00ffff] font-mono text-sm tracking-widest uppercase">NEURAL LINK INITIALIZING…</p>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] text-center p-8 opacity-50">
      <Scan className="w-16 h-16 text-[#333] mb-4" />
      <h3 className="text-[#00ffff] font-mono font-bold mb-2">NO NEURAL DATA</h3>
      <p className="text-[#333] font-mono text-xs max-w-xs">Cybernetic interface awaiting biometric input.</p>
    </div>
  );
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] text-center p-8">
      <div className="w-16 h-16 rounded-full bg-[#ff00ff]/10 flex items-center justify-center mb-4">
        <AlertCircle className="w-8 h-8 text-[#ff00ff]" />
      </div>
      <h3 className="text-[#ff00ff] font-mono font-bold mb-2">INTERFACE FAULT</h3>
      <p className="text-[#333] font-mono text-xs max-w-xs mb-6">Neural handshake failed. Reconnect to restore HUD.</p>
      <button
        onClick={onRetry}
        className="px-6 py-3 border border-[#ff00ff] text-[#ff00ff] font-mono font-bold rounded hover:bg-[#ff00ff] hover:text-[#000000] transition-colors focus:outline-none focus:ring-2 focus:ring-[#ff00ff]"
      >
        RECONNECT
      </button>
    </div>
  );
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP_009_CyberneticInterfaces({
  className = '',
  headline = 'CYBERNETIC',
  subhead = 'Neural interface. Synthetic biology.',
  onInterfaceToggle,
}: Comp009Props) {
  const reducedMotion = usePrefersReducedMotion();
  const [status, setStatus] = useState<'idle' | 'loading' | 'empty' | 'error'>('idle');
  const [interfaceEnabled, setInterfaceEnabled] = useState(true);
  const [targetLocked, setTargetLocked] = useState(false);
  const [biometric, setBiometric] = useState({ heartRate: 72, sync: 88 });

  const toggleInterface = useCallback(() => {
    setInterfaceEnabled((prev) => {
      const next = !prev;
      onInterfaceToggle?.(next);
      return next;
    });
  }, [onInterfaceToggle]);

  const connectNeural = useCallback(() => {
    setStatus('loading');
    setTimeout(() => {
      setStatus('idle');
      setTargetLocked(true);
    }, 1400);
  }, []);

  // Simulated biometric pulse
  useEffect(() => {
    if (!interfaceEnabled || reducedMotion) return;
    const id = setInterval(() => {
      setBiometric((b) => ({
        heartRate: 60 + Math.floor(Math.random() * 40),
        sync: 70 + Math.floor(Math.random() * 30),
      }));
    }, 2000);
    return () => clearInterval(id);
  }, [interfaceEnabled, reducedMotion]);

  const handleStageCursorMove = (e: React.PointerEvent<HTMLElement>) => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    el.style.backgroundImage = `radial-gradient(540px circle at ${(nx * 100).toFixed(1)}% ${(ny * 100).toFixed(1)}%, rgba(217, 255, 63, 0.16), rgba(0, 212, 255, 0.08) 45%, transparent 75%)`;
    const rx = ((0.5 - ny) * 8).toFixed(2);
    const ry = ((nx - 0.5) * 10).toFixed(2);
    const tx = ((nx - 0.5) * 20).toFixed(1);
    const ty = ((ny - 0.5) * 16).toFixed(1);
    el.querySelectorAll<HTMLElement>(':scope > div, :scope > header, :scope > ul').forEach((child) => {
      if (getComputedStyle(child).position === 'fixed') return;
      child.style.transform = `perspective(1200px) rotateX(${rx}deg) rotateY(${ry}deg) translate3d(${tx}px, ${ty}px, 0)`;
      child.style.transition = 'transform 120ms ease-out';
    });
  };
  const handleStageCursorLeave = (e: React.PointerEvent<HTMLElement>) => {
    const el = e.currentTarget;
    el.style.backgroundImage = '';
    el.querySelectorAll<HTMLElement>(':scope > div, :scope > header, :scope > ul').forEach((child) => {
      child.style.transform = '';
      child.style.transition = 'transform 360ms ease-out';
    });
  };
  return (
    <section
      onPointerMove={handleStageCursorMove}
      onPointerLeave={handleStageCursorLeave}
      className={[
        'relative min-h-[70vh] w-full overflow-hidden bg-[#050505] text-[#00ffff] font-mono antialiased',
        className,
      ].join(' ')}
    >
      {/* Background HUD grid */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `
              linear-gradient(rgba(0,255,255,0.03) 1px, transparent 1px),
              linear-gradient(90deg, rgba(0,255,255,0.03) 1px, transparent 1px)
            `,
            backgroundSize: '40px 40px',
          }}
        ></div>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(0,255,255,0.04)_0%,transparent_50%)]" />
      </div>

      {status === 'loading' && <LoadingState />}
      {status === 'empty' && <EmptyState />}
      {status === 'error' && <ErrorState onRetry={connectNeural} />}

      {status !== 'loading' && status !== 'empty' && status !== 'error' && (
        <>
          {/* HUD reticle corners */}
          <div className="absolute top-6 left-6 w-24 h-24 border border-[#00ffff]/30" aria-hidden="true">
            <div className="absolute top-0 left-0 w-8 h-8 border-t border-l border-[#00ffff]" />
            <div className="absolute top-0 right-0 w-8 h-8 border-t border-r border-[#00ffff]" />
            <div className="absolute bottom-0 left-0 w-8 h-8 border-b border-l border-[#00ffff]" />
            <div className="absolute bottom-0 right-0 w-8 h-8 border-b border-r border-[#00ffff]" />
          </div>

          {/* Header / targeting bar */}
          <header className="relative z-10 px-6 pt-8 pb-4 md:px-12 md:pt-16">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8 md:mb-12">
              <div className="flex items-center gap-3 border-l-2 border-[#00ffff] pl-3">
                <div className="flex items-center gap-1">
                  <span className="w-1 h-4 bg-[#ff00ff] rounded" aria-hidden="true"></span>
                  <span className="w-1 h-4 bg-[#00ffff] rounded" aria-hidden="true"></span>
                </div>
                <span className="text-[#00ffff] font-bold tracking-widest text-xs uppercase">NEURAL_HUD</span>
              </div>
              <div className="flex items-center gap-6 text-[10px] border border-[#00ffff]/20 px-4 py-2 rounded bg-[#0a0a0a]/40">
                <div className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#00ffff] animate-pulse" aria-hidden="true"></span>
                  <span className="text-[#00ffff] font-bold">ONLINE</span>
                </div>
                <div className="flex items-center gap-1 border-l border-[#00ffff]/30 pl-2">
                  <Mic className="w-3 h-3 text-[#ff00ff]" aria-hidden="true" />
                  <span className="text-[#ff00ff] font-bold">VOICE ACTIVE</span>
                </div>
              </div>
            </div>
          </header>

          {/* Hero copy */}
          <div className="relative z-10 px-6 pb-16 md:px-12 md:pb-24">
            <div className="max-w-3xl">
              <p className="inline-flex items-center gap-2 px-3 py-1 rounded bg-[#00ffff]/10 text-[#00ffff] text-[10px] font-bold tracking-widest uppercase border border-[#00ffff]/20">
                <Scan className="w-3 h-3" aria-hidden="true" />
                Cybernetic Interface
              </p>
              <h1
                className="mt-6 md:mt-8 text-5xl md:text-7xl font-black tracking-tighter leading-none text-[#fafafa]"
                style={{ textTransform: 'uppercase' }}
              >
                {headline}
              </h1>
              <div className="mt-6 md:mt-8 h-px bg-[#00ffff]/20 relative overflow-hidden">
                <div
                  className="absolute left-0 top-0 h-full bg-[#00ffff] animate-[width_1.5s_ease-in-out_infinite_alternate]"
                  style={{ width: '55%' }}
                  aria-hidden="true"
                />
              </div>
              <p className="mt-6 md:mt-8 text-lg md:text-xl text-[#00ffff] leading-relaxed max-w-2xl">
                {subhead}
              </p>
              <div className="mt-10 md:mt-12 flex flex-wrap gap-4">
                <button
                  onClick={connectNeural}
                  className="px-8 py-4 border-2 border-[#00ffff] text-[#00ffff] font-bold tracking-widest uppercase bg-transparent hover:bg-[#00ffff] hover:text-[#000000] transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-[#00ffff] focus:ring-offset-2 focus:ring-offset-[#050505] shadow-[0_0_20px_rgba(0,255,255,0.3)] disabled:opacity-50 disabled:pointer-events-none"
                  aria-label="Establish neural link"
                >
                  <Zap className="w-4 h-4 mr-2" aria-hidden="true" />
                  ESTABLISH LINK
                </button>
                <button
                  onClick={toggleInterface}
                  className="px-8 py-4 border-2 border-[#ff00ff] text-[#ff00ff] font-bold tracking-widest uppercase bg-transparent hover:bg-[#ff00ff] hover:text-[#000000] transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-[#ff00ff] focus:ring-offset-2 focus:ring-offset-[#050505]"
                  aria-label={interfaceEnabled ? 'Disable interface' : 'Enable interface'}
                >
                  {interfaceEnabled ? <MicOff className="w-4 h-4 mr-2" /> : <Mic className="w-4 h-4 mr-2" />}
                  {interfaceEnabled ? 'DISABLE HUD' : 'ENABLE HUD'}
                </button>
              </div>
            </div>
          </div>

          {/* Biometric / interface panel */}
          <div className="relative z-10 px-6 pb-20 md:px-12 md:pb-24">
            <div className="border border-[#00ffff]/20 bg-[#0a0a0a]/40 rounded-2xl p-6 md:p-10 shadow-[0_0_40px_rgba(0,255,255,0.08)] relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4" aria-hidden="true">
                <div className="w-16 h-16 rounded-full border border-[#00ffff]/20 flex items-center justify-center">
                  <Eye className="w-6 h-6 text-[#00ffff]/50" />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-4 rounded-xl border border-[#00ffff]/10 bg-[#050505]/60">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] text-[#00ffff]/60 font-bold uppercase">HEART RATE</span>
                    <span className="w-2 h-2 rounded-full bg-[#ff00ff] animate-pulse" aria-hidden="true"></span>
                  </div>
                  <div className="text-3xl font-black text-[#00ffff]">{biometric.heartRate}</div>
                  <div className="text-[10px] text-[#333] mt-1">BPM · NEURAL SYNC</div>
                </div>
                <div className="p-4 rounded-xl border border-[#00ffff]/10 bg-[#050505]/60">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] text-[#00ffff]/60 font-bold uppercase">SYNC RATE</span>
                    <span className="w-2 h-2 rounded-full bg-[#00ffff] animate-pulse" aria-hidden="true"></span>
                  </div>
                  <div className="text-3xl font-black text-[#00ffff]">{biometric.sync}%</div>
                  <div className="text-[10px] text-[#333] mt-1">COGNITIVE LOAD</div>
                </div>
                <div className="p-4 rounded-xl border border-[#00ffff]/10 bg-[#050505]/60">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] text-[#00ffff]/60 font-bold uppercase">TARGET</span>
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: targetLocked ? '#00ff00' : '#ff00ff' }} aria-hidden="true"></span>
                  </div>
                  <div className="text-3xl font-black" style={{ color: targetLocked ? '#00ff00' : '#ff00ff' }}>
                    {targetLocked ? 'LOCKED' : 'SCAN'}
                  </div>
                  <div className="text-[10px] text-[#333] mt-1">BIOMETRIC TARGET</div>
                </div>
              </div>
              <div className="mt-8 pt-6 border-t border-[#00ffff]/10 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-[10px] text-[#00ffff]/60 font-bold uppercase">STATUS</span>
                  <span className={`text-xs font-bold ${interfaceEnabled ? 'text-[#00ffff]' : 'text-[#ff00ff]'}`}>
                    {interfaceEnabled ? 'ACTIVE' : 'STANDBY'}
                  </span>
                </div>
                <button
                  onClick={connectNeural}
                  className="text-[10px] font-bold text-[#00ffff] hover:text-[#00ff00] transition-colors focus:outline-none underline decoration-[#00ffff]/30 decoration-underline hover:decoration-[#00ffff]"
                  aria-label="Refresh biometrics"
                >
                  <Download className="w-3 h-3 mr-1" aria-hidden="true" />
                  REFRESH READOUT
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

COMP_009_CyberneticInterfaces.displayName = 'COMP_009_CyberneticInterfaces';
