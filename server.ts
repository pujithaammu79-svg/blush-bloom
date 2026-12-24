import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  handleAdminLogout,
  handleAdminSetup,
  handleAdminStatus,
  handleAdminVerify,
} from './api/_adminAuth';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '64kb' }));

// --- Admin Passcode Gate API ---
app.get('/api/admin/status', (req: Request, res: Response) => {
  handleAdminStatus(req, res);
});

app.post('/api/admin/setup', (req: Request, res: Response) => {
  void handleAdminSetup(req, res);
});

app.post('/api/admin/verify', (req: Request, res: Response) => {
  void handleAdminVerify(req, res);
});

app.post('/api/admin/logout', (req: Request, res: Response) => {
  handleAdminLogout(req, res);
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (req: Request, res: Response, next) => {
        if (req.path.startsWith('/api/')) {
          next();
          return;
        }
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Blush & Bloom server listening on port ${PORT}`);
  });
}

void startServer();
