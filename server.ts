import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const BUZZERPANEL_API_URL = 'https://buzzerpanel.id/api/v2';
const PORT = Number(process.env.PORT) || 3000;
const SERVICES_CACHE_TTL_MS = 60 * 60 * 1000; // 1 jam sesuai rekomendasi dokumentasi API v2

interface CachedServicesState {
  data: unknown[] | null;
  fetchedAt: number | null;
}

const servicesCache: CachedServicesState = {
  data: null,
  fetchedAt: null,
};

function getApiKey(): string {
  return (process.env.BUZZERPANEL_API_KEY || '').trim();
}

function isNonEmptyString(val: unknown, maxLen: number): val is string {
  return typeof val === 'string' && val.trim().length > 0 && val.length <= maxLen;
}

function parseNumericIdList(input: unknown, maxCount = 100): string[] | null {
  if (typeof input === 'number' && Number.isInteger(input) && input > 0) {
    return [String(input)];
  }
  if (typeof input !== 'string') {
    return null;
  }
  const parts = input
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0 || parts.length > maxCount) {
    return null;
  }
  for (const part of parts) {
    if (!/^\d{1,18}$/.test(part)) {
      return null;
    }
  }
  return parts;
}

async function callBuzzerPanel(
  params: Record<string, string>,
  extraHeaders: Record<string, string> = {}
): Promise<{ httpStatus: number; data: unknown }> {
  const apiKey = getApiKey();
  if (!apiKey) {
    return {
      httpStatus: 503,
      data: {
        error: 'BUZZERPANEL_API_KEY belum dikonfigurasi di Secrets server.',
        code: 'API_KEY_MISSING',
      },
    };
  }

  const form = new URLSearchParams();
  form.set('key', apiKey);
  for (const [k, v] of Object.entries(params)) {
    form.set(k, v);
  }

  try {
    const response = await fetch(BUZZERPANEL_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'X-API-Key': apiKey,
        Accept: 'application/json',
        ...extraHeaders,
      },
      body: form.toString(),
      signal: AbortSignal.timeout(60_000),
    });

    const rawText = await response.text();
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = { error: `Respon API tidak valid (HTTP ${response.status})` };
    }

    if (response.status === 429) {
      return {
        httpStatus: 429,
        data:
          parsed && typeof parsed === 'object' && 'error' in parsed
            ? parsed
            : { error: 'Too many requests / Too many orders per minute' },
      };
    }

    if (response.status === 503) {
      return {
        httpStatus: 503,
        data:
          parsed && typeof parsed === 'object' && 'error' in parsed
            ? parsed
            : { error: 'Maintenance' },
      };
    }

    if (!response.ok && !(parsed && typeof parsed === 'object' && 'error' in parsed)) {
      return {
        httpStatus: response.status,
        data: { error: `Upstream HTTP ${response.status}` },
      };
    }

    return { httpStatus: response.status, data: parsed };
  } catch (err) {
    const message =
      err instanceof Error && err.name === 'TimeoutError'
        ? 'Koneksi ke BuzzerPanel API timeout setelah 60 detik. Periksa riwayat order sebelum mengulang dengan idempotency_key yang sama.'
        : 'Gagal terhubung ke server BuzzerPanel API v2.';
    return {
      httpStatus: 502,
      data: { error: message, code: 'UPSTREAM_ERROR' },
    };
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '256kb' }));

  // Health & API configuration status (never returns API key)
  app.get('/api/smm/health', (_req: Request, res: Response) => {
    res.json({
      configured: Boolean(getApiKey()),
      endpoint: BUZZERPANEL_API_URL,
      cachedServicesCount: servicesCache.data ? servicesCache.data.length : 0,
      cachedServicesAt: servicesCache.fetchedAt
        ? new Date(servicesCache.fetchedAt).toISOString()
        : null,
    });
  });

  // action=balance
  app.post('/api/smm/balance', async (_req: Request, res: Response) => {
    const result = await callBuzzerPanel({ action: 'balance' });
    res.status(result.httpStatus === 200 ? 200 : result.httpStatus).json(result.data);
  });

  // action=services (cached 1h unless forceRefresh: true)
  app.post('/api/smm/services', async (req: Request, res: Response) => {
    const forceRefresh = Boolean(req.body?.forceRefresh);
    const now = Date.now();

    if (
      !forceRefresh &&
      servicesCache.data &&
      servicesCache.fetchedAt &&
      now - servicesCache.fetchedAt < SERVICES_CACHE_TTL_MS
    ) {
      res.json({
        services: servicesCache.data,
        cached: true,
        fetchedAt: new Date(servicesCache.fetchedAt).toISOString(),
      });
      return;
    }

    const result = await callBuzzerPanel({ action: 'services' });
    if (Array.isArray(result.data)) {
      servicesCache.data = result.data;
      servicesCache.fetchedAt = now;
      res.json({
        services: result.data,
        cached: false,
        fetchedAt: new Date(now).toISOString(),
      });
      return;
    }

    res.status(result.httpStatus === 200 ? 400 : result.httpStatus).json(result.data);
  });

  // action=add
  app.post('/api/smm/order', async (req: Request, res: Response) => {
    const body = req.body ?? {};

    // Reject unsupported drip-feed parameters per API v2 doc
    if (body.runs !== undefined || body.interval !== undefined) {
      res.status(400).json({ error: 'Drip-feed (runs) is not supported' });
      return;
    }

    const serviceNum = Number(body.service);
    if (!Number.isInteger(serviceNum) || serviceNum <= 0) {
      res.status(400).json({ error: 'Parameter service wajib berupa ID layanan yang valid.' });
      return;
    }

    if (!isNonEmptyString(body.link, 500)) {
      res.status(400).json({ error: 'Parameter service dan link/data wajib diisi' });
      return;
    }

    const params: Record<string, string> = {
      action: 'add',
      service: String(serviceNum),
      link: body.link.trim(),
    };

    if (body.quantity !== undefined && body.quantity !== null && body.quantity !== '') {
      const qty = Number(body.quantity);
      if (!Number.isInteger(qty) || qty <= 0) {
        res.status(400).json({ error: 'Parameter quantity harus berupa angka bulat positif.' });
        return;
      }
      params.quantity = String(qty);
    }

    const optionalFields: Array<{ key: string; maxLen: number }> = [
      { key: 'comments', maxLen: 20000 },
      { key: 'usernames', maxLen: 20000 },
      { key: 'username', maxLen: 200 },
      { key: 'hashtags', maxLen: 1000 },
      { key: 'keywords', maxLen: 1000 },
      { key: 'media', maxLen: 500 },
      { key: 'groups', maxLen: 5000 },
      { key: 'answer_number', maxLen: 50 },
    ];

    for (const field of optionalFields) {
      const val = body[field.key];
      if (typeof val === 'string' && val.trim().length > 0) {
        if (val.length > field.maxLen) {
          res.status(400).json({ error: `Parameter ${field.key} melebihi batas panjang.` });
          return;
        }
        params[field.key] = val.trim();
      } else if (typeof val === 'number' && field.key === 'answer_number') {
        params[field.key] = String(val);
      }
    }

    const headers: Record<string, string> = {};
    if (typeof body.idempotency_key === 'string' && body.idempotency_key.trim().length > 0) {
      const idemKey = body.idempotency_key.trim();
      if (idemKey.length > 200) {
        res.status(400).json({ error: 'idempotency_key maksimal 200 karakter.' });
        return;
      }
      params.idempotency_key = idemKey;
      headers['X-Idempotency-Key'] = idemKey;
    }

    const result = await callBuzzerPanel(params, headers);
    const payload = result.data as Record<string, unknown>;
    if (payload && typeof payload === 'object' && 'error' in payload) {
      res.status(result.httpStatus >= 400 ? result.httpStatus : 400).json(payload);
      return;
    }

    res.json(payload);
  });

  // action=status
  app.post('/api/smm/status', async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const params: Record<string, string> = { action: 'status' };

    if (body.orders !== undefined && body.orders !== null && body.orders !== '') {
      const ids = parseNumericIdList(body.orders, 100);
      if (!ids) {
        res.status(400).json({ error: 'Parameter orders harus berisi 1-100 ID numerik dipisah koma.' });
        return;
      }
      params.orders = ids.join(',');
    } else if (body.order !== undefined && body.order !== null && body.order !== '') {
      const ids = parseNumericIdList(body.order, 1);
      if (!ids) {
        res.status(400).json({ error: 'Parameter order harus berupa ID order numerik.' });
        return;
      }
      params.order = ids[0];
    } else {
      res.status(400).json({ error: 'Isi parameter order atau orders.' });
      return;
    }

    const result = await callBuzzerPanel(params);
    res.status(result.httpStatus === 200 ? 200 : result.httpStatus).json(result.data);
  });

  // action=refill
  app.post('/api/smm/refill', async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const params: Record<string, string> = { action: 'refill' };

    if (body.orders !== undefined && body.orders !== null && body.orders !== '') {
      const ids = parseNumericIdList(body.orders, 100);
      if (!ids) {
        res.status(400).json({ error: 'Parameter orders harus berisi 1-100 ID numerik dipisah koma.' });
        return;
      }
      params.orders = ids.join(',');
    } else if (body.order !== undefined && body.order !== null && body.order !== '') {
      const ids = parseNumericIdList(body.order, 1);
      if (!ids) {
        res.status(400).json({ error: 'Parameter order harus berupa ID order numerik.' });
        return;
      }
      params.order = ids[0];
    } else {
      res.status(400).json({ error: 'Isi parameter order atau orders.' });
      return;
    }

    const result = await callBuzzerPanel(params);
    res.status(result.httpStatus === 200 ? 200 : result.httpStatus).json(result.data);
  });

  // action=refill_status
  app.post('/api/smm/refill-status', async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const params: Record<string, string> = { action: 'refill_status' };

    if (body.refills !== undefined && body.refills !== null && body.refills !== '') {
      const ids = parseNumericIdList(body.refills, 100);
      if (!ids) {
        res.status(400).json({ error: 'Parameter refills harus berisi 1-100 ID numerik dipisah koma.' });
        return;
      }
      params.refills = ids.join(',');
    } else if (body.refill !== undefined && body.refill !== null && body.refill !== '') {
      const ids = parseNumericIdList(body.refill, 1);
      if (!ids) {
        res.status(400).json({ error: 'Parameter refill harus berupa ID refill numerik.' });
        return;
      }
      params.refill = ids[0];
    } else {
      res.status(400).json({ error: 'Isi parameter refill atau refills.' });
      return;
    }

    const result = await callBuzzerPanel(params);
    res.status(result.httpStatus === 200 ? 200 : result.httpStatus).json(result.data);
  });

  // action=cancel
  app.post('/api/smm/cancel', async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const rawIds = body.orders ?? body.order;
    const ids = parseNumericIdList(rawIds, 100);
    if (!ids) {
      res.status(400).json({ error: 'Parameter orders harus berisi 1-100 ID numerik.' });
      return;
    }

    const result = await callBuzzerPanel({
      action: 'cancel',
      orders: ids.join(','),
    });
    res.status(result.httpStatus === 200 ? 200 : result.httpStatus).json(result.data);
  });

  const __filename = fileURLToPath(import.meta.url);
  const __dirname = path.dirname(__filename);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
