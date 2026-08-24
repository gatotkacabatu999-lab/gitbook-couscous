import express from 'express';
import dotenv from 'dotenv';
import pg from 'pg';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { normalizeDocumentState } from './src/data-store.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const port = process.env.PORT || 3000;

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

const { Pool } = pg;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL?.includes('sslmode=require') ? { rejectUnauthorized: false } : false
});

async function ensureDatabase() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS app_state (
        id TEXT PRIMARY KEY,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);
  } catch (error) {
    console.error('Database initialization failed:', error);
  }
}

export function getImgbbConfig() {
  const apiKey = process.env.IMGBB_API_KEY || '';

  return {
    enabled: Boolean(apiKey),
    apiKey,
    endpoint: 'https://api.imgbb.com/1/upload'
  };
}

app.get('/api/health', async (_req, res) => {
  try {
    const result = await pool.query('SELECT NOW()');
    res.json({ ok: true, time: result.rows[0].now });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

app.post('/api/imgbb-upload', async (req, res) => {
  try {
    const { image, imageUrl } = req.body || {};
    const { enabled, apiKey, endpoint } = getImgbbConfig();

    if (!enabled) {
      return res.status(503).json({ error: 'IMGBB API key belum dikonfigurasikan pada server.' });
    }

    const payload = typeof image === 'string' && image.trim() ? image.trim() : imageUrl;
    if (!payload || typeof payload !== 'string' || !payload.trim()) {
      return res.status(400).json({ error: 'Imej atau URL imej diperlukan.' });
    }

    const formBody = new URLSearchParams();
    formBody.append('key', apiKey);
    formBody.append('image', payload);

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: formBody.toString()
    });

    const responseText = await response.text();
    if (!response.ok) {
      throw new Error(responseText || 'IMGBB upload failed');
    }

    const json = JSON.parse(responseText || '{}');
    const uploadedUrl = json?.data?.url || json?.data?.display_url;

    if (!uploadedUrl) {
      throw new Error('IMGBB tidak mengembalikan URL imej yang sah.');
    }

    return res.json({ success: true, url: uploadedUrl });
  } catch (error) {
    console.error('IMGBB upload error:', error);
    return res.status(500).json({ error: error.message || 'IMGBB upload failed' });
  }
});

app.get('/api/docbook', async (_req, res) => {
  try {
    const result = await pool.query('SELECT data FROM app_state WHERE id = $1', ['docbook']);

    if (!result.rows[0]) {
      const defaultState = normalizeDocumentState({ pages: null, activeId: null });
      await pool.query('INSERT INTO app_state (id, data) VALUES ($1, $2)', ['docbook', JSON.stringify(defaultState)]);
      return res.json(defaultState);
    }

    res.json(result.rows[0].data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/docbook', async (req, res) => {
  try {
    const state = normalizeDocumentState(req.body || {});
    await pool.query(
      `INSERT INTO app_state (id, data) VALUES ($1, $2)
       ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`,
      ['docbook', JSON.stringify(state)]
    );
    res.json(state);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.use(express.static(path.join(__dirname, 'dist')));

export function isSpaRoute(pathname) {
  return typeof pathname === 'string' && !pathname.startsWith('/api');
}

app.get(/^(?!\/api(?:\/|$)).*/, (_req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

async function start() {
  await ensureDatabase();
  app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
  });
}

start();
