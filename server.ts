import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'gifts.json');
const VALID_IDS = new Set(['box-1', 'box-2', 'box-3', 'box-4', 'box-5']);
const MAX_MESSAGE_LENGTH = 2000;

let cachedMessages: Record<string, string> = {};

async function loadMessagesFromDisk(): Promise<void> {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const raw = await fs.readFile(DATA_FILE, 'utf8');
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const clean: Record<string, string> = {};
      for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
        if (VALID_IDS.has(key) && typeof value === 'string' && value.trim().length > 0) {
          clean[key] = value.slice(0, MAX_MESSAGE_LENGTH);
        }
      }
      cachedMessages = clean;
    }
  } catch {
    cachedMessages = {};
  }
}

async function saveMessagesToDisk(messages: Record<string, string>): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpFile = `${DATA_FILE}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(messages, null, 2), 'utf8');
  await fs.rename(tmpFile, DATA_FILE);
}

async function startServer(): Promise<void> {
  await loadMessagesFromDisk();

  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/gifts', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ messages: cachedMessages });
  });

  app.put('/api/gifts/:boxId', async (req, res) => {
    const { boxId } = req.params;
    if (!VALID_IDS.has(boxId)) {
      res.status(400).json({ error: 'Caja inválida.' });
      return;
    }

    const rawMessage = req.body?.message;
    if (typeof rawMessage !== 'string') {
      res.status(400).json({ error: 'El mensaje debe ser texto.' });
      return;
    }

    const trimmed = rawMessage.trim().slice(0, MAX_MESSAGE_LENGTH);
    if (!trimmed) {
      res.status(400).json({ error: 'El mensaje no puede estar vacío.' });
      return;
    }

    cachedMessages = {
      ...cachedMessages,
      [boxId]: trimmed,
    };

    try {
      await saveMessagesToDisk(cachedMessages);
      res.json({ messages: cachedMessages });
    } catch (err) {
      console.error('Error saving gift message:', err);
      res.status(500).json({ error: 'No se pudo guardar el mensaje.' });
    }
  });

  app.delete('/api/gifts/:boxId', async (req, res) => {
    const { boxId } = req.params;
    if (!VALID_IDS.has(boxId)) {
      res.status(400).json({ error: 'Caja inválida.' });
      return;
    }

    const next = { ...cachedMessages };
    delete next[boxId];
    cachedMessages = next;

    try {
      await saveMessagesToDisk(cachedMessages);
      res.json({ messages: cachedMessages });
    } catch (err) {
      console.error('Error deleting gift message:', err);
      res.status(500).json({ error: 'No se pudo eliminar el mensaje.' });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
