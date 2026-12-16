import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { createLlmApiMiddleware } from './src/llm/serverMiddleware';

function phillyLlmPlugin(): Plugin {
  return {
    name: 'philly-llm-middleware',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        void createLlmApiMiddleware()(req, res, next);
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), phillyLlmPlugin()],
});
