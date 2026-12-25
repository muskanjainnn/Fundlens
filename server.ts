import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const MFAPI_BASE = 'https://api.mfapi.in';
const UPSTREAM_TIMEOUT_MS = 15000;
const CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 250;

interface CacheEntry {
  body: string;
  contentType: string;
  expiresAt: number;
}

const responseCache = new Map<string, CacheEntry>();

function getCached(key: string): CacheEntry | null {
  const entry = responseCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    responseCache.delete(key);
    return null;
  }
  return entry;
}

function setCached(key: string, body: string, contentType: string): void {
  if (responseCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey) responseCache.delete(oldestKey);
  }
  responseCache.set(key, {
    body,
    contentType,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });
}

// Basic production hardening headers
app.disable('x-powered-by');
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

async function proxyMfApi(targetUrl: string, res: Response): Promise<void> {
  const cached = getCached(targetUrl);
  if (cached) {
    res.status(200);
    res.setHeader('Content-Type', cached.contentType);
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.setHeader('X-Cache', 'HIT');
    res.send(cached.body);
    return;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  try {
    const upstream = await fetch(targetUrl, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'FundLens/1.0 (+public-mutual-fund-research)',
      },
    });

    const contentType = upstream.headers.get('content-type') || 'application/json; charset=utf-8';
    const bodyText = await upstream.text();

    if (!upstream.ok) {
      res.status(upstream.status);
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      if (contentType.includes('application/json')) {
        res.send(bodyText);
      } else {
        res.json({
          error: `Upstream MFAPI returned HTTP ${upstream.status}. Please retry shortly.`,
        });
      }
      return;
    }

    // Validate JSON payload so HTML error pages never reach the frontend
    try {
      JSON.parse(bodyText);
    } catch {
      res.status(502).setHeader('Cache-Control', 'no-store').json({
        error: 'MFAPI returned an invalid non-JSON response. Please retry.',
      });
      return;
    }

    setCached(targetUrl, bodyText, 'application/json; charset=utf-8');
    res.status(200);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.setHeader('X-Cache', 'MISS');
    res.send(bodyText);
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    res.status(isAbort ? 504 : 502).setHeader('Cache-Control', 'no-store').json({
      error: isAbort
        ? 'The MFAPI upstream service timed out. Please retry.'
        : 'Unable to reach MFAPI upstream service. Please retry.',
    });
  } finally {
    clearTimeout(timer);
  }
}

// Health check endpoint for production hosting platforms
app.get('/api/health', (_req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({
    status: 'ok',
    service: 'fundlens',
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// Live server-side search proxy: GET /api/mf/search?q={encodedSearchTerm}
app.get('/api/mf/search', async (req: Request, res: Response) => {
  const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (!rawQuery) {
    res.status(200).json([]);
    return;
  }
  if (rawQuery.length > 150) {
    res.status(400).json({ error: 'Search query is too long.' });
    return;
  }
  const encoded = encodeURIComponent(rawQuery);
  await proxyMfApi(`${MFAPI_BASE}/mf/search?q=${encoded}`, res);
});

// Paginated scheme directory proxy: GET /api/mf?limit=100&offset=0
app.get('/api/mf', async (req: Request, res: Response) => {
  const limitRaw = typeof req.query.limit === 'string' ? Number.parseInt(req.query.limit, 10) : NaN;
  const offsetRaw =
    typeof req.query.offset === 'string' ? Number.parseInt(req.query.offset, 10) : NaN;

  if (Number.isFinite(limitRaw) && Number.isFinite(offsetRaw)) {
    const limit = Math.max(1, Math.min(500, limitRaw));
    const offset = Math.max(0, offsetRaw);
    await proxyMfApi(`${MFAPI_BASE}/mf?limit=${limit}&offset=${offset}`, res);
    return;
  }

  await proxyMfApi(`${MFAPI_BASE}/mf`, res);
});

// Individual scheme metadata + NAV history proxy: GET /api/mf/:schemeCode
app.get('/api/mf/:schemeCode', async (req: Request, res: Response) => {
  const schemeCode = req.params.schemeCode;
  if (!/^\d{1,12}$/.test(schemeCode)) {
    res.status(400).json({ error: 'Invalid scheme code. Must be numeric.' });
    return;
  }
  await proxyMfApi(`${MFAPI_BASE}/mf/${schemeCode}`, res);
});

// Unknown /api/* routes always return JSON 404 (never index.html)
app.all('/api/*', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found.' });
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
    const indexHtmlPath = path.join(distDir, 'index.html');
    if (!fs.existsSync(indexHtmlPath)) {
      throw new Error(
        `Production build not found at ${indexHtmlPath}. Run "npm run build" before starting in production mode.`
      );
    }

    // Long-term immutable cache for hashed Vite build assets
    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), {
        maxAge: '1y',
        immutable: true,
        fallthrough: false,
      })
    );

    // Other static files (favicon, manifest, robots, etc.)
    app.use(
      express.static(distDir, {
        maxAge: '1h',
        index: false,
      })
    );

    // SPA fallback with no-cache so deployments propagate immediately
    app.get('*', (_req: Request, res: Response) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(indexHtmlPath);
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `FundLens server listening on port ${PORT} (${isProd ? 'production' : 'development'})`
    );
  });

  const shutdown = (signal: string) => {
    console.log(`Received ${signal}, shutting down gracefully...`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer().catch((err) => {
  console.error('Failed to start FundLens server:', err);
  process.exit(1);
});
