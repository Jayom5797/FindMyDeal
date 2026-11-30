import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import * as http from 'node:http';
import { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { buildLocalRuntime, envValue, keyNotSet, UnconfiguredLlm } from '../src/local/runtime';
import { createLocalServer } from '../src/local/server';

const profile = { businessName: 'Jadhav Welding Works', stateCode: '27', city: 'Pune', location: null };

describe('local mode (docker compose up)', () => {
  let dir: string;
  let server: http.Server;
  let base: string;

  beforeAll(async () => {
    dir = mkdtempSync(path.join(tmpdir(), 'fmd-local-'));
    const web = path.join(dir, 'web');
    mkdirSync(path.join(web, 'assets'), { recursive: true });
    writeFileSync(path.join(web, 'index.html'), '<!doctype html><title>FindMyDeal</title><div id="root"></div>');
    writeFileSync(path.join(web, 'assets', 'app-abc123.js'), 'console.log(1)');
    writeFileSync(path.join(dir, 'secret.txt'), 'outside the web root');
    server = createLocalServer(buildLocalRuntime({ APP_BASE_URL: 'http://localhost:3000' }), web);
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterAll(async () => {
    await new Promise((r) => server.close(r));
    rmSync(dir, { recursive: true, force: true });
  });

  const json = async (method: string, p: string, body?: unknown) => {
    const r = await fetch(base + p, { method, headers: { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: r.status, body: (await r.json()) as any };
  };
  /** Sends the path as written; fetch would collapse "%2e%2e". */
  const raw = (p: string) => new Promise<{ status: number; text: string }>((resolve, reject) => {
    http.get(base + p, (res) => {
      let text = '';
      res.on('data', (c) => { text += c; });
      res.on('end', () => resolve({ status: res.statusCode ?? 0, text }));
    }).on('error', reject);
  });

  test('reports health and tells the web app it is in local mode (no Cognito)', async () => {
    expect((await json('GET', '/healthz')).body).toEqual({ ok: true, mode: 'local' });
    expect((await json('GET', '/config.json')).body).toEqual({ localMode: true });
  });

  test('serves the web app, falls back to index.html for app routes, and 404s missing files', async () => {
    const home = await fetch(`${base}/`);
    expect(home.status).toBe(200);
    expect(home.headers.get('content-type')).toContain('text/html');
    expect(home.headers.get('x-content-type-options')).toBe('nosniff');
    expect(await home.text()).toContain('FindMyDeal');
    expect(await (await fetch(`${base}/cases/case_1`)).text()).toContain('<div id="root">');
    const asset = await fetch(`${base}/assets/app-abc123.js`);
    expect(asset.headers.get('content-type')).toContain('javascript');
    expect(asset.headers.get('cache-control')).toContain('immutable');
    expect((await fetch(`${base}/assets/missing.js`)).status).toBe(404);
    expect((await fetch(`${base}/`, { method: 'HEAD' })).status).toBe(200);
    expect((await fetch(`${base}/`, { method: 'DELETE' })).status).toBe(405);
  });

  test('does not serve files outside the web root or accept broken URLs', async () => {
    expect((await raw('/%2e%2e/secret.txt')).status).toBe(404);
    expect((await raw('/%2e%2e%2fsecret.txt')).status).toBe(404);
    expect((await raw('/%E0%A4%A')).status).toBe(400);
  });

  test('buyer opens a purchase without signing in; AI steps say "key not set" instead of failing silently', async () => {
    expect((await json('GET', '/api/cases')).body).toEqual([]);
    const opened = await json('POST', '/api/cases', profile);
    expect(opened.status).toBe(200);
    const caseId = opened.body.caseId as string;
    expect((await json('GET', '/api/cases')).body).toEqual([{ caseId, openedAt: expect.any(String) }]);
    const req = await json('POST', `/api/cases/${caseId}/request`, { transcript: 'mujhe 100 hinges chahiye', language: 'hinglish' });
    expect(req.status).toBe(503);
    expect(req.body.error).toMatchObject({ code: 'NOT_CONFIGURED', message: 'AI model (Amazon Bedrock): key not set' });
    expect(req.body.error.action).toContain('.env');
  });

  test('speech and dealer calls report missing keys, and the internal gateway route stays closed', async () => {
    expect((await json('GET', '/api/speech/status')).body).toEqual({ serverSpeech: false });
    const speech = await json('POST', '/api/speech', { audioBase64: 'AAAA', mimeType: 'audio/webm', languageCode: null });
    expect(speech.status).toBe(503);
    expect(speech.body.error.message).toContain('key not set');
    expect((await json('POST', '/api/internal/whatsapp/inbound', {})).status).toBe(403);
    expect((await json('POST', '/api/webhooks/omnidimension?token=guess', {})).status).toBe(403);
  });

  test('WhatsApp gateway paths answer with a clear not-configured error', async () => {
    const r = await json('GET', '/wa/api/state');
    expect(r.status).toBe(503);
    expect(r.body.error).toMatchObject({ code: 'NOT_CONFIGURED' });
  });

  test('rejects a body over the API limit', async () => {
    const r = await fetch(`${base}/api/cases`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: 'x'.repeat(6_000_000) });
    expect(r.status).toBe(413);
  });
});

describe('local runtime configuration', () => {
  test('blank environment values count as unset', () => {
    expect(envValue({ A: '  ', B: ' x ' }, 'A')).toBeUndefined();
    expect(envValue({ B: ' x ' }, 'B')).toBe('x');
    expect(envValue({}, 'C')).toBeUndefined();
  });

  test('placeholders copied from .env.example do not switch an integration on', () => {
    expect(envValue({ K: 'your-tavily-api-key' }, 'K')).toBeUndefined();
    expect(buildLocalRuntime({ AWS_ACCESS_KEY_ID: 'your-aws-access-key-id', AWS_SECRET_ACCESS_KEY: 'your-aws-secret-access-key', OMNIDIM_API_KEY: 'your-omnidimension-api-key', OMNIDIM_AGENT_ID: '0' }).enabled)
      .toEqual(['OpenStreetMap maps (no key)']);
  });

  test('lists only the integrations that have keys', () => {
    expect(buildLocalRuntime({}).enabled).toEqual(['OpenStreetMap maps (no key)']);
    expect(buildLocalRuntime({ APP_BASE_URL: 'https://x.example/' }).baseUrl).toBe('https://x.example');
    const all = buildLocalRuntime({
      PORT: '8080', AWS_ACCESS_KEY_ID: 'AKIAEXAMPLE', AWS_SECRET_ACCESS_KEY: 'secret', TAVILY_API_KEY: 't', SARVAM_API_KEY: 's', OMNIDIM_API_KEY: 'o', OMNIDIM_AGENT_ID: '12',
    });
    expect(all.baseUrl).toBe('http://localhost:8080');
    expect(all.enabled).toEqual(['OpenStreetMap maps (no key)', 'Amazon Bedrock AI', 'Tavily web research', 'Sarvam speech-to-text', 'OmniDimension calling agent']);
  });

  test('a bad OmniDimension agent id is ignored instead of crashing', () => {
    expect(buildLocalRuntime({ OMNIDIM_API_KEY: 'o', OMNIDIM_AGENT_ID: 'abc' }).enabled).toEqual(['OpenStreetMap maps (no key)']);
  });

  test('the missing-key error names the variables to set', async () => {
    const e = keyNotSet('Web research (Tavily)', 'TAVILY_API_KEY');
    expect(e).toMatchObject({ code: 'NOT_CONFIGURED', message: 'Web research (Tavily): key not set' });
    expect(e.action).toContain('TAVILY_API_KEY');
    await expect(new UnconfiguredLlm().extract({} as never)).rejects.toMatchObject({ code: 'NOT_CONFIGURED' });
  });
});
