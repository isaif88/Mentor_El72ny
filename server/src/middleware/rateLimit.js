import { AppError } from '../utils/AppError.js';

export function createRateLimiter({ windowMs, max, keyPrefix = 'rl' }) {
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

    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const key = `${keyPrefix}:${ip}`;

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

export const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  keyPrefix: 'auth',
});

export const aiLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  keyPrefix: 'ai',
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
