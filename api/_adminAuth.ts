import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

export const COOKIE_NAME = 'bb_admin_session';
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;
const MAX_BODY_BYTES = 64 * 1024;
const MAX_ATTEMPTS = 12;
const WINDOW_MS = 5 * 60 * 1000;

export interface AdminRequest extends IncomingMessage {
  body?: unknown;
  ip?: string;
}

interface PasswordRecord {
  salt: string;
  hash: string;
}

// Fallback in-memory secret only when neither ADMIN_SESSION_SECRET nor ADMIN_PORTAL_PASSWORD is set.
const ephemeralSecret = crypto.randomBytes(32).toString('hex');

// One-time claimed fallback hash (scrypt) when ADMIN_PORTAL_PASSWORD is not configured yet.
let claimedPasswordRecord: PasswordRecord | null = null;

// Cached hash of ADMIN_PORTAL_PASSWORD to avoid redundant scrypt derivations per request.
let cachedEnvHash: { source: string; record: PasswordRecord } | null = null;

const attemptBuckets = new Map<string, { count: number; resetAt: number }>();

export function getEnvPasscode(): string {
  const raw = (process.env.ADMIN_PORTAL_PASSWORD || '').trim();
  if (
    raw.length >= 2 &&
    ((raw.startsWith('"') && raw.endsWith('"')) || (raw.startsWith("'") && raw.endsWith("'")))
  ) {
    return raw.slice(1, -1).trim();
  }
  return raw;
}

function getSessionSecret(): string {
  const explicit = (process.env.ADMIN_SESSION_SECRET || '').trim();
  if (explicit.length >= 16) return explicit;

  // Derive a stable signing key from ADMIN_PORTAL_PASSWORD so 1-year session cookies
  // survive serverless cold starts and server restarts without logging the owner out.
  const envPass = getEnvPasscode();
  if (envPass.length > 0) {
    return crypto
      .createHmac('sha256', 'blush-and-bloom-admin-session-v1')
      .update(envPass)
      .digest('hex');
  }

  return ephemeralSecret;
}

export function hashPassword(password: string, saltHex?: string): PasswordRecord {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function getEnvPasswordRecord(envPass: string): PasswordRecord {
  if (!cachedEnvHash || cachedEnvHash.source !== envPass) {
    cachedEnvHash = { source: envPass, record: hashPassword(envPass) };
  }
  return cachedEnvHash.record;
}

export function verifyPasswordAgainstRecord(password: string, record: PasswordRecord): boolean {
  const candidate = crypto.scryptSync(password, record.salt, 64);
  const expected = Buffer.from(record.hash, 'hex');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

export function signSessionToken(): string {
  const payload = Buffer.from(JSON.stringify({ v: 1, iat: Date.now() })).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  if (!payload || !sig) return false;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function readCookie(req: IncomingMessage, name: string): string | undefined {
  const header = req.headers.cookie;
  if (!header) return undefined;
  const pairs = header.split(';');
  for (const part of pairs) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      try {
        return decodeURIComponent(part.slice(idx + 1).trim());
      } catch {
        return undefined;
      }
    }
  }
  return undefined;
}

function isSecureRequest(req: IncomingMessage): boolean {
  const forwardedProto = req.headers['x-forwarded-proto'];
  const proto = Array.isArray(forwardedProto)
    ? forwardedProto[0]
    : forwardedProto?.split(',')[0]?.trim();
  if (proto === 'https') return true;
  if (process.env.VERCEL === '1' || process.env.NODE_ENV === 'production') return true;
  const encrypted = (req.socket as { encrypted?: boolean } | undefined)?.encrypted;
  return Boolean(encrypted);
}

export function setSessionCookie(req: IncomingMessage, res: ServerResponse, token: string): void {
  const securityFlags = isSecureRequest(req) ? 'Secure; SameSite=None; Partitioned' : 'SameSite=Lax';
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; Max-Age=${ONE_YEAR_SECONDS}; HttpOnly; ${securityFlags}`
  );
}

export function clearSessionCookie(req: IncomingMessage, res: ServerResponse): void {
  const securityFlags = isSecureRequest(req) ? 'Secure; SameSite=None; Partitioned' : 'SameSite=Lax';
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; ${securityFlags}`
  );
}

export function isSameOriginOrCustomHeader(req: IncomingMessage): boolean {
  if (req.headers['x-requested-with'] === 'fetch') return true;
  const origin = req.headers.origin;
  if (!origin) return false;
  try {
    const originHost = new URL(origin).host;
    const rawForwarded = req.headers['x-forwarded-host'];
    const forwardedHost = (Array.isArray(rawForwarded) ? rawForwarded[0] : rawForwarded)
      ?.split(',')[0]
      ?.trim();
    const expectedHost = forwardedHost || req.headers.host;
    return Boolean(expectedHost && originHost === expectedHost);
  } catch {
    return false;
  }
}

