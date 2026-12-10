'use client';

import { useEffect, useState } from 'react';
import { X, Terminal, Check, Copy } from 'lucide-react';

interface ApiModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ApiModal({ isOpen, onClose }: ApiModalProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setCopiedKey(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    }).catch(() => {});
  };

  const aiPromptText = `Use ${origin}/llms.txt and fetch ${origin}/api/components.json to find a 90+ component matching my layout, then fetch ${origin}/api/r/<COMP-ID>.json for the complete TSX source and helper files.`;

  return (
    <div
      className="fixed inset-0 z-[115] flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
      aria-label="API endpoints"
      data-testid="api-modal"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-[#2a2a33] bg-[#121216] text-[#fafafa] flex flex-col shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#2a2a33] bg-[#0d0d11]">
          <div className="flex items-center gap-2.5">
            <Terminal className="h-4 w-4 text-[#67e8f9]" />
            <h2 className="text-base font-bold tracking-tight">API</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close API dialog"
            className="p-1.5 rounded-lg border border-[#2a2a33] bg-[#18181f] text-[#9ca3af] hover:text-[#fafafa]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto max-h-[82vh]">
          <p className="text-xs text-[#9ca3af] leading-relaxed">
            Public read-only JSON endpoints bundled with every deploy (zero API keys required). AI agents and CLI tools can search all 391 components and pull runnable TSX + dependencies in one request.
          </p>

          <div className="space-y-2.5 text-xs font-mono">
            {[
              ['LLM Directory', '/llms.txt'],
              ['Catalog Index (all 391)', '/api/components.json'],
              ['Component Bundle (with helper files)', '/api/r/COMP-020.json'],
            ].map(([label, path]) => (
              <div key={path} className="rounded-xl border border-[#2a2a33] bg-[#09090b] p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-sans text-[11px] text-[#9ca3af]">{label}</div>
                  <div className="text-[#67e8f9] truncate">{origin}{path}</div>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(path, `${origin}${path}`)}
                  className="shrink-0 px-2.5 py-1 rounded bg-[#18181f] border border-[#2a2a33] text-[#d1d5db] hover:text-[#fafafa]"
                >
                  {copiedKey === path ? 'Copied' : 'Copy URL'}
                </button>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-[#2a2a33] bg-[#09090b] p-3.5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#9ca3af]">Copy-Paste Prompt for AI Agents</span>
              <button
                type="button"
                onClick={() => copyText('prompt', aiPromptText)}
                className="text-xs font-semibold text-[#d9ff3f] flex items-center gap-1"
              >
                {copiedKey === 'prompt' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                {copiedKey === 'prompt' ? 'Copied' : 'Copy Prompt'}
              </button>
            </div>
            <pre className="text-xs font-mono text-[#d1d5db] whitespace-pre-wrap leading-relaxed">{aiPromptText}</pre>
          </div>
        </div>
      </div>
    </div>
  );
}
