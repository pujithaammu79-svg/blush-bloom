import crypto from 'node:crypto';

export const COOKIE_NAME = 'bb_admin_session';
// Maximum persistent cookie lifetime allowed by modern browsers (400 days)
const MAX_AGE_SECONDS = 60 * 60 * 24 * 400;
const MAX_BODY_BYTES = 64 * 1024;

// Fallback in-memory secret only when neither ADMIN_SESSION_SECRET nor ADMIN_PORTAL_PASSWORD is set.
const ephemeralSecret = crypto.randomBytes(32).toString('hex');

// Cached hash of ADMIN_PORTAL_PASSWORD to avoid redundant scrypt derivations per request.
/** @type {{ source: string; record: { salt: string; hash: string } } | null} */
let cachedEnvHash = null;

const ACCEPTED_ENV_KEYS = new Set([
  'adminportalpassword',
  'adminportalpasscode',
  'adminpassword',
  'adminpasscode',
]);

function stripWrappingQuotes(value) {
  const trimmed = value.trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

export function getEnvPasscode() {
  const direct = process.env.ADMIN_PORTAL_PASSWORD;
  if (typeof direct === 'string' && stripWrappingQuotes(direct).length > 0) {
    return stripWrappingQuotes(direct);
  }

  // Fallback: match case-insensitive / trimmed variants (e.g. admin_portal_password, ADMIN_PASSWORD)
  for (const key of Object.keys(process.env)) {
    const normalized = key.trim().toLowerCase().replace(/[\s_-]+/g, '');
    if (!ACCEPTED_ENV_KEYS.has(normalized)) continue;
    const val = process.env[key];
    if (typeof val === 'string') {
      const cleaned = stripWrappingQuotes(val);
      if (cleaned.length > 0) return cleaned;
    }
  }

  return '';
}

function getSessionSecret() {
  const explicit = (process.env.ADMIN_SESSION_SECRET || '').trim();
  if (explicit.length >= 16) return explicit;

  // Derive a stable signing key from ADMIN_PORTAL_PASSWORD so persistent session cookies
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

/**
 * @param {string} password
 * @param {string} [saltHex]
 * @returns {{ salt: string; hash: string }}
 */
export function hashPassword(password, saltHex) {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

/**
 * @param {string} envPass
 * @returns {{ salt: string; hash: string }}
 */
function getEnvPasswordRecord(envPass) {
  if (!cachedEnvHash || cachedEnvHash.source !== envPass) {
    cachedEnvHash = { source: envPass, record: hashPassword(envPass) };
  }
  return cachedEnvHash.record;
}

/**
 * @param {string} password
 * @param {{ salt: string; hash: string }} record
 * @returns {boolean}
 */
export function verifyPasswordAgainstRecord(password, record) {
  const candidate = crypto.scryptSync(password, record.salt, 64);
  const expected = Buffer.from(record.hash, 'hex');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

export function signSessionToken() {
  const payload = Buffer.from(JSON.stringify({ v: 1, iat: Date.now() })).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

/**
 * @param {string | undefined} token
 * @returns {boolean}
 */
export function verifySessionToken(token) {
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

/**
 * @param {import('node:http').IncomingMessage} req
 * @param {string} name
 * @returns {string | undefined}
 */
export function readCookie(req, name) {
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

/**
 * @param {import('node:http').IncomingMessage} req
 * @returns {boolean}
 */
function isSecureRequest(req) {
  const forwardedProto = req.headers['x-forwarded-proto'];
  const proto = Array.isArray(forwardedProto)
    ? forwardedProto[0]
    : forwardedProto?.split(',')[0]?.trim();
  if (proto === 'https') return true;
  if (process.env.VERCEL === '1' || process.env.NODE_ENV === 'production') return true;
  const encrypted = /** @type {{ encrypted?: boolean } | undefined} */ (req.socket)?.encrypted;
  return Boolean(encrypted);
}

/**
 * @param {import('node:http').IncomingMessage} req
 * @param {import('node:http').ServerResponse} res
 * @param {string} token
 */
export function setSessionCookie(req, res, token) {
  const securityFlags = isSecureRequest(req) ? 'Secure; SameSite=None; Partitioned' : 'SameSite=Lax';
  const expiresAt = new Date(Date.now() + MAX_AGE_SECONDS * 1000).toUTCString();
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; Max-Age=${MAX_AGE_SECONDS}; Expires=${expiresAt}; HttpOnly; ${securityFlags}`
  );
}

/**
 * @param {import('node:http').IncomingMessage} req
 * @param {import('node:http').ServerResponse} res
 */
export function clearSessionCookie(req, res) {
  const securityFlags = isSecureRequest(req) ? 'Secure; SameSite=None; Partitioned' : 'SameSite=Lax';
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; ${securityFlags}`
  );
}

/**
 * @param {import('node:http').IncomingMessage} req
 * @returns {boolean}
 */
export function isSameOriginOrCustomHeader(req) {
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

/**
 * @param {import('node:http').ServerResponse} res
 * @param {number} statusCode
 * @param {unknown} payload
 */
export function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

/**
 * @param {import('node:http').IncomingMessage & { body?: unknown }} req
 * @returns {Promise<Record<string, unknown>>}
 */
export async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return /** @type {Record<string, unknown>} */ (req.body);
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    try {
      const parsed = JSON.parse(req.body);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }
  if (Buffer.isBuffer(req.body)) {
    try {
      const parsed = JSON.parse(req.body.toString('utf8'));
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  if (req.readableEnded) {
    return {};
  }

  return await new Promise((resolve) => {
    /** @type {Buffer[]} */
    const chunks = [];
    let total = 0;
    let settled = false;

    /** @param {Record<string, unknown>} value */
    const finish = (value) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };

    req.on('data', (chunk) => {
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
        const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        finish(parsed && typeof parsed === 'object' ? parsed : {});
      } catch {
        finish({});
      }
    });

    req.on('error', () => finish({}));
  });
}

/**
 * @param {import('node:http').IncomingMessage & { body?: unknown; ip?: string }} req
 * @param {import('node:http').ServerResponse} res
 */
export function handleAdminStatus(req, res) {
  const configured = getEnvPasscode().length > 0;
  const token = readCookie(req, COOKIE_NAME);
  const unlocked = verifySessionToken(token);

  // Slide the persistent cookie forward whenever the session is active so it stays
  // logged in until the owner manually signs out.
  if (unlocked) {
    setSessionCookie(req, res, signSessionToken());
  }

  sendJson(res, 200, {
    configured,
    mode: configured ? 'env' : 'unset',
    unlocked,
  });
}

/**
 * Kept for backwards compatibility with any cached client calling /api/admin/setup.
 * Delegates straight to password verification—never claims or locks the password.
 * @param {import('node:http').IncomingMessage & { body?: unknown; ip?: string }} req
 * @param {import('node:http').ServerResponse} res
 */
export async function handleAdminSetup(req, res) {
  await handleAdminVerify(req, res);
}

/**
 * @param {import('node:http').IncomingMessage & { body?: unknown; ip?: string }} req
 * @param {import('node:http').ServerResponse} res
 */
export async function handleAdminVerify(req, res) {
  if (!isSameOriginOrCustomHeader(req)) {
    sendJson(res, 403, { error: 'Invalid request origin.' });
    return;
  }

  const body = await readJsonBody(req);
  const password = typeof body.password === 'string' ? body.password.trim() : '';
  if (!password) {
    sendJson(res, 400, { error: 'Please enter the admin password.' });
    return;
  }

  const envPass = getEnvPasscode();
  if (!envPass) {
    const platform = process.env.VERCEL === '1' ? 'Vercel' : 'this server';
    sendJson(res, 503, {
      error: `ADMIN_PORTAL_PASSWORD is not available on ${platform} yet. Check that it is saved under Production and click Redeploy.`,
    });
    return;
  }

  const ok = verifyPasswordAgainstRecord(password, getEnvPasswordRecord(envPass));
  if (!ok) {
    sendJson(res, 401, { error: 'Incorrect password. Please try again.' });
    return;
  }

  setSessionCookie(req, res, signSessionToken());
  sendJson(res, 200, { unlocked: true });
}

/**
 * @param {import('node:http').IncomingMessage & { body?: unknown; ip?: string }} req
 * @param {import('node:http').ServerResponse} res
 */
export function handleAdminLogout(req, res) {
  if (!isSameOriginOrCustomHeader(req)) {
    sendJson(res, 403, { error: 'Invalid request origin.' });
    return;
  }
  clearSessionCookie(req, res);
  sendJson(res, 200, { unlocked: false });
}
