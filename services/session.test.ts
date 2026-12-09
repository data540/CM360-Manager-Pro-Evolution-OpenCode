import test from 'node:test';
import assert from 'node:assert/strict';
import { freshSessionTokenFor } from './session';

const DRIVE = 'https://www.googleapis.com/auth/drive.readonly';
const DV360 = 'https://www.googleapis.com/auth/display-video';

// Minimal browser stand-ins: localStorage and the /api/auth endpoint.
const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => store.set(k, v),
  removeItem: (k: string) => store.delete(k),
};
let refreshCalls = 0;
const mockRefresh = (status: number, body: object) => {
  refreshCalls = 0;
  (globalThis as any).fetch = async () => {
    refreshCalls++;
    return { status, ok: status === 200, json: async () => body };
  };
};
const storeSession = (expiresAt: number, scope = `${DRIVE} openid`) =>
  store.set('cm360_session_token', JSON.stringify({ token: 'old', expiresAt, scope }));

test('valid session token is reused without calling the server', async () => {
  storeSession(Date.now() + 30 * 60_000);
  mockRefresh(200, { access_token: 'new', expires_in: 3600, scope: DRIVE });
  assert.equal(await freshSessionTokenFor(DRIVE), 'old');
  assert.equal(refreshCalls, 0);
});

test('expired session token is renewed silently instead of opening a Google window', async () => {
  storeSession(Date.now() - 1000);
  mockRefresh(200, { access_token: 'new', expires_in: 3600, scope: `${DRIVE} openid` });
  assert.equal(await freshSessionTokenFor(DRIVE), 'new');
  assert.equal(refreshCalls, 1);
});

test('no token when the session lacks the scope or the session is gone', async () => {
  storeSession(Date.now() - 1000);
  mockRefresh(200, { access_token: 'new', expires_in: 3600, scope: DRIVE });
  assert.equal(await freshSessionTokenFor(DV360), undefined);
  assert.equal(refreshCalls, 0);
  mockRefresh(401, { error: 'no_session' });
  assert.equal(await freshSessionTokenFor(DRIVE), undefined);
  store.clear();
  assert.equal(await freshSessionTokenFor(DRIVE), undefined);
});
