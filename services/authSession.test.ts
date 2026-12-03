import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { handleAuth, openSession, sealSession } from '../api/_auth';

const SECRET = 'test-session-secret';

const request = (action: string, body: object = {}, headers: Record<string, string> = {}) => {
  const req: any = Readable.from([Buffer.from(JSON.stringify(body))]);
  req.method = 'POST';
  req.url = `/api/auth?action=${action}`;
  req.headers = { 'x-cm360-auth': '1', 'x-forwarded-proto': 'https', ...headers };
  return req;
};

const response = () => {
  const res: any = { headers: {} as Record<string, string>, statusCode: 0, body: undefined as any };
  res.setHeader = (k: string, v: string) => { res.headers[k.toLowerCase()] = v; };
  res.end = (raw: string) => { res.body = JSON.parse(raw); };
  return res;
};

const cookieValue = (setCookie: string) => setCookie.split(';')[0].split('=').slice(1).join('=');

const withGoogle = async (reply: (url: string, body: string) => { status: number; json: any }, run: (calls: string[]) => Promise<void>) => {
  const realFetch = globalThis.fetch;
  const env = { ...process.env };
  process.env.GOOGLE_CLIENT_SECRET = 'client-secret';
  process.env.SESSION_SECRET = SECRET;
  const calls: string[] = [];
  globalThis.fetch = (async (url: any, init: any) => {
    calls.push(`${String(url).split('?')[0]} ${String(init?.body || '')}`);
    const { status, json } = reply(String(url), String(init?.body || ''));
    return new Response(JSON.stringify(json), { status });
  }) as any;
  try {
    await run(calls);
  } finally {
    globalThis.fetch = realFetch;
    process.env = env;
  }
};

test('the session cookie is encrypted and tamper-proof', () => {
  const sealed = sealSession({ rt: 'refresh-123' }, SECRET);
  assert.ok(!sealed.includes('refresh-123'));
  assert.equal(openSession(sealed, SECRET).rt, 'refresh-123');
  assert.equal(openSession(sealed, 'other-secret'), undefined);
  assert.equal(openSession(sealed.slice(0, -2) + 'AA', SECRET), undefined);
});

test('without secrets the endpoint says it is not configured; without the header it refuses', async () => {
  const env = { ...process.env };
  delete process.env.GOOGLE_CLIENT_SECRET;
  const res = response();
  await handleAuth(request('refresh'), res);
  assert.equal(res.statusCode, 501);
  process.env = env;

  await withGoogle(() => ({ status: 200, json: {} }), async () => {
    const forbidden = response();
    await handleAuth(request('refresh', {}, { 'x-cm360-auth': '' }), forbidden);
    assert.equal(forbidden.statusCode, 403);
  });
});

test('exchange keeps the refresh token in a secure httpOnly cookie and returns only the access token', async () => {
  await withGoogle(() => ({ status: 200, json: { access_token: 'at-1', expires_in: 3599, refresh_token: 'rt-1', scope: 'a b' } }), async (calls) => {
    const res = response();
    await handleAuth(request('exchange', { code: 'code-1' }), res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, { access_token: 'at-1', expires_in: 3599, scope: 'a b' });
    const cookie = res.headers['set-cookie'];
    assert.match(cookie, /^cm360_session=.+; Path=\/api\/auth; HttpOnly; SameSite=Lax; Max-Age=2592000; Secure$/);
    assert.equal(openSession(cookieValue(cookie), SECRET).rt, 'rt-1');
    assert.match(calls[0], /grant_type=authorization_code/);
    assert.match(calls[0], /redirect_uri=postmessage/);
  });
});

test('refresh gives a new access token and slides the cookie; a revoked grant clears it', async () => {
  const cookie = `cm360_session=${sealSession({ rt: 'rt-1' }, SECRET)}`;
  await withGoogle(() => ({ status: 200, json: { access_token: 'at-2', expires_in: 3600, scope: 's' } }), async (calls) => {
    const res = response();
    await handleAuth(request('refresh', {}, { cookie }), res);
    assert.equal(res.body.access_token, 'at-2');
    assert.match(calls[0], /grant_type=refresh_token&|refresh_token=rt-1/);
    assert.match(res.headers['set-cookie'], /Max-Age=2592000/);
  });
  await withGoogle(() => ({ status: 400, json: { error: 'invalid_grant' } }), async () => {
    const res = response();
    await handleAuth(request('refresh', {}, { cookie }), res);
    assert.equal(res.statusCode, 401);
    assert.match(res.headers['set-cookie'], /^cm360_session=; .*Max-Age=0/);
  });
  const none = response();
  await withGoogle(() => ({ status: 200, json: {} }), async () => {
    await handleAuth(request('refresh'), none);
  });
  assert.equal(none.statusCode, 401);
});

test('no refresh token from Google: the grant is revoked so the next login brings one', async () => {
  await withGoogle((url) => ({ status: 200, json: url.includes('revoke') ? {} : { access_token: 'at-3', expires_in: 3600 } }), async (calls) => {
    const res = response();
    await handleAuth(request('exchange', { code: 'code-2' }), res);
    assert.equal(res.statusCode, 409);
    assert.equal(res.headers['set-cookie'], undefined);
    assert.ok(calls.some((c) => c.startsWith('https://oauth2.googleapis.com/revoke')));
  });
});
