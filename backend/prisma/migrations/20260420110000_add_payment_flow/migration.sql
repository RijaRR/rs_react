ALTER TABLE "succession"
ALTER COLUMN "clientId" DROP NOT NULL;

ALTER TABLE "succession"
ADD COLUMN "paymentIntentId" TEXT,
ADD COLUMN "paidAt" TIMESTAMP(3);

CREATE UNIQUE INDEX "succession_paymentIntentId_key" ON "succession"("paymentIntentId");

CREATE TABLE "stripe_webhook_event" (
    "id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "successionId" TEXT,
    "paymentIntentId" TEXT,
    "processedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stripe_webhook_event_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "stripe_webhook_event_successionId_idx" ON "stripe_webhook_event"("successionId");
CREATE INDEX "stripe_webhook_event_paymentIntentId_idx" ON "stripe_webhook_event"("paymentIntentId");

ALTER TABLE "stripe_webhook_event"
ADD CONSTRAINT "stripe_webhook_event_successionId_fkey"
FOREIGN KEY ("successionId") REFERENCES "succession"("id") ON DELETE SET NULL ON UPDATE CASCADE;
