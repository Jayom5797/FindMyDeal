import { promises as fsp } from 'node:fs';
import { createServer, IncomingMessage, Server, ServerResponse } from 'node:http';
import * as path from 'node:path';
import type { APIGatewayProxyEventV2WithJWTAuthorizer, APIGatewayProxyStructuredResultV2 } from 'aws-lambda';
import { buildLocalRuntime, envValue, LOCAL_BUYER_ID, LocalRuntime } from './runtime';
import { MAX_BODY_BYTES } from '../api/router';

/**
 * One HTTP server for local mode (docker compose up): the built web app, /config.json, and the same
 * API router that runs on AWS Lambda, called with API Gateway-shaped events. There is no sign-in; every
 * request acts as one local buyer. WhatsApp (/wa) is a separate service and answers "not configured".
 */

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

const BASE_HEADERS = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'same-origin' };

function send(res: ServerResponse, status: number, headers: Record<string, string>, body: string | Buffer): void {
  res.writeHead(status, { ...BASE_HEADERS, ...headers });
  res.end(body);
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  send(res, status, { 'content-type': 'application/json', 'cache-control': 'no-store' }, JSON.stringify(body));
}

/** Same error shape as the API, so the web app shows the message and what to do next. */
function sendError(res: ServerResponse, status: number, code: string, message: string, action: string): void {
  sendJson(res, status, { error: { code, message, action, details: {} } });
}

/** Reads the request body, or null when it is larger than the API allows. */
async function readBody(req: IncomingMessage): Promise<string | null> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const b = chunk as Buffer;
    size += b.length;
    if (size > MAX_BODY_BYTES) return null;
    chunks.push(b);
  }
  return Buffer.concat(chunks).toString('utf8');
}

/** Builds the API Gateway HTTP API (v2) event the router expects, with the local buyer as the signed-in user. */
export function toApiEvent(req: IncomingMessage, url: URL, body: string): APIGatewayProxyEventV2WithJWTAuthorizer {
  const headers: Record<string, string> = {};
  for (const [k, v] of Object.entries(req.headers)) if (v !== undefined) headers[k.toLowerCase()] = Array.isArray(v) ? v.join(',') : v;
  return {
    version: '2.0',
    rawPath: url.pathname,
    rawQueryString: url.search.slice(1),
    headers,
    queryStringParameters: Object.fromEntries(url.searchParams),
    body: body || undefined,
    isBase64Encoded: false,
    requestContext: {
      http: { method: req.method ?? 'GET', path: url.pathname, sourceIp: req.socket.remoteAddress ?? '', userAgent: headers['user-agent'] ?? '' },
      authorizer: { jwt: { claims: { sub: LOCAL_BUYER_ID }, scopes: [] } },
    },
  } as unknown as APIGatewayProxyEventV2WithJWTAuthorizer;
}

async function handleApi(runtime: LocalRuntime, req: IncomingMessage, res: ServerResponse, url: URL): Promise<void> {
  const body = await readBody(req);
  if (body === null) return sendError(res, 413, 'VALIDATION', 'Request body too large', 'Use a smaller file');
  const result = (await runtime.handle(toApiEvent(req, url, body))) as APIGatewayProxyStructuredResultV2 & { statusCode: number };
  send(res, result.statusCode, Object.fromEntries(Object.entries(result.headers ?? {}).map(([k, v]) => [k, String(v)])), result.body ?? '');
}

/** Serves the built web app; unknown paths without a file extension get index.html (client-side routes). */
async function handleStatic(root: string, req: IncomingMessage, res: ServerResponse, url: URL): Promise<void> {
  if (req.method !== 'GET' && req.method !== 'HEAD') return sendError(res, 405, 'VALIDATION', 'Method not allowed', 'Use GET');
  let rel: string;
  try { rel = decodeURIComponent(url.pathname); } catch { return sendError(res, 400, 'VALIDATION', 'Bad URL', 'Check the address'); }
  const file = path.join(root, path.normalize(rel));
  if (file !== root && !file.startsWith(root + path.sep)) return sendError(res, 404, 'NOT_FOUND', 'Not found', 'Check the address');
  let target = file;
  const isFile = await fsp.stat(file).then((s) => s.isFile(), () => false);
  if (!isFile) {
    if (path.extname(rel)) return sendError(res, 404, 'NOT_FOUND', 'Not found', 'Check the address');
    target = path.join(root, 'index.html');
  }
  let data: Buffer;
  try { data = await fsp.readFile(target); } catch {
    return sendError(res, 503, 'NOT_FOUND', 'The web app is not built', 'Run npm run build in frontend/ (the Docker image does this for you)');
  }
  const hashedAsset = rel.startsWith('/assets/');
  send(res, 200, {
    'content-type': MIME[path.extname(target).toLowerCase()] ?? 'application/octet-stream',
    'cache-control': hashedAsset ? 'public, max-age=31536000, immutable' : 'no-cache',
  }, req.method === 'HEAD' ? '' : data);
}

export function createLocalServer(runtime: LocalRuntime, staticDir: string): Server {
  const root = path.resolve(staticDir);
  return createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const route = async (): Promise<void> => {
      if (url.pathname === '/healthz') return sendJson(res, 200, { ok: true, mode: 'local' });
      if (url.pathname === '/config.json') return sendJson(res, 200, { localMode: true });
      if (url.pathname === '/api' || url.pathname.startsWith('/api/')) return handleApi(runtime, req, res, url);
      if (url.pathname === '/wa' || url.pathname.startsWith('/wa/')) {
        return sendError(res, 503, 'NOT_CONFIGURED', 'WhatsApp gateway is not running in local mode', 'Run the whatsapp-gateway service and set GATEWAY_SECRET (see README)');
      }
      return handleStatic(root, req, res, url);
    };
    route().catch((e: unknown) => {
      console.error(JSON.stringify({ level: 'error', msg: 'local server', error: (e as Error).message }));
      if (!res.headersSent) sendError(res, 500, 'INTERNAL', 'Something went wrong on our side', 'Try again');
      else res.end();
    });
  });
}

/** Starts the server on PORT (default 3000), serving the web app from STATIC_DIR (default ../../../frontend/dist). */
export function startLocalServer(env: NodeJS.ProcessEnv = process.env): Server {
  const runtime = buildLocalRuntime(env);
  const port = Number(envValue(env, 'PORT') ?? 3000);
  const staticDir = envValue(env, 'STATIC_DIR') ?? path.resolve(__dirname, '../../../frontend/dist');
  const server = createLocalServer(runtime, staticDir);
  server.listen(port, '0.0.0.0', () => {
    console.log(`FindMyDeal (local mode) listening on http://localhost:${port}`);
    console.log(`Integrations with a key: ${runtime.enabled.join(', ')}`);
    console.log('Anything else shows "key not set" when used. Data is kept in memory and cleared on restart.');
  });
  for (const sig of ['SIGINT', 'SIGTERM'] as const) process.once(sig, () => server.close(() => process.exit(0)));
  return server;
}

/* istanbul ignore next: entry point */
if (require.main === module) startLocalServer();
