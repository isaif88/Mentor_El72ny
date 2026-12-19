import { AppError } from '../utils/AppError.js';

export function createRateLimiter({ windowMs, max, keyPrefix = 'rl', keyFn }) {
  const hits = new Map();
  let nextCleanupAt = Date.now() + windowMs;

  function pruneExpired(now) {
    for (const [k, v] of hits.entries()) {
      if (v.resetAt <= now) {
        hits.delete(k);
      }
    }
    nextCleanupAt = now + windowMs;
  }

  const middleware = (req, _res, next) => {
    const now = Date.now();
    if (now >= nextCleanupAt) {
      pruneExpired(now);
    }

    const identity = keyFn ? keyFn(req) : req.ip || req.socket?.remoteAddress || 'unknown';
    const key = `${keyPrefix}:${identity}`;

    let entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }

    entry.count += 1;

    if (entry.count > max) {
      return next(
        new AppError(429, 'RATE_LIMITED', 'Too many requests, please try again later')
      );
    }

    return next();
  };

  middleware._hits = hits;
  return middleware;
}

export function createEmailBackoffLimiter({ baseWindowMs = 60000, maxAttempts = 5 } = {}) {
  const attempts = new Map();

  return (req, _res, next) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!email) return next();

    const now = Date.now();
    const entry = attempts.get(email);

    if (entry && entry.blockedUntil > now) {
      return next(
        new AppError(429, 'RATE_LIMITED', 'Too many login attempts, please try again later')
      );
    }

    const count = (entry?.count || 0) + 1;
    let blockedUntil = 0;
    if (count > maxAttempts) {
      const exponent = Math.min(count - maxAttempts - 1, 6);
      blockedUntil = now + baseWindowMs * 2 ** exponent;
    }

    attempts.set(email, { count, blockedUntil });
    return next();
  };
}

export const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  keyPrefix: 'auth',
});

export const loginEmailLimiter = createEmailBackoffLimiter();

export const aiLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  keyPrefix: 'ai',
});

export const aiUserLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  keyPrefix: 'ai-user',
  keyFn: (req) => req.user?.id || req.ip || 'unknown',
});

export const helpRequestLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  keyPrefix: 'help',
});

export const generalLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 120,
  keyPrefix: 'general',
});
