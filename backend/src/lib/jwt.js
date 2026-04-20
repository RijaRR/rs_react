import jwt from "jsonwebtoken";

const DEFAULT_ACCESS_TTL = process.env.JWT_EXPIRES_IN || "24h";
const DEFAULT_REFRESH_TTL = process.env.JWT_REFRESH_EXPIRES_IN || "7d";

function requireSecret(name) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

export function signAccessToken(payload, options = {}) {
  return jwt.sign(payload, requireSecret("JWT_SECRET"), {
    expiresIn: DEFAULT_ACCESS_TTL,
    ...options
  });
}

export function signRefreshToken(payload, options = {}) {
  return jwt.sign(payload, requireSecret("JWT_REFRESH_SECRET"), {
    expiresIn: DEFAULT_REFRESH_TTL,
    ...options
  });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, requireSecret("JWT_SECRET"));
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, requireSecret("JWT_REFRESH_SECRET"));
}
