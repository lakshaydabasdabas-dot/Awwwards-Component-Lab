import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tokens.css';
import './styles/animations.css';
import { ShowcaseApp } from './showcase/App';
import { PreviewFrame } from './showcase/PreviewFrame';
import type { InteractionMode } from './registry/schema';

const params = new URLSearchParams(window.location.search);
const previewPath = params.get('preview');
const rawMode = params.get('mode');
const previewMode: InteractionMode = rawMode === 'scroll' ? 'scroll' : 'cursor';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {previewPath ? <PreviewFrame sourcePath={previewPath} mode={previewMode} /> : <ShowcaseApp />}
  </StrictMode>,
);
