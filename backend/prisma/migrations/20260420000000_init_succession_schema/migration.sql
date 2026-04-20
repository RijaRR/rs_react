CREATE TYPE "SuccessionStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'PAID');

CREATE TABLE "client" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "firstName" TEXT,
    "lastName" TEXT,
    "phone" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "client_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "client_refresh_token" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "client_refresh_token_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "succession" (
    "id" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "formDefinition" JSONB NOT NULL,
    "formData" JSONB NOT NULL DEFAULT '{}',
    "currentStep" TEXT,
    "status" "SuccessionStatus" NOT NULL DEFAULT 'DRAFT',
    "paid" BOOLEAN NOT NULL DEFAULT false,
    "submittedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "succession_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "client_email_key" ON "client"("email");
CREATE UNIQUE INDEX "client_refresh_token_tokenHash_key" ON "client_refresh_token"("tokenHash");
CREATE INDEX "client_refresh_token_clientId_idx" ON "client_refresh_token"("clientId");
CREATE INDEX "succession_clientId_idx" ON "succession"("clientId");
CREATE INDEX "succession_status_idx" ON "succession"("status");

ALTER TABLE "client_refresh_token"
ADD CONSTRAINT "client_refresh_token_clientId_fkey"
FOREIGN KEY ("clientId") REFERENCES "client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "succession"
ADD CONSTRAINT "succession_clientId_fkey"
FOREIGN KEY ("clientId") REFERENCES "client"("id") ON DELETE CASCADE ON UPDATE CASCADE;
