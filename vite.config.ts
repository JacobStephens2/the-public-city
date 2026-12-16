import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { createApiMiddleware } from './src/server/apiMiddleware';

function phillyApiPlugin(): Plugin {
  const middleware = createApiMiddleware();
  return {
    name: 'philly-api-middleware',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        void middleware(req, res, next);
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        void middleware(req, res, next);
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), phillyApiPlugin()],
});
