'use client';

import { useEffect, useState } from 'react';
import { X, Sparkles, Check, Copy, ExternalLink, Send, Code2, Database } from 'lucide-react';
import { CATEGORIES } from '../types';
import { COMMUNITY_IDEAS_KEY, GITHUB_REPO_URL, IDEAS_API_URL, type CommunityIdea } from '../communityConfig';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function loadLocalSubmissions(): CommunityIdea[] {
  try {
    const raw = localStorage.getItem(COMMUNITY_IDEAS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalSubmissions(next: CommunityIdea[]) {
  try {
    localStorage.setItem(COMMUNITY_IDEAS_KEY, JSON.stringify(next.slice(0, 20)));
  } catch {
    // ignore storage quota errors
  }
}

export function ShareModal({ isOpen, onClose }: ShareModalProps) {
  const [title, setTitle] = useState('');
  const [mode, setMode] = useState<'cursor' | 'scroll' | 'both'>('cursor');
  const [category, setCategory] = useState('01-heroes');
  const [concept, setConcept] = useState('');
  const [code, setCode] = useState('');
  const [author, setAuthor] = useState('');
  const [items, setItems] = useState<CommunityIdea[]>([]);
  const [storageMode, setStorageMode] = useState<'loading' | 'remote' | 'local'>('loading');
  const [submitting, setSubmitting] = useState(false);
  const [expandedCodeId, setExpandedCodeId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [submittedNote, setSubmittedNote] = useState('');
  const [errorNote, setErrorNote] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setItems(loadLocalSubmissions());
    setSubmittedNote('');
    setErrorNote('');
    setExpandedCodeId(null);
    setStorageMode('loading');

    const ac = new AbortController();
    fetch(IDEAS_API_URL, { signal: ac.signal, headers: { Accept: 'application/json' } })
      .then(async (res) => {
        const ct = res.headers.get('content-type') || '';
        if (!res.ok || !ct.includes('application/json')) {
          throw new Error('offline');
        }
        const data = (await res.json()) as { configured?: boolean; items?: CommunityIdea[] };
        if (!data.configured || !Array.isArray(data.items)) {
          throw new Error('unconfigured');
        }
        if (!ac.signal.aborted) {
          setItems(data.items);
          setStorageMode('remote');
        }
      })
      .catch((err) => {
        if (!ac.signal.aborted && err?.name !== 'AbortError') {
          setStorageMode('local');
        }
      });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      ac.abort();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedId(key);
      setTimeout(() => setCopiedId(null), 1800);
    }).catch(() => {});
  };

  const formatMarkdown = (sub: CommunityIdea) => {
    const base = `### Component Submission: ${sub.title}\n- Category: ${sub.category}\n- Interaction Mode: ${sub.mode}\n- Credit: ${sub.author || '@contributor'}\n\n${sub.concept}`;
    return sub.code?.trim()
      ? `${base}\n\n\`\`\`tsx\n${sub.code.trim()}\n\`\`\``
      : base;
  };

  const activeIssueHref = (() => {
    const draftTitle = title.trim() || items[0]?.title || 'New Component Idea / Code';
    const draftBody = concept.trim() || code.trim()
      ? formatMarkdown({
          id: 'draft',
          title: draftTitle,
          mode,
          category,
          concept: concept.trim() || 'Shared component TSX code',
          code: code.trim() || undefined,
          author: author.trim() || '@contributor',
          createdAt: '',
        })
      : items[0]
        ? formatMarkdown(items[0])
        : 'Share your effect idea or paste TSX code and your @handle for showcase credit.';
    return `${GITHUB_REPO_URL}/issues/new?title=${encodeURIComponent(`[Community] ${draftTitle}`)}&body=${encodeURIComponent(draftBody)}`;
  })();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const cleanTitle = title.trim();
    const cleanConcept = concept.trim();
    const cleanCode = code.trim();
    if (!cleanTitle || (!cleanConcept && !cleanCode)) return;

    setSubmitting(true);
    setErrorNote('');
    setSubmittedNote('');

    const payload = {
      title: cleanTitle,
      mode,
      category,
      concept: cleanConcept || 'Shared TSX component code.',
      code: cleanCode || undefined,
      author: author.trim() || '@contributor',
    };

    try {
      const res = await fetch(IDEAS_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      const ct = res.headers.get('content-type') || '';
      const data = ct.includes('application/json') ? await res.json() : null;

      if (res.status === 400 && data?.error) {
        setErrorNote(String(data.error));
        return;
      }

      if (res.ok && data?.item) {
        const saved = data.item as CommunityIdea;
        setItems((prev) => [saved, ...prev.filter((p) => p.id !== saved.id)].slice(0, 100));
        setStorageMode('remote');
        copyText('submitted', formatMarkdown(saved));
        setSubmittedNote('Published live! Every visitor can now view your idea card.');
        setTitle('');
        setConcept('');
        setCode('');
        return;
      }
      throw new Error('fallback');
    } catch {
      const localItem: CommunityIdea = {
        id: `sub-${Date.now()}`,
        ...payload,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      const next = [localItem, ...items].slice(0, 20);
      setItems(next);
      setStorageMode('local');
      saveLocalSubmissions(next);
      copyText('submitted', formatMarkdown(localItem));
      setSubmittedNote('Saved locally (configure MONGODB_URI in server env to publish for everyone).');
      setTitle('');
      setConcept('');
      setCode('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[115] flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Share Idea"
      data-testid="share-modal"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-hidden rounded-2xl border border-[#2a2a33] bg-[#121216] text-[#fafafa] flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[#2a2a33] bg-[#0d0d11]">
          <div>
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-5 w-5 text-[#d9ff3f]" />
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#fafafa]">Share Idea</h2>
            </div>
            <p className="text-sm sm:text-[15px] text-[#d1d5db] mt-2 leading-relaxed">
              Share an effect idea, paste your TSX component code, or open a PR. Ideas appear below for everyone while curated entries join the main showcase with your <code className="text-[#d9ff3f] font-semibold">@handle</code> credit.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Share Idea dialog"
            className="shrink-0 p-1.5 rounded-lg border border-[#2a2a33] bg-[#18181f] text-[#9ca3af] hover:text-[#fafafa]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                required
                maxLength={100}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Component / Idea title (e.g. Liquid Warp Card)"
                className="rounded-lg border border-[#2a2a33] bg-[#09090b] px-3 py-2 text-xs text-[#fafafa] placeholder:text-[#6b7280] focus:outline-none focus:border-[#d9ff3f]"
              />
              <input
                maxLength={60}
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Your credit handle or URL (e.g. @alex)"
                className="rounded-lg border border-[#2a2a33] bg-[#09090b] px-3 py-2 text-xs text-[#fafafa] placeholder:text-[#6b7280] focus:outline-none focus:border-[#d9ff3f]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="rounded-lg border border-[#2a2a33] bg-[#09090b] px-3 py-2 text-xs text-[#fafafa]"
              >
                {Object.entries(CATEGORIES).map(([id, label]) => (
                  <option key={id} value={id}>{label}</option>
                ))}
              </select>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as 'cursor' | 'scroll' | 'both')}
                className="rounded-lg border border-[#2a2a33] bg-[#09090b] px-3 py-2 text-xs text-[#fafafa]"
              >
                <option value="cursor">Cursor Movement</option>
                <option value="scroll">Scroll Choreography</option>
                <option value="both">Cursor + Scroll</option>
              </select>
            </div>

            <textarea
              required={!code.trim()}
              maxLength={1500}
              rows={2}
              value={concept}
              onChange={(e) => setConcept(e.target.value)}
              placeholder="Idea / interaction description (what moves on cursor/scroll, shaders, 3D or card layout)..."
              className="w-full rounded-lg border border-[#2a2a33] bg-[#09090b] px-3 py-2 text-xs text-[#fafafa] placeholder:text-[#6b7280] focus:outline-none focus:border-[#d9ff3f]"
            />

            <textarea
              maxLength={25000}
              rows={5}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Paste your React/TSX component code (optional — if sharing 3D/cards, add // <----3D-DESIGN OF YOUR CHOICE-----> or // <----INSERT YOUR CARD DESIGN----->)"
              className="w-full rounded-lg border border-[#2a2a33] bg-[#09090b] px-3 py-2 font-mono text-xs text-[#67e8f9] placeholder:text-[#6b7280] focus:outline-none focus:border-[#d9ff3f]"
            />

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="submit"
                disabled={submitting}
                data-testid="submit-share-btn"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#d9ff3f] px-4 py-2 text-xs font-bold text-[#09090b] hover:bg-[#ebff85] disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" />
                {submitting ? 'Sharing…' : 'Share Idea'}
              </button>
              {GITHUB_REPO_URL && (
                <>
                  <a
                    href={activeIssueHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="github-issue-link"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#fafafa] px-3.5 py-2 text-xs font-bold text-[#09090b] hover:bg-[#e4e4e7] transition-colors"
                  >
                    Open GitHub Issue <ExternalLink className="h-3 w-3" />
                  </a>
                  <a
                    href={`${GITHUB_REPO_URL}/pulls`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#4b5563] bg-[#1e1e26] px-3.5 py-2 text-xs font-semibold text-[#fafafa] hover:border-[#67e8f9] hover:text-[#67e8f9] transition-colors"
                  >
                    Submit PR <ExternalLink className="h-3 w-3" />
                  </a>
                </>
              )}
              {submittedNote && <span className="text-xs text-[#67e8f9]">{submittedNote}</span>}
              {errorNote && <span className="text-xs text-rose-400">{errorNote}</span>}
            </div>
          </form>

          <div className="border-t border-[#2a2a33] pt-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#9ca3af]">
                Community Ideas ({items.length})
              </h3>
              <span
                data-testid="ideas-sync-badge"
                className={`inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                  storageMode === 'remote'
                    ? 'border-[#d9ff3f]/40 bg-[#d9ff3f]/10 text-[#d9ff3f]'
                    : 'border-[#2a2a33] bg-[#18181f] text-[#9ca3af]'
                }`}
              >
                <Database className="h-2.5 w-2.5" />
                {storageMode === 'remote'
                  ? 'Shared via MongoDB'
                  : storageMode === 'loading'
                    ? 'Syncing…'
                    : 'Local Preview'}
              </span>
            </div>

            {items.length === 0 ? (
              <p className="text-xs text-[#6b7280] py-2">
                No shared ideas yet — submit the first concept or TSX snippet above.
              </p>
            ) : (
              items.map((item) => {
                const isCodeOpen = expandedCodeId === item.id;
                const catLabel = CATEGORIES[item.category as keyof typeof CATEGORIES] ?? item.category;
                return (
                  <div key={item.id} className="rounded-xl border border-[#2a2a33] bg-[#09090b] p-3 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-[#fafafa]">{item.title}</span>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#d9ff3f]/10 text-[#d9ff3f]">{item.mode}</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#18181f] text-[#d1d5db]">{catLabel}</span>
                          {item.code && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#00d4ff]/15 text-[#67e8f9]">
                              TSX ({item.code.split('\n').length}L)
                            </span>
                          )}
                          <span className="text-[10px] text-[#9ca3af]">by {item.author}</span>
                          {item.createdAt && <span className="text-[10px] text-[#6b7280]">{item.createdAt}</span>}
                        </div>
                        <p className="text-xs text-[#9ca3af] mt-1 whitespace-pre-wrap break-words">{item.concept}</p>
                      </div>
                      <div className="shrink-0 flex items-center gap-2.5">
                        {item.code && (
                          <button
                            type="button"
                            onClick={() => setExpandedCodeId(isCodeOpen ? null : item.id)}
                            className="text-[11px] text-[#67e8f9] hover:underline flex items-center gap-1"
                          >
                            <Code2 className="h-3 w-3" />
                            {isCodeOpen ? 'Hide TSX' : 'View TSX'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => copyText(item.id, formatMarkdown(item))}
                          className="text-[11px] text-[#d9ff3f] hover:underline flex items-center gap-1"
                        >
                          {copiedId === item.id ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                          {copiedId === item.id ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                    </div>
                    {item.code && isCodeOpen && (
                      <pre className="rounded-lg border border-[#2a2a33] bg-[#121216] p-3 text-[11px] font-mono text-[#67e8f9] overflow-x-auto max-h-64 whitespace-pre">
                        <code>{item.code}</code>
                      </pre>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
