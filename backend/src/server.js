import express from "express";
import cookieParser from "cookie-parser";
import { z } from "zod";
import authRouter from "./routes/auth.js";
import { createHealthRouter } from "./routes/health.js";
import successionRouter, { successionPublicRouter } from "./routes/succession.js";
import paymentRouter, { paymentWebhookRouter } from "./routes/payment.js";
import { prisma } from "./lib/prisma.js";
import { requireAuth } from "./middleware/requireAuth.js";
import { authRateLimiter } from "./middleware/rateLimiters.js";

const port = Number(process.env.PORT || 3001);
const app = express();

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(1),
  JWT_REFRESH_SECRET: z.string().min(1)
});

const env = envSchema.parse(process.env);

app.use("/api/payment/webhook", paymentWebhookRouter);
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  next();
});
app.use(express.json());
app.use(cookieParser());

app.get("/", (_req, res) => {
  res.json({
    status: "ok",
    service: "backend"
  });
});

app.use("/api/health", createHealthRouter(env));
app.use("/api/auth", authRateLimiter, authRouter);
app.use("/api/payment", paymentRouter);
app.use("/api/succession", successionPublicRouter);
app.use("/api/succession", requireAuth, successionRouter);

app.use((error, _req, res, _next) => {
  console.error(error);

  if (error instanceof z.ZodError) {
    return res.status(400).json({
      status: "error",
      message: "Validation error",
      issues: error.issues
    });
  }

  if (error?.statusCode) {
    return res.status(error.statusCode).json({
      status: "error",
      message: error.message
    });
  }

  if (error?.code === "P2025") {
    return res.status(404).json({
      status: "error",
      message: "Ressource introuvable."
    });
  }

  res.status(500).json({
    status: "error",
    message: error.message || "Unexpected server error"
  });
});

async function start() {
  await prisma.$connect();

  app.listen(port, "0.0.0.0", () => {
    console.log(`Backend listening on http://0.0.0.0:${port}`);
  });
}

start().catch((error) => {
  console.error("Failed to start backend:", error);
  process.exit(1);
});
