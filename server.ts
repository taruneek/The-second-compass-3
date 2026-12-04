import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import type { AddressInfo } from 'node:net';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer, type ViteDevServer } from 'vite';
import { createApp } from './server/app.ts';
import { serverResponseCache } from './server/cache.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SHUTDOWN_TIMEOUT_MS = 10_000;

async function startServer() {
  const isDev = process.env.NODE_ENV !== 'production';
  const app = createApp({ isDev });
  let vite: ViteDevServer | null = null;

  if (isDev) {
    vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(
      '/assets',
      express.static(path.join(distPath, 'assets'), {
        maxAge: '1y',
        immutable: true,
        index: false,
      })
    );
    app.use(
      express.static(distPath, {
        maxAge: '1h',
        setHeaders: (res, filePath) => {
          const baseName = path.basename(filePath);
          if (baseName === 'index.html' || baseName === 'sw.js') {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );
    app.get('*', (_req: Request, res: Response) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const rawPort = process.env.PORT;
  const parsedPort =
    rawPort !== undefined && rawPort !== '' ? Number(rawPort) : 3000;
  const PORT = Number.isFinite(parsedPort) && parsedPort >= 0 ? parsedPort : 3000;

  const server = app.listen(PORT, '0.0.0.0', () => {
    const addr = server.address() as AddressInfo | null;
    const listeningPort = addr?.port ?? PORT;
    console.log(
      `Second Compass server running at http://localhost:${listeningPort}`
    );
  });

  let shuttingDown = false;
  const shutdown = (signal: NodeJS.Signals) => {
    if (shuttingDown) {
      return;
    }
    shuttingDown = true;
    console.log(`Received ${signal}, shutting down gracefully...`);

    const forceTimer = setTimeout(() => {
      console.error('Forced shutdown after timeout waiting for active requests.');
      process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS);
    forceTimer.unref();

    server.close(async (closeErr) => {
      try {
        if (vite) {
          await vite.close();
        }
        if (typeof serverResponseCache.close === 'function') {
          await serverResponseCache.close();
        }
      } catch (err) {
        console.error('Error during shutdown cleanup:', err);
      } finally {
        clearTimeout(forceTimer);
        if (closeErr) {
          console.error('HTTP server close error:', closeErr);
          process.exit(1);
        }
        process.exit(0);
      }
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
