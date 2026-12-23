import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';

const COOKIE_NAME = 'sws_admin_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours (tighter production-grade expiry)

export type StaffRole = 'super_admin' | 'admin' | 'advisor' | 'support';

export const STAFF_ROLES: StaffRole[] = ['super_admin', 'admin', 'advisor', 'support'];

// Ephemeral CSPRNG fallback strictly for local preview when SESSION_SECRET is unset
const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');

export function isSessionSecretConfigured(): boolean {
  const val = process.env['SESSION_SECRET'];
  return Boolean(val && val.length >= 16);
}

function getSecret(): string {
  return process.env['SESSION_SECRET'] || EPHEMERAL_SECRET;
}

export function normalizeRole(raw: string | undefined): StaffRole {
  if (raw === 'super_admin' || raw === 'admin' || raw === 'advisor' || raw === 'support') {
    return raw;
  }
  return 'support';
}

export function hasMinimumRole(role: StaffRole, allowed: StaffRole[]): boolean {
  return allowed.includes(role);
}

// ---------- Password Hashing & Policy ----------

export function validatePasswordStrength(password: string): string | null {
  if (typeof password !== 'string' || password.length < 10) {
    return 'Password must be at least 10 characters long.';
  }
  if (!/[A-Z]/.test(password)) return 'Password must include at least one uppercase letter.';
  if (!/[a-z]/.test(password)) return 'Password must include at least one lowercase letter.';
  if (!/\d/.test(password)) return 'Password must include at least one number.';
  if (!/[^A-Za-z0-9]/.test(password)) return 'Password must include at least one symbol.';
  return null;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 }).toString('hex');
  return `scrypt2:${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  try {
    let salt = '';
    let keyHex = '';
    let opts: crypto.ScryptOptions = {};
    if (parts.length === 3 && parts[0] === 'scrypt2') {
      [, salt, keyHex] = parts;
      opts = { N: 16384, r: 8, p: 1 };
    } else if (parts.length === 2) {
      // Backwards compatibility with legacy scrypt hashes
      [salt, keyHex] = parts;
    } else {
      return false;
    }
    if (!salt || !keyHex) return false;
    const derived = crypto.scryptSync(password, salt, 64, opts);
    const keyBuf = Buffer.from(keyHex, 'hex');
    if (derived.length !== keyBuf.length) return false;
    return crypto.timingSafeEqual(derived, keyBuf);
  } catch {
    return false;
  }
}

// ---------- Server-Side Session Registry (Enables Instant Revocation) ----------

export interface SessionPayload {
  jti: string;
  userId: number;
  email: string;
  displayName: string;
  role: StaffRole;
  exp: number;
  issuedAt: number;
  userAgent?: string;
  ip?: string;
}

export interface PublicActiveSession {
  jti: string;
  userId: number;
  email: string;
  displayName: string;
  role: StaffRole;
  issuedAt: string;
  expiresAt: string;
  userAgent: string;
  ip: string;
  isCurrent: boolean;
}

const activeSessions = new Map<string, SessionPayload>();
const revokedJtis = new Set<string>();

function pruneExpiredSessions(): void {
  const now = Date.now();
  for (const [jti, sess] of activeSessions.entries()) {
    if (sess.exp < now) {
      activeSessions.delete(jti);
      revokedJtis.delete(jti);
    }
  }
}

export function signSession(
  payload: Omit<SessionPayload, 'exp' | 'jti' | 'issuedAt'>,
  meta?: { userAgent?: string; ip?: string },
): { token: string; session: SessionPayload } {
  pruneExpiredSessions();
  const now = Date.now();
  const jti = crypto.randomBytes(18).toString('base64url');
  const full: SessionPayload = {
    jti,
    userId: payload.userId,
    email: payload.email,
    displayName: payload.displayName,
    role: normalizeRole(payload.role),
    issuedAt: now,
    exp: now + SESSION_TTL_MS,
    userAgent: (meta?.userAgent || '').slice(0, 120),
    ip: (meta?.ip || '').slice(0, 64),
  };
  activeSessions.set(jti, full);

  const wirePayload = {
    jti: full.jti,
    userId: full.userId,
    email: full.email,
    displayName: full.displayName,
    role: full.role,
    issuedAt: full.issuedAt,
    exp: full.exp,
  };
  const body = Buffer.from(JSON.stringify(wirePayload)).toString('base64url');
  const sig = crypto.createHmac('sha256', getSecret()).update(body).digest('base64url');
  return { token: `${body}.${sig}`, session: full };
}

export function revokeSessionByJti(jti: string): boolean {
  if (!jti) return false;
  revokedJtis.add(jti);
  return activeSessions.delete(jti);
}

export function revokeAllSessionsForUser(userId: number, exceptJti?: string): number {
  let count = 0;
  for (const [jti, sess] of activeSessions.entries()) {
    if (sess.userId === userId && jti !== exceptJti) {
      revokedJtis.add(jti);
      activeSessions.delete(jti);
      count++;
    }
  }
  return count;
}

export function listActiveSessions(currentJti?: string): PublicActiveSession[] {
  pruneExpiredSessions();
  return Array.from(activeSessions.values())
    .sort((a, b) => b.issuedAt - a.issuedAt)
    .map((s) => ({
      jti: s.jti,
      userId: s.userId,
      email: s.email,
      displayName: s.displayName,
      role: s.role,
      issuedAt: new Date(s.issuedAt).toISOString(),
      expiresAt: new Date(s.exp).toISOString(),
      userAgent: s.userAgent || 'Browser',
      ip: s.ip || 'unknown',
      isCurrent: Boolean(currentJti && s.jti === currentJti),
    }));
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  if (!body || !sig) return null;
  const expected = crypto.createHmac('sha256', getSecret()).update(body).digest('base64url');
  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed || !parsed.jti || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    if (revokedJtis.has(parsed.jti)) return null;
    const live = activeSessions.get(parsed.jti);
    if (live) return live;
    // On serverless hosts (e.g. Vercel), requests can hit a different instance than sign-in.
    // Accept cryptographically verified, unexpired, non-revoked tokens when SESSION_SECRET is set.
    if (process.env['VERCEL'] && isSessionSecretConfigured()) {
      return {
        ...parsed,
        role: normalizeRole(parsed.role),
      };
    }
    return null; // Enforces server-side revocation across restarts/logouts on persistent hosts
  } catch {
    return null;
  }
}

// ---------- Brute-Force Login Lockout ----------

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

const failedLoginMap = new Map<string, { count: number; lockedUntil: number; lastAttemptAt: number }>();

export function checkLoginLockout(identifier: string): { locked: boolean; retryAfterSec: number } {
  const key = identifier.trim().toLowerCase();
  const entry = failedLoginMap.get(key);
  if (!entry) return { locked: false, retryAfterSec: 0 };
  const now = Date.now();
  if (entry.lockedUntil > now) {
    return { locked: true, retryAfterSec: Math.ceil((entry.lockedUntil - now) / 1000) };
  }
  if (now - entry.lastAttemptAt > LOCKOUT_WINDOW_MS) {
    failedLoginMap.delete(key);
  }
  return { locked: false, retryAfterSec: 0 };
}

export function recordFailedLogin(identifier: string): { lockedNow: boolean; attempts: number } {
  const key = identifier.trim().toLowerCase();
  const now = Date.now();
  const prev = failedLoginMap.get(key);
  const count = !prev || now - prev.lastAttemptAt > LOCKOUT_WINDOW_MS ? 1 : prev.count + 1;
  const lockedUntil = count >= MAX_FAILED_ATTEMPTS ? now + LOCKOUT_WINDOW_MS : 0;
  failedLoginMap.set(key, { count, lockedUntil, lastAttemptAt: now });
  return { lockedNow: lockedUntil > 0, attempts: count };
}

export function clearFailedLogins(identifier: string): void {
  failedLoginMap.delete(identifier.trim().toLowerCase());
}

export function getLockedAccountsCount(): number {
  const now = Date.now();
  let count = 0;
  for (const entry of failedLoginMap.values()) {
    if (entry.lockedUntil > now) count++;
  }
  return count;
}

// ---------- Cookie Handling ----------

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    try {
      out[k] = decodeURIComponent(v);
    } catch {
      out[k] = v;
    }
  }
  return out;
}

function isSecureRequest(req?: Request): boolean {
  if (process.env['NODE_ENV'] === 'production') return true;
  if (!req) return false;
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0]!.trim().toLowerCase();
  return proto === 'https' || req.secure;
}

export function setSessionCookie(res: Response, token: string, req?: Request): void {
  const secure = isSecureRequest(req);
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
  ];
  if (secure) {
    parts.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(res: Response, req?: Request): void {
  const secure = isSecureRequest(req);
  const parts = [`${COOKIE_NAME}=`, 'Path=/', 'HttpOnly', 'Max-Age=0'];
  if (secure) {
    parts.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function getSessionFromRequest(req: Request): SessionPayload | null {
  const cookies = parseCookies(req.headers.cookie);
  return verifySessionToken(cookies[COOKIE_NAME]);
}

// ---------- Middleware ----------

export interface AuthedRequest extends Request {
  adminSession?: SessionPayload;
}

function isAllowedAdminSession(session: SessionPayload | null): session is SessionPayload {
  const allowedEmail = process.env['ADMIN_EMAIL']?.trim().toLowerCase();
  return Boolean(session && allowedEmail && session.email.toLowerCase() === allowedEmail);
}

export function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  const session = getSessionFromRequest(req);
  if (!isAllowedAdminSession(session)) {
    res.status(401).json({ error: 'Authentication required. Please sign in to the Advisor CRM.' });
    return;
  }
  req.adminSession = session;
  next();
}

export function requireRole(...allowedRoles: StaffRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    const session = getSessionFromRequest(req);
    if (!isAllowedAdminSession(session)) {
      res.status(401).json({ error: 'Authentication required. Please sign in.' });
      return;
    }
    if (!allowedRoles.includes(session.role)) {
      res.status(403).json({ error: 'You do not have permission to perform this action.' });
      return;
    }
    req.adminSession = session;
    next();
  };
}
