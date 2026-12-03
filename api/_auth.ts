// Long-lived Google session. The browser logs in with the authorization-code flow (GIS code
// client); this endpoint swaps the code for tokens and keeps the refresh token in an encrypted,
// httpOnly cookie that no script can read. The app then asks here for a fresh 1-hour access token
// whenever it needs one, so the session lasts as long as the cookie (sliding, SESSION_DAYS).
//
//   POST /api/auth?action=exchange  { code }  → { access_token, expires_in, scope }
//   POST /api/auth?action=refresh             → { access_token, expires_in, scope } | 401
//   POST /api/auth?action=logout              → clears the cookie
//
// Needs GOOGLE_CLIENT_SECRET and SESSION_SECRET; without them every action answers 501 and the
// app keeps the old 1-hour login.

import crypto from "node:crypto";

const DEFAULT_CLIENT_ID = "547547481261-0o6coge0fufp839q33ekv7hk1930m7o1.apps.googleusercontent.com";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const REVOKE_URL = "https://oauth2.googleapis.com/revoke";
const COOKIE = "cm360_session";
const SESSION_DAYS = 30;

const send = (res: any, status: number, body: unknown) => {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
};

const readJson = async (req: any): Promise<any> => {
  if (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body)) return req.body;
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  const raw = Buffer.concat(chunks).toString("utf8");
  try {
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const keyOf = (secret: string) => crypto.createHash("sha256").update(secret).digest();

export const sealSession = (data: object, secret: string): string => {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", keyOf(secret), iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(data), "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
};

export const openSession = (value: string, secret: string): any | undefined => {
  try {
    const buf = Buffer.from(value, "base64url");
    const decipher = crypto.createDecipheriv("aes-256-gcm", keyOf(secret), buf.subarray(0, 12));
    decipher.setAuthTag(buf.subarray(12, 28));
    return JSON.parse(Buffer.concat([decipher.update(buf.subarray(28)), decipher.final()]).toString("utf8"));
  } catch {
    return undefined;
  }
};

const readCookie = (req: any, name: string) => {
  const header = String(req.headers?.cookie || "");
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("="));
  }
  return undefined;
};

const isHttps = (req: any) =>
  String(req.headers?.["x-forwarded-proto"] || "").includes("https") || !!req.socket?.encrypted;

const setSessionCookie = (req: any, res: any, value: string, maxAgeSeconds: number) => {
  const parts = [
    `${COOKIE}=${value}`,
    "Path=/api/auth",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isHttps(req)) parts.push("Secure");
  res.setHeader("Set-Cookie", parts.join("; "));
};

const googleToken = async (params: Record<string, string>) => {
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(params).toString(),
  });
  const data: any = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
};

const publicToken = (data: any) => ({
  access_token: data.access_token,
  expires_in: Number(data.expires_in) || 3600,
  scope: data.scope || "",
});

export const handleAuth = async (req: any, res: any) => {
  const clientId = process.env.GOOGLE_CLIENT_ID || DEFAULT_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const sessionSecret = process.env.SESSION_SECRET;
  if (!clientSecret || !sessionSecret) return send(res, 501, { error: "not_configured" });
  if (req.method !== "POST") return send(res, 405, { error: "method_not_allowed" });
  // Plain cross-site form posts cannot set this header (CSRF guard on top of SameSite=Lax).
  if (req.headers?.["x-cm360-auth"] !== "1") return send(res, 403, { error: "forbidden" });

  const url = new URL(req.url || "/", "http://localhost");
  const action = String(req.query?.action || url.searchParams.get("action") || "");

  try {
    if (action === "exchange") {
      const { code } = await readJson(req);
      if (!code) return send(res, 400, { error: "missing_code" });
      const { ok, data } = await googleToken({
        code: String(code),
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: "postmessage",
        grant_type: "authorization_code",
      });
      if (!ok) return send(res, 400, { error: data.error || "exchange_failed", detail: data.error_description });
      if (!data.refresh_token) {
        // Google only sends a refresh token on a fresh consent. Revoking this grant makes the next
        // login ask for consent again, and that one brings the refresh token.
        await fetch(`${REVOKE_URL}?token=${encodeURIComponent(data.access_token)}`, { method: "POST" }).catch(() => undefined);
        return send(res, 409, { error: "no_refresh_token" });
      }
      setSessionCookie(req, res, sealSession({ rt: data.refresh_token, at: Date.now() }, sessionSecret), SESSION_DAYS * 86400);
      return send(res, 200, publicToken(data));
    }

    if (action === "refresh") {
      const session = openSession(readCookie(req, COOKIE) || "", sessionSecret);
      if (!session?.rt) return send(res, 401, { error: "no_session" });
      const { ok, data } = await googleToken({
        refresh_token: session.rt,
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: "refresh_token",
      });
      if (!ok) {
        // invalid_grant: revoked, password change, etc. The user has to log in again.
        if (data.error === "invalid_grant") setSessionCookie(req, res, "", 0);
        return send(res, 401, { error: data.error || "refresh_failed" });
      }
      // Sliding session: every use pushes the expiry SESSION_DAYS further.
      setSessionCookie(req, res, sealSession({ rt: session.rt, at: Date.now() }, sessionSecret), SESSION_DAYS * 86400);
      return send(res, 200, publicToken(data));
    }

    if (action === "logout") {
      setSessionCookie(req, res, "", 0);
      return send(res, 200, { ok: true });
    }

    return send(res, 400, { error: "unknown_action" });
  } catch (error: any) {
    return send(res, 500, { error: "auth_error", detail: error?.message });
  }
};
