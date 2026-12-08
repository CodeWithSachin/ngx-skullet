import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  {
    path: '**',
    // Rendered per request, so every response can carry its own CSP nonce.
    renderMode: RenderMode.Server,
  },
];
