import rateLimit from "express-rate-limit";

function buildRateLimitMessage(message) {
  return {
    status: "error",
    message
  };
}

export function createIpRateLimiter({ windowMs, limit, message }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: buildRateLimitMessage(message)
  });
}

export const authRateLimiter = createIpRateLimiter({
  windowMs: 60 * 1000,
  limit: 5,
  message: "Trop de tentatives. Reessayez dans une minute."
});
