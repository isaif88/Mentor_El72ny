import jwt from 'jsonwebtoken';

export const JWT_ALGORITHM = 'HS256';
export const JWT_ISSUER = 'mentorloop-api';
export const JWT_AUDIENCE = 'mentorloop-client';
export const DEFAULT_JWT_EXPIRES_IN = '8h';

const PLACEHOLDER_SECRETS = new Set([
  'change-me-to-a-long-random-secret',
  'secret',
  'changeme',
]);

export function assertJwtSecret() {
  if (process.env.NODE_ENV === 'test') {
    return;
  }
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32 || PLACEHOLDER_SECRETS.has(secret)) {
    throw new Error(
      'JWT_SECRET must be at least 32 characters and not a placeholder value'
    );
  }
}

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured');
  }
  return secret;
}

export function signJwt(user) {
  const expiresIn = process.env.JWT_EXPIRES_IN || DEFAULT_JWT_EXPIRES_IN;
  return jwt.sign({ sub: user.id, tv: user.tokenVersion ?? 0 }, getJwtSecret(), {
    algorithm: JWT_ALGORITHM,
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
    expiresIn,
  });
}

export function verifyJwt(token) {
  return jwt.verify(token, getJwtSecret(), {
    algorithms: [JWT_ALGORITHM],
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  });
}
