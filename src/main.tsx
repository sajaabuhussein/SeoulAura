import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { composeProduction, isStartupError } from './compose.ts';
import { logError } from './data/log.ts';
import { App } from './presentation/App.tsx';
import './presentation/styles/index.css';

const container = document.getElementById('root');
if (!container) {
  throw new Error('Root element #root is missing from index.html');
}
const root = createRoot(container);

// The `visual` mode (comparison against the design, tests/visual) swaps in fixture data. The
// condition is a build-time constant, so production bundles contain neither branch nor chunk.
const services =
  import.meta.env.MODE === 'visual'
    ? await import('./visual/services.ts').then((module) => module.composeVisual(location.pathname))
    : await composeProduction();

if (isStartupError(services)) {
  logError('startup_failed', { reason: services.code });
  root.render(
    <main style={{ padding: 32, fontFamily: 'sans-serif' }}>
      <h1>Seoul Aura</h1>
      <p>The shop could not load. Please reload the page.</p>
    </main>,
  );
} else {
  root.render(
    <StrictMode>
      <App services={services} />
    </StrictMode>,
  );
}
