import express from 'express';
import http from 'http';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import { initWebSocketServer } from './server/ws.js';
import { createAuthRouter } from './server/routes/auth.js';
import { createMessagesRouter } from './server/routes/messages.js';
import { createMediaRouter } from './server/routes/media.js';
import { createAdminRouter } from './server/routes/invites.js';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '20mb' }));
  app.use(express.urlencoded({ extended: true, limit: '20mb' }));

  // Create HTTP server
  const server = http.createServer(app);

  // Initialize WebSocket handler attached to HTTP server
  const broadcaster = initWebSocketServer(server);

  // Health check endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  // API Routes
  app.use('/api/auth', createAuthRouter());
  app.use('/api/messages', createMessagesRouter(broadcaster));
  app.use('/api/media', createMediaRouter());
  app.use('/api/admin', createAdminRouter());

  // Vite middleware or Production static files
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`🍯 Honey & Bee server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
