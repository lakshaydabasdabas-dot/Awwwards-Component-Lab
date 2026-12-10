'use client';

import { useEffect, useMemo, useState } from 'react';
import { Coffee, X, ArrowRight, Heart, ExternalLink, QrCode } from 'lucide-react';
import { BUY_ME_A_COFFEE_URL } from '../communityConfig';

interface BuyCoffeeModalProps {
  isOpen: boolean;
  onDismiss: () => void;
}

const BMC_BUTTON_SRCDOC = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <style>
      html, body {
        margin: 0;
        padding: 0;
        width: 100%;
        height: 100%;
        background: transparent;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        font-family: 'Cookie', ui-sans-serif, system-ui, sans-serif;
      }
      .bmc-btn-container {
        display: flex;
        justify-content: center;
        transform: scale(1.38);
        transform-origin: center;
      }
      .bmc-fallback {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        background: #FFDD00;
        color: #000000;
        border: 2px solid #000000;
        border-radius: 12px;
        padding: 12px 28px;
        font-size: 26px;
        font-weight: 700;
        text-decoration: none;
        box-shadow: 0 6px 20px rgba(255, 221, 0, 0.25);
      }
    </style>
  </head>
  <body>
    <script type="text/javascript" src="https://cdnjs.buymeacoffee.com/1.0.0/button.prod.min.js" data-name="bmc-button" data-slug="lakshay2078" data-color="#FFDD00" data-emoji="" data-font="Cookie" data-text="Buy me a coffee" data-outline-color="#000000" data-font-color="#000000" data-coffee-color="#ffffff"></script>
    <script>
      setTimeout(function () {
        if (!document.querySelector('.bmc-btn')) {
          var a = document.createElement('a');
          a.className = 'bmc-fallback';
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          a.href = 'https://buymeacoffee.com/lakshay2078';
          a.textContent = 'Buy me a coffee';
          document.body.appendChild(a);
        }
      }, 1500);
    </script>
  </body>
</html>`;

export function BuyCoffeeModal({ isOpen, onDismiss }: BuyCoffeeModalProps) {
  const [supportOption, setSupportOption] = useState<'website' | 'qr'>('website');
  const iframeDoc = useMemo(() => BMC_BUTTON_SRCDOC, []);

  useEffect(() => {
    if (!isOpen) return;
    setSupportOption('website');
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onDismiss]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="coffee-modal-title"
      data-testid="buy-coffee-modal"
      onClick={onDismiss}
    >
      <div
        className="relative w-full max-w-xl rounded-3xl border border-[#2e2e38] bg-gradient-to-b from-[#16161c] to-[#0f0f13] p-7 md:p-9 shadow-[0_24px_80px_rgba(0,0,0,0.85)] text-[#fafafa]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onDismiss}
          data-testid="close-coffee-modal"
          aria-label="Close support popup"
          className="absolute top-5 right-5 p-2 rounded-xl border border-[#2a2a33] bg-[#18181f] text-[#9ca3af] hover:text-[#fafafa] hover:border-[#4b5563] transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Prominent Free & Open Source Header */}
        <div className="pr-10">
          <div className="inline-flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-[0.2em] text-[#d9ff3f] mb-3">
            <Heart className="h-3.5 w-3.5 fill-[#d9ff3f]/25" />
            Awwwards Component Lab · 391 Components
          </div>
          <h2 id="coffee-modal-title" className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.08] text-[#fafafa]">
            <span className="text-[#d9ff3f]">100% Free</span> &amp; Open Source
          </h2>
          <p className="mt-3 text-sm sm:text-[15px] text-[#d1d5db] leading-relaxed">
            Every 3D scene, GLSL shader, Scroll animation, full TSX source, and AI API endpoint is completely free. Support with a coffee if it helps you — otherwise jump straight in.
          </p>
        </div>

        {/* Clean Support Option Switcher */}
        <div
          className="mt-6 grid grid-cols-2 gap-1.5 rounded-xl bg-[#09090b] p-1 border border-[#23232b]"
          role="tablist"
          aria-label="Support options"
        >
          <button
            type="button"
            role="tab"
            aria-selected={supportOption === 'website'}
            data-testid="coffee-tab-website"
            onClick={() => setSupportOption('website')}
            className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
              supportOption === 'website'
                ? 'bg-[#22222c] text-[#fafafa] border border-[#3b3b49] shadow-sm'
                : 'text-[#9ca3af] hover:text-[#fafafa]'
            }`}
          >
            <Coffee className="h-3.5 w-3.5 text-[#FFDD00]" />
            Visit Website
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={supportOption === 'qr'}
            data-testid="coffee-tab-qr"
            onClick={() => setSupportOption('qr')}
            className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
              supportOption === 'qr'
                ? 'bg-[#22222c] text-[#fafafa] border border-[#3b3b49] shadow-sm'
                : 'text-[#9ca3af] hover:text-[#fafafa]'
            }`}
          >
            <QrCode className="h-3.5 w-3.5 text-[#FFDD00]" />
            Scan QR Code
          </button>
        </div>

        <div className="mt-4 rounded-2xl border border-[#23232b] bg-[#0a0a0e] px-5 py-6 flex flex-col items-center justify-center min-h-[175px]">
          {supportOption === 'website' ? (
            <div className="w-full flex flex-col items-center gap-3.5">
              <iframe
                title="Buy me a coffee button"
                srcDoc={iframeDoc}
                sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
                className="w-full h-[98px] border-0 overflow-hidden bg-transparent"
                data-testid="bmc-button-frame"
              />
              <a
                href={BUY_ME_A_COFFEE_URL}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="coffee-support-link"
                onClick={onDismiss}
                className="inline-flex items-center gap-1.5 text-xs font-mono text-[#9ca3af] hover:text-[#FFDD00] transition-colors"
              >
                {BUY_ME_A_COFFEE_URL} <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3" data-testid="coffee-qr-panel">
              <div className="rounded-2xl bg-white p-3 shadow-lg">
                <img
                  src="/qr-code.png"
                  alt="Buy Me a Coffee QR Code for lakshay2078"
                  className="w-48 h-48 object-contain"
                />
              </div>
              <p className="text-xs text-[#9ca3af] font-mono">
                Scan with your phone camera · lakshay2078
              </p>
            </div>
          )}
        </div>

        <div className="mt-5">
          <button
            type="button"
            onClick={onDismiss}
            data-testid="coffee-continue-free"
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#2a2a33] bg-[#16161d] px-4 py-3 text-sm font-semibold text-[#e5e7eb] hover:bg-[#1e1e27] hover:text-[#fafafa] hover:border-[#4b5563] transition-colors"
          >
            Continue to Components (Free)
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
