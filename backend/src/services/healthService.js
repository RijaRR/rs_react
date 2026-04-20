import { prisma } from "../lib/prisma.js";
import { signAccessToken, signRefreshToken } from "../lib/jwt.js";

export async function getHealthStatus(env) {
  await prisma.$queryRaw`SELECT 1`;

  const accessToken = signAccessToken({ sub: "healthcheck" });
  const refreshToken = signRefreshToken({ sub: "healthcheck" });

  return {
    status: "ok",
    service: "backend",
    database: "connected",
    env: {
      databaseUrl: Boolean(env.DATABASE_URL),
      jwtSecret: Boolean(env.JWT_SECRET),
      jwtRefreshSecret: Boolean(env.JWT_REFRESH_SECRET)
    },
    packages: {
      express: true,
      zod: true,
      prisma: true,
      jwt: true
    },
    tokenPreview: {
      accessTokenLength: accessToken.length,
      refreshTokenLength: refreshToken.length
    }
  };
}
