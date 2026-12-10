/// <reference types="vite/client" />
import React, { useEffect, useRef, useState } from 'react';
import { extractReactComponent, releaseWebGLContexts, resolveModuleLoader } from './resolveComponent';
import { InteractionStageDriver } from './components/InteractionStageDriver';
import type { InteractionMode } from '../registry/schema';

declare global {
  interface Window {
    __PREVIEW_ERROR__?: string | null;
  }
}

class PreviewRouteBoundary extends React.Component<
  { sourcePath: string; children: React.ReactNode },
  { error: string | null }
> {
  state = { error: null as string | null };

  static getDerivedStateFromError(err: Error) {
    const msg = err?.message || 'Component threw while rendering';
    window.__PREVIEW_ERROR__ = msg;
    return { error: msg };
  }

  render() {
    if (this.state.error) {
      return (
        <div data-preview-error="true" className="min-h-screen flex items-center justify-center bg-[#09090b] text-[#ff6b6b] p-8 font-mono text-sm">
          {this.state.error}
        </div>
      );
    }
    return this.props.children;
  }
}

export function PreviewFrame({
  sourcePath,
  mode = 'cursor',
}: {
  sourcePath: string;
  mode?: InteractionMode;
}) {
  const [Loaded, setLoaded] = useState<React.ComponentType<Record<string, unknown>> | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => releaseWebGLContexts(stageRef.current), [sourcePath, Loaded]);

  useEffect(() => {
    window.__PREVIEW_ERROR__ = null;
    const onError = (e: ErrorEvent) => {
      const msg = e.message || String(e.error || 'Window error');
      window.__PREVIEW_ERROR__ = msg;
      setErr(msg);
    };
    const onRej = (e: PromiseRejectionEvent) => {
      const msg = e.reason instanceof Error ? e.reason.message : String(e.reason || 'Unhandled rejection');
      window.__PREVIEW_ERROR__ = msg;
      setErr(msg);
    };
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRej);

    let active = true;
    const loader = resolveModuleLoader(sourcePath);
    if (!loader) {
      const msg = `Module not found: ${sourcePath}`;
      window.__PREVIEW_ERROR__ = msg;
      setErr(msg);
      return () => {
        window.removeEventListener('error', onError);
        window.removeEventListener('unhandledrejection', onRej);
      };
    }
    loader()
      .then((mod) => {
        if (!active) return;
        const comp = extractReactComponent(mod);
        if (comp) setLoaded(() => comp);
        else {
          const msg = `No React component export found in ${sourcePath}`;
          window.__PREVIEW_ERROR__ = msg;
          setErr(msg);
        }
      })
      .catch((e: unknown) => {
        if (!active) return;
        const msg = e instanceof Error ? e.message : String(e);
        window.__PREVIEW_ERROR__ = msg;
        setErr(msg);
      });

    return () => {
      active = false;
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRej);
    };
  }, [sourcePath]);

  if (err) {
    return (
      <div data-preview-error="true" className="min-h-screen flex items-center justify-center bg-[#09090b] text-[#ff6b6b] p-8 font-mono text-sm">
        {err}
      </div>
    );
  }
  if (!Loaded) {
    return <div data-preview-loading="true" className="min-h-screen w-full" />;
  }
  const categoryMatch = sourcePath.match(/(\d{2}-[^/]+)/)?.[1];
  return (
    <PreviewRouteBoundary sourcePath={sourcePath}>
      <div ref={stageRef} data-preview-ready="true" data-preview-path={sourcePath} className="min-h-screen w-full overflow-x-clip">
        <InteractionStageDriver mode={mode} category={categoryMatch}>
          <Loaded />
        </InteractionStageDriver>
      </div>
    </PreviewRouteBoundary>
  );
}
