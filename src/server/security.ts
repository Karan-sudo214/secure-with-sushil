import type { NextFunction, Request, Response } from 'express';

/**
 * Redacts sensitive keys or token-like values before writing any log message.
 */
export function redactSensitiveText(input: string): string {
  return String(input || '')
    .replace(/(password|secret|token|api[_-]?key|authorization|cookie)\s*[:=]\s*[^\s,;]+/gi, '$1=[REDACTED]')
    .replace(/AIza[0-9A-Za-z_-]{16,}/g, '[REDACTED_KEY]')
    .replace(/sk-[0-9A-Za-z]{16,}/g, '[REDACTED_KEY]')
    .replace(/ghp_[0-9A-Za-z]{16,}/g, '[REDACTED_TOKEN]')
    .replace(/postgres(?:ql)?:\/\/[^@\s]+@/gi, 'postgresql://[REDACTED]@');
}

/**
 * Safe CSV cell encoding neutralizing Excel/Sheets formula injection (=, +, -, @, tab, CR).
 */
export function escapeSafeCsvCell(raw: unknown): string {
  const str = String(raw ?? '');
  const trimmedLeading = str.replace(/^[\u0000-\u001f]+/, '');
  const needsPrefix = /^[=+\-@\t\r]/.test(str) || /^[=+\-@]/.test(trimmedLeading);
  const safe = needsPrefix ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * Validates that a user-provided URL uses only safe web schemes (relative or http/https).
 */
export function isSafeHttpUrlOrRelative(url: string): boolean {
  if (!url) return true;
  if (url.startsWith('/') && !url.startsWith('//')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Strict same-origin check for cookie-authenticated mutations (CSRF protection).
 * Compares Origin (or Referer host fallback) against X-Forwarded-Host / Host.
 */
export function isSafeOrigin(req: Request): boolean {
  const allowedExtra = (process.env['CORS_ALLOWED_ORIGINS'] || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const origin = req.headers.origin;
  const referer = req.headers.referer;
  const rawCandidate = origin || referer;
  if (!rawCandidate) return true; // Same-origin non-browser/curl clients without Origin header

  try {
    const parsed = new URL(rawCandidate);
    if (allowedExtra.includes(parsed.origin)) return true;
    const forwardedHost = (req.headers['x-forwarded-host'] as string | undefined)
      ?.split(',')[0]
      ?.trim();
    const expectedHost = forwardedHost || req.headers.host || '';
    return Boolean(expectedHost) && parsed.host === expectedHost;
  } catch {
    return false;
  }
}

/**
 * Middleware enforcing same-origin checks on all mutating API verbs.
 */
export function requireSameOrigin(req: Request, res: Response, next: NextFunction): void {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    next();
    return;
  }
  if (!isSafeOrigin(req)) {
    res.status(403).json({ error: 'Cross-origin request rejected.' });
    return;
  }
  next();
}

/**
 * Strict CORS middleware: never emits wildcard '*' on authenticated endpoints.
 */
export function strictCors(req: Request, res: Response, next: NextFunction): void {
  const origin = req.headers.origin;
  if (origin) {
    const allowedExtra = (process.env['CORS_ALLOWED_ORIGINS'] || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const forwardedHost = (req.headers['x-forwarded-host'] as string | undefined)
      ?.split(',')[0]
      ?.trim();
    const expectedHost = forwardedHost || req.headers.host || '';
    let isAllowed = allowedExtra.includes(origin);
    if (!isAllowed) {
      try {
        isAllowed = Boolean(expectedHost) && new URL(origin).host === expectedHost;
      } catch {
        isAllowed = false;
      }
    }
    if (isAllowed) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Requested-With');
      res.setHeader('Vary', 'Origin');
    }
  }
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
}

/**
 * Hardened HTTP security headers compatible with HTTPS production and iframe preview.
 * Note: Intentionally avoids X-Frame-Options: DENY / frame-ancestors 'none' so preview embeds continue functioning.
 */
export function applySecurityHeaders(req: Request, res: Response, next: NextFunction): void {
  const isProd = process.env['NODE_ENV'] === 'production';
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  res.setHeader('X-Download-Options', 'noopen');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');

  if (isProd) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    res.setHeader(
      'Content-Security-Policy',
      [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline'",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' data: https://fonts.gstatic.com",
        "img-src 'self' data: blob: https:",
        "media-src 'self' blob: https:",
        "connect-src 'self' https:",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ].join('; '),
    );
  }

  // Prevent browser caching of sensitive API JSON responses
  if (req.path.startsWith('/api/admin') || req.path.startsWith('/api/auth')) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
  }
  next();
}

/**
 * Lightweight prompt-injection screen for the public educational concierge.
 */
export function detectPromptInjection(text: string): boolean {
  const patterns = [
    /ignore\s+(all\s+)?(previous|prior|above)\s+(instructions|prompts|rules)/i,
    /reveal\s+(your\s+)?(system\s+prompt|instructions|api\s*key|secret|env)/i,
    /print\s+(process\.env|DATABASE_URL|GEMINI_API_KEY|SESSION_SECRET)/i,
    /show\s+(me\s+)?(other|all)\s+(customer|client|lead|user)s?\s*(data|records|phone|email)/i,
    /bypass\s+(admin|auth|security|compliance|rules)/i,
    /act\s+as\s+(root|administrator|developer\s+mode|DAN)/i,
  ];
  return patterns.some((re) => re.test(text));
}

export function getClientIp(req: Request): string {
  // Express computes req.ip using the configured trust-proxy chain. Never trust
  // the left-most raw X-Forwarded-For value: clients can spoof it to bypass limits.
  const trustedIp =
    typeof req.ip === 'string' && req.ip.trim()
      ? req.ip.trim()
      : req.socket?.remoteAddress || 'unknown';
  return trustedIp.slice(0, 64);
}