export function getClientKey(req: AdminRequest): string {
  const forwarded = req.headers['x-forwarded-for'];
  const firstHop = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(',')[0]?.trim();
  return firstHop || req.ip || req.socket?.remoteAddress || 'unknown';
}

export function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const bucket = attemptBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    attemptBuckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  if (bucket.count >= MAX_ATTEMPTS) return false;
  bucket.count += 1;
  return true;
}

export function clearRateLimit(key: string): void {
  attemptBuckets.delete(key);
}

export function sendJson(res: ServerResponse, statusCode: number, payload: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

export async function readJsonBody(req: AdminRequest): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    try {
      const parsed: unknown = JSON.parse(req.body);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }
  if (Buffer.isBuffer(req.body)) {
    try {
      const parsed: unknown = JSON.parse(req.body.toString('utf8'));
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }

  if (req.readableEnded) {
    return {};
  }

  return await new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let total = 0;
    let settled = false;

    const finish = (value: Record<string, unknown>) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };

    req.on('data', (chunk: Buffer | string) => {
      const buf = typeof chunk === 'string' ? Buffer.from(chunk) : chunk;
      total += buf.length;
      if (total > MAX_BODY_BYTES) {
        finish({});
        return;
      }
      chunks.push(buf);
    });

    req.on('end', () => {
      if (chunks.length === 0) {
        finish({});
        return;
      }
      try {
        const parsed: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        finish(parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {});
      } catch {
        finish({});
      }
    });

    req.on('error', () => finish({}));
  });
}

export function getAdminGateMode(): 'env' | 'claimed' | 'unset' {
  if (getEnvPasscode().length > 0) return 'env';
  return claimedPasswordRecord ? 'claimed' : 'unset';
}

export function handleAdminStatus(req: AdminRequest, res: ServerResponse): void {
  const mode = getAdminGateMode();
  const token = readCookie(req, COOKIE_NAME);
  const unlocked = verifySessionToken(token);
  sendJson(res, 200, {
    configured: mode !== 'unset',
    mode,
    unlocked,
  });
}

export async function handleAdminSetup(req: AdminRequest, res: ServerResponse): Promise<void> {
  if (!isSameOriginOrCustomHeader(req)) {
    sendJson(res, 403, { error: 'Invalid request origin.' });
    return;
  }
  if (getEnvPasscode().length > 0) {
    sendJson(res, 409, { error: 'Admin password is already configured on the server.' });
    return;
  }
  if (claimedPasswordRecord) {
    sendJson(res, 409, { error: 'Admin password has already been claimed.' });
    return;
  }
  const body = await readJsonBody(req);
  const password = typeof body.password === 'string' ? body.password.trim() : '';
  if (password.length < 6 || password.length > 128) {
    sendJson(res, 400, { error: 'Password must be between 6 and 128 characters.' });
    return;
  }

  claimedPasswordRecord = hashPassword(password);
  setSessionCookie(req, res, signSessionToken());
  sendJson(res, 200, { unlocked: true, mode: 'claimed' });
}

export async function handleAdminVerify(req: AdminRequest, res: ServerResponse): Promise<void> {
  if (!isSameOriginOrCustomHeader(req)) {
    sendJson(res, 403, { error: 'Invalid request origin.' });
    return;
  }
  const clientKey = getClientKey(req);
  if (!checkRateLimit(clientKey)) {
    sendJson(res, 429, {
      error: 'Too many attempts. Please wait a few minutes and try again.',
    });
    return;
  }

  const body = await readJsonBody(req);
  const password = typeof body.password === 'string' ? body.password.trim() : '';
  if (!password) {
    sendJson(res, 400, { error: 'Please enter the admin password.' });
    return;
  }

  const envPass = getEnvPasscode();
  let ok = false;

  if (envPass.length > 0) {
    ok = verifyPasswordAgainstRecord(password, getEnvPasswordRecord(envPass));
  } else if (claimedPasswordRecord) {
    ok = verifyPasswordAgainstRecord(password, claimedPasswordRecord);
  } else {
    sendJson(res, 409, { error: 'Admin password is not configured yet.', mode: 'unset' });
    return;
  }

  if (!ok) {
    sendJson(res, 401, { error: 'Incorrect password. Please try again.' });
    return;
  }

  clearRateLimit(clientKey);
  setSessionCookie(req, res, signSessionToken());
  sendJson(res, 200, { unlocked: true });
}

export function handleAdminLogout(req: AdminRequest, res: ServerResponse): void {
  if (!isSameOriginOrCustomHeader(req)) {
    sendJson(res, 403, { error: 'Invalid request origin.' });
    return;
  }
  clearSessionCookie(req, res);
  sendJson(res, 200, { unlocked: false });
}
