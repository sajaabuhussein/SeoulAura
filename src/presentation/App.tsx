import { BrowserRouter } from 'react-router';

import { ErrorBoundary } from './layout/ErrorBoundary.tsx';
import { OverlayProvider } from './overlays.tsx';
import { AppRoutes } from './routes.tsx';
import { ServicesProvider, type AppServices } from './services.tsx';

/** Router base path from Vite's `base` (`/SeoulAura/` becomes `/SeoulAura`). */
const BASENAME = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Application root: error boundary, services, overlays and the browser router. */
export function App({ services }: { readonly services: AppServices }) {
  return (
    <ErrorBoundary>
      <ServicesProvider services={services}>
        <OverlayProvider>
          <BrowserRouter basename={BASENAME}>
            <AppRoutes />
          </BrowserRouter>
        </OverlayProvider>
      </ServicesProvider>
    </ErrorBoundary>
  );
}
