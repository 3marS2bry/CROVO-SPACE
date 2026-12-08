import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

function blockInternalAistudioArtifacts(): Plugin {
  const isBlockedAsset = (urlPath: string) =>
    /\/assets\/aistudio\/.*\.(md|pdf)$/i.test(urlPath) ||
    urlPath.includes('t_41561cc2') ||
    urlPath.includes('550cdd07');

  return {
    name: 'crovo-block-internal-aistudio-artifacts',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const cleanUrl = (req.url || '').split('?')[0];
        if (isBlockedAsset(cleanUrl)) {
          res.statusCode = 404;
          res.end('Not Found');
          return;
        }
        next();
      });
    },
    closeBundle() {
      const aistudioOutDir = path.resolve(__dirname, 'dist/assets/aistudio');
      if (!fs.existsSync(aistudioOutDir)) return;
      for (const entry of fs.readdirSync(aistudioOutDir)) {
        if (/\.(md|pdf)$/i.test(entry) || entry.includes('t_41561cc2') || entry.includes('550cdd07')) {
          try {
            fs.unlinkSync(path.join(aistudioOutDir, entry));
          } catch {
            // Ignore cleanup failure
          }
        }
      }
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), blockInternalAistudioArtifacts()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    optimizeDeps: {
      include: ['pdf-lib', 'pdfjs-dist', 'lucide-react'],
    },
    server: {
      // Disable HMR WebSocket to prevent connection failure errors in preview iframe
      hmr: false as const,
      ws: false as const,
      watch: null,
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/')) {
              return 'react-vendor';
            }
            if (id.includes('node_modules/lucide-react/')) {
              return 'icons';
            }
            if (id.includes('node_modules/canvas-confetti/')) {
              return 'effects';
            }
            return undefined;
          },
        },
      },
    },
  };
});
