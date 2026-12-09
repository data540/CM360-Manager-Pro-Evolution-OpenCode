// Client side of the long-lived Google session (server side: api/_auth.ts).
// The access token lasts 1 hour; the server keeps the refresh token in an httpOnly cookie and
// hands out new access tokens, so the user only logs in again when that session ends.

export const SESSION_SCOPES = [
  'https://www.googleapis.com/auth/dfareporting',
  'https://www.googleapis.com/auth/dfatrafficking',
  'https://www.googleapis.com/auth/display-video',
  'https://www.googleapis.com/auth/drive.readonly',
  'openid',
  'https://www.googleapis.com/auth/userinfo.profile',
  'https://www.googleapis.com/auth/userinfo.email',
].join(' ');

const STORAGE_KEY = 'cm360_session_token';
/** Renew this long before the access token expires. */
export const REFRESH_MARGIN_MS = 5 * 60 * 1000;

export interface SessionToken {
  token: string;
  expiresAt: number;
  scope: string;
}

// One flat shape (the project does not compile with strictNullChecks, so unions do not narrow).
export interface SessionResult {
  ok: boolean;
  /** Set when ok. */
  session?: SessionToken;
  reason?: 'not_configured' | 'no_session' | 'no_refresh_token' | 'error';
  detail?: string;
}

export const readSessionToken = (): SessionToken | undefined => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : undefined;
  } catch {
    return undefined;
  }
};

const storeSessionToken = (session: SessionToken | undefined) => {
  try {
    if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
};

/**
 * Token of the main session when it is still valid and was granted `scope`, so Drive and DV360
 * reuse it instead of opening their own consent popup.
 */
export const sessionTokenFor = (scope: string): string | undefined => {
  const session = readSessionToken();
  if (!session || Date.now() > session.expiresAt - 60_000) return undefined;
  return session.scope.split(' ').includes(scope) ? session.token : undefined;
};

const callAuth = async (action: string, body?: object): Promise<SessionResult> => {
  try {
    const res = await fetch(`/api/auth?action=${action}`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CM360-Auth': '1' },
      body: JSON.stringify(body || {}),
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 501 || res.status === 404) return { ok: false, reason: 'not_configured' };
    if (res.status === 409) return { ok: false, reason: 'no_refresh_token' };
    if (res.status === 401) return { ok: false, reason: 'no_session' };
    if (!res.ok || !data.access_token) return { ok: false, reason: 'error', detail: data.detail || data.error };
    const session: SessionToken = {
      token: data.access_token,
      expiresAt: Date.now() + Number(data.expires_in || 3600) * 1000,
      scope: data.scope || '',
    };
    storeSessionToken(session);
    return { ok: true, session };
  } catch (error: any) {
    return { ok: false, reason: 'error', detail: error?.message };
  }
};

/** Swaps the code of the GIS code client for a session (sets the cookie). */
export const exchangeCode = (code: string) => callAuth('exchange', { code });

/** New access token from the session cookie, with no popup. */
export const refreshSession = () => callAuth('refresh');

/**
 * Like sessionTokenFor, but when the 1-hour token has expired (tab in the background, laptop
 * asleep) it first renews it from the session cookie, with no popup. Drive and DV360 use this so
 * they only open their own Google window when there is no long session at all: every such window
 * shows Google's "unverified app" warning.
 */
export const freshSessionTokenFor = async (scope: string): Promise<string | undefined> => {
  const valid = sessionTokenFor(scope);
  if (valid) return valid;
  const stored = readSessionToken();
  if (!stored || !stored.scope.split(' ').includes(scope)) return undefined;
  const renewed = await refreshSession();
  return renewed.ok && renewed.session.scope.split(' ').includes(scope) ? renewed.session.token : undefined;
};

export const endSession = async () => {
  storeSessionToken(undefined);
  await callAuth('logout').catch(() => undefined);
};
