import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { signAccessToken, signRefreshToken } from "../lib/jwt.js";

const bcryptRounds = 12;

export const registerSchema = z.object({
  email: z.email().trim().toLowerCase(),
  password: z.string().min(8).max(72),
  firstName: z.string().trim().min(1).max(100).optional(),
  lastName: z.string().trim().min(1).max(100).optional(),
  phone: z.string().trim().min(1).max(30).optional()
});

export const loginSchema = z.object({
  email: z.email().trim().toLowerCase(),
  password: z.string().min(1).max(72)
});

function buildAuthPayload(client) {
  return {
    sub: client.id,
    email: client.email
  };
}

function getRefreshTokenExpirationDate() {
  return new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
}

export function sanitizeClient(client) {
  return {
    id: client.id,
    email: client.email,
    firstName: client.firstName,
    lastName: client.lastName,
    phone: client.phone,
    createdAt: client.createdAt,
    updatedAt: client.updatedAt
  };
}

export function setRefreshTokenCookie(res, refreshToken) {
  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
}

async function issueAuthTokens(client) {
  const tokenPayload = buildAuthPayload(client);
  const accessToken = signAccessToken(tokenPayload);
  const refreshToken = signRefreshToken(tokenPayload);
  const refreshTokenHash = await bcrypt.hash(refreshToken, bcryptRounds);

  await prisma.clientRefreshToken.create({
    data: {
      clientId: client.id,
      tokenHash: refreshTokenHash,
      expiresAt: getRefreshTokenExpirationDate()
    }
  });

  return {
    accessToken,
    refreshToken
  };
}

export async function registerClient(rawPayload) {
  const payload = registerSchema.parse(rawPayload);
  const existingClient = await prisma.client.findUnique({
    where: {
      email: payload.email
    }
  });

  if (existingClient) {
    const error = new Error("Un compte existe deja avec cet email.");
    error.statusCode = 409;
    throw error;
  }

  const passwordHash = await bcrypt.hash(payload.password, bcryptRounds);
  const client = await prisma.client.create({
    data: {
      email: payload.email,
      passwordHash,
      firstName: payload.firstName,
      lastName: payload.lastName,
      phone: payload.phone
    }
  });

  const tokens = await issueAuthTokens(client);

  return {
    client: sanitizeClient(client),
    ...tokens
  };
}

export async function loginClient(rawPayload) {
  const payload = loginSchema.parse(rawPayload);
  const client = await prisma.client.findUnique({
    where: {
      email: payload.email
    }
  });

  if (!client) {
    const error = new Error("Identifiants invalides.");
    error.statusCode = 401;
    throw error;
  }

  const isPasswordValid = await bcrypt.compare(payload.password, client.passwordHash);

  if (!isPasswordValid) {
    const error = new Error("Identifiants invalides.");
    error.statusCode = 401;
    throw error;
  }

  const tokens = await issueAuthTokens(client);

  return {
    client: sanitizeClient(client),
    ...tokens
  };
}
